import { describe, expect, it } from 'vitest';
import { mosaic, pixelRect } from '../lib/editor/cover';

/** An image of black and white pixels in the pattern given. */
const image = (width: number, height: number, white: (x: number, y: number) => boolean) => {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!white(x, y)) data.set([0, 0, 0], (y * width + x) * 4);
  return data;
};
const reds = (data: Uint8ClampedArray) => new Set(data.filter((_, i) => i % 4 === 0));

describe('pixel cover', () => {
  it('keeps nothing finer than a block: a pattern and its inverse come out the same', () => {
    const a = image(64, 32, (x) => x % 2 === 0);
    const b = image(64, 32, (x) => x % 2 === 1);
    expect(mosaic(a, 64, 32, 16, 7)).toEqual(mosaic(b, 64, 32, 16, 7));
    // Eight blocks, so at most eight shades.
    expect(reds(mosaic(a, 64, 32, 16, 7)).size).toBeLessThanOrEqual(8);
  });

  it('leaves no narrow last block that could show more detail', () => {
    // 40 wide with blocks of 16 is two blocks of 20, not two of 16 and one of 8.
    const out = mosaic(image(40, 16, (x) => x >= 32), 40, 16, 16, 7);
    expect(out[20 * 4]).toBe(out[39 * 4]);
  });
});

describe('covered pixels', () => {
  it('round outwards, so no edge of the original is left, and stay inside the image', () => {
    expect(pixelRect({ x: 10.2, y: 5.1, width: 20.1, height: 10 }, { x: 0, y: 40 }, 2, 1000, 1000)).toEqual({ x: 20, y: 90, width: 41, height: 21 });
    expect(pixelRect({ x: -5, y: 0, width: 20, height: 10 }, { x: 0, y: 0 }, 1, 12, 12)).toEqual({ x: 0, y: 0, width: 12, height: 10 });
  });
});
