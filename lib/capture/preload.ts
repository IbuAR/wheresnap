import type { CaptureApi } from './api';

/** Runs in the page. Ends the pre-scroll early. */
export function stopLoading() {
  (globalThis as { wheresnapStop?: boolean }).wheresnapStop = true;
}

/** Waits for the pre-scroll, which takes seconds, and stops it as soon as the capture is cancelled. */
export async function preload(api: CaptureApi, tabId: number, capMs: number, isCancelled?: () => boolean) {
  let done = false;
  const loading = api.run(tabId, loadLazyContent, [capMs]).finally(() => (done = true));
  while (!done) {
    if (isCancelled?.()) {
      await api.run(tabId, stopLoading, []);
      break;
    }
    await Promise.race([loading, api.wait(100)]);
  }
  await loading;
}

/**
 * Runs in the page, so it must be self-contained. Scrolls through the page once so lazy images
 * start loading, then waits for them, giving up after capMs.
 */
export async function loadLazyContent(capMs: number) {
  // Shared with stopLoading: both run in the extension's own world on the page.
  const flags = globalThis as { wheresnapStop?: boolean };
  flags.wheresnapStop = false;
  const deadline = Date.now() + capMs;
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const eager = () => {
    for (const image of document.querySelectorAll('img[loading="lazy"]')) image.setAttribute('loading', 'eager');
  };
  const root = document.scrollingElement ?? document.documentElement;
  eager();
  // Half the time at most goes on scrolling, so a page that grows for ever still ends.
  for (let y = root.clientHeight; y < root.scrollHeight && !flags.wheresnapStop && Date.now() < deadline - capMs / 2; y += root.clientHeight) {
    scrollTo({ top: y, behavior: 'instant' });
    await pause(120);
  }
  eager();
  while (!flags.wheresnapStop && Date.now() < deadline && [...document.images].some((image) => image.getAttribute('src') && !image.complete)) await pause(100);
  scrollTo({ top: 0, behavior: 'instant' });
}
