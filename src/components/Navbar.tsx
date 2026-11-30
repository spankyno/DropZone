import React, { useState } from 'react';
import { Share2, Wifi, QrCode, Settings, Copy, Check, Users, Sun, Moon } from 'lucide-react';
import { DeviceInfo, SignalingStatus } from '../types';

interface NavbarProps {
  localDevice: DeviceInfo;
  roomId: string;
  peerCount: number;
  theme: 'dark' | 'light';
  signalingStatus: SignalingStatus;
  onToggleTheme: () => void;
  onOpenRoomModal: () => void;
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  localDevice,
  roomId,
  peerCount,
  theme,
  signalingStatus,
  onToggleTheme,
  onOpenRoomModal,
  onOpenSettings,
}) => {
  const [copied, setCopied] = useState(false);

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-white/70 dark:bg-[#090a0f]/80 border-b border-slate-200 dark:border-white/10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 shadow-lg shadow-blue-500/20 border border-white/20">
            <Share2 className="w-5 h-5 text-white animate-pulse" />
            <div
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-[#090a0f] ${
                signalingStatus === 'connected'
                  ? 'bg-emerald-500'
                  : signalingStatus === 'connecting'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-rose-500'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600 dark:from-white dark:via-slate-200 dark:to-slate-400 bg-clip-text text-transparent">
                Drop Zone
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                P2P Seguro
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">Transferencia directa ultrarrápida</p>
          </div>
        </div>

        {/* Center: Room Code & Signaling status */}
        <div className="hidden md:flex items-center gap-2 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 rounded-full px-4 py-1.5 backdrop-blur-md shadow-inner">
          {/* Signaling / cold-start indicator */}
          <div
            className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full border ${
              signalingStatus === 'connected'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : signalingStatus === 'connecting'
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
            }`}
            title={
              signalingStatus === 'connected'
                ? 'Señalización activa'
                : signalingStatus === 'connecting'
                  ? 'Conectando al servidor (puede ser cold start de Render, ~30–60 s)'
                  : 'Sin conexión al servidor de señalización'
            }
          >
            <span
              className={`w-2 h-2 rounded-full ${
                signalingStatus === 'connected'
                  ? 'bg-emerald-500'
                  : signalingStatus === 'connecting'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-rose-500'
              }`}
            />
            <Wifi
              className={`w-3.5 h-3.5 ${
                signalingStatus === 'connected'
                  ? 'text-emerald-500'
                  : signalingStatus === 'connecting'
                    ? 'text-amber-500'
                    : 'text-rose-500'
              }`}
            />
            <span className="hidden lg:inline">
              {signalingStatus === 'connected'
                ? 'Activo'
                : signalingStatus === 'connecting'
                  ? 'Conectando…'
                  : 'Desconectado'}
            </span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">Sala:</span>
          <button
            onClick={copyRoomCode}
            className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 hover:text-black dark:hover:text-white transition group"
            title="Haz clic para copiar el código de sala"
          >
            <span className="bg-white dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/5 group-hover:border-blue-500/40 transition shadow-sm">
              {roomId}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200" />
            )}
          </button>
          <div className="h-4 w-[1px] bg-slate-200 dark:bg-white/10 mx-1" />
          <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>{peerCount} en línea</span>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 transition"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <button
            onClick={onOpenRoomModal}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600/10 to-purple-600/10 hover:from-blue-600/20 hover:to-purple-600/20 border border-blue-500/30 text-xs font-semibold text-blue-600 dark:text-blue-300 transition shadow-sm"
          >
            <QrCode className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            <span className="hidden sm:inline">Sala / QR</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white transition shadow-sm"
          >
            <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${localDevice.avatarColor}`} />
            <span className="max-w-[100px] truncate">{localDevice.name}</span>
            <Settings className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
