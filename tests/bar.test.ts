import { describe, expect, it } from 'vitest';
import { coverBoxes, placeOnBar } from '../lib/editor/bar';
import type { BarAreas, Hide } from '../lib/editor/model';

// A bar 100 tall above the page: the page starts at y = 100 of the image.
const bar: BarAreas = {
  area: { x: 0, y: 0, width: 600, height: 100 },
  title: { x: 18, y: 10, width: 200, height: 22 },
  time: { x: 400, y: 12, width: 180, height: 18 },
  address: { x: 12, y: 50, width: 576, height: 36 },
};
const origin = { x: 0, y: 100 };
const hide = (y: number, height: number): Hide => ({ id: 'a', type: 'hide', style: 'solid', x: 20, y, width: 100, height });

describe('a cover over the bar', () => {
  it('remembers what it covered', () => {
    expect((placeOnBar(hide(-40, 20), bar, origin, null) as Hide).onBar).toEqual({ parts: ['address'], crop: null });
    expect((placeOnBar(hide(50, 20), bar, origin, null) as Hide).onBar).toBeUndefined();
  });

  it('forgets when it is moved off', () => {
    const covered = placeOnBar(hide(-40, 20), bar, origin, null) as Hide;
    expect((placeOnBar({ ...covered, y: 50 }, bar, origin, null) as Hide).onBar).toBeUndefined();
  });

  it('is left where it was drawn, or covers the whole of that text in another layout', () => {
    const covered = placeOnBar(hide(-40, 20), bar, origin, null) as Hide;
    expect(coverBoxes(covered, null, bar, origin)).toEqual([covered]);
    const crop = { x: 0, y: 0, width: 300, height: 200 };
    const boxes = coverBoxes(covered, crop, bar, origin);
    expect(boxes[0]!.height).toBe(0); // nothing of it was on the page
    expect(boxes[1]).toEqual({ x: 12, y: -50, width: 576, height: 36 });
  });
});
