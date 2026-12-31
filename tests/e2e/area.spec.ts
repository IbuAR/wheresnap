import type { BrowserContext, Page, Worker } from '@playwright/test';
import { expect, openPage, openPopup, test } from './fixtures';
import { capture, imageInfo, MODES, pixel, ready } from './helpers';

async function startArea(context: BrowserContext, worker: Worker, extensionId: string, page: Page) {
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: MODES.area }).click();
  await expect(page.locator('wheresnap-overlay')).toBeAttached();
}

for (const dpr of [1, 2]) {
  test.describe(() => {
    test.use({ dpr });

    test(`area: the image is exactly the dragged rectangle at pixel ratio ${dpr}`, async ({ context, worker, extensionId }) => {
      const page = await openPage(context, 'basic.html');
      await startArea(context, worker, extensionId, page);
      const opened = context.waitForEvent('page', (p) => p.url().includes('result.html'));
      // 60×40 of the red square's corner, then white to the right of it.
      await page.mouse.move(40, 60);
      await page.mouse.down();
      await page.mouse.move(150, 130, { steps: 5 });
      await page.mouse.up();
      const result = await ready(await opened);
      const info = await imageInfo(result);
      expect(Math.abs(info.width - 110 * dpr)).toBeLessThanOrEqual(dpr);
      expect(Math.abs(info.pageHeight - 70 * dpr)).toBeLessThanOrEqual(dpr);
      expect(await pixel(result, 1, 1)).toEqual([255, 0, 0]);
      expect(await pixel(result, 59 * dpr, 39 * dpr)).toEqual([255, 0, 0]);
      expect(await pixel(result, 61 * dpr, 41 * dpr)).toEqual([255, 255, 255]); // no overlay tint in the image
      await expect(page.locator('wheresnap-overlay')).not.toBeAttached();
    });
  });
}

test('area: Esc cancels and opens no tab', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  await startArea(context, worker, extensionId, page);
  await page.keyboard.press('Escape');
  await expect(page.locator('wheresnap-overlay')).not.toBeAttached();
  await page.waitForTimeout(500);
  expect(context.pages().filter((p) => p.url().includes('result.html'))).toHaveLength(0);
});

for (const mode of ['visible', 'full'] as const) {
  test(`area: an open selection layer is not in a ${mode} capture`, async ({ context, worker, extensionId }) => {
    const page = await openPage(context, 'basic.html');
    await startArea(context, worker, extensionId, page);
    const result = await capture(context, worker, extensionId, page, mode);
    expect(await pixel(result, 300, 300)).toEqual([255, 255, 255]); // no tint
    await expect(page.locator('wheresnap-overlay')).not.toBeAttached();
  });
}
