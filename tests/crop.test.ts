import { describe, expect, it } from 'vitest';
import { cropShot, snapCrop } from '../lib/editor/crop';
import type { Shot } from '../lib/types';

const shot: Shot = { parts: [{ blob: new Blob(), x: 0, y: 0 }, { blob: new Blob(), x: 0, y: 600 }], width: 800, height: 1200, dpr: 2, cut: false };

describe('crop', () => {
  it('moves the captured parts so only the chosen area shows', () => {
    const cropped = cropShot(shot, { x: 100, y: 500, width: 400, height: 300 });
    expect(cropped).toMatchObject({ width: 400, height: 300, dpr: 2 });
    expect(cropped.parts.map((p) => [p.x, p.y])).toEqual([[-100, -500], [-100, 100]]);
  });

  it('stays on whole image pixels and inside the page, and is nothing when it covers everything', () => {
    expect(snapCrop({ x: -5, y: 10.3, width: 900, height: 100.2 }, shot)).toEqual({ x: 0, y: 10.5, width: 800, height: 100 });
    expect(snapCrop({ x: 0, y: 0, width: 800, height: 1200 }, shot)).toBeNull();
  });
});
