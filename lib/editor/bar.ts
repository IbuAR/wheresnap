/*
 * A cover over the info bar hides a piece of text, not a place: a crop draws the bar again, maybe
 * narrower and wrapped differently. So such a cover remembers what it covered and keeps it covered.
 */
import { clipped, overlaps, type BarAreas, type BarPart, type Mark, type Point, type Rect } from './model';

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
