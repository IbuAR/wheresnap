import type { CaptureMode, Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { captureFullPage } from './scroll-stitch';
import { captureViewport } from './visible';

/** The one capture interface. Only this folder and the build config know which browser is running. */
export async function capture(api: CaptureApi, tab: Tab, mode: CaptureMode): Promise<Shot | null> {
  if (mode === 'visible') return captureViewport(api, tab);
  if (mode === 'full') return captureFullPage(api, tab);
  return null;
}
