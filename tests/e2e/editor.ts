import type { Page } from '@playwright/test';
import { expect } from './fixtures';

/** A point of the page region (CSS pixels of the captured page) as a mouse position on the result page. */
export async function at(result: Page, x: number, y: number) {
  const canvas = result.getByTestId('capture');
  const box = (await canvas.boundingBox())!;
  const m = await canvas.evaluate((c: HTMLCanvasElement) => ({ cssWidth: parseFloat(c.dataset.cssWidth!), left: Number(c.dataset.pageLeft), top: Number(c.dataset.pageTop), width: c.width }));
  const scale = box.width / m.cssWidth;
  const dpr = m.width / m.cssWidth;
  return { x: box.x + (m.left / dpr + x) * scale, y: box.y + (m.top / dpr + y) * scale };
}

export async function drag(result: Page, from: [number, number], to: [number, number]) {
  const a = await at(result, ...from);
  const b = await at(result, ...to);
  await result.mouse.move(a.x, a.y);
  await result.mouse.down();
  await result.mouse.move(b.x, b.y, { steps: 5 });
  await result.mouse.up();
}

/** Copies, and reads the copied PNG: its size and the colours at points of the page region, in image pixels. */
export async function copied(result: Page, points: [number, number][] = []) {
  await result.evaluate(() => {
    navigator.clipboard.write = async (items) => {
      (window as unknown as { item: Blob }).item = await items[0]!.getType('image/png');
    };
    delete (window as unknown as { item?: Blob }).item;
  });
  await result.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect.poll(() => result.evaluate(() => !!(window as unknown as { item?: Blob }).item)).toBe(true);
  return result.evaluate(async (points) => {
    const bitmap = await createImageBitmap((window as unknown as { item: Blob }).item);
    const c = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    c.drawImage(bitmap, 0, 0);
    const shown = document.querySelector<HTMLCanvasElement>('[data-testid="capture"]')!;
    const left = Number(shown.dataset.pageLeft);
    const top = Number(shown.dataset.pageTop);
    return {
      width: bitmap.width,
      height: bitmap.height,
      at: points.map(([x, y]) => [...c.getImageData(left + x, top + y, 1, 1).data].slice(0, 3)),
    };
  }, points);
}
