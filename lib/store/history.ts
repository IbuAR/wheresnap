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
  /** Bytes taken, set when saved. */
  size?: number;
};

export const saveToHistory = (item: HistoryItem) => request('history', 'readwrite', (s) => s.put({ ...item, size: item.image.size + item.thumb.size }));

export async function historyItems(): Promise<HistoryItem[]> {
  const all = await request<HistoryItem[]>('history', 'readonly', (s) => s.getAll());
  return all.sort((a, b) => b.time - a.time);
}

export const historyItem = (id: string) => request<HistoryItem | undefined>('history', 'readonly', (s) => s.get(id));
export const deleteFromHistory = (id: string) => request('history', 'readwrite', (s) => s.delete(id));
export const clearHistory = () => request('history', 'readwrite', (s) => s.clear());
