import { TransferFileMetadata } from '../types';

const STORAGE_KEY = 'dropzone_transfer_history';
const MAX_ENTRIES = 30;

export interface HistoryEntry {
  id: string;
  transferId: string;
  direction: 'send' | 'receive';
  peerName: string;
  files: Pick<TransferFileMetadata, 'name' | 'size' | 'type'>[];
  totalBytes: number;
  status: 'completed' | 'cancelled' | 'rejected';
  createdAt: number;
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

export function pushHistory(entry: Omit<HistoryEntry, 'id'>): HistoryEntry[] {
  const full: HistoryEntry = {
    ...entry,
    id: `${entry.transferId}-${entry.createdAt}`,
  };
  const next = [full, ...loadHistory().filter((e) => e.transferId !== entry.transferId)].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // quota exceeded — drop oldest
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 10)));
    } catch {
      /* ignore */
    }
  }
  return next;
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}
