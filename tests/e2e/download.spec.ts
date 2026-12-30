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

test('jpeg: saves a valid JPEG, and the type set in Options is preselected', async ({ context, worker, extensionId }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByRole('group', { name: 'File type' }).getByRole('button', { name: 'JPEG' }).click();

  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(result.getByRole('button', { name: 'JPEG', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const name = await result.getByLabel('File name').inputValue();
  await recordDownloads(result);
  await result.getByRole('button', { name: 'Download JPEG' }).click();
  await expect(result.getByRole('status')).toContainText(`Downloaded ${name}.jpg`);
  expect(await requested(result)).toEqual([`${name}.jpg`]);
  const item = await downloaded(worker);
  expect([...readFileSync(item.filename).subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
});

test('pdf: one page with the address as selectable text and a link', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await result.getByRole('button', { name: 'PDF', exact: true }).click();
  await result.getByRole('button', { name: 'Download PDF' }).click();
  await expect(result.getByRole('status')).toContainText('.pdf');
  const pdf = readFileSync((await downloaded(worker)).filename).toString('latin1');
  expect(pdf.slice(0, 5)).toBe('%PDF-');
  expect(pdf).toContain('(http://localhost:4321/basic.html) Tj');
  expect(pdf).toContain('/URI (http://localhost:4321/basic.html)');
  expect(pdf.match(/\/MediaBox/g)).toHaveLength(1);
});
