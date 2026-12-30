import { test as base, chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';
import path from 'node:path';

export const PAGES = 'http://localhost:4321';

type Fixtures = { dpr: number; windowHeight: number; context: BrowserContext; worker: Worker; extensionId: string };

export const test = base.extend<Fixtures>({
  dpr: [1, { option: true }],
  // Chrome allows two captures a second, so a taller window makes a long page quicker to capture.
  windowHeight: [700, { option: true }],
  context: async ({ dpr, windowHeight }, use) => {
    const ext = path.resolve('.output-e2e/chrome-mv3');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      viewport: null,
      acceptDownloads: true,
      args: [
        `--disable-extensions-except=${ext}`,
        `--load-extension=${ext}`,
        `--force-device-scale-factor=${dpr}`,
        `--window-size=900,${windowHeight}`,
      ],
    });
    await use(context);
    await context.close();
  },
  worker: async ({ context }, use) => {
    await use(context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')));
  },
  extensionId: async ({ worker }, use) => {
    await use(new URL(worker.url()).host);
  },
});

export const expect = test.expect;

export async function openPage(context: BrowserContext, name: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${PAGES}/${name}`);
  return page;
}

/** Opens the popup as a tab, pointed at the page under test (a real popup uses the active tab). */
export async function openPopup(context: BrowserContext, worker: Worker, extensionId: string, target?: Page): Promise<Page> {
  let query = '';
  if (target) {
    await target.bringToFront();
    const tabId = await worker.evaluate(async () => (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0]!.id);
    query = `?tab=${tabId}`;
  }
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html${query}`);
  return popup;
}
