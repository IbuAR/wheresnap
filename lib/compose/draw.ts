import type { BarAreas, BarPart } from '../editor/model';
import type { PdfAddress } from '../export/pdf';
import type { Shot } from '../types';
import { COLORS } from './colors';
import { FONTS, layoutBar, MIN_BAR_WIDTH, type Bar, type BarInfo } from './layout';

/** Where the page region sits in the finished image, in image pixels. */
export type Composed = {
  pageLeft: number;
  pageTop: number;
  pageWidth: number;
  pageHeight: number;
  /** Where the address was drawn, in CSS pixels of the whole image. */
  address?: PdfAddress;
  /** Where the bar and its texts are, for covers over them. */
  bar?: BarAreas;
};

export type BarStyle = { position: 'top' | 'bottom'; colour: 'light' | 'dark' };

/** The bar is measured with the bundled font, so it has to be loaded first. */
const loadFonts = () => Promise.all(Object.values(FONTS).map((font) => document.fonts.load(font)));

function measureBar(ctx: CanvasRenderingContext2D, info: BarInfo, width: number): Bar {
  return layoutBar(info, width, (text, role) => {
    ctx.font = FONTS[role];
    return ctx.measureText(text).width;
  });
}

/** Draws the info bar and the page parts at full capture resolution. */
export async function compose(shot: Shot, info: BarInfo | null, canvas: HTMLCanvasElement, style: BarStyle = { position: 'top', colour: 'light' }): Promise<Composed> {
  await loadFonts();
  const px = (css: number) => Math.round(css * shot.dpr);
  const width = info ? Math.max(shot.width, MIN_BAR_WIDTH) : shot.width;

  const ctx = canvas.getContext('2d')!;
  const bar = info ? measureBar(ctx, info, width) : null;
  const barHeight = bar?.height ?? 0;

  canvas.width = px(width);
  canvas.height = px(barHeight) + px(shot.height);
  const atTop = style.position === 'top';
  const page = { pageLeft: px((width - shot.width) / 2), pageTop: atTop ? px(barHeight) : 0, pageWidth: px(shot.width), pageHeight: px(shot.height) };
  // Behind a page narrower than the bar.
  if (info) {
    ctx.fillStyle = COLORS[`bar-${style.colour}-bg`];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (bar) paintBar(ctx, bar, shot.dpr, style.colour, atTop ? 0 : page.pageHeight);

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
  if (!bar || !info) return page;
  const top = atTop ? 0 : shot.height;
  const area = { x: 0, y: top, width, height: barHeight };
  return { ...page, address: addressOf(ctx, bar, info.url, top), bar: areasOf(ctx, bar, area) };
}

function areasOf(ctx: CanvasRenderingContext2D, bar: Bar, area: BarAreas['area']): BarAreas {
  const around = (role: BarPart) => {
    ctx.save();
    ctx.font = FONTS[role];
    const boxes = bar.texts.filter((t) => t.role === role).map((t) => {
      const width = ctx.measureText(t.text).width;
      return { left: t.align === 'right' ? t.x - width : t.x, right: t.align === 'right' ? t.x : t.x + width, top: t.y, bottom: t.y + t.lineHeight };
    });
    ctx.restore();
    // A little over, for letters that reach past their measure.
    const x = Math.min(...boxes.map((b) => b.left)) - 2;
    const y = Math.min(...boxes.map((b) => b.top));
    return { x, y: y + area.y, width: Math.max(...boxes.map((b) => b.right)) + 2 - x, height: Math.max(...boxes.map((b) => b.bottom)) - y };
  };
  return { area, title: around('title'), time: around('time'), address: { ...bar.field, y: bar.field.y + area.y } };
}

function addressOf(ctx: CanvasRenderingContext2D, bar: Bar, url: string, top: number): PdfAddress {
  ctx.save();
  ctx.font = FONTS.address;
  const lines = bar.texts.filter((t) => t.role === 'address').map((t) => ({ text: t.text, x: t.x, y: t.y + top, width: ctx.measureText(t.text).width }));
  ctx.restore();
  return { url, lines, field: { ...bar.field, y: bar.field.y + top } };
}

/** The bar on its own, drawn by the same code as the export. */
export async function drawBarPreview(canvas: HTMLCanvasElement, info: BarInfo, width: number, colour: BarStyle['colour']) {
  await loadFonts();
  const ctx = canvas.getContext('2d')!;
  const bar = measureBar(ctx, info, width);
  const dpr = devicePixelRatio;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(bar.height * dpr);
  paintBar(ctx, bar, dpr, colour, 0);
}

function paintBar(ctx: CanvasRenderingContext2D, bar: Bar, dpr: number, colour: BarStyle['colour'], top: number) {
  ctx.save();
  ctx.translate(0, top);
  ctx.fillStyle = COLORS[`bar-${colour}-bg`];
  ctx.fillRect(0, 0, ctx.canvas.width, Math.round(bar.height * dpr));
  ctx.scale(dpr, dpr);
  ctx.fillStyle = COLORS[`bar-${colour}-field`];
  ctx.beginPath();
  ctx.roundRect(bar.field.x, bar.field.y, bar.field.width, bar.field.height, bar.field.radius);
  ctx.fill();
  ctx.textBaseline = 'middle';
  for (const t of bar.texts) {
    ctx.fillStyle = colour === 'dark' && t.role === 'address' ? COLORS['bar-dark-field-ink'] : COLORS[`bar-${colour}-ink`];
    ctx.font = FONTS[t.role];
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y + t.lineHeight / 2);
  }
  ctx.restore();
}
