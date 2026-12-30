import type { Colour } from '../../lib/editor/model';

export type Tool = 'select' | 'arrow' | 'text' | 'highlight';
export type Settings = { colours: Record<'arrow' | 'text' | 'highlight', Colour>; thickness: number; fontSize: number };
