/*
 * Marks are data, kept apart from the image. Coordinates are CSS pixels of the captured page,
 * from its top-left corner before any crop, so a crop never moves a mark on the page.
 */
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type Colour = 'red' | 'blue' | 'green' | 'yellow' | 'black';

export type Arrow = { id: string; type: 'arrow'; from: Point; to: Point; colour: Colour; width: number };
/** x, y, width and height are the coloured box behind the words. */
export type Text = { id: string; type: 'text'; text: string; colour: Colour; fontSize: number } & Rect;
export type Highlight = { id: string; type: 'highlight'; colour: Colour } & Rect;
export type BarPart = 'title' | 'time' | 'address';
/** Where the info bar and its texts are in a drawn image, in CSS pixels of the image. */
export type BarAreas = Record<'area' | BarPart, Rect>;
/** `onBar` is set on a cover over the bar: what it covered, and the crop it was drawn under. */
export type Hide = { id: string; type: 'hide'; style: 'solid' | 'pixels'; onBar?: { parts: BarPart[]; crop: Rect | null } } & Rect;
export type Mark = Arrow | Text | Highlight | Hide;

export type Doc = { marks: Mark[]; crop: Rect | null };
export type History = { past: Doc[]; present: Doc; future: Doc[] };

export const newHistory = (): History => ({ past: [], present: { marks: [], crop: null }, future: [] });
export const change = (h: History, next: Doc): History => ({ past: [...h.past, h.present], present: next, future: [] });
export const undo = (h: History): History =>
  h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] } : h;
export const redo = (h: History): History =>
  h.future.length ? { past: [...h.past, h.present], present: h.future[0]!, future: h.future.slice(1) } : h;

export const addMark = (doc: Doc, mark: Mark): Doc => ({ ...doc, marks: [...doc.marks, mark] });
export const replaceMark = (doc: Doc, mark: Mark): Doc => ({ ...doc, marks: doc.marks.map((m) => (m.id === mark.id ? mark : m)) });
export const removeMark = (doc: Doc, id: string): Doc => ({ ...doc, marks: doc.marks.filter((m) => m.id !== id) });

export const rectOf = (a: Point, b: Point): Rect => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) });
export const inside = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

export const boundsOf = (mark: Mark): Rect =>
  mark.type === 'arrow' ? rectOf(mark.from, mark.to) : { x: mark.x, y: mark.y, width: mark.width, height: mark.height };

/** The mark as it looks when its box changes from one shape to another. A box dragged inside out flips it. */
export function reshape(mark: Mark, from: Rect, to: Rect): Mark {
  if (mark.type === 'arrow') {
    const along = (v: number, a: number, size: number, b: number, next: number) => (size ? b + ((v - a) * next) / size : b + (v - a));
    const map = (p: Point) => ({ x: along(p.x, from.x, from.width, to.x, to.width), y: along(p.y, from.y, from.height, to.y, to.height) });
    return { ...mark, from: map(mark.from), to: map(mark.to) };
  }
  if (mark.type !== 'text') return { ...mark, ...rectOf(to, { x: to.x + to.width, y: to.y + to.height }) };
  // Letters aren't stretched: the box keeps its shape and follows the dragged height.
  const scale = from.height ? Math.max(0.2, Math.abs(to.height) / from.height) : 1;
  return { ...mark, x: to.x, y: to.y, width: from.width * scale, height: from.height * scale, fontSize: mark.fontSize * scale };
}

export function moveMark(mark: Mark, dx: number, dy: number): Mark {
  const box = boundsOf(mark);
  return reshape(mark, box, { ...box, x: box.x + dx, y: box.y + dy });
}

/** Whether a point is on the mark, allowing `slack` around thin lines. */
export function hits(mark: Mark, p: Point, slack: number): boolean {
  if (mark.type !== 'arrow') return inside(boundsOf(mark), p);
  const { from, to } = mark;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const t = Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - from.x - t * dx, p.y - from.y - t * dy) <= Math.max(slack, mark.width / 2);
}

/** The part of a box a crop leaves in view. */
export function clipped(box: Rect, clip: Rect | null): Rect {
  if (!clip) return box;
  const x = Math.max(box.x, clip.x);
  const y = Math.max(box.y, clip.y);
  return { x, y, width: Math.max(0, Math.min(box.x + box.width, clip.x + clip.width) - x), height: Math.max(0, Math.min(box.y + box.height, clip.y + clip.height) - y) };
}

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
