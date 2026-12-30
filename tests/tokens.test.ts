import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Rgba = { r: number; g: number; b: number };
const json = JSON.parse(readFileSync('design/tokens.json', 'utf8'));
const data = json.meta ?? json;
const css = existsSync('lib/ui/tokens.css') ? readFileSync('lib/ui/tokens.css', 'utf8') : '';
const [light = '', dark = ''] = css.split('@media (prefers-color-scheme: dark)');

const hex = ({ r, g, b }: Rgba) => '#' + [r, g, b].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
const read = (block: string, name: string) => new RegExp(`--${name.replace('/', '-')}:\\s*([^;]+);`).exec(block)?.[1]?.toLowerCase();

describe('design tokens', () => {
  type Variable = { name: string; variableCollectionId: string; valuesByMode: Record<string, number | Rgba> };
  const variables = Object.values(data.variables) as Variable[];
  it.each(variables.map((v) => [v.name, v]))('%s matches the design file', (name, v) => {
    const collection = data.variableCollections[v.variableCollectionId];
    const modes = collection.modes as { modeId: string; name: string }[];
    const value = (mode: number): string => {
      const raw = v.valuesByMode[modes[mode]!.modeId];
      return typeof raw === 'number' ? `${raw}px` : hex(raw as Rgba);
    };
    expect(read(light, name as string)).toBe(value(0));
    if (modes.length > 1) expect(read(dark, name as string)).toBe(value(1));
  });
});
