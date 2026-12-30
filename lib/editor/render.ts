import Konva from 'konva';
import { coverPatch, pixelRect } from './cover';
import type { Hide, Mark, Point, Rect } from './model';
import { shapeFor } from './shapes';

/** The part of a box a crop leaves in view. */
export function clipped(box: Rect, clip: Rect | null): Rect {
  if (!clip) return box;
  const x = Math.max(box.x, clip.x);
  const y = Math.max(box.y, clip.y);
  return { x, y, width: Math.max(0, Math.min(box.x + box.width, clip.x + clip.width) - x), height: Math.max(0, Math.min(box.y + box.height, clip.y + clip.height) - y) };
}

/** Each cover as a patch of real pixels and where it goes in the image. */
export function covers(base: HTMLCanvasElement, marks: Mark[], origin: Point, dpr: number, clip: Rect | null) {
  return marks
    .filter((m): m is Hide => m.type === 'hide')
    .map((m) => ({ mark: m, rect: pixelRect(clipped(m, clip), origin, dpr, base.width, base.height) }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0)
    .map(({ mark, rect }) => ({ patch: coverPatch(base, rect, mark.style, mark.id, dpr), rect }));
}

/**
 * The image to export: a copy of the composed image with the marks flattened into its pixels.
 * Covers are written first, straight over whole pixels, so no soft edge lets the original through.
 * `clip` keeps the marks of a cropped capture off the bar.
 */
export function flatten(base: HTMLCanvasElement, marks: Mark[], origin: Point, dpr: number, clip: Rect | null = null): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = base.width;
  out.height = base.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(base, 0, 0);
  for (const { patch, rect } of covers(base, marks, origin, dpr, clip)) ctx.drawImage(patch, rect.x, rect.y);

  const drawn = marks.filter((m) => m.type !== 'hide');
  if (!drawn.length) return out;
  const size = { width: base.width / dpr, height: base.height / dpr };
  const stage = new Konva.Stage({ container: document.createElement('div'), ...size });
  const layer = new Konva.Layer();
  const page = new Konva.Group({ ...origin, ...(clip && { clipX: clip.x, clipY: clip.y, clipWidth: clip.width, clipHeight: clip.height }) });
  for (const mark of drawn) page.add(shapeFor(mark));
  layer.add(page);
  stage.add(layer);
  ctx.drawImage(layer.toCanvas({ x: 0, y: 0, ...size, pixelRatio: dpr }), 0, 0, out.width, out.height);
  stage.destroy();
  return out;
}
