import { describe, expect, it } from 'vitest';
import { coverBoxes, leftBehind, placeOnBar, shownAs, visible } from '../lib/editor/bar';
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

describe('editing a cover drawn under another crop', () => {
  const covered = placeOnBar(hide(-40, 20), bar, origin, null) as Hide;
  const crop = { x: 0, y: 0, width: 300, height: 200 };
  const page = { x: 0, y: 0, width: 600, height: 800 };

  it('starts from the box that is on screen', () => {
    expect(shownAs(covered, crop, bar, origin)).toMatchObject({ x: 12, y: -50, width: 576, height: 36 });
    expect(shownAs(covered, null, bar, origin)).toBe(covered);
  });

  it('keeps the part of the page that the crop has put out of sight', () => {
    // From the address field down to y = 300, past a crop 200 tall.
    const tall = placeOnBar(hide(-40, 340), bar, origin, null) as Hide;
    expect(leftBehind(tall, crop, page)).toEqual([{ x: 20, y: 200, width: 100, height: 100 }]);
    expect(leftBehind(covered, crop, page)).toEqual([]);
    expect(leftBehind(tall, null, page)).toEqual([]);
  });

  it('keeps what is out of sight on every side of the crop', () => {
    const wide = placeOnBar({ ...hide(-40, 340), x: 0, width: 600 }, bar, origin, null) as Hide;
    expect(leftBehind(wide, { x: 100, y: 50, width: 200, height: 100 }, page)).toEqual([
      { x: 0, y: 0, width: 600, height: 50 },
      { x: 0, y: 150, width: 600, height: 150 },
      { x: 0, y: 50, width: 100, height: 100 },
      { x: 300, y: 50, width: 300, height: 100 },
    ]);
  });
});

describe('a mark the crop has put out of sight', () => {
  const crop = { x: 0, y: 0, width: 300, height: 200 };
  const plain = (y: number): Hide => ({ id: 'b', type: 'hide', style: 'solid', x: 20, y, width: 100, height: 20 });

  it('is out of reach, even where it lies over the bar on screen', () => {
    expect(visible(plain(-40), { x: 0, y: 100, width: 300, height: 200 }, bar, origin)).toBe(false);
    expect(visible(plain(200), crop, bar, origin)).toBe(false); // only touching
  });

  it('is in reach when any of it is drawn', () => {
    expect(visible(plain(190), crop, bar, origin)).toBe(true);
    expect(visible(plain(500), null, bar, origin)).toBe(true);
    const covered = placeOnBar(hide(-40, 20), bar, origin, null) as Hide;
    expect(visible(covered, crop, bar, origin)).toBe(true); // over the bar, which no crop removes
  });
});
