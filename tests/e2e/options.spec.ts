import type { BrowserContext, Page } from '@playwright/test';
import { expect, openPage, test } from './fixtures';
import { capture, imageInfo, pixel } from './helpers';

async function openOptions(context: BrowserContext, extensionId: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  return page;
}

const previewPixel = (options: Page) =>
  options.getByTestId('bar-preview').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(3, 3, 1, 1).data].slice(0, 3));

test('options: bottom, dark and UTC each change the exported image and the preview', async ({ context, worker, extensionId }) => {
  const options = await openOptions(context, extensionId);
  await expect.poll(() => previewPixel(options)).toEqual([0xdc, 0xe8, 0xf7]);
  await options.getByRole('button', { name: 'Bottom' }).click();
  await options.getByRole('button', { name: 'Dark' }).click();
  await options.getByRole('button', { name: 'UTC' }).click();
  await expect.poll(() => previewPixel(options)).toEqual([0x0b, 0x4e, 0xa2]);

  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const info = await imageInfo(result);
  expect(info.pageTop).toBe(0);
  expect(info.height).toBeGreaterThan(info.pageHeight);
  expect(await pixel(result, 0, 0)).toEqual([255, 0, 0]);
  expect(await pixel(result, 3, info.pageHeight + 3)).toEqual([0x0b, 0x4e, 0xa2]);
  await expect(result.getByTestId('capture')).toHaveAttribute('aria-label', /\d\d:\d\d:\d\d UTC$/);
});

test('options: shows the shortcuts', async ({ context, extensionId }) => {
  const options = await openOptions(context, extensionId);
  for (const name of ['Visible area', 'Selected area', 'Full page']) await expect(options.getByText(name, { exact: true })).toBeVisible();
  await expect(options.getByRole('button', { name: 'Change shortcuts' })).toBeVisible();
});

test('pattern: an unknown part is explained and not saved; a good one names the file', async ({ context, worker, extensionId }) => {
  const options = await openOptions(context, extensionId);
  const field = options.getByRole('textbox', { name: 'File name' });
  await field.fill('{mode}-{domain}');
  await expect(options.getByText('Example: visible-staging.fernhill.example.png')).toBeVisible();
  await field.fill('{domain}_{when}');
  await expect(options.getByText('{when} isn’t a known part. Use domain, title, date, time or mode.')).toBeVisible();
  await options.reload();
  await expect(field).toHaveValue('{mode}-{domain}');
  await field.fill('');
  await options.getByRole('button', { name: 'title' }).click();
  await expect(field).toHaveValue('{title}');

  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(result.getByLabel('File name')).toHaveValue('Basic test page');
});

test('shortcuts are listed in the design’s order', async ({ context, extensionId }) => {
  const options = await openOptions(context, extensionId);
  await expect(options.getByRole('region', { name: 'Shortcuts' }).locator('.row .label')).toHaveText(['Visible area', 'Selected area', 'Full page']);
});
