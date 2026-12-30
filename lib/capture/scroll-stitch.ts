import type { Part, Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { measurePage, scrollPage } from './page';
import { loadLazyContent } from './preload';
import { nextPaint } from './visible';
import { hideRepeats, preparePage, restorePage } from './page-state';

/** Chrome allows two captures a second. */
const BETWEEN_CAPTURES = 550;
export const LOAD_CAP = 8000;

export type Options = { isCancelled?: () => boolean; onPart?: (done: number, total: number) => void };

export class Cancelled extends Error {
  constructor() {
    super('cancelled');
  }
}

export async function captureFullPage(api: CaptureApi, tab: Tab, options: Options = {}): Promise<Shot> {
  await api.run(tab.id, preparePage, []);
  try {
    return await stitch(api, tab, options);
  } finally {
    await api.run(tab.id, restorePage, []);
  }
}

async function stitch(api: CaptureApi, tab: Tab, { isCancelled }: Options): Promise<Shot> {
  await api.run(tab.id, loadLazyContent, [LOAD_CAP]);
  // Measured afterwards: the page may have grown.
  const size = await api.run(tab.id, measurePage, []);
  const count = Math.max(1, Math.ceil(size.height / size.viewportHeight));
  const parts: Part[] = [];
  for (let i = 0; i < count; i++) {
    if (i) await api.wait(BETWEEN_CAPTURES);
    if (isCancelled?.()) throw new Cancelled();
    const y = await api.run(tab.id, scrollPage, [i * size.viewportHeight]);
    await api.run(tab.id, hideRepeats, [i === 0, i === count - 1]);
    await api.run(tab.id, nextPaint, []);
    parts.push({ blob: await api.captureVisible(tab.windowId), x: 0, y });
  }
  return { parts, width: size.width, height: Math.max(size.height, size.viewportHeight), dpr: size.dpr, cut: false };
}
