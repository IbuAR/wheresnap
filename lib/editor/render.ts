import Konva from 'konva';
import type { Mark, Point, Rect } from './model';
import { shapeFor } from './shapes';

/** The image to export: a copy of the composed image with the marks flattened into its pixels. */
/** `clip` keeps the marks of a cropped capture off the bar. */
export function flatten(base: HTMLCanvasElement, marks: Mark[], origin: Point, dpr: number, clip: Rect | null = null): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = base.width;
  out.height = base.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(base, 0, 0);
  if (!marks.length) return out;

  const size = { width: base.width / dpr, height: base.height / dpr };
  const stage = new Konva.Stage({ container: document.createElement('div'), ...size });
  const layer = new Konva.Layer();
  const page = new Konva.Group({ ...origin, ...(clip && { clipX: clip.x, clipY: clip.y, clipWidth: clip.width, clipHeight: clip.height }) });
  for (const mark of marks) page.add(shapeFor(mark));
  layer.add(page);
  stage.add(layer);
  ctx.drawImage(layer.toCanvas({ x: 0, y: 0, ...size, pixelRatio: dpr }), 0, 0, out.width, out.height);
  stage.destroy();
  return out;
}
