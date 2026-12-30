import type { Shot } from '../types';
import { COLORS } from './colors';
import { FONTS, layoutBar, MIN_BAR_WIDTH, type BarInfo } from './layout';

/** Where the page region sits in the finished image, in image pixels. */
export type Composed = { pageLeft: number; pageTop: number; pageWidth: number; pageHeight: number };

/** Draws the info bar and the page parts at full capture resolution. */
export async function compose(shot: Shot, info: BarInfo, canvas: HTMLCanvasElement): Promise<Composed> {
  // The bar is measured with the bundled font, so it has to be loaded first.
  await Promise.all(Object.values(FONTS).map((font) => document.fonts.load(font)));
  const px = (css: number) => Math.round(css * shot.dpr);
  const width = Math.max(shot.width, MIN_BAR_WIDTH);

  const ctx = canvas.getContext('2d')!;
  const bar = layoutBar(info, width, (text, role) => {
    ctx.font = FONTS[role];
    return ctx.measureText(text).width;
  });

  canvas.width = px(width);
  canvas.height = px(bar.height) + px(shot.height);
  const page = { pageLeft: px((width - shot.width) / 2), pageTop: px(bar.height), pageWidth: px(shot.width), pageHeight: px(shot.height) };

  ctx.fillStyle = COLORS['bar-light-bg'];
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(shot.dpr, shot.dpr);
  ctx.fillStyle = COLORS['bar-light-field'];
  ctx.beginPath();
  ctx.roundRect(bar.field.x, bar.field.y, bar.field.width, bar.field.height, bar.field.radius);
  ctx.fill();
  ctx.fillStyle = COLORS['bar-light-ink'];
  ctx.textBaseline = 'middle';
  for (const t of bar.texts) {
    ctx.font = FONTS[t.role];
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y + t.lineHeight / 2);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(page.pageLeft, page.pageTop, page.pageWidth, page.pageHeight);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  for (const part of shot.parts) {
    const bitmap = await createImageBitmap(part.blob);
    ctx.drawImage(bitmap, page.pageLeft + px(part.x), page.pageTop + px(part.y));
    bitmap.close();
  }
  ctx.restore();
  return page;
}
