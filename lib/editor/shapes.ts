import Konva from 'konva';
import { COLORS } from '../compose/colors';
import type { Colour, Hide, Mark } from './model';

export const inkOf = (colour: Colour) => COLORS[`mark-${colour}`];

const padding = (fontSize: number) => ({ x: fontSize * 1.1, y: fontSize * 0.75 });
const lettering = (fontSize: number) => ({ fontSize, fontFamily: 'Overpass, sans-serif', fontStyle: '600', lineHeight: 1.3 });

/** The size of the box that holds these words. */
export function textBox(text: string, fontSize: number) {
  const node = new Konva.Text({ text, ...lettering(fontSize) });
  const pad = padding(fontSize);
  const size = { width: node.width() + pad.x * 2, height: node.height() + pad.y * 2 };
  node.destroy();
  return size;
}

/** The one way a mark is drawn, on screen and in the export. Positions are in page coordinates. */
export function shapeFor(mark: Exclude<Mark, Hide>): Konva.Group {
  const group = new Konva.Group({ id: mark.id, name: 'mark' });
  if (mark.type === 'text') {
    const { x, y, width, height, fontSize } = mark;
    const pad = padding(fontSize);
    group.add(new Konva.Rect({ x, y, width, height, fill: inkOf(mark.colour), cornerRadius: 4 }));
    group.add(new Konva.Text({ x: x + pad.x, y: y + pad.y, text: mark.text, ...lettering(fontSize), fill: mark.colour === 'yellow' ? COLORS['mark-black'] : '#ffffff' }));
    return group;
  }
  if (mark.type === 'highlight') {
    const { x, y, width, height } = mark;
    // See-through, so what is underneath can still be read.
    group.add(new Konva.Rect({ x, y, width, height, fill: inkOf(mark.colour), opacity: 0.4 }));
    return group;
  }
  const { from, to, width } = mark;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = 8 + width * 2;
  const wing = (turn: number) => [to.x - head * Math.cos(angle + turn), to.y - head * Math.sin(angle + turn)];
  const stroke = { stroke: inkOf(mark.colour), strokeWidth: width, lineCap: 'round', lineJoin: 'round', hitStrokeWidth: Math.max(16, width) } as const;
  group.add(new Konva.Line({ points: [from.x, from.y, to.x, to.y], ...stroke }));
  group.add(new Konva.Line({ points: [...wing(0.55), to.x, to.y, ...wing(-0.55)], ...stroke }));
  return group;
}
