import type { Shot } from '../types';

export type Composed = { canvas: HTMLCanvasElement; pageTop: number; pageHeight: number };

/** Draws the page parts at full capture resolution. */
export async function compose(shot: Shot, canvas = document.createElement('canvas')): Promise<Composed> {
  const px = (css: number) => Math.round(css * shot.dpr);
  canvas.width = px(shot.width);
  canvas.height = px(shot.height);
  const ctx = canvas.getContext('2d')!;
  for (const part of shot.parts) {
    const bitmap = await createImageBitmap(part.blob);
    ctx.drawImage(bitmap, px(part.x), px(part.y));
    bitmap.close();
  }
  return { canvas, pageTop: 0, pageHeight: canvas.height };
}
