/*
 * Marks are data, kept apart from the image. Coordinates are CSS pixels of the captured page,
 * from its top-left corner before any crop, so a crop never moves a mark on the page.
 */
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type Colour = 'red' | 'blue' | 'green' | 'yellow' | 'black';

export type Mark = { id: string } & ({ type: 'arrow'; from: Point; to: Point; colour: Colour; width: number });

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

export const boundsOf = (mark: Mark): Rect => rectOf(mark.from, mark.to);

/** The mark as it looks when its box changes from one shape to another. A box dragged inside out flips it. */
export function reshape(mark: Mark, from: Rect, to: Rect): Mark {
  const along = (v: number, a: number, size: number, b: number, next: number) => (size ? b + ((v - a) * next) / size : b + (v - a));
  const map = (p: Point) => ({ x: along(p.x, from.x, from.width, to.x, to.width), y: along(p.y, from.y, from.height, to.y, to.height) });
  return { ...mark, from: map(mark.from), to: map(mark.to) };
}

export function moveMark(mark: Mark, dx: number, dy: number): Mark {
  const box = boundsOf(mark);
  return reshape(mark, box, { ...box, x: box.x + dx, y: box.y + dy });
}

/** Whether a point is on the mark, allowing `slack` around thin lines. */
export function hits(mark: Mark, p: Point, slack: number): boolean {
  const { from, to } = mark;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const t = Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - from.x - t * dx, p.y - from.y - t * dy) <= Math.max(slack, mark.width / 2);
}
