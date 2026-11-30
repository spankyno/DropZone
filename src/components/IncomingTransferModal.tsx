import React from 'react';
import { ArrowDownToLine, X, Check, FileText, Shield } from 'lucide-react';
import { TransferFileMetadata } from '../types';
import { formatBytes } from '../utils/deviceUtils';

interface IncomingTransferModalProps {
  isOpen: boolean;
  senderName: string;
  files: TransferFileMetadata[];
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingTransferModal: React.FC<IncomingTransferModalProps> = ({
  isOpen,
  senderName,
  files,
  onAccept,
  onReject,
}) => {
  if (!isOpen) return null;

  const totalSize = files.reduce((acc, f) => acc + f.size, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 animate-bounce">
              <ArrowDownToLine className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Transferencia Entrante</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">De <span className="text-slate-900 dark:text-white font-semibold">{senderName}</span></p>
            </div>
          </div>
          <button
            onClick={onReject}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-950/60 px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/5">
            <span>{files.length} {files.length === 1 ? 'archivo' : 'archivos'}</span>
            <span className="font-mono text-slate-900 dark:text-white font-medium">{formatBytes(totalSize)}</span>
          </div>

          {/* Files list preview */}
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {files.map((file) => (
              <div key={file.id} className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-white/5 rounded-xl p-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{file.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{formatBytes(file.size)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            <Shield className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Conexión P2P cifrada de extremo a extremo</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={onReject}
              className="py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition"
            >
              Rechazar
            </button>
            <button
              onClick={onAccept}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-semibold flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/25"
            >
              <Check className="w-4 h-4" />
              <span>Aceptar y guardar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
