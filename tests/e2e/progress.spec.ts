import type { BrowserContext, Page, Worker } from '@playwright/test';
import { expect, openPage, openPopup, test } from './fixtures';
import { MODES } from './helpers';

async function startFull(context: BrowserContext, worker: Worker, extensionId: string, page: Page) {
  const popup = await openPopup(context, worker, extensionId, page);
  const tabId = Number(new URL(popup.url()).searchParams.get('tab'));
  await popup.getByRole('button', { name: MODES.full }).click();
  const badge = () => worker.evaluate((id) => chrome.action.getBadgeText({ tabId: id }), tabId);
  return { popup, badge };
}

const results = (context: BrowserContext) => context.pages().filter((p) => p.url().includes('result.html'));

test('progress: the popup counts parts, the icon shows a percentage, and both clear', { tag: '@slow' }, async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'markers.html?n=30');
  const { popup, badge } = await startFull(context, worker, extensionId, page);
  await expect(popup.getByRole('heading', { name: 'Capturing full page' })).toBeVisible();
  await expect(popup.getByText(/^Part \d+ of \d+\. Keep this tab open until it finishes\.$/)).toBeVisible();
  await expect.poll(badge).toMatch(/^\d+%$/);
  await expect.poll(() => results(context).length, { timeout: 30_000 }).toBe(1);
  await expect.poll(badge).toBe('');
});

test('progress: Cancel stops the capture and puts the page back', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'markers.html?n=60');
  const { popup, badge } = await startFull(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Cancel' }).click();
  await expect(popup.getByRole('button', { name: MODES.full })).toBeVisible();
  await expect.poll(badge).toBe('');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect(results(context)).toHaveLength(0);
});

test('progress: leaving the tab fails the capture and says so', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'markers.html?n=60');
  const { popup, badge } = await startFull(context, worker, extensionId, page);
  await expect.poll(badge).toMatch(/^[1-9]\d*%$/);
  await popup.bringToFront();
  await expect(popup.getByRole('alert')).toHaveText('The page changed before the capture finished. Nothing was saved.');
  await expect.poll(badge).toBe('!');
  expect(results(context)).toHaveLength(0);
});
