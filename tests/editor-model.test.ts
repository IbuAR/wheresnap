import { describe, expect, it } from 'vitest';
import { addMark, boundsOf, change, hits, moveMark, newHistory, redo, removeMark, replaceMark, reshape, undo, type Mark } from '../lib/editor/model';

const arrow: Mark = { id: 'a', type: 'arrow', from: { x: 10, y: 10 }, to: { x: 50, y: 40 }, colour: 'red', width: 4 };

describe('editor history', () => {
  it('undoes and redoes adding a mark', () => {
    let h = newHistory();
    h = change(h, addMark(h.present, arrow));
    expect(h.present.marks).toEqual([arrow]);
    h = undo(h);
    expect(h.present.marks).toEqual([]);
    h = redo(h);
    expect(h.present.marks).toEqual([arrow]);
  });

  it('forgets what was undone once something new is done', () => {
    let h = newHistory();
    h = change(h, addMark(h.present, arrow));
    h = undo(h);
    h = change(h, addMark(h.present, { ...arrow, id: 'b' }));
    expect(redo(h).present.marks.map((m) => m.id)).toEqual(['b']);
  });
});

describe('changing a mark', () => {
  const box = { x: 10, y: 10, width: 40, height: 30 };

  it('moves and resizes an arrow through its box', () => {
    expect(boundsOf(arrow)).toEqual(box);
    expect(moveMark(arrow, 5, -5)).toMatchObject({ from: { x: 15, y: 5 }, to: { x: 55, y: 35 } });
    expect(reshape(arrow, box, { x: 10, y: 10, width: 80, height: 60 })).toMatchObject({ from: { x: 10, y: 10 }, to: { x: 90, y: 70 } });
  });

  it('can be undone', () => {
    let h = change(newHistory(), addMark(newHistory().present, arrow));
    h = change(h, replaceMark(h.present, moveMark(arrow, 5, 0)));
    h = change(h, removeMark(h.present, 'a'));
    expect(h.present.marks).toEqual([]);
    expect(undo(h).present.marks).toEqual([moveMark(arrow, 5, 0)]);
    expect(undo(undo(h)).present.marks).toEqual([arrow]);
  });

  it('is found by pointing at it, not at the empty part of its box', () => {
    expect(hits(arrow, { x: 30, y: 25 }, 6)).toBe(true);
    expect(hits(arrow, { x: 45, y: 14 }, 6)).toBe(false);
  });
});

describe('text marks', () => {
  const text: Mark = { id: 't', type: 'text', x: 20, y: 20, width: 100, height: 30, text: 'Broken', colour: 'red', fontSize: 14 };

  it('keep their shape and grow their letters when resized', () => {
    expect(reshape(text, boundsOf(text), { x: 20, y: 20, width: 100, height: 60 })).toMatchObject({ x: 20, y: 20, width: 200, height: 60, fontSize: 28 });
    expect(moveMark(text, 3, 4)).toMatchObject({ x: 23, y: 24, width: 100, height: 30 });
  });

  it('are found anywhere in their box', () => {
    expect(hits(text, { x: 110, y: 45 }, 4)).toBe(true);
    expect(hits(text, { x: 130, y: 45 }, 4)).toBe(false);
  });
});
