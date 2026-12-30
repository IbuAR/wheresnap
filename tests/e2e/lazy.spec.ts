import { expect, openPage, test } from './fixtures';
import { capture, imageInfo, pixel } from './helpers';

const GREEN = [0, 255, 0];

test('lazy: images further down are loaded before the capture', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'lazy.html');
  const result = await capture(context, worker, extensionId, page, 'full');
  expect(await pixel(result, 50, 2950)).toEqual(GREEN);
  expect(await pixel(result, 50, 5950)).toEqual(GREEN);
});

test('lazy: a page that never finishes loading is still captured', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'lazy.html?never');
  const started = Date.now();
  const result = await capture(context, worker, extensionId, page, 'full');
  expect(Date.now() - started).toBeLessThan(25_000);
  expect((await imageInfo(result)).pageHeight).toBeGreaterThan(8000);
  expect(await pixel(result, 50, 5950)).toEqual(GREEN);
});
