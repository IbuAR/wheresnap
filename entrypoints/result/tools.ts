import type { Colour } from '../../lib/editor/model';

export type Tool = 'select' | 'arrow' | 'text';
export type Settings = { colours: Record<'arrow' | 'text', Colour>; thickness: number; fontSize: number };
