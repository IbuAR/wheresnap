import type { Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { PageChanged } from './errors';
import { maxPageHeight } from './limits';
import { measurePage } from './page';
import { layOutWholePage, preparePage, restorePage } from './page-state';
import { loadLazyContent } from './preload';
import { Cancelled, LOAD_CAP, type Options } from './scroll-stitch';
import { nextPaint } from './visible';

/** Firefox can capture a page-relative rectangle, so the whole page comes in one image. */
export async function captureDocument(api: CaptureApi, tab: Tab, { isCancelled, onPart }: Options = {}): Promise<Shot> {
  const check = async () => {
    if (isCancelled?.()) throw new Cancelled();
    if (!(await api.isShowing(tab))) throw new PageChanged();
  };
  await api.run(tab.id, preparePage, []);
  try {
    onPart?.(0, 2);
    await api.run(tab.id, loadLazyContent, [LOAD_CAP]);
    const size = await api.run(tab.id, measurePage, []);
    const limit = maxPageHeight(size.dpr);
    const height = Math.min(Math.max(size.height, size.viewportHeight), limit);
    if (!(await api.run(tab.id, layOutWholePage, [height]))) throw new PageChanged();
    await api.run(tab.id, nextPaint, []);
    await check();
    onPart?.(1, 2);
    const blob = await api.captureRect(tab.windowId, { x: 0, y: 0, width: size.width, height }, size.dpr);
    await check();
    return { parts: [{ blob, x: 0, y: 0 }], width: size.width, height, dpr: size.dpr, cut: size.height > limit };
  } finally {
    await api.run(tab.id, restorePage, []);
  }
}
