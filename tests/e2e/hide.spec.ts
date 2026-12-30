import type { Page, Worker } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture, downloaded } from './helpers';

/** Saves the image as `type` and returns the file. */
async function download(result: Page, worker: Worker, type: 'PNG' | 'JPEG' | 'PDF') {
  const before = await worker.evaluate(async () => (await chrome.downloads.search({ state: 'complete' })).length);
  // A fresh panel: after a download it shows the fingerprint instead of the choices.
  const panelButton = result.getByRole('button', { name: 'Download', exact: true });
  if ((await panelButton.getAttribute('aria-expanded')) === 'true') await panelButton.click();
  await panelButton.click();
  await result.getByRole('button', { name: type, exact: true }).click();
  await result.getByRole('button', { name: `Download ${type}` }).click();
  await expect.poll(() => worker.evaluate(async () => (await chrome.downloads.search({ state: 'complete' })).length)).toBe(before + 1);
  return readFileSync((await downloaded(worker)).filename);
}

/**
 * How much fine detail is left where the striped block was: the average change between pixels
 * two apart. The stripes give a large number; a cover must give a small one.
 */
function detail(result: Page, image: Buffer) {
  return result.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    const top = Number(document.querySelector<HTMLCanvasElement>('[data-testid="capture"]')!.dataset.pageTop);
    let total = 0;
    let count = 0;
    for (let y = 101; y < 139; y++) {
      const row = ctx.getImageData(100, top + y, 200, 1).data;
      for (let x = 0; x < 198; x++, count++) total += [0, 1, 2].reduce((sum, c) => sum + Math.abs(row[x * 4 + c]! - row[(x + 2) * 4 + c]!), 0);
    }
    return total / count;
  }, image.toString('base64'));
}

/** The image the PDF holds. */
const jpegIn = (pdf: Buffer) => pdf.subarray(pdf.indexOf(Buffer.from([0xff, 0xd8, 0xff])), pdf.lastIndexOf(Buffer.from([0xff, 0xd9])) + 2);

async function copiedFile(result: Page) {
  await copied(result);
  const base64 = await result.evaluate(async () => {
    const bytes = new Uint8Array(await (window as unknown as { item: Blob }).item.arrayBuffer());
    return btoa(bytes.reduce((s, b) => s + String.fromCharCode(b), ''));
  });
  return Buffer.from(base64, 'base64');
}

const chunks = (png: Buffer) => {
  const names: string[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) names.push(png.toString('ascii', at + 4, at + 8));
  return names;
};

for (const style of ['Solid box', 'Pixels']) {
  test(`hide with ${style}: no output keeps the original pixels`, async ({ context, worker, extensionId }) => {
    const page = await openPage(context, 'secret.html');
    const result = await capture(context, worker, extensionId, page, 'visible');

    // First without a cover, to show the check can see the stripes in every format.
    for (const file of [await copiedFile(result), await download(result, worker, 'PNG'), await download(result, worker, 'JPEG'), jpegIn(await download(result, worker, 'PDF'))]) {
      expect(await detail(result, file)).toBeGreaterThan(80);
    }

    await result.getByRole('button', { name: 'Download', exact: true }).click(); // close the panel
    await result.getByRole('button', { name: 'Hide' }).click();
    await result.getByRole('button', { name: style }).click();
    await drag(result, [90, 90], [320, 150]);

    const png = await download(result, worker, 'PNG');
    const jpeg = await download(result, worker, 'JPEG');
    const pdfJpeg = jpegIn(await download(result, worker, 'PDF'));
    for (const file of [await copiedFile(result), png, jpeg, pdfJpeg]) {
      expect(await detail(result, file)).toBeLessThan(10);
    }
    // No text or camera data that could carry a thumbnail of the original.
    expect(chunks(png).filter((n) => ['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(n))).toEqual([]);
    expect(jpeg.includes('Exif')).toBe(false);
  });
}

test('hide over the address: the PDF leaves out its text and link', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'secret.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Hide' }).click();
  // The bar is above the page, so its address is at a negative height.
  await drag(result, [20, -40], [320, -15]);
  const pdf = (await download(result, worker, 'PDF')).toString('latin1');
  expect(pdf).not.toContain('secret.html');
});
