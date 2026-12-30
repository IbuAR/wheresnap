import type { Page } from '@playwright/test';
import { expect, openPage, test } from './fixtures';
import { capture, imageInfo, pixel } from './helpers';

/** Band i of markers.html has this colour; see the page's script. */
export const marker = (i: number) => [20 + (i % 16) * 14, 20 + Math.floor(i / 16) * 16, 160];

export async function expectMarkers(result: Page, count: number, dpr = 1) {
  for (let i = 0; i < count; i++) {
    expect(await pixel(result, 5 * dpr, (i * 200 + 10) * dpr), `top of marker ${i}`).toEqual(marker(i));
    expect(await pixel(result, 5 * dpr, (i * 200 + 190) * dpr), `bottom of marker ${i}`).toEqual(marker(i));
  }
}

test('full page: every marker appears once, in order, within 15 seconds', { tag: '@slow' }, async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'markers.html?n=30');
  const started = Date.now();
  const result = await capture(context, worker, extensionId, page, 'full');
  expect(Date.now() - started).toBeLessThan(15_000);
  expect((await imageInfo(result)).pageHeight).toBe(30 * 200);
  await expectMarkers(result, 30);
});
