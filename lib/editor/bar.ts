/*
 * A cover over the info bar hides a piece of text, not a place: a crop draws the bar again, maybe
 * narrower and wrapped differently. So such a cover remembers what it covered and keeps it covered.
 */
import { boundsOf, clipped, overlaps, type BarAreas, type BarPart, type Mark, type Point, type Rect } from './model';

const onPage = (area: Rect, origin: Point): Rect => ({ ...area, x: area.x - origin.x, y: area.y - origin.y });

/** Notes what of the bar a new or moved cover is over, in the layout the user sees. */
export function placeOnBar(mark: Mark, bar: BarAreas | undefined, origin: Point, crop: Rect | null): Mark {
  if (mark.type !== 'hide' || !bar) return mark;
  const plain = { ...mark };
  delete plain.onBar;
  if (!overlaps(plain, onPage(bar.area, origin))) return plain;
  const parts = (['title', 'time', 'address'] as const).filter((p: BarPart) => overlaps(plain, onPage(bar[p], origin)));
  return { ...plain, onBar: { parts, crop } };
}

/** The boxes, in page coordinates, that a cover paints over in the layout being drawn. */
export function coverBoxes(mark: Mark & { type: 'hide' }, clip: Rect | null, bar: BarAreas | undefined, origin: Point): Rect[] {
  const placed = mark.onBar;
  if (!placed) return [clipped(mark, clip)];
  // The layout it was drawn on: exactly where the user put it, not cut off at the page's edge.
  if (JSON.stringify(placed.crop) === JSON.stringify(clip)) return [mark];
  const page = clipped(clipped(mark, placed.crop), clip);
  return [page, ...(bar ? placed.parts.map((p) => onPage(bar[p], origin)) : [])];
}

/** Whether any of a mark is drawn under this crop. What is not can't be picked, though it may lie over the bar. */
export function visible(mark: Mark, clip: Rect | null, bar: BarAreas | undefined, origin: Point): boolean {
  if (mark.type === 'hide' && mark.onBar) return coverBoxes(mark, clip, bar, origin).some((b) => b.width > 0 && b.height > 0);
  return !clip || overlaps(boundsOf(mark), clip);
}

/** The mark as an edit starts from it: covering at least every box it paints in the layout on screen. */
export function shownAs(mark: Mark, clip: Rect | null, bar: BarAreas | undefined, origin: Point): Mark {
  if (mark.type !== 'hide' || !mark.onBar) return mark;
  const boxes = coverBoxes(mark, clip, bar, origin).filter((b) => b.width > 0 && b.height > 0);
  if (!boxes.length || boxes[0] === mark) return mark;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const width = Math.max(...boxes.map((b) => b.x + b.width)) - x;
  const height = Math.max(...boxes.map((b) => b.y + b.height)) - y;
  return { id: mark.id, type: 'hide', style: mark.style, x, y, width, height };
}

/**
 * What a cover over the bar hid of the page outside the crop now in effect. An edit starts from what is
 * on screen, so these stay behind as covers of their own.
 */
export function leftBehind(mark: Mark, clip: Rect | null, page: Rect): Rect[] {
  if (mark.type !== 'hide' || !mark.onBar || !clip) return [];
  const hidden = clipped(clipped(mark, mark.onBar.crop), page);
  if (hidden.width <= 0 || hidden.height <= 0) return [];
  const right = hidden.x + hidden.width;
  const bottom = hidden.y + hidden.height;
  const top = Math.max(hidden.y, clip.y);
  const middle = Math.min(bottom, clip.y + clip.height) - top;
  return [
    { x: hidden.x, y: hidden.y, width: hidden.width, height: Math.min(bottom, clip.y) - hidden.y },
    { x: hidden.x, y: Math.max(hidden.y, clip.y + clip.height), width: hidden.width, height: bottom - Math.max(hidden.y, clip.y + clip.height) },
    { x: hidden.x, y: top, width: Math.min(right, clip.x) - hidden.x, height: middle },
    { x: Math.max(hidden.x, clip.x + clip.width), y: top, width: right - Math.max(hidden.x, clip.x + clip.width), height: middle },
  ].filter((r) => r.width > 0 && r.height > 0);
}
