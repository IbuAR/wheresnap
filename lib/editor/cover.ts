import { COLORS } from '../compose/colors';
import type { Point, Rect } from './model';

export type CoverStyle = 'solid' | 'pixels';

/** The image pixels a cover takes: every pixel the box touches, so no edge of the original is left. */
export function pixelRect(rect: Rect, origin: Point, dpr: number, imageWidth: number, imageHeight: number): Rect {
  const x = Math.max(0, Math.floor((origin.x + rect.x) * dpr));
  const y = Math.max(0, Math.floor((origin.y + rect.y) * dpr));
  return {
    x,
    y,
    width: Math.max(0, Math.min(imageWidth, Math.ceil((origin.x + rect.x + rect.width) * dpr)) - x),
    height: Math.max(0, Math.min(imageHeight, Math.ceil((origin.y + rect.y + rect.height) * dpr)) - y),
  };
}

/** Block size in image pixels. Two rows across the box at most for any ordinary line of text. */
const blockFor = (height: number, dpr: number) => Math.round(Math.max(16 * dpr, Math.min(48 * dpr, height / 2)));

/**
 * Flat blocks of the average colour, each nudged by a fixed amount so the averages can't be matched
 * against rendered guesses. Blocks are at least `block` across: a remainder is shared out, not left narrow.
 */
export function mosaic(data: Uint8ClampedArray, width: number, height: number, block: number, seed: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  const across = Math.max(1, Math.floor(width / block));
  const down = Math.max(1, Math.floor(height / block));
  let state = seed >>> 0 || 1;
  const nudge = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 25) - 12;
  };
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const x0 = Math.floor((column * width) / across);
      const x1 = Math.floor(((column + 1) * width) / across);
      const y0 = Math.floor((row * height) / down);
      const y1 = Math.floor(((row + 1) * height) / down);
      const sum = [0, 0, 0];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) sum[c]! += data[(y * width + x) * 4 + c]!;
      const shift = nudge();
      const colour = [...sum.map((v) => v / ((x1 - x0) * (y1 - y0)) + shift), 255];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out.set(colour, (y * width + x) * 4);
    }
  }
  return out;
}

const seedOf = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

/** An opaque patch to lay over `rect` (image pixels) of the image. */
export function coverPatch(image: HTMLCanvasElement, rect: Rect, style: CoverStyle, id: string, dpr: number): HTMLCanvasElement {
  const patch = document.createElement('canvas');
  patch.width = rect.width;
  patch.height = rect.height;
  const ctx = patch.getContext('2d')!;
  if (style === 'solid') {
    ctx.fillStyle = COLORS['mark-black'];
    ctx.fillRect(0, 0, rect.width, rect.height);
  } else {
    const original = image.getContext('2d')!.getImageData(rect.x, rect.y, rect.width, rect.height);
    const blocks = mosaic(original.data, rect.width, rect.height, blockFor(rect.height, dpr), seedOf(id));
    ctx.putImageData(new ImageData(new Uint8ClampedArray(blocks), rect.width, rect.height), 0, 0);
  }
  return patch;
}
