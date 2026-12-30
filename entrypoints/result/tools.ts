import type { Colour } from '../../lib/editor/model';

export type Tool = 'select' | 'crop' | 'arrow' | 'text' | 'highlight' | 'hide';
export type Settings = { colours: Record<'arrow' | 'text' | 'highlight', Colour>; thickness: number; fontSize: number; cover: 'solid' | 'pixels' };
