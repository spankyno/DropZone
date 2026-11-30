import React, { useState, useEffect } from 'react';
import { X, Settings, ShieldCheck, Cpu, Check, History, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { DeviceInfo } from '../types';
import { generateRandomDeviceName, formatBytes } from '../utils/deviceUtils';
import { loadHistory, clearHistory, HistoryEntry } from '../utils/transferHistory';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  localDevice: DeviceInfo;
  onUpdateDevice: (updated: Partial<DeviceInfo>) => void;
}

const COLORS = [
  { name: 'Azul eléctrico', class: 'from-blue-500 to-indigo-600' },
  { name: 'Púrpura neón', class: 'from-purple-500 to-pink-600' },
  { name: 'Menta esmeralda', class: 'from-emerald-500 to-teal-600' },
  { name: 'Ámbar solar', class: 'from-amber-500 to-orange-600' },
  { name: 'Rosa carmesí', class: 'from-rose-500 to-red-600' },
  { name: 'Cian chispa', class: 'from-cyan-500 to-blue-600' },
  { name: 'Nebulosa violeta', class: 'from-violet-500 to-purple-600' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  localDevice,
  onUpdateDevice,
}) => {
  const [name, setName] = useState(localDevice.name);
  const [selectedColor, setSelectedColor] = useState(localDevice.avatarColor);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    if (isOpen) {
      setName(localDevice.name);
      setSelectedColor(localDevice.avatarColor);
      setHistory(loadHistory());
    }
  }, [isOpen, localDevice.name, localDevice.avatarColor]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onUpdateDevice({ name: name.trim(), avatarColor: selectedColor });
      localStorage.setItem('dropzone_device_name', name.trim());
      localStorage.setItem('dropzone_device_color', selectedColor);
      onClose();
    }
  };

  const handleRandomize = () => {
    const newName = generateRandomDeviceName();
    setName(newName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Configuración del Dispositivo</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Personaliza cómo te ven los demás</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="py-6 space-y-6">
          {/* Device Avatar Preview */}
          <div className="flex flex-col items-center justify-center">
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-tr ${selectedColor} flex items-center justify-center shadow-lg shadow-indigo-500/20 border-2 border-white/20 mb-3`}>
              <Cpu className="w-10 h-10 text-white animate-pulse" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">{name || 'Dispositivo'}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Cifrado P2P extremo a extremo</span>
            </span>
          </div>

          {/* Name input */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Nombre del dispositivo</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                className="w-full bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
              <button
                type="button"
                onClick={handleRandomize}
                className="px-4 py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl text-xs font-semibold transition shrink-0"
              >
                Aleatorio
              </button>
            </div>
          </div>

          {/* Color theme selection */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Gradiente de acento del avatar</label>
            <div className="grid grid-cols-4 gap-2.5">
              {COLORS.map((col) => (
                <button
                  key={col.class}
                  type="button"
                  onClick={() => setSelectedColor(col.class)}
                  className={`h-10 rounded-xl bg-gradient-to-tr ${col.class} flex items-center justify-center border-2 transition ${
                    selectedColor === col.class ? 'border-slate-900 dark:border-white scale-105 shadow-lg' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  title={col.name}
                >
                  {selectedColor === col.class && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white rounded-xl text-sm font-semibold transition shadow-lg shadow-indigo-500/25"
            >
              Guardar cambios
            </button>
          </div>
        </form>

        {/* Local transfer history (metadata only, never file content) */}
        <div className="pt-4 mt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Historial reciente</h4>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearHistory();
                  setHistory([]);
                }}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-500 transition"
              >
                <Trash2 className="w-3 h-3" />
                Borrar
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Aún no hay transferencias completadas en este dispositivo.</p>
          ) : (
            <ul className="space-y-2 max-h-40 overflow-y-auto">
              {history.slice(0, 10).map((h) => (
                <li
                  key={h.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 text-[11px]"
                >
                  {h.direction === 'send' ? (
                    <ArrowUpRight className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  ) : (
                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-slate-800 dark:text-slate-200 font-medium">
                      {h.direction === 'send' ? 'A' : 'De'} {h.peerName}
                    </p>
                    <p className="truncate text-slate-500">
                      {h.files.length} archivo{h.files.length === 1 ? '' : 's'} · {formatBytes(h.totalBytes)}
                    </p>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {new Date(h.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
