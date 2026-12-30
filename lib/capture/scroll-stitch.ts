import type { Part, Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { PageChanged } from './errors';
import { measurePage, scrollPage } from './page';
import { maxPageHeight } from './limits';
import { preload } from './preload';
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

/** A page that has navigated or closed can't be restored, and needn't be; the capture's own error stands. */
export const restore = (api: CaptureApi, tab: Tab) => api.run(tab.id, restorePage, []).catch((error) => console.warn('Page not restored', error));

export async function captureFullPage(api: CaptureApi, tab: Tab, options: Options = {}): Promise<Shot> {
  await api.run(tab.id, preparePage, []);
  try {
    return await stitch(api, tab, options);
  } finally {
    await restore(api, tab);
  }
}

async function stitch(api: CaptureApi, tab: Tab, { isCancelled, onPart }: Options): Promise<Shot> {
  // A first count, so there is progress to show, and to cancel, during the pre-scroll.
  const partsIn = (page: { height: number; viewportHeight: number; dpr: number }) =>
    Math.max(1, Math.ceil(Math.min(Math.max(page.height, page.viewportHeight), maxPageHeight(page.dpr)) / page.viewportHeight));
  const before = partsIn(await api.run(tab.id, measurePage, []));
  onPart?.(0, before);
  await preload(api, tab.id, LOAD_CAP, isCancelled);
  if (isCancelled?.()) throw new Cancelled();
  // Measured afterwards: the page may have grown.
  const size = await api.run(tab.id, measurePage, []);
  const limit = maxPageHeight(size.dpr);
  const height = Math.min(Math.max(size.height, size.viewportHeight), limit);
  const count = partsIn(size);
  const parts: Part[] = [];
  // A capture of another tab or page must never end up in this image.
  const check = async () => {
    if (isCancelled?.()) throw new Cancelled();
    if (!(await api.isShowing(tab))) throw new PageChanged();
  };
  if (count !== before) onPart?.(0, count);
  for (let i = 0; i < count; i++) {
    if (i) await api.wait(BETWEEN_CAPTURES);
    await check();
    const y = await api.run(tab.id, scrollPage, [i * size.viewportHeight]);
    if (!(await api.run(tab.id, hideRepeats, [i === 0, i === count - 1]))) throw new PageChanged();
    await api.run(tab.id, nextPaint, []);
    const blob = await api.captureVisible(tab.windowId);
    await check();
    parts.push({ blob, x: 0, y });
    onPart?.(i + 1, count);
  }
  return { parts, width: size.width, height, dpr: size.dpr, cut: size.height > limit };
}
