import React, { useState } from 'react';
import { X, QrCode, Hash, RefreshCw, Copy, Check, ArrowRight } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface RoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  onJoinRoom: (newRoomId: string) => void;
}

export const RoomModal: React.FC<RoomModalProps> = ({
  isOpen,
  onClose,
  roomId,
  onJoinRoom,
}) => {
  const [customRoom, setCustomRoom] = useState(roomId);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerateRandom = () => {
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
    setCustomRoom(randomCode);
    onJoinRoom(randomCode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customRoom.trim()) {
      onJoinRoom(customRoom.trim().toUpperCase());
      onClose();
    }
  };

  const copyLink = () => {
    const url = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentUrl = `${window.location.origin}/?room=${roomId}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Sala y Emparejamiento QR</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Conecta dispositivos al instante</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-6 flex flex-col items-center justify-center">
          {/* QR Code display */}
          <div className="p-4 bg-white rounded-2xl shadow-xl mb-4 border-4 border-slate-100 dark:border-slate-800">
            <QRCodeSVG value={currentUrl} size={160} level="H" includeMargin={false} />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-6">
            Escanea con la cámara para unirte a la sala <span className="font-mono text-slate-900 dark:text-white font-bold">{roomId}</span>
          </p>

          <div className="w-full space-y-4">
            {/* Shareable Link Copy */}
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 rounded-xl p-2">
              <input
                type="text"
                readOnly
                value={currentUrl}
                className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-300 font-mono px-2 focus:outline-none"
              />
              <button
                onClick={copyLink}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition shrink-0 shadow"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>

            {/* Custom Room Input */}
            <form onSubmit={handleSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={customRoom}
                  onChange={(e) => setCustomRoom(e.target.value)}
                  placeholder="Código de 6 dígitos"
                  className="w-full bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono uppercase tracking-wider focus:outline-none focus:border-blue-500 transition"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-blue-500/20"
              >
                <span>Unirse</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={handleGenerateRandom}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Generar sala aleatoria</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
