import { browser } from 'wxt/browser';

export type Tab = { id: number; windowId: number; title: string; url: string };

/** Everything the capture strategies need from the browser. Tests pass a fake. */
export type CaptureApi = {
  /** PNG of the visible part of the window's active tab. */
  captureVisible(windowId: number): Promise<Blob>;
  /** Runs a self-contained function in the page and returns its result. */
  run<A extends unknown[], R>(tabId: number, func: (...args: A) => R, args: A): Promise<Awaited<R>>;
  wait(ms: number): Promise<void>;
};

export const browserApi: CaptureApi = {
  async captureVisible(windowId) {
    const url = await browser.tabs.captureVisibleTab(windowId, { format: 'png' });
    return (await fetch(url)).blob();
  },
  async run(tabId, func, args) {
    const [injected] = await browser.scripting.executeScript({ target: { tabId }, func: func as (...a: unknown[]) => unknown, args });
    return injected!.result as never;
  },
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};
