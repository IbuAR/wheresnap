import Konva from 'konva';
import { COLORS } from '../compose/colors';
import type { Colour, Mark } from './model';

export const inkOf = (colour: Colour) => COLORS[`mark-${colour}`];

/** The one way a mark is drawn, on screen and in the export. Positions are in page coordinates. */
export function shapeFor(mark: Mark): Konva.Group {
  const group = new Konva.Group({ id: mark.id, name: 'mark' });
  const { from, to, width } = mark;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = 8 + width * 2;
  const wing = (turn: number) => [to.x - head * Math.cos(angle + turn), to.y - head * Math.sin(angle + turn)];
  const stroke = { stroke: inkOf(mark.colour), strokeWidth: width, lineCap: 'round', lineJoin: 'round', hitStrokeWidth: Math.max(16, width) } as const;
  group.add(new Konva.Line({ points: [from.x, from.y, to.x, to.y], ...stroke }));
  group.add(new Konva.Line({ points: [...wing(0.55), to.x, to.y, ...wing(-0.55)], ...stroke }));
  return group;
}
