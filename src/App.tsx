import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Navbar } from './components/Navbar';
import { DeviceRadar } from './components/DeviceRadar';
import { RoomModal } from './components/RoomModal';
import { SettingsModal } from './components/SettingsModal';
import { IncomingTransferModal } from './components/IncomingTransferModal';
import { ActiveTransfersPanel } from './components/ActiveTransfersPanel';
import { AboutModal } from './components/AboutModal';
import { PrivacyModal } from './components/PrivacyModal';
import { Footer } from './components/Footer';
import { InstallPrompt } from './components/InstallPrompt';
import { DeviceInfo, TransferFileMetadata, ActiveTransfer, SignalingStatus } from './types';
import { p2pService } from './services/p2pService';
import { generateRandomDeviceName, getRandomColor, detectDeviceType } from './utils/deviceUtils';
import { validateFiles } from './utils/fileLimits';
import { pushHistory } from './utils/transferHistory';
import { v4 as uuidv4 } from 'uuid';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('dropzone_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark'; // Default dark mode
  });

  const [roomId, setRoomId] = useState<string>('DROPZONE-MAIN');
  const [localDevice, setLocalDevice] = useState<DeviceInfo>({
    socketId: '',
    name: localStorage.getItem('dropzone_device_name') || generateRandomDeviceName(),
    deviceType: detectDeviceType(),
    avatarColor: localStorage.getItem('dropzone_device_color') || getRandomColor(),
    roomId: 'DROPZONE-MAIN'
  });
  const [peers, setPeers] = useState<DeviceInfo[]>([]);
  const [transfers, setTransfers] = useState<ActiveTransfer[]>([]);
  // Ref to avoid stale closure when transfer response arrives
  const transfersRef = useRef<ActiveTransfer[]>([]);
  transfersRef.current = transfers;
  const [signalingStatus, setSignalingStatus] = useState<SignalingStatus>('connecting');
  
  // Modals state
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [incomingRequest, setIncomingRequest] = useState<{
    transferId: string;
    senderSocketId: string;
    senderName: string;
    files: TransferFileMetadata[];
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem('dropzone_theme', theme);
    } catch {
      /* ignore quota / private mode */
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    // Check URL query for room code
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const initialRoom = roomParam ? roomParam.toUpperCase() : 'DROPZONE-MAIN';
    setRoomId(initialRoom);

    // Setup P2P service callbacks
    p2pService.onPeersUpdate = (updatedPeers) => {
      setPeers(updatedPeers);
    };

    p2pService.onTransferRequest = (transferId, peerSocketId, peerName, files) => {
      setIncomingRequest({
        transferId,
        senderSocketId: peerSocketId,
        senderName: peerName,
        files
      });
    };

    p2pService.onTransferResponse = async (transferId, accepted, peerSocketId) => {
      if (accepted) {
        // Use ref to get current transfers (avoids stale closure from empty deps)
        const tx = transfersRef.current.find(t => t.transferId === transferId);
        if (tx && tx.fileObjects) {
          try {
            setTransfers(prev => prev.map(t => t.transferId === transferId ? { ...t, status: 'transferring' } : t));
            await p2pService.sendFiles(peerSocketId, transferId, tx.fileObjects);
          } catch (e) {
            console.error('Error sending files:', e);
            setTransfers(prev => prev.map(t => t.transferId === transferId ? { ...t, status: 'cancelled' } : t));
          }
        }
      } else {
        setTransfers(prev => prev.filter(t => t.transferId !== transferId));
      }
    };

    p2pService.onTransferProgress = (transferId, progress, bytesTransferred, speed, timeLeft) => {
      setTransfers(prev => prev.map(t => {
        if (t.transferId === transferId) {
          return {
            ...t,
            progress,
            bytesTransferred,
            speed,
            timeLeft,
            status: progress >= 100 ? 'completed' : 'transferring'
          };
        }
        return t;
      }));
    };

    p2pService.onTransferComplete = (transferId, _fileName, fileUrl) => {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.75 }
      });

      setTransfers(prev => {
        const updated = prev.map(t => {
          if (t.transferId === transferId) {
            const done = {
              ...t,
              progress: 100,
              status: 'completed' as const,
              fileUrl: fileUrl
            };
            pushHistory({
              transferId: done.transferId,
              direction: done.direction,
              peerName: done.peerName,
              files: done.files.map(f => ({ name: f.name, size: f.size, type: f.type })),
              totalBytes: done.totalBytes,
              status: 'completed',
              createdAt: done.createdAt,
            });
            return done;
          }
          return t;
        });
        return updated;
      });
    };

    p2pService.onTransferCancel = (transferId) => {
      setTransfers(prev => prev.filter(t => t.transferId !== transferId));
    };

    p2pService.onStatusChange = (status) => {
      setSignalingStatus(status);
    };
    setSignalingStatus(p2pService.status);

    p2pService.init(initialRoom, localDevice);

    return () => {
      p2pService.disconnect();
    };
  }, []);

  const handleJoinRoom = (newRoomId: string) => {
    const code = newRoomId.trim().toUpperCase();
    setRoomId(code);
    const newUrl = `${window.location.pathname}?room=${code}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    setPeers([]);
    p2pService.switchRoom(code, localDevice);
  };

  const handleUpdateDevice = (updated: Partial<DeviceInfo>) => {
    const newDevice = { ...localDevice, ...updated };
    setLocalDevice(newDevice);
    p2pService.updateDevice(updated);
  };

  const handleSelectPeerToSend = async (peerSocketId: string, files: File[]) => {
    const validation = validateFiles(files);
    if (!validation.ok) {
      alert(validation.errors.join('\n'));
      return;
    }
    if (validation.warnings.length > 0) {
      console.warn(validation.warnings.join('\n'));
    }
    const validFiles = validation.accepted;

    const transferId = uuidv4();
    const peer = peers.find(p => p.socketId === peerSocketId);
    const peerName = peer ? peer.name : 'Dispositivo';
    const totalBytes = validFiles.reduce((acc, f) => acc + f.size, 0);

    const newTransfer: ActiveTransfer = {
      id: uuidv4(),
      transferId,
      files: validFiles.map(f => ({ id: uuidv4(), name: f.name, size: f.size, type: f.type })),
      direction: 'send',
      peerSocketId,
      peerName,
      status: 'pending',
      progress: 0,
      bytesTransferred: 0,
      totalBytes,
      speed: 0,
      timeLeft: 0,
      fileObjects: validFiles,
      createdAt: Date.now()
    };

    setTransfers(prev => [newTransfer, ...prev]);

    try {
      await p2pService.requestTransfer(peerSocketId, transferId, validFiles);
    } catch (e) {
      console.error('Error requesting transfer', e);
      setTransfers(prev => prev.map(t => t.transferId === transferId ? { ...t, status: 'cancelled' } : t));
    }
  };

  /** Send the same files to every peer currently in the room. */
  const handleBroadcastSend = (files: File[]) => {
    if (peers.length === 0) return;
    const validation = validateFiles(files);
    if (!validation.ok) {
      alert(validation.errors.join('\n'));
      return;
    }
    for (const peer of peers) {
      void handleSelectPeerToSend(peer.socketId, validation.accepted);
    }
  };

  const handleAcceptIncoming = () => {
    if (!incomingRequest) return;
    const { transferId, senderSocketId, senderName, files } = incomingRequest;
    const totalBytes = files.reduce((acc, f) => acc + f.size, 0);

    const newTransfer: ActiveTransfer = {
      id: uuidv4(),
      transferId,
      files,
      direction: 'receive',
      peerSocketId: senderSocketId,
      peerName: senderName,
      status: 'transferring',
      progress: 0,
      bytesTransferred: 0,
      totalBytes,
      speed: 0,
      timeLeft: 0,
      createdAt: Date.now()
    };

    setTransfers(prev => [newTransfer, ...prev]);
    p2pService.respondTransfer(senderSocketId, transferId, true);
    setIncomingRequest(null);
  };

  const handleRejectIncoming = () => {
    if (!incomingRequest) return;
    p2pService.respondTransfer(incomingRequest.senderSocketId, incomingRequest.transferId, false);
    setIncomingRequest(null);
  };

  const handleCancelTransfer = (transferId: string, peerSocketId: string) => {
    p2pService.cancelTransfer(peerSocketId, transferId);
    setTransfers(prev => prev.filter(t => t.transferId !== transferId));
  };

  const handleDownloadFile = (fileUrl: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090a0f] text-slate-900 dark:text-slate-100 selection:bg-blue-500 selection:text-white transition-colors duration-300">
      <Navbar
        localDevice={localDevice}
        roomId={roomId}
        peerCount={peers.length}
        theme={theme}
        signalingStatus={signalingStatus}
        onToggleTheme={toggleTheme}
        onOpenRoomModal={() => setIsRoomModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {signalingStatus !== 'connected' && (
        <div
          className={`mx-4 mt-3 sm:mx-auto sm:max-w-3xl rounded-2xl px-4 py-3 text-sm flex items-start gap-3 border ${
            signalingStatus === 'connecting'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200'
          }`}
          role="status"
        >
          <span
            className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
              signalingStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-rose-500'
            }`}
          />
          <div>
            <p className="font-semibold">
              {signalingStatus === 'connecting'
                ? 'Conectando al servidor de señalización…'
                : 'Señalización desconectada'}
            </p>
            <p className="text-xs opacity-90 mt-0.5">
              {signalingStatus === 'connecting'
                ? 'Si el servicio está en Render Free, el cold start puede tardar 30–60 segundos. La app reintentará sola.'
                : 'Comprueba tu red o espera a que el servicio vuelva a estar activo.'}
            </p>
          </div>
        </div>
      )}

      <main className="flex-1">
        <DeviceRadar
          localDevice={localDevice}
          peers={peers}
          onSelectPeerToSend={handleSelectPeerToSend}
          onBroadcastSend={handleBroadcastSend}
        />
      </main>

      <Footer
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      {/* Modals & Drawers */}
      <RoomModal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        roomId={roomId}
        onJoinRoom={handleJoinRoom}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        localDevice={localDevice}
        onUpdateDevice={handleUpdateDevice}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      <IncomingTransferModal
        isOpen={Boolean(incomingRequest)}
        senderName={incomingRequest?.senderName || ''}
        files={incomingRequest?.files || []}
        onAccept={handleAcceptIncoming}
        onReject={handleRejectIncoming}
      />

      <ActiveTransfersPanel
        transfers={transfers}
        onCancel={handleCancelTransfer}
        onDownload={handleDownloadFile}
      />

      <InstallPrompt />
    </div>
  );
}
