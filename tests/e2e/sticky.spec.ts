import type { Page } from '@playwright/test';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

/** The runs of one colour down a column of the page region, as [from, to] in image pixels. */
export function runs(result: Page, rgb: number[]) {
  return result.getByTestId('capture').evaluate((c: HTMLCanvasElement, [r, g, b]) => {
    const top = Number(c.dataset.pageTop);
    const data = c.getContext('2d')!.getImageData(10, top, 1, Number(c.dataset.pageHeight)).data;
    const out: number[][] = [];
    for (let y = 0; y < data.length / 4; y++) {
      if (data[y * 4] !== r || data[y * 4 + 1] !== g || data[y * 4 + 2] !== b) continue;
      if (out.length && out.at(-1)![1] === y - 1) out.at(-1)![1] = y;
      else out.push([y, y]);
    }
    return out;
  }, rgb);
}

// 60 + 40 + 1400 + 1400 px of content.
export async function expectStickyOnce(result: Page) {
  expect(await runs(result, [255, 0, 0]), 'fixed header').toEqual([[0, 59]]);
  expect(await runs(result, [0, 255, 0]), 'sticky heading').toEqual([[60, 99]]);
  expect(await runs(result, [0, 0, 255]), 'fixed footer').toEqual([[2870, 2899]]);
}

test('sticky: the header appears exactly once, and a fixed footer once at the end', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'sticky.html');
  const result = await capture(context, worker, extensionId, page, 'full');
  await expectStickyOnce(result);
});
