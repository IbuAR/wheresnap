import { browser } from 'wxt/browser';

export type Settings = {
  version: 1;
  bar: boolean;
  position: 'top' | 'bottom';
  barColour: 'light' | 'dark';
  time: 'local' | 'utc';
  hideQuery: boolean;
  fileType: 'png' | 'jpeg' | 'pdf';
  pdfPages: 'long' | 'a4';
  fileName: string;
  history: boolean;
};

export const DEFAULTS: Settings = {
  version: 1,
  bar: true,
  position: 'top',
  barColour: 'light',
  time: 'local',
  hideQuery: false,
  fileType: 'png',
  pdfPages: 'long',
  fileName: '{domain}_{date}_{time}',
  history: false,
};

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULTS, ...((await browser.storage.local.get('settings')).settings as Partial<Settings> | undefined) };
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await browser.storage.local.set({ settings: next });
  return next;
}
