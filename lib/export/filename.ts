import type { CaptureMode } from '../types';

const two = (n: number) => String(n).padStart(2, '0');

export const EXTENSIONS = { png: 'png', jpeg: 'jpg', pdf: 'pdf' } as const;

export const domainOf = (url: string) => (URL.canParse(url) && new URL(url).hostname) || 'page';

/** Local date and time, in a form every file system accepts. */
export function stamp(ms: number) {
  const d = new Date(ms);
  return {
    date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
    time: `${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`,
  };
}

/** A name without the extension that is legal on Windows, macOS and Linux. */
export function safeName(name: string): string {
  const legal = name
    // Downloads refuse invisible characters: joiners, direction marks, controls and non-characters.
    .replace(/[\p{Cf}\p{Noncharacter_Code_Point}]|[\u0080-\u009f]/gu, '')
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '-');
  // By whole characters, so none is cut in half.
  const clean = Array.from(legal).slice(0, 180).join('').replace(/^[\s.~-]+|[\s.-]+$/g, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean)) return `${clean}_`;
  return clean || 'screenshot';
}

export type About = { url: string; title: string; time: number; mode: CaptureMode };

export const PARTS = ['domain', 'title', 'date', 'time', 'mode'] as const;

/** The first {part} in the pattern that means nothing, if there is one. */
export const unknownPart = (pattern: string) => pattern.match(/\{[^{}]*\}/g)?.find((p) => !(PARTS as readonly string[]).includes(p.slice(1, -1)));

export function fileName(pattern: string, { url, title, time, mode }: About): string {
  const values: Record<string, string> = { domain: domainOf(url), title, mode, ...stamp(time) };
  return safeName(pattern.replace(/\{(\w+)\}/g, (whole, part: string) => values[part] ?? whole));
}

export const defaultName = (url: string, time: number) => fileName('{domain}_{date}_{time}', { url, time, title: '', mode: 'visible' });
