import { browser } from 'wxt/browser';

export type Tab = { id: number; windowId: number; title: string; url: string };
export type PageRect = { x: number; y: number; width: number; height: number };

/** Everything the capture strategies need from the browser. Tests pass a fake. */
export type CaptureApi = {
  /** How this browser captures a whole page. */
  fullPage: 'stitch' | 'rect';
  /** PNG of the visible part of the window's active tab. */
  captureVisible(windowId: number): Promise<Blob>;
  /** PNG of a page-relative rectangle, in CSS pixels. Firefox only. */
  captureRect(windowId: number, rect: PageRect, scale: number): Promise<Blob>;
  /** Runs a self-contained function in the page and returns its result. */
  run<A extends unknown[], R>(tabId: number, func: (...args: A) => R, args: A): Promise<Awaited<R>>;
  /** Whether the tab is still the one showing, at the same address. */
  isShowing(tab: Tab): Promise<boolean>;
  wait(ms: number): Promise<void>;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Chrome allows two captures a second. A third waits its turn instead of failing. */
export async function patiently<T>(take: () => Promise<T>, pause: (ms: number) => Promise<void> = wait): Promise<T> {
  for (let tries = 0; ; tries++) {
    try {
      return await take();
    } catch (error) {
      if (tries === 3 || !String(error).includes('MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND')) throw error;
      await pause(550);
    }
  }
}

const blobOf = async (dataUrl: string) => (await fetch(dataUrl)).blob();

export const browserApi: CaptureApi = {
  fullPage: import.meta.env.FIREFOX ? 'rect' : 'stitch',
  async captureVisible(windowId) {
    return blobOf(await patiently(() => browser.tabs.captureVisibleTab(windowId, { format: 'png' })));
  },
  async captureRect(windowId, rect, scale) {
    return blobOf(await browser.tabs.captureVisibleTab(windowId, { format: 'png', rect, scale } as object));
  },
  async run(tabId, func, args) {
    const [injected] = await browser.scripting.executeScript({ target: { tabId }, func: func as (...a: unknown[]) => unknown, args });
    return injected!.result as never;
  },
  async isShowing(tab) {
    const now = await browser.tabs.get(tab.id);
    return now.active && now.windowId === tab.windowId && now.url === tab.url;
  },
  wait,
};
