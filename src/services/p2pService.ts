import { io, Socket } from 'socket.io-client';
import { DeviceInfo, TransferFileMetadata, SignalingStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

const CHUNK_SIZE = 64 * 1024; // 64 KB chunks

/** Build ICE list: STUN + optional Metered/custom TURN via env, Open Relay fallback. */
function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];

  const turnUrls = (import.meta.env?.VITE_TURN_URLS as string | undefined)?.trim();
  const turnUser = (import.meta.env?.VITE_TURN_USERNAME as string | undefined)?.trim();
  const turnCred = (import.meta.env?.VITE_TURN_CREDENTIAL as string | undefined)?.trim();

  if (turnUrls && turnUser && turnCred) {
    for (const u of turnUrls.split(',').map((s) => s.trim()).filter(Boolean)) {
      servers.push({ urls: u, username: turnUser, credential: turnCred });
    }
  } else {
    // Public Open Relay (rate-limited; prefer VITE_TURN_* in production)
    servers.push(
      { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
      { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
      { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
    );
  }
  return servers;
}

interface IncomingBuffer {
  chunks: ArrayBuffer[];
  receivedBytes: number;
  totalBytes: number;
  metadata: {
    transferId: string;
    name: string;
    size: number;
    mimeType: string;
  };
  startTime: number;
}

export class P2PService {
  private socket: Socket | null = null;
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private dataChannels: Map<string, RTCDataChannel> = new Map();
  private incomingBuffers: Map<string, IncomingBuffer> = new Map();
  /** peerSocketId → transferId currently receiving binary chunks */
  private activeReceiveByPeer: Map<string, string> = new Map();
  private intentionalDisconnect = false;

  public localDevice: DeviceInfo;
  public roomId: string = 'DROPZONE-MAIN';
  public peers: DeviceInfo[] = [];
  public status: SignalingStatus = 'disconnected';

  // Callbacks
  public onPeersUpdate?: (peers: DeviceInfo[]) => void;
  public onTransferRequest?: (transferId: string, peerSocketId: string, peerName: string, files: TransferFileMetadata[]) => void;
  public onTransferResponse?: (transferId: string, accepted: boolean, peerSocketId: string) => void;
  public onTransferProgress?: (transferId: string, progress: number, bytesTransferred: number, speed: number, timeLeft: number) => void;
  public onTransferComplete?: (transferId: string, fileName: string, fileUrl: string, fileType: string) => void;
  public onTransferCancel?: (transferId: string) => void;
  public onStatusChange?: (status: SignalingStatus) => void;
  /** Fired when a peer leaves the room (socket id). */
  public onPeerLeft?: (peerSocketId: string) => void;

  constructor() {
    const savedName = localStorage.getItem('dropzone_device_name');
    const savedColor = localStorage.getItem('dropzone_device_color');

    this.localDevice = {
      socketId: '',
      name: savedName || 'Cosmic Falcon 412',
      deviceType: 'desktop',
      avatarColor: savedColor || 'from-blue-500 to-indigo-600',
      roomId: this.roomId,
    };
  }

  private setStatus(status: SignalingStatus) {
    this.status = status;
    this.onStatusChange?.(status);
  }

  private getServerUrl(): string {
    const envUrl = import.meta.env?.VITE_SIGNALING_URL as string | undefined;
    if (envUrl && envUrl.trim()) {
      return envUrl.trim().replace(/\/$/, '');
    }
    return `${window.location.protocol}//${window.location.host}`;
  }

  private joinCurrentRoom() {
    if (!this.socket?.connected) return;
    this.localDevice.socketId = this.socket.id || '';
    this.localDevice.roomId = this.roomId;
    this.socket.emit('join-room', { roomId: this.roomId, device: this.localDevice });
  }

  public init(roomId: string, device: DeviceInfo) {
    this.intentionalDisconnect = false;
    this.roomId = roomId;
    this.localDevice = { ...device, roomId };

    // Already connected — just switch room
    if (this.socket?.connected) {
      this.socket.emit('leave-room', { roomId: this.roomId });
      this.cleanupPeerConnections();
      this.joinCurrentRoom();
      this.setStatus('connected');
      return;
    }

    // Fresh connection or reconnect after disconnect()
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.setStatus('connecting');

    const serverUrl = this.getServerUrl();
    this.socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      console.log('Connected to signaling server, socket id:', this.socket?.id);
      this.setStatus('connected');
      this.joinCurrentRoom();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected from signaling:', reason);
      if (!this.intentionalDisconnect) {
        this.setStatus('connecting'); // reconnection in progress (cold start / network)
      } else {
        this.setStatus('disconnected');
      }
      this.peers = [];
      this.onPeersUpdate?.([]);
    });

    this.socket.on('connect_error', (err) => {
      console.warn('Signaling connect_error (possible cold start):', err.message);
      this.setStatus('connecting');
    });

    this.socket.on('reconnect_attempt', () => {
      this.setStatus('connecting');
    });

    this.socket.on('reconnect', () => {
      this.setStatus('connected');
      this.joinCurrentRoom();
    });

    this.socket.on('room-peers', (peers: DeviceInfo[]) => {
      const next = peers.filter((p) => p.socketId !== this.socket?.id);
      const prevIds = new Set(this.peers.map((p) => p.socketId));
      const nextIds = new Set(next.map((p) => p.socketId));
      for (const id of prevIds) {
        if (!nextIds.has(id)) {
          // Peer left: tear down WebRTC and notify UI
          const pc = this.peerConnections.get(id);
          if (pc) {
            pc.close();
            this.peerConnections.delete(id);
          }
          this.dataChannels.delete(id);
          this.activeReceiveByPeer.delete(id);
          this.onPeerLeft?.(id);
        }
      }
      this.peers = next;
      this.onPeersUpdate?.(this.peers);
    });

    this.socket.on('webrtc-offer', async ({ offer, senderId }) => {
      await this.handleReceiveOffer(senderId, offer);
    });

    this.socket.on('webrtc-answer', async ({ answer, senderId }) => {
      const pc = this.peerConnections.get(senderId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    this.socket.on('webrtc-ice-candidate', async ({ candidate, senderId }) => {
      const pc = this.peerConnections.get(senderId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('Error adding ICE candidate', e);
        }
      }
    });

    this.socket.on('transfer-request', ({ transferId, files, senderId }) => {
      const sender = this.peers.find((p) => p.socketId === senderId);
      const senderName = sender ? sender.name : 'Dispositivo desconocido';
      this.onTransferRequest?.(transferId, senderId, senderName, files);
    });

    this.socket.on('transfer-response', ({ transferId, accepted, senderId }) => {
      this.onTransferResponse?.(transferId, accepted, senderId);
    });

    this.socket.on('transfer-cancel', ({ transferId }) => {
      this.onTransferCancel?.(transferId);
    });

    this.socket.on('error-message', ({ message }: { message?: string }) => {
      if (message) console.warn('[signaling]', message);
    });
  }

  /** Change room without full disconnect (keeps socket, leaves old room). */
  public switchRoom(newRoomId: string, device: DeviceInfo) {
    const oldRoom = this.roomId;
    this.roomId = newRoomId;
    this.localDevice = { ...device, roomId: newRoomId, socketId: this.socket?.id || '' };
    this.cleanupPeerConnections();
    this.peers = [];
    this.onPeersUpdate?.([]);

    if (this.socket?.connected) {
      this.socket.emit('leave-room', { roomId: oldRoom });
      this.joinCurrentRoom();
    } else {
      this.init(newRoomId, device);
    }
  }

  public updateDevice(device: Partial<DeviceInfo>) {
    this.localDevice = { ...this.localDevice, ...device };
    if (this.socket?.connected) {
      this.socket.emit('update-device', { roomId: this.roomId, device: this.localDevice });
    }
  }

  private cleanupPeerConnections() {
    this.peerConnections.forEach((pc) => pc.close());
    this.peerConnections.clear();
    this.dataChannels.clear();
    this.incomingBuffers.clear();
    this.activeReceiveByPeer.clear();
  }

  private createPeerConnection(targetSocketId: string, isInitiator: boolean): RTCPeerConnection {
    if (this.peerConnections.has(targetSocketId)) {
      return this.peerConnections.get(targetSocketId)!;
    }

    const pc = new RTCPeerConnection({ iceServers: buildIceServers() });

    pc.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit('webrtc-ice-candidate', {
          targetSocketId,
          candidate: event.candidate,
          senderId: this.socket.id,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        this.onPeerLeft?.(targetSocketId);
      }
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.peerConnections.delete(targetSocketId);
        this.dataChannels.delete(targetSocketId);
      }
    };

    if (isInitiator) {
      const dataChannel = pc.createDataChannel('dropzone-transfer', { ordered: true });
      this.setupDataChannel(targetSocketId, dataChannel);
    } else {
      pc.ondatachannel = (event) => {
        this.setupDataChannel(targetSocketId, event.channel);
      };
    }

    this.peerConnections.set(targetSocketId, pc);
    return pc;
  }

  private setupDataChannel(targetSocketId: string, channel: RTCDataChannel) {
    channel.binaryType = 'arraybuffer';

    channel.onopen = () => {
      console.log(`DataChannel open with ${targetSocketId}`);
      this.dataChannels.set(targetSocketId, channel);
    };

    channel.onclose = () => {
      console.log(`DataChannel closed with ${targetSocketId}`);
      this.dataChannels.delete(targetSocketId);
      this.activeReceiveByPeer.delete(targetSocketId);
    };

    channel.onmessage = (event) => {
      this.handleDataChannelMessage(targetSocketId, event.data);
    };
  }

  public async connectToPeer(targetSocketId: string) {
    const pc = this.createPeerConnection(targetSocketId, true);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.socket?.emit('webrtc-offer', {
        targetSocketId,
        offer,
        senderId: this.socket.id,
      });
    } catch (e) {
      console.error('Error creating offer', e);
    }
  }

  private async handleReceiveOffer(senderId: string, offer: RTCSessionDescriptionInit) {
    const pc = this.createPeerConnection(senderId, false);
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.socket?.emit('webrtc-answer', {
        targetSocketId: senderId,
        answer,
        senderId: this.socket.id,
      });
    } catch (e) {
      console.error('Error handling offer', e);
    }
  }

  public async requestTransfer(targetSocketId: string, transferId: string, files: File[]): Promise<void> {
    if (!this.dataChannels.has(targetSocketId) || this.dataChannels.get(targetSocketId)?.readyState !== 'open') {
      await this.connectToPeer(targetSocketId);
      await new Promise<void>((resolve, reject) => {
        let attempts = 0;
        const interval = setInterval(() => {
          const ch = this.dataChannels.get(targetSocketId);
          if (ch?.readyState === 'open') {
            clearInterval(interval);
            resolve();
          } else if (attempts++ > 80) {
            clearInterval(interval);
            reject(new Error('Data channel connection timeout'));
          }
        }, 100);
      });
    }

    const fileMetadata: TransferFileMetadata[] = files.map((f) => ({
      id: uuidv4(),
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
    }));

    this.socket?.emit('transfer-request', {
      targetSocketId,
      transferId,
      files: fileMetadata,
      senderId: this.socket.id,
    });
  }

  public respondTransfer(targetSocketId: string, transferId: string, accepted: boolean) {
    this.socket?.emit('transfer-response', {
      targetSocketId,
      transferId,
      accepted,
      senderId: this.socket?.id,
    });
  }

  public cancelTransfer(targetSocketId: string, transferId: string) {
    this.socket?.emit('transfer-cancel', {
      targetSocketId,
      transferId,
      senderId: this.socket?.id,
    });
  }

  /** Stream file in slices — never loads the whole file into RAM. */
  public async sendFiles(targetSocketId: string, transferId: string, files: File[]) {
    const channel = this.dataChannels.get(targetSocketId);
    if (!channel || channel.readyState !== 'open') {
      throw new Error('Data channel is not open');
    }

    const startTime = Date.now();
    let totalBytesSent = 0;
    const totalBytes = files.reduce((acc, f) => acc + f.size, 0);

    for (const file of files) {
      channel.send(
        JSON.stringify({
          type: 'file-start',
          transferId,
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
        })
      );

      let offset = 0;
      while (offset < file.size) {
        while (channel.bufferedAmount > 8 * 1024 * 1024) {
          await new Promise((r) => setTimeout(r, 30));
        }

        const end = Math.min(offset + CHUNK_SIZE, file.size);
        const blob = file.slice(offset, end);
        const chunk = await blob.arrayBuffer();
        channel.send(chunk);

        totalBytesSent += chunk.byteLength;
        offset = end;

        const elapsed = (Date.now() - startTime) / 1000;
        const speed = elapsed > 0 ? totalBytesSent / elapsed : 0;
        const remainingBytes = totalBytes - totalBytesSent;
        const timeLeft = speed > 0 ? remainingBytes / speed : 0;
        const progress = totalBytes > 0 ? Math.min(100, Math.round((totalBytesSent / totalBytes) * 100)) : 100;

        this.onTransferProgress?.(transferId, progress, totalBytesSent, speed, timeLeft);
      }

      channel.send(JSON.stringify({ type: 'file-end', transferId, name: file.name }));
    }
  }

  private handleDataChannelMessage(senderSocketId: string, data: unknown) {
    if (typeof data === 'string') {
      try {
        const msg = JSON.parse(data);
        if (msg.type === 'file-start') {
          this.incomingBuffers.set(msg.transferId, {
            chunks: [],
            receivedBytes: 0,
            totalBytes: msg.size,
            metadata: {
              transferId: msg.transferId,
              name: msg.name,
              size: msg.size,
              mimeType: msg.mimeType || 'application/octet-stream',
            },
            startTime: Date.now(),
          });
          this.activeReceiveByPeer.set(senderSocketId, msg.transferId);
        } else if (msg.type === 'file-end') {
          const bufferInfo = this.incomingBuffers.get(msg.transferId);
          if (bufferInfo) {
            const blob = new Blob(bufferInfo.chunks, { type: bufferInfo.metadata.mimeType });
            const url = URL.createObjectURL(blob);
            this.onTransferComplete?.(msg.transferId, bufferInfo.metadata.name, url, bufferInfo.metadata.mimeType);
            this.incomingBuffers.delete(msg.transferId);
          }
          if (this.activeReceiveByPeer.get(senderSocketId) === msg.transferId) {
            this.activeReceiveByPeer.delete(senderSocketId);
          }
        }
      } catch (e) {
        console.error('Error parsing data channel string message', e);
      }
    } else if (data instanceof ArrayBuffer) {
      const transferId = this.activeReceiveByPeer.get(senderSocketId);
      if (!transferId) return;

      const bufferInfo = this.incomingBuffers.get(transferId);
      if (!bufferInfo) return;

      bufferInfo.chunks.push(data);
      bufferInfo.receivedBytes += data.byteLength;

      const elapsed = (Date.now() - bufferInfo.startTime) / 1000;
      const speed = elapsed > 0 ? bufferInfo.receivedBytes / elapsed : 0;
      const remaining = bufferInfo.totalBytes - bufferInfo.receivedBytes;
      const timeLeft = speed > 0 ? remaining / speed : 0;
      const progress =
        bufferInfo.totalBytes > 0
          ? Math.min(100, Math.round((bufferInfo.receivedBytes / bufferInfo.totalBytes) * 100))
          : 100;

      this.onTransferProgress?.(transferId, progress, bufferInfo.receivedBytes, speed, timeLeft);
    }
  }

  public disconnect() {
    this.intentionalDisconnect = true;
    if (this.socket) {
      if (this.socket.connected) {
        this.socket.emit('leave-room', { roomId: this.roomId });
      }
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.cleanupPeerConnections();
    this.peers = [];
    this.setStatus('disconnected');
  }
}

export const p2pService = new P2PService();
