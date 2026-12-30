import type { Page, Worker } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { at, copied, drag } from './editor';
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

/** Crops the page to 400 × 200 from its top-left. */
async function crop(result: Page) {
  await result.getByRole('button', { name: 'Crop' }).click();
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  const width = await result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageWidth));
  const height = await result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageHeight));
  await drag(result, [width - 1, height - 1], [400, 200]);
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(() => result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageWidth))).toBeLessThan(410);
}

/** Colour of the solid cover. */
const COVER = [20, 24, 27];

for (const order of ['cover then crop', 'crop then cover'] as const) {
  test(`hide on the bar, ${order}: the address stays covered in every output`, async ({ context, worker, extensionId }) => {
    const page = await openPage(context, 'secret.html?token=abc123');
    const result = await capture(context, worker, extensionId, page, 'visible');
    const cover = async () => {
      await result.getByRole('button', { name: 'Hide' }).click();
      // Inside the address field, which ends 12px above the page.
      await drag(result, [20, -36], [320, -20]);
    };
    if (order === 'cover then crop') {
      await cover();
      await crop(result);
    } else {
      await crop(result);
      await cover();
    }
    // In the address field of the bar as it is now, left of where the cover ends.
    expect((await copied(result, [[24, -28], [120, -28]])).at).toEqual([COVER, COVER]);
    const pdf = (await download(result, worker, 'PDF')).toString('latin1');
    expect(pdf).not.toContain('secret.html');
    expect(pdf).not.toContain('abc123');

    // Lifting the crop keeps the address covered too.
    await result.getByRole('button', { name: 'Download', exact: true }).click();
    if (order === 'cover then crop') {
      await result.getByRole('button', { name: 'Undo' }).click();
      await expect.poll(() => result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageWidth))).toBeGreaterThan(410);
      expect((await copied(result, [[24, -28], [120, -28]])).at).toEqual([COVER, COVER]);
    }
  });
}

// Picked up inside the rectangle first drawn, and well right of it, where the box on screen still is.
for (const from of [120, 360]) {
  test(`hide on the bar: a 1px move of the cover, held at ${from}, after a crop uncovers nothing`, async ({ context, worker, extensionId }) => {
    const page = await openPage(context, 'secret.html?token=abc123');
    const result = await capture(context, worker, extensionId, page, 'visible');
    await result.getByRole('button', { name: 'Hide' }).click();
    await drag(result, [20, -36], [320, -20]);
    await crop(result);
    await result.getByRole('button', { name: 'Select', exact: true }).click();
    await drag(result, [from, -28], [from + 1, -28]);
    await expect(result.getByRole('button', { name: 'Delete' })).toBeVisible();
    expect((await copied(result, [[24, -28], [120, -28], [370, -28]])).at).toEqual([COVER, COVER, COVER]);
    const pdf = (await download(result, worker, 'PDF')).toString('latin1');
    expect(pdf).not.toContain('secret.html');
    expect(pdf).not.toContain('abc123');
  });
}

test('hide on the bar: after a crop from the top and left, the cover is selected where it shows', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'secret.html?token=abc123');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Hide' }).click();
  await drag(result, [20, -36], [320, -20]);
  await result.getByRole('button', { name: 'Crop' }).click();
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  await drag(result, [1, 1], [150, 100]);
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(() => result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageWidth))).toBeLessThan(800);
  await result.getByRole('button', { name: 'Select', exact: true }).click();
  await drag(result, [200, -28], [201, -28]);
  await expect(result.getByRole('button', { name: 'Delete' })).toBeVisible();
  expect((await copied(result, [[24, -28], [200, -28]])).at).toEqual([COVER, COVER]);
});

test('hide on the bar: after a nudge, Delete removes the cover on screen and nothing out of view', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'secret.html?token=abc123');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const width = () => result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageWidth));
  const height = () => result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageHeight));
  // Over the address and down onto the page.
  await result.getByRole('button', { name: 'Hide' }).click();
  await drag(result, [20, -36], [320, 150]);
  await result.getByRole('button', { name: 'Crop' }).click();
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  const [w, h] = [await width(), await height()];
  await drag(result, [1, 1], [1, 100]);
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(height).toBeLessThan(h);
  await result.getByRole('button', { name: 'Select', exact: true }).click();
  await drag(result, [200, -28], [201, -28]);
  await result.mouse.click(...Object.values(await at(result, 200, -28)) as [number, number]);
  await result.getByRole('button', { name: 'Delete' }).click();
  expect((await copied(result, [[24, -28]])).at).not.toEqual([COVER]);

  // Widening the crop again finds the page it had put out of sight still covered.
  await result.getByRole('button', { name: 'Crop' }).click();
  await drag(result, [w / 2, 100], [w / 2, 0]);
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(height).toBe(h);
  expect((await copied(result, [[100, 50]])).at).toEqual([COVER]);
});
