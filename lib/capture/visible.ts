import type { Shot } from '../types';
import type { CaptureApi, Tab } from './api';

/** Runs in the page. */
export function viewportSize() {
  return { width: innerWidth, height: innerHeight, dpr: devicePixelRatio };
}

export async function captureViewport(api: CaptureApi, tab: Tab): Promise<Shot> {
  const size = await api.run(tab.id, viewportSize, []);
  const blob = await api.captureVisible(tab.windowId);
  return { parts: [{ blob, x: 0, y: 0 }], ...size, cut: false };
}
