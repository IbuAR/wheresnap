import type { BrowserContext, Page, Worker } from '@playwright/test';
import { expect, openPopup } from './fixtures';

export const MODES = { visible: /Visible area/, area: /Selected area/, full: /Full page/ } as const;

/** Starts a capture from the popup and returns the result tab. */
export async function capture(context: BrowserContext, worker: Worker, extensionId: string, page: Page, mode: keyof typeof MODES): Promise<Page> {
  const popup = await openPopup(context, worker, extensionId, page);
  const opened = context.waitForEvent('page', (p) => p.url().includes('result.html'));
  await popup.getByRole('button', { name: MODES[mode] }).click();
  return ready(await opened);
}

export async function ready(result: Page): Promise<Page> {
  // Chrome holds back image encoding in covered windows, and parallel tests cover each other.
  await result.bringToFront();
  await expect(result.getByTestId('capture')).toHaveAttribute('data-ready', 'true', { timeout: 40_000 });
  return result;
}

/** Size of the exported image and of its page region, in image pixels. */
export function imageInfo(result: Page) {
  return result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => ({
    width: Number(c.dataset.pageWidth),
    imageWidth: c.width,
    height: c.height,
    pageTop: Number(c.dataset.pageTop),
    pageHeight: Number(c.dataset.pageHeight),
  }));
}

/** Colour at a point of the page region, in image pixels. */
export function pixel(result: Page, x: number, y: number): Promise<number[]> {
  return result.getByTestId('capture').evaluate(
    (c: HTMLCanvasElement, [px, py]) => [...c.getContext('2d')!.getImageData(px! + Number(c.dataset.pageLeft), py! + Number(c.dataset.pageTop), 1, 1).data].slice(0, 3),
    [x, y],
  );
}

export const viewport = (page: Page) => page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio }));
