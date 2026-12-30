import { readFileSync } from 'node:fs';
import { copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

const RED = [0xd4, 0x2a, 0x3c];
const GREEN = [0, 255, 0];

test('crop: only the chosen area and the bar are exported, marks stay put, and it can be undone', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const canvas = result.getByTestId('capture');
  const size = () => canvas.evaluate((c: HTMLCanvasElement) => ({ width: Number(c.dataset.pageWidth), height: Number(c.dataset.pageHeight), top: Number(c.dataset.pageTop) }));
  const full = await size();
  await result.getByRole('button', { name: 'Arrow' }).click();
  await drag(result, [150, 280], [450, 280]);

  await result.getByRole('button', { name: 'Crop' }).click();
  // Zoomed out so the bottom handles are inside the window.
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  await drag(result, [1, 1], [100, 100]); // top-left handle
  await drag(result, [full.width - 1, full.height - 1], [500, 300]); // bottom-right handle
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(async () => (await size()).width).toBeLessThan(410);

  const after = await size();
  expect(Math.abs(after.width - 400)).toBeLessThan(4);
  expect(Math.abs(after.height - 200)).toBeLessThan(4);
  // The green block and the arrow have moved with the page, under the bar.
  const image = await copied(result, [[150, 80], [200, 180]]);
  expect([image.width, image.height]).toEqual([after.width, after.height + after.top]);
  // The bar is still there, laid out again for the narrower image.
  expect(after.top).toBeGreaterThanOrEqual(full.top);
  expect(image.at).toEqual([GREEN, RED]);

  await result.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await size()).width).toBe(full.width);
  expect((await copied(result, [[250, 180], [300, 280]])).at).toEqual([GREEN, RED]);
});

test('crop: Copy and Download keep the applied crop while the crop tool is open', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const canvas = result.getByTestId('capture');
  const width = () => canvas.evaluate((c: HTMLCanvasElement) => c.width);
  const full = await width();
  const openCrop = () => result.getByRole('button', { name: 'Crop' }).click();
  await openCrop();
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  await drag(result, [full - 1, 1], [400, 1]); // top-right handle
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(width).toBeLessThan(full);
  const cropped = await width();

  await openCrop();
  await expect.poll(width).toBe(full); // the whole page, to crop from
  expect((await copied(result)).width).toBe(cropped);

  await openCrop();
  await expect.poll(width).toBe(full);
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  const file = result.waitForEvent('download');
  await result.getByRole('button', { name: 'Download PNG' }).click();
  expect(readFileSync(await (await file).path()).readUInt32BE(16)).toBe(cropped);
});
