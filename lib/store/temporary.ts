import type { CaptureRecord } from '../types';
import { request } from './db';

export const putCapture = (record: CaptureRecord) => request('temporary', 'readwrite', (s) => s.put(record));
export const getCapture = (id: string) => request<CaptureRecord | undefined>('temporary', 'readonly', (s) => s.get(id));
export const allCaptures = () => request<CaptureRecord[]>('temporary', 'readonly', (s) => s.getAll());
export const deleteCapture = (id: string) => request('temporary', 'readwrite', (s) => s.delete(id));

export async function forgetTab(tabId: number) {
  for (const record of await allCaptures()) if (record.tabId === tabId) await deleteCapture(record.id);
}

/** Anything still here when the browser starts was left behind by the last session. */
export async function purgeCaptures() {
  for (const record of await allCaptures()) await deleteCapture(record.id);
}
