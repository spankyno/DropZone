import React from 'react';
import { Download, X, CheckCircle2, Clock, Zap, FileText, ArrowUpRight, ArrowDownLeft, RefreshCw, AlertTriangle } from 'lucide-react';
import { ActiveTransfer } from '../types';
import { formatBytes } from '../utils/deviceUtils';

interface ActiveTransfersPanelProps {
  transfers: ActiveTransfer[];
  onCancel: (transferId: string, peerSocketId: string) => void;
  onDownload: (fileUrl: string, fileName: string) => void;
  onRetry?: (transferId: string) => void;
  onDismiss?: (transferId: string) => void;
}

export const ActiveTransfersPanel: React.FC<ActiveTransfersPanelProps> = ({
  transfers,
  onCancel,
  onDownload,
  onRetry,
  onDismiss,
}) => {
  if (transfers.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 w-full max-w-sm space-y-3 pointer-events-auto">
      {transfers.map((tx) => {
        const isCompleted = tx.status === 'completed';
        const isFailed = tx.status === 'cancelled' || tx.status === 'rejected';
        const isReceiving = tx.direction === 'receive';
        const canRetry = isFailed && tx.direction === 'send' && Boolean(tx.fileObjects?.length) && onRetry;

        return (
          <div
            key={tx.id}
            className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 rounded-2xl p-4 shadow-2xl shadow-black/20 dark:shadow-black/60 overflow-hidden animate-slideUp relative"
          >
            {/* Top row */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${isReceiving ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'}`}>
                  {isReceiving ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{isReceiving ? 'Recibiendo de' : 'Enviando a'}</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{tx.peerName}</span>
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {tx.files.length} {tx.files.length === 1 ? 'archivo' : 'archivos'} • {formatBytes(tx.totalBytes)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onCancel(tx.transferId, tx.peerSocketId)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* File items list */}
            <div className="space-y-1.5 mb-3 max-h-24 overflow-y-auto">
              {tx.files.map((file) => (
                <div key={file.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate text-slate-700 dark:text-slate-200">{file.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono shrink-0 ml-2">{formatBytes(file.size)}</span>
                </div>
              ))}
            </div>

            {/* Progress / failed / completed */}
            {isFailed ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Transferencia interrumpida (peer offline o canal cerrado)</span>
                </div>
                <div className="flex gap-2">
                  {canRetry && (
                    <button
                      type="button"
                      onClick={() => onRetry?.(tx.transferId)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reintentar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismiss?.(tx.transferId) ?? onCancel(tx.transferId, tx.peerSocketId)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
                  >
                    Descartar
                  </button>
                </div>
              </div>
            ) : !isCompleted ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="text-blue-600 dark:text-blue-400 font-bold">{tx.progress}%</span>
                    <span className="text-slate-400">|</span>
                    <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Zap className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                      {(tx.speed / (1024 * 1024)).toFixed(1)} MB/s
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{Math.ceil(tx.timeLeft)}s restantes</span>
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-white/5 relative">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-full transition-all duration-300 relative overflow-hidden"
                    style={{ width: `${tx.progress}%` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>¡Transferencia completada!</span>
                </div>
                {isReceiving && (
                  <button
                    type="button"
                    onClick={() => {
                      if (tx.files[0] && tx.fileUrl) {
                        onDownload(tx.fileUrl!, tx.files[0].name);
                      }
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
