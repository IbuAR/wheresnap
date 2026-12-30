import { describe, expect, it } from 'vitest';
import { capture } from '../lib/capture';
import { PageChanged } from '../lib/capture/errors';
import { fakePage, TAB } from './fake-page';

const firefox = (height = 3000) => {
  const fake = fakePage({ width: 800, height, viewportHeight: 600, dpr: 2 });
  fake.api.fullPage = 'rect';
  return fake;
};

describe('full-page strategy', () => {
  it('takes one rectangle of the whole page where the browser can', async () => {
    const fake = firefox();
    const rects: unknown[] = [];
    fake.api.captureRect = async (_w, rect, scale) => (rects.push([rect, scale]), new Blob());
    const shot = await capture(fake.api, TAB, 'full');
    expect(rects).toEqual([[{ x: 0, y: 0, width: 800, height: 3000 }, 2]]);
    expect(shot!.parts).toHaveLength(1);
    expect(fake.captures).toHaveLength(0);
    expect(fake.log.at(-1)).toBe('restorePage');
  });

  it('cuts a very tall page', async () => {
    const shot = await capture(firefox(40000).api, TAB, 'full');
    expect([shot!.height, shot!.cut]).toEqual([15000, true]);
  });

  it('keeps nothing if the tab stops showing', async () => {
    const fake = firefox();
    fake.api.isShowing = async () => false;
    await expect(capture(fake.api, TAB, 'full')).rejects.toBeInstanceOf(PageChanged);
  });

  it('scrolls and stitches where it cannot', async () => {
    const fake = fakePage({ width: 800, height: 3000, viewportHeight: 600 });
    await capture(fake.api, TAB, 'full');
    expect(fake.captures.length).toBe(5);
    expect(fake.log).not.toContain('captureRect');
  });
});

describe('a visible capture', () => {
  it('keeps nothing if another tab is showing by then', async () => {
    const fake = fakePage({ width: 800, height: 600, viewportHeight: 600 });
    fake.api.isShowing = async () => false;
    await expect(capture(fake.api, TAB, 'visible')).rejects.toBeInstanceOf(PageChanged);
  });
});
