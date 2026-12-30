import type { Colour } from '../../lib/editor/model';

export type Tool = 'select' | 'arrow';
export type Settings = { colour: Colour; thickness: number };
