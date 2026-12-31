import { chromium } from '@playwright/test';
import path from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { expect, openPage, openPopup, PAGES, test } from './fixtures';
import { capture, imageInfo, viewport } from './helpers';

test('bar off: the image holds only the page', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const popup = await openPopup(context, worker, extensionId, page);
  await expect(popup.getByTestId('bar-preview')).toContainText('Basic test page');
  await popup.getByRole('switch', { name: 'Info bar' }).click();
  await expect(popup.getByTestId('bar-preview')).toHaveCount(0);
  await popup.close();
  const vp = await viewport(page);
  const result = await capture(context, worker, extensionId, page, 'visible');
  const info = await imageInfo(result);
  expect([info.pageTop, info.height, info.imageWidth]).toEqual([0, vp.height, vp.width]);
});

test('bar off: the choice survives a browser restart', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'wheresnap-profile-'));
  const ext = path.resolve('.output-e2e/chrome-mv3');
  const launch = () => chromium.launchPersistentContext(dir, { channel: 'chromium', args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
  let context = await launch();
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  // The id stays the same across restarts, but the worker doesn't start again by itself.
  const url = `chrome-extension://${new URL(worker.url()).host}/popup.html`;
  const open = async () => {
    const site = await context.newPage();
    await site.goto(`${PAGES}/basic.html`);
    const popup = await context.newPage();
    await popup.goto(url);
    // Point the popup at the web page, as a real popup would be over it.
    const id = await popup.evaluate(async (address) => (await chrome.tabs.query({ url: address }))[0]!.id, `${PAGES}/basic.html`);
    await popup.goto(`${url}?tab=${id}`);
    return popup.getByRole('switch', { name: 'Info bar' });
  };
  await (await open()).click();
  await context.close();
  context = await launch();
  await expect(await open()).toHaveAttribute('aria-checked', 'false');
  await context.close();
});
