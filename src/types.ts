export type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'laptop';

export interface DeviceInfo {
  socketId: string;
  name: string;
  deviceType: DeviceType;
  avatarColor: string;
  roomId: string;
}

export type TransferStatus = 'pending' | 'transferring' | 'completed' | 'paused' | 'cancelled' | 'rejected';

/** Signaling / Socket.io connection state (Render cold start aware). */
export type SignalingStatus = 'connecting' | 'connected' | 'disconnected';

export interface TransferFileMetadata {
  id: string;
  name: string;
  size: number;
  type: string;
}

export interface ActiveTransfer {
  id: string;
  transferId: string;
  files: TransferFileMetadata[];
  direction: 'send' | 'receive';
  peerSocketId: string;
  peerName: string;
  status: TransferStatus;
  progress: number; // 0 to 100
  bytesTransferred: number;
  totalBytes: number;
  speed: number; // bytes per second
  timeLeft: number; // seconds
  fileObjects?: File[]; // For sender
  receivedChunks?: ArrayBuffer[]; // For receiver
  createdAt: number;
  fileUrl?: string; // Object URL for completed receives
}

export interface RoomInfo {
  code: string;
  name: string;
}
