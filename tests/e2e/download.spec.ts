import { readFileSync } from 'node:fs';
import type { Page, Worker } from '@playwright/test';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

/** Playwright renames downloaded files, so note the name the extension asked for. */
export function recordDownloads(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { names: string[] };
    w.names = [];
    const real = chrome.downloads.download.bind(chrome.downloads);
    chrome.downloads.download = ((options: chrome.downloads.DownloadOptions) => {
      w.names.push(options.filename!);
      return real(options);
    }) as typeof chrome.downloads.download;
  });
}
export const requested = (page: Page) => page.evaluate(() => (window as unknown as { names: string[] }).names);

/** The finished download, as the browser recorded it. */
export async function downloaded(worker: Worker) {
  const find = () => worker.evaluate(async () => (await chrome.downloads.search({ state: 'complete', orderBy: ['-startTime'] }))[0]);
  await expect.poll(async () => !!(await find())).toBe(true);
  return (await find())!;
}

test('download: saves a PNG named after the domain, date and time', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(result.getByLabel('File name')).toHaveValue(/^localhost_\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d$/);
  const name = await result.getByLabel('File name').inputValue();
  await recordDownloads(result);
  await result.getByRole('button', { name: 'Download PNG' }).click();
  await expect(result.getByRole('status')).toContainText(`Downloaded ${name}.png`);
  expect(await requested(result)).toEqual([`${name}.png`]);
  const item = await downloaded(worker);
  expect([...readFileSync(item.filename).subarray(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
});
