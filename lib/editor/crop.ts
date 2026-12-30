import type { Shot } from '../types';
import type { Rect } from './model';

/** The same capture with only `crop` (CSS pixels of the page) left in view. */
export const cropShot = (shot: Shot, crop: Rect): Shot => ({
  ...shot,
  width: crop.width,
  height: crop.height,
  parts: shot.parts.map((p) => ({ ...p, x: p.x - crop.x, y: p.y - crop.y })),
});

/** Keeps a crop inside the page and on whole image pixels. Cropping nothing away is no crop. */
export function snapCrop(rect: Rect, { width, height, dpr }: Pick<Shot, 'width' | 'height' | 'dpr'>): Rect | null {
  const snap = (v: number, max: number) => Math.round(Math.max(0, Math.min(v, max)) * dpr) / dpr;
  const x = snap(rect.x, width);
  const y = snap(rect.y, height);
  const out = { x, y, width: snap(rect.x + rect.width, width) - x, height: snap(rect.y + rect.height, height) - y };
  return x === 0 && y === 0 && out.width === width && out.height === height ? null : out;
}
