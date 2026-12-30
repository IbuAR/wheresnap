import type { CaptureMode, Shot } from '../types';
import type { CaptureApi, Tab } from './api';
import { captureDocument } from './document-rect';
import { captureFullPage, type Options } from './scroll-stitch';
import { captureViewport } from './visible';

/** The one capture interface. Only this folder and the build config know which browser is running. */
export async function capture(api: CaptureApi, tab: Tab, mode: CaptureMode, options?: Options): Promise<Shot | null> {
  if (mode === 'visible') return captureViewport(api, tab);
  if (mode === 'full') return api.fullPage === 'rect' ? captureDocument(api, tab, options) : captureFullPage(api, tab, options);
  return null;
}
