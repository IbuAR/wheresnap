import type { Shot } from '../types';
import type { CaptureApi, Tab } from './api';

/** Runs in the page. */
export function viewportSize() {
  return { width: innerWidth, height: innerHeight, dpr: devicePixelRatio };
}

/** Runs in the page. Resolves once it has painted, or after half a second if it isn't painting. */
export function nextPaint() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 500);
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export async function captureViewport(api: CaptureApi, tab: Tab): Promise<Shot> {
  const size = await api.run(tab.id, viewportSize, []);
  await api.run(tab.id, nextPaint, []);
  const blob = await api.captureVisible(tab.windowId);
  return { parts: [{ blob, x: 0, y: 0 }], ...size, cut: false };
}
