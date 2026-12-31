/** Where everything on the info bar goes, in CSS pixels. Pure, so it can be tested without a canvas. */
export type BarInfo = { title: string; url: string; time: string };
export type Role = 'title' | 'time' | 'address';
export type BarText = { role: Role; text: string; x: number; y: number; lineHeight: number; align: 'left' | 'right' };
export type Bar = {
  height: number;
  field: { x: number; y: number; width: number; height: number; radius: number };
  texts: BarText[];
};
export type Measure = (text: string, role: Role) => number;

export const FONTS: Record<Role, string> = {
  title: '600 15px Overpass, sans-serif',
  time: '400 13px Overpass, sans-serif',
  address: '400 13px Overpass, sans-serif',
};

/** The bar is never narrower than this, so it stays readable above a tiny selection. */
export const MIN_BAR_WIDTH = 320;

const SIDE = 12;
const TOP = 10;
const INDENT = 6;
const GAP = 8;

/** Breaks text into lines no wider than max. Prefers to break after a space or a URL separator; loses nothing. */
function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const lines: string[] = [];
  let rest = text;
  while (rest && width(rest) > max) {
    let low = 1;
    let high = rest.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (width(rest.slice(0, mid)) <= max) low = mid;
      else high = mid - 1;
    }
    const soft = /^.*[\s/?&=,;\-_.]/.exec(rest.slice(0, low))?.[0].length ?? 0;
    const cut = soft > low / 2 ? soft : low;
    lines.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) lines.push(rest);
  return lines;
}

export function layoutBar(info: BarInfo, width: number, measure: Measure): Bar {
  const texts: BarText[] = [];
  const left = SIDE + INDENT;
  const right = width - SIDE - INDENT;
  const timeWidth = measure(info.time, 'time');
  const beside = right - left - timeWidth - 16;
  // Beside the title when there is room for both, otherwise underneath.
  const inline = beside >= 180;

  let y = TOP;
  for (const line of wrap(info.title, inline ? beside : right - left, (s) => measure(s, 'title'))) {
    texts.push({ role: 'title', text: line, x: left, y, lineHeight: 22, align: 'left' });
    y += 22;
  }
  if (inline) {
    texts.push({ role: 'time', text: info.time, x: right, y: TOP + 2, lineHeight: 18, align: 'right' });
    y = Math.max(y, TOP + 22);
  } else {
    texts.push({ role: 'time', text: info.time, x: left, y, lineHeight: 18, align: 'left' });
    y += 18;
  }

  const fieldY = y + GAP;
  const address = wrap(info.url, width - 2 * SIDE - 28, (s) => measure(s, 'address'));
  address.forEach((line, i) => texts.push({ role: 'address', text: line, x: SIDE + 14, y: fieldY + 7 + i * 18, lineHeight: 18, align: 'left' }));
  const field = { x: SIDE, y: fieldY, width: width - 2 * SIDE, height: Math.max(1, address.length) * 18 + 14, radius: 16 };

  return { height: field.y + field.height + SIDE, field, texts };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/** "30 Dec 2026, 19:42:08 UTC+05:30" in the computer's time zone, or "30 Dec 2026, 14:12:08 UTC". */
export function formatTime(ms: number, zone: 'local' | 'utc' = 'local'): string {
  const d = new Date(ms);
  const offset = zone === 'utc' ? 0 : -d.getTimezoneOffset();
  // Shifting the instant lets the UTC getters read either zone.
  const at = new Date(ms + offset * 60_000);
  const sign = offset < 0 ? '-' : '+';
  const suffix = zone === 'utc' ? 'UTC' : `UTC${sign}${two(Math.floor(Math.abs(offset) / 60))}:${two(Math.abs(offset) % 60)}`;
  return `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()}, ${two(at.getUTCHours())}:${two(at.getUTCMinutes())}:${two(at.getUTCSeconds())} ${suffix}`;
}
