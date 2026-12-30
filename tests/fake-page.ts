import type { CaptureApi } from '../lib/capture/api';

/** A fake browser showing a page of the given size. Page functions are answered by name. */
export function fakePage(size: { width: number; height: number; viewportHeight: number; dpr?: number }) {
  let scrollY = 0;
  let clock = 0;
  const log: string[] = [];
  const captures: { at: number; y: number }[] = [];
  const answers: Record<string, (...args: unknown[]) => unknown> = {
    measurePage: () => ({ width: size.width, height: size.height, viewportHeight: size.viewportHeight, dpr: size.dpr ?? 1 }),
    hideRepeats: () => true,
    layOutWholePage: () => true,
    scrollPage: (y) => (scrollY = Math.max(0, Math.min(y as number, size.height - size.viewportHeight))),
  };
  const api: CaptureApi = {
    fullPage: 'stitch',
    async captureVisible() {
      captures.push({ at: clock, y: scrollY });
      return new Blob([String(scrollY)]);
    },
    async captureRect() {
      log.push('captureRect');
      return new Blob(['rect']);
    },
    async run(_tab, func, args) {
      log.push(func.name);
      return answers[func.name]?.(...args) as never;
    },
    async isShowing() {
      return true;
    },
    async wait(ms) {
      clock += ms;
    },
  };
  return { api, log, captures, answers };
}

export const TAB = { id: 1, windowId: 1, title: 't', url: 'https://example.com/' };
