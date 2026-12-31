import { describe, expect, it } from 'vitest';
import { cropShot, rectFrom } from '../lib/capture/area';

describe('selected area', () => {
  it('normalises a drag in any direction and keeps it inside the window', () => {
    expect(rectFrom({ x: 300, y: 200 }, { x: 100, y: 50 }, { width: 800, height: 600 })).toEqual({ x: 100, y: 50, width: 200, height: 150 });
    expect(rectFrom({ x: -20, y: 10 }, { x: 900, y: 700 }, { width: 800, height: 600 })).toEqual({ x: 0, y: 10, width: 800, height: 590 });
  });

  it('places the capture so that only the selection shows', () => {
    const blob = new Blob();
    expect(cropShot(blob, { x: 40, y: 30, width: 200, height: 100 }, 2)).toEqual({
      parts: [{ blob, x: -40, y: -30 }], width: 200, height: 100, dpr: 2, cut: false,
    });
  });
});
