import React, { useState, useRef } from 'react';
import { Upload, Laptop, Smartphone, Tablet, Send, Plus, Sparkles, FolderOpen, Globe, FileText, Image, FileCode, FileSpreadsheet, FileArchive } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DeviceInfo } from '../types';
import { validateFiles } from '../utils/fileLimits';
import { formatBytes } from '../utils/deviceUtils';

interface DeviceRadarProps {
  localDevice: DeviceInfo;
  peers: DeviceInfo[];
  onSelectPeerToSend: (peerSocketId: string, files: File[]) => void;
  onBroadcastSend: (files: File[]) => void;
}

export const DeviceRadar: React.FC<DeviceRadarProps> = ({
  localDevice,
  peers,
  onSelectPeerToSend,
  onBroadcastSend,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileMessage, setFileMessage] = useState<{ type: 'error' | 'warn'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const applyFiles = (filesArray: File[]) => {
    const result = validateFiles(filesArray);
    if (result.errors.length && result.accepted.length === 0) {
      setFileMessage({ type: 'error', text: result.errors[0] });
      setSelectedFiles([]);
      return;
    }
    if (result.errors.length) {
      setFileMessage({ type: 'error', text: result.errors[0] });
    } else if (result.warnings.length) {
      setFileMessage({ type: 'warn', text: result.warnings[0] });
    } else {
      setFileMessage(null);
    }
    setSelectedFiles(result.accepted);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      applyFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      applyFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'mobile':
        return <Smartphone className="w-6 h-6 text-white" />;
      case 'tablet':
        return <Tablet className="w-6 h-6 text-white" />;
      default:
        return <Laptop className="w-6 h-6 text-white" />;
    }
  };

  return (
    <div className="relative max-w-5xl mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-[calc(100vh-140px)] overflow-hidden">
      {/* Background concentric radar waves */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] pointer-events-none flex items-center justify-center">
        <div className={`absolute w-[200px] h-[200px] rounded-full border border-blue-500/30 dark:border-blue-500/20 ${isDragging ? 'animate-ping duration-75' : 'animate-ping duration-[3s]'}`} />
        <div className={`absolute w-[400px] h-[400px] rounded-full border border-indigo-500/25 dark:border-indigo-500/15 ${isDragging ? 'animate-ping duration-100' : 'animate-ping duration-[4s]'}`} />
        <div className={`absolute w-[600px] h-[600px] rounded-full border border-purple-500/20 dark:border-purple-500/10 ${isDragging ? 'animate-ping duration-150' : 'animate-ping duration-[5s]'}`} />
      </div>

      {/* Floating background gradient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-blue-600/15 via-indigo-600/15 to-purple-600/15 rounded-full blur-[100px] pointer-events-none" />

      {/* Hero title */}
      <div className="text-center mb-10 z-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 text-xs font-semibold shadow-sm">
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span>Transferencia P2P Cifrada en Tiempo Real</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Comparte archivos al instante, <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 dark:from-blue-400 dark:via-indigo-300 dark:to-purple-400 bg-clip-text text-transparent">
            de forma segura y privada.
          </span>
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Arrastra archivos y selecciona un dispositivo cercano o transmite a tu sala. Cero almacenamiento en servidores, cifrado E2E real.
        </p>
      </div>

      {/* Main Drop Zone / Radar Area */}
      <div className="w-full max-w-3xl z-10 mb-12">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative group cursor-pointer border-2 border-dashed rounded-3xl p-10 sm:p-14 text-center transition-all duration-300 backdrop-blur-2xl overflow-hidden ${
            isDragging
              ? 'border-blue-500 bg-blue-500/15 scale-[1.02] shadow-2xl shadow-blue-500/30'
              : 'border-slate-300 dark:border-white/15 bg-white/60 dark:bg-slate-900/60 hover:border-blue-500/50 hover:bg-white/80 dark:hover:bg-slate-900/80 shadow-xl'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Continuous Falling File Icons Rain Effect (Always running from the beginning) */}
          <div className={`absolute inset-0 pointer-events-none overflow-hidden z-0 transition-opacity duration-300 ${isDragging ? 'opacity-70' : 'opacity-20'}`}>
            {[
              { Icon: FileText, color: 'text-blue-500', x: '15%', delay: 0 },
              { Icon: Image, color: 'text-emerald-500', x: '35%', delay: 0.8 },
              { Icon: FileCode, color: 'text-amber-500', x: '55%', delay: 1.6 },
              { Icon: FileSpreadsheet, color: 'text-purple-500', x: '75%', delay: 2.4 },
              { Icon: FileArchive, color: 'text-rose-500', x: '88%', delay: 3.2 },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ y: -60, opacity: 0, rotate: -10 }}
                animate={{ y: 320, opacity: [0, 0.8, 0.8, 0], rotate: 10 }}
                transition={{ duration: 4.5, repeat: Infinity, delay: item.delay, ease: 'easeInOut' }}
                style={{ left: item.x }}
                className={`absolute p-2.5 rounded-2xl bg-white dark:bg-slate-800 shadow-xl ${item.color}`}
              >
                <item.Icon className="w-6 h-6" />
              </motion.div>
            ))}
          </div>

          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-300 shadow-md">
            Zona de entrega instantánea
          </div>

          <div className="flex flex-col items-center justify-center space-y-4 relative z-10">
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-xl shadow-blue-500/25 transition-transform duration-300 group-hover:scale-110 ${isDragging ? 'scale-110 animate-bounce' : ''}`}>
              <Upload className="w-9 h-9 text-white" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-300 transition">
                {selectedFiles.length > 0 ? `${selectedFiles.length} archivos seleccionados` : 'Arrastra y suelta archivos aquí'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedFiles.length > 0
                  ? selectedFiles.map(f => f.name).join(', ')
                  : 'Haz clic para examinar o suelta fotos, vídeos, documentos y carpetas'}
              </p>
            </div>

            {selectedFiles.length === 0 && (
              <div className="flex items-center gap-2 pt-2">
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5 shadow-sm">
                  <FolderOpen className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                  Examinar archivos
                </span>
              </div>
            )}
          </div>
        </div>

        {fileMessage && (
          <div
            className={`mt-3 px-4 py-2 rounded-xl text-xs border ${
              fileMessage.type === 'error'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            {fileMessage.text}
          </div>
        )}

        {/* Selected Files Actions */}
        {selectedFiles.length > 0 && (
          <div className="mt-4 p-4 bg-white dark:bg-slate-900/90 border border-blue-500/30 rounded-2xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Listos para enviar {selectedFiles.length} {selectedFiles.length === 1 ? 'archivo' : 'archivos'}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    {' '}· {formatBytes(selectedFiles.reduce((a, f) => a + f.size, 0))}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs sm:max-w-md">
                  {selectedFiles.map(f => f.name).join(', ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap justify-end">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFiles([]);
                  setFileMessage(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
              >
                Cancelar
              </button>
              {peers.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onBroadcastSend(selectedFiles);
                    setSelectedFiles([]);
                    setFileMessage(null);
                  }}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-xs font-semibold text-white flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25 transition"
                >
                  <Globe className="w-4 h-4" />
                  <span>Enviar a todos ({peers.length})</span>
                </button>
              )}
              {peers.length > 0 ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPeerToSend(peers[0].socketId, selectedFiles);
                    setSelectedFiles([]);
                    setFileMessage(null);
                  }}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-xs font-semibold text-white flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition"
                >
                  <Send className="w-4 h-4" />
                  <span>{peers.length === 1 ? `Enviar a ${peers[0].name}` : `Enviar a ${peers[0].name}`}</span>
                </button>
              ) : (
                <div className="text-xs text-amber-600 dark:text-amber-400 px-3 py-1.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
                  Esperando dispositivos en la sala...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Connected Devices Grid / Radar */}
      <div className="w-full max-w-3xl z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Dispositivos en la sala</h3>
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 px-3 py-1 rounded-full border border-slate-200 dark:border-white/10 shadow-sm">
            {peers.length} {peers.length === 1 ? 'dispositivo en línea' : 'dispositivos en línea'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {/* Local Device Card */}
          <div className="bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 rounded-2xl p-5 relative overflow-hidden flex flex-col items-center text-center shadow-lg group">
            <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">
              Tú
            </div>

            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${localDevice.avatarColor} flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-3 border border-white/20`}>
              {getDeviceIcon(localDevice.deviceType)}
            </div>

            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">{localDevice.name}</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">Tu dispositivo</p>
          </div>

          {/* Peer Device Cards */}
          {peers.map((peer) => (
            <div
              key={peer.socketId}
              className="bg-white dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-blue-500/40 rounded-2xl p-5 relative overflow-hidden flex flex-col items-center text-center shadow-xl transition-all duration-300 group"
            >
              <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />

              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${peer.avatarColor} flex items-center justify-center shadow-lg shadow-blue-500/20 mb-3 border border-white/20 group-hover:scale-105 transition-transform`}>
                {getDeviceIcon(peer.deviceType)}
              </div>

              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">{peer.name}</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize mb-4">En línea</p>

              <button
                onClick={() => {
                  if (selectedFiles.length > 0) {
                    onSelectPeerToSend(peer.socketId, selectedFiles);
                    setSelectedFiles([]);
                  } else {
                    fileInputRef.current?.click();
                  }
                }}
                className="w-full py-2 px-3 rounded-xl bg-blue-600/10 hover:bg-blue-600 text-blue-600 dark:text-blue-300 hover:text-white border border-blue-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{selectedFiles.length > 0 ? 'Enviar archivos' : 'Seleccionar archivos'}</span>
              </button>
            </div>
          ))}

          {/* Empty state if no peers */}
          {peers.length === 0 && (
            <div className="col-span-1 sm:col-span-2 bg-white/50 dark:bg-slate-900/40 border border-slate-200 dark:border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400 mb-2">
                <Plus className="w-6 h-6" />
              </div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-1">Ningún otro dispositivo en esta sala</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs">
                Abre Drop Zone en otro dispositivo o escanea el código QR para conectar.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
