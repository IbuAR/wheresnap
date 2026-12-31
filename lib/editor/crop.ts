import type { PdfAddress } from '../export/pdf';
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

/** A reopened screenshot's address is part of its picture, so it moves with a crop, or goes with what is cut. */
export function shiftAddress(address: PdfAddress | undefined, crop: Rect | null): PdfAddress | undefined {
  if (!address || !crop) return address;
  const { field } = address;
  if (field.x < crop.x || field.y < crop.y || field.x + field.width > crop.x + crop.width || field.y + field.height > crop.y + crop.height) return undefined;
  const move = <T extends { x: number; y: number }>(at: T) => ({ ...at, x: at.x - crop.x, y: at.y - crop.y });
  return { url: address.url, field: move(field), lines: address.lines.map(move) };
}
