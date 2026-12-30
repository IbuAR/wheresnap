import { describe, expect, it } from 'vitest';
import { maxPageHeight } from '../lib/capture/limits';
import { captureFullPage } from '../lib/capture/scroll-stitch';
import { fakePage, TAB } from './fake-page';

describe('very tall pages', () => {
  it('are limited to 30,000 image pixels', () => {
    expect(maxPageHeight(1)).toBe(30000);
    expect(maxPageHeight(2)).toBe(15000);
  });

  it('are cut at the limit and marked as cut', async () => {
    const shot = await captureFullPage(fakePage({ width: 800, height: 40000, viewportHeight: 1000, dpr: 2 }).api, TAB);
    expect([shot.height, shot.cut]).toEqual([15000, true]);
    expect(shot.parts).toHaveLength(15);
  });

  it('are left alone when they fit', async () => {
    const shot = await captureFullPage(fakePage({ width: 800, height: 3000, viewportHeight: 1000 }).api, TAB);
    expect([shot.height, shot.cut]).toEqual([3000, false]);
  });
});
