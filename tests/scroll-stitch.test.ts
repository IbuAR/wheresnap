import { describe, expect, it } from 'vitest';
import { captureFullPage } from '../lib/capture/scroll-stitch';
import { fakePage, TAB } from './fake-page';

describe('scroll and stitch', () => {
  it('covers the page top to bottom, placing each part where it was scrolled to', async () => {
    const page = fakePage({ width: 800, height: 2500, viewportHeight: 600 });
    const shot = await captureFullPage(page.api, TAB);
    expect(shot.parts.map((p) => p.y)).toEqual([0, 600, 1200, 1800, 1900]);
    expect([shot.width, shot.height]).toEqual([800, 2500]);
  });

  it('never captures more than twice a second', async () => {
    const page = fakePage({ width: 800, height: 6000, viewportHeight: 600 });
    await captureFullPage(page.api, TAB);
    const gaps = page.captures.slice(1).map((c, i) => c.at - page.captures[i]!.at);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(500);
  });

  it('takes one part for a page that fits the window', async () => {
    const page = fakePage({ width: 800, height: 600, viewportHeight: 600 });
    expect((await captureFullPage(page.api, TAB)).parts).toHaveLength(1);
  });
});
