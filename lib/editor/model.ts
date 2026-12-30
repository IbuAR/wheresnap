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
