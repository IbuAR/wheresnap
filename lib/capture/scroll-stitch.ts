import type { Part, Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { measurePage, scrollPage } from './page';

/** Chrome allows two captures a second. */
const BETWEEN_CAPTURES = 550;

export async function captureFullPage(api: CaptureApi, tab: Tab): Promise<Shot> {
  const size = await api.run(tab.id, measurePage, []);
  const count = Math.max(1, Math.ceil(size.height / size.viewportHeight));
  const parts: Part[] = [];
  for (let i = 0; i < count; i++) {
    if (i) await api.wait(BETWEEN_CAPTURES);
    const y = await api.run(tab.id, scrollPage, [i * size.viewportHeight]);
    parts.push({ blob: await api.captureVisible(tab.windowId), x: 0, y });
  }
  return { parts, width: size.width, height: Math.max(size.height, size.viewportHeight), dpr: size.dpr, cut: false };
}
