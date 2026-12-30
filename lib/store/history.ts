import type { PdfAddress } from '../export/pdf';
import type { Settings } from '../settings';
import type { CaptureMode } from '../types';
import { request } from './db';

/** A finished screenshot. The image is the final, flattened one; nothing it covered is kept. */
export type HistoryItem = {
  /** The capture's id, so exporting it again replaces the entry. */
  id: string;
  time: number;
  title: string;
  url: string;
  mode: CaptureMode;
  type: Settings['fileType'];
  image: Blob;
  thumb: Blob;
  /** Size of the image in CSS pixels, and image pixels per CSS pixel. */
  width: number;
  height: number;
  dpr: number;
  address?: PdfAddress;
  /** Where the bar is in the image; null if it has none. Items saved by earlier builds don't say. */
  bar?: { x: number; y: number; width: number; height: number } | null;
  /** Bytes taken, set when saved. */
  size?: number;
};

export const HISTORY_CAP = 500 * 1024 * 1024;

/** Saves, then removes the oldest others until everything fits. One too large to ever fit isn't kept. */
export async function saveToHistory(item: HistoryItem, cap = HISTORY_CAP) {
  const size = item.image.size + item.thumb.size;
  if (size > cap) return;
  await request('history', 'readwrite', (s) => s.put({ ...item, size }));
  const others = (await historyItems()).filter((i) => i.id !== item.id);
  let total = others.reduce((sum, i) => sum + (i.size ?? 0), size);
  for (const old of others.reverse()) {
    if (total <= cap) break;
    await deleteFromHistory(old.id);
    total -= old.size ?? 0;
  }
}

export async function historyItems(): Promise<HistoryItem[]> {
  const all = await request<HistoryItem[]>('history', 'readonly', (s) => s.getAll());
  return all.sort((a, b) => b.time - a.time);
}

export const historyItem = (id: string) => request<HistoryItem | undefined>('history', 'readonly', (s) => s.get(id));
export const deleteFromHistory = (id: string) => request('history', 'readwrite', (s) => s.delete(id));
export const clearHistory = () => request('history', 'readwrite', (s) => s.clear());
