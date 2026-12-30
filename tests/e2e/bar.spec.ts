import { expect, openPage, PAGES, test } from './fixtures';
import { capture, imageInfo, pixel, viewport } from './helpers';

test('bar: sits above the page, covers none of it and names title, address and time', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  await page.goto(`${PAGES}/basic.html?q=${'x'.repeat(400)}#part`);
  const result = await capture(context, worker, extensionId, page, 'visible');
  const info = await imageInfo(result);
  const vp = await viewport(page);
  expect(info.pageTop).toBeGreaterThan(84); // the long address wraps
  expect(info.height).toBe(info.pageTop + vp.height);
  expect(info.pageHeight).toBe(vp.height);
  expect(await pixel(result, 0, 0)).toEqual([255, 0, 0]); // the page's own top-left corner
  expect(await pixel(result, 2, 2 - info.pageTop)).toEqual([0xdc, 0xe8, 0xf7]); // bar-light/bg in the design
  const label = await result.getByTestId('capture').getAttribute('aria-label');
  expect(label).toContain('Basic test page');
  expect(label).toContain(page.url());
  expect(label).toMatch(/\d{1,2} [A-Z][a-z]{2} \d{4}, \d\d:\d\d:\d\d UTC[+-]\d\d:\d\d/);
});
