import { describe, expect, it } from 'vitest';
import { addMark, change, newHistory, redo, undo, type Mark } from '../lib/editor/model';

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
