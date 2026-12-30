import Konva from 'konva';
import { coverPatch, pixelRect } from './cover';
import { coverBoxes } from './bar';
import type { BarAreas, Hide, Mark, Point, Rect } from './model';
import { shapeFor } from './shapes';

/** Each cover as a patch of real pixels and where it goes in the image. */
export function covers(base: HTMLCanvasElement, marks: Mark[], origin: Point, dpr: number, clip: Rect | null, bar?: BarAreas) {
  return marks
    .filter((m): m is Hide => m.type === 'hide')
    .flatMap((m) => coverBoxes(m, clip, bar, origin).map((box) => ({ mark: m, rect: pixelRect(box, origin, dpr, base.width, base.height) })))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0)
    .map(({ mark, rect }) => ({ patch: coverPatch(base, rect, mark.style, mark.id, dpr), rect }));
}

/**
 * The image to export: a copy of the composed image with the marks flattened into its pixels.
 * Covers are written first, straight over whole pixels, so no soft edge lets the original through.
 * `clip` keeps the marks of a cropped capture off the bar.
 */
export function flatten(base: HTMLCanvasElement, marks: Mark[], origin: Point, dpr: number, clip: Rect | null = null, bar?: BarAreas): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = base.width;
  out.height = base.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(base, 0, 0);
  for (const { patch, rect } of covers(base, marks, origin, dpr, clip, bar)) ctx.drawImage(patch, rect.x, rect.y);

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
