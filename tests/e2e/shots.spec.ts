import type { Page } from '@playwright/test';
import { drag } from './editor';
import { expect, openPage, openPopup, PAGES, test } from './fixtures';
import { capture, MODES, ready } from './helpers';

// Puts the built extension in the state of each designed screen and saves a picture, light and dark,
// to compare with design/extension.figcraft. Runs only when SHOTS is a folder.
const dir = process.env.SHOTS;

for (const theme of ['light', 'dark'] as const) {
  test(`shots: every screen, ${theme}`, async ({ context, worker, extensionId }) => {
    test.skip(!dir, 'set SHOTS to a folder to save screenshots');
    test.setTimeout(240_000);
    const EXT = `chrome-extension://${extensionId}`;
    const look = async (page: Page) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.waitForTimeout(250);
    };
    const shot = async (page: Page, name: string, full = false) => {
      await look(page);
      await page.screenshot({ path: `${dir}/${theme}/${name}.png`, fullPage: full });
    };
    const popupShot = async (popup: Page, name: string) => {
      await look(popup);
      await popup.locator('main').screenshot({ path: `${dir}/${theme}/popup-${name}.png` });
      await popup.close();
    };

    const address = `${PAGES}/long.html?step=payment&cart=8842&session=7f3a91c2e8&returnTo=%2Forders%2Fconfirmation&campaign=winter-planting`;
    const page = await context.newPage();
    await page.goto(address);
    const tab = () => openPopup(context, worker, extensionId, page);
    const job = async (value: object) => {
      const popup = await tab();
      const tabId = Number(new URL(popup.url()).searchParams.get('tab'));
      await popup.evaluate((job) => chrome.storage.session.set({ job }), { tabId, ...value });
      await popup.reload();
      return popup;
    };

    await popupShot(await tab(), 'default');
    await popupShot(await job({ state: 'running', done: 2, total: 6 }), 'capturing');
    await popupShot(await job({ state: 'failed', reason: 'changed' }), 'failed');
    await worker.evaluate(() => chrome.storage.session.clear());
    const blocked = await context.newPage();
    await blocked.goto('chrome://version');
    await popupShot(await openPopup(context, worker, extensionId, blocked), 'blocked');
    await blocked.close();
    const off = await tab();
    await off.getByRole('switch', { name: 'Info bar' }).click();
    await popupShot(off, 'off');
    const on = await tab();
    await on.getByRole('switch', { name: 'Info bar' }).click();
    await on.close();

    const area = await tab();
    await area.getByRole('button', { name: MODES.area }).click();
    await expect(page.locator('wheresnap-overlay')).toBeAttached();
    await page.bringToFront();
    await shot(page, 'area-start');
    await page.mouse.move(80, 90);
    await page.mouse.down();
    await page.mouse.move(520, 340, { steps: 4 });
    await shot(page, 'area-dragging');
    await page.keyboard.press('Escape');
    await page.mouse.up();

    /** A fresh result, at the size of the design's frames. */
    const result = async (mode: 'visible' | 'full' = 'visible', from: Page = page) => {
      const r = await capture(context, worker, extensionId, from, mode);
      await r.setViewportSize({ width: 1280, height: 800 });
      await look(r);
      return r;
    };
    const button = (r: Page, name: string) => r.getByRole('button', { name, exact: true });

    const r = await result();
    await shot(r, 'result-new');
    await button(r, 'Arrow').click();
    await drag(r, [120, 220], [330, 130]);
    await shot(r, 'result-arrow');
    await button(r, 'Text').click();
    await drag(r, [360, 90], [361, 91]);
    await r.getByLabel('Text on the image').fill('Total is wrong here');
    await r.keyboard.press('Enter');
    await shot(r, 'result-text');
    await button(r, 'Select').click();
    await drag(r, [225, 175], [226, 176]);
    await shot(r, 'result-select');
    await button(r, 'Highlight').click();
    await drag(r, [80, 260], [380, 300]);
    await shot(r, 'result-highlight');
    await button(r, 'Hide').click();
    await drag(r, [80, 330], [320, 370]);
    await shot(r, 'result-hide');
    await button(r, 'Pixels').click();
    await shot(r, 'result-pixels');
    await button(r, 'Crop').click();
    await drag(r, [1, 1], [60, 50]);
    await shot(r, 'result-crop');
    await button(r, 'Select').click();
    await button(r, 'Download').click();
    await shot(r, 'result-menu');
    await button(r, 'PDF').click();
    await shot(r, 'result-pdf');
    await button(r, 'Download PDF').click();
    await expect(r.getByTestId('fingerprint')).toBeVisible();
    await shot(r, 'result-done');
    await button(r, 'Download').click();
    await r.evaluate(() => (navigator.clipboard.write = async (items) => void (await items[0]!.getType('image/png'))));
    await button(r, 'Copy').click();
    await shot(r, 'result-copied');
    await r.evaluate(() => (navigator.clipboard.write = async () => Promise.reject(new Error('no'))));
    await button(r, 'Copy').click();
    await shot(r, 'result-copyfail');

    const long = await result('full');
    await shot(long, 'result-long');
    const gone = await context.newPage();
    await gone.setViewportSize({ width: 1280, height: 800 });
    await gone.goto(`${EXT}/result.html?id=gone`);
    await shot(gone, 'result-gone');

    // A stored capture whose picture cannot be read.
    await gone.goto(`${EXT}/screenshots.html`);
    await gone.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const open = indexedDB.open('wheresnap');
          open.onsuccess = () => {
            const tx = open.result.transaction('temporary', 'readwrite');
            tx.objectStore('temporary').put({ id: 'broken', mode: 'visible', time: 0, title: 't', url: 'u', parts: [{ blob: new Blob(['no']), x: 0, y: 0 }], width: 10, height: 10, dpr: 1, cut: false });
            tx.oncomplete = () => resolve();
          };
        }),
    );
    await gone.goto(`${EXT}/result.html?id=broken`);
    await expect(gone.getByRole('heading', { name: 'This screenshot couldn’t be opened' })).toBeVisible();
    await shot(gone, 'result-failed');

    const options = await context.newPage();
    await options.setViewportSize({ width: 1280, height: 800 });
    await options.goto(`${EXT}/options.html`);
    await expect(options.getByRole('switch', { name: 'Keep finished screenshots' })).toBeVisible();
    await shot(options, 'options', true);
    const pattern = options.getByRole('textbox').first();
    const usual = await pattern.inputValue();
    await pattern.fill('{who}');
    await pattern.blur();
    await shot(options, 'options-error', true);
    await pattern.fill(usual);
    await pattern.blur();

    for (const [position, colour, name] of [['top', 'dark', 'bar-top-dark'], ['bottom', 'light', 'bar-bottom-light']] as const) {
      await worker.evaluate(async (change) => {
        const { settings } = await chrome.storage.local.get('settings');
        await chrome.storage.local.set({ settings: { ...(settings as object), ...change } });
      }, { position, barColour: colour });
      const marked = await result();
      await button(marked, 'Arrow').click();
      await drag(marked, [120, 220], [330, 130]);
      await button(marked, 'Select').click();
      await shot(marked, name);
    }

    const history = await context.newPage();
    await history.setViewportSize({ width: 1280, height: 800 });
    await history.goto(`${EXT}/screenshots.html`);
    await shot(history, 'history-off');
    await options.getByRole('switch', { name: 'Keep finished screenshots' }).click();
    await history.reload();
    await shot(history, 'history-empty');
    for (const name of ['basic.html', 'secret.html', 'markers.html']) {
      const source = await openPage(context, name);
      const kept = await capture(context, worker, extensionId, source, 'visible');
      await ready(kept);
      await kept.evaluate(() => (navigator.clipboard.write = async (items) => void (await items[0]!.getType('image/png'))));
      await button(kept, 'Copy').click();
      await kept.waitForTimeout(800);
    }
    await history.reload();
    await expect(history.locator('button.delete')).toHaveCount(3);
    await shot(history, 'history-list');
    await history.getByRole('searchbox').fill('secret');
    await shot(history, 'history-search');
    await history.getByRole('searchbox').fill('nothing like this');
    await shot(history, 'history-none');
    await history.getByRole('searchbox').fill('');
    await button(history, 'Clear all').click();
    await shot(history, 'history-clear');
  });
}

// The limit is only reached at two image pixels per page pixel.
test.describe(() => {
  test.use({ dpr: 2 });
  for (const theme of ['light', 'dark'] as const) {
    test(`shots: a page too tall to capture, ${theme}`, async ({ context, worker, extensionId }) => {
      test.skip(!dir, 'set SHOTS to a folder to save screenshots');
      const tall = await openPage(context, 'tall.html');
      const cut = await capture(context, worker, extensionId, tall, 'full');
      await cut.setViewportSize({ width: 1280, height: 800 });
      await cut.emulateMedia({ colorScheme: theme });
      await cut.screenshot({ path: `${dir}/${theme}/result-cut.png` });
    });
  }
});
