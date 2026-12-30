import { describe, expect, it } from 'vitest';
import { formatTime, layoutBar } from '../lib/compose/layout';

const measure = (text: string) => text.length * 7; // every character 7 px wide
const info = { title: 'Checkout', url: 'https://example.com/a?b=1', time: '30 Dec 2026, 19:42:08 UTC+05:30' };
const lines = (bar: ReturnType<typeof layoutBar>, role: string) => bar.texts.filter((t) => t.role === role);

describe('info bar layout', () => {
  it('is 84 px tall with a one-line title and address, matching the design', () => {
    const bar = layoutBar(info, 760, measure);
    expect(bar.height).toBe(84);
    expect(bar.field).toEqual({ x: 12, y: 40, width: 736, height: 32, radius: 16 });
    expect(lines(bar, 'title')[0]).toMatchObject({ text: 'Checkout', x: 18, y: 10 });
    expect(lines(bar, 'time')[0]).toMatchObject({ text: info.time, x: 742, align: 'right' });
    expect(lines(bar, 'address')[0]).toMatchObject({ x: 26, y: 47 });
  });

  it('wraps a 2,000-character address and keeps every character', () => {
    const url = 'https://example.com/?q=' + 'abcdefgh&'.repeat(220);
    const bar = layoutBar({ ...info, url }, 760, measure);
    const address = lines(bar, 'address');
    expect(address.length).toBeGreaterThan(5);
    expect(address.map((l) => l.text).join('')).toBe(url);
    for (const line of address) expect(measure(line.text)).toBeLessThanOrEqual(708);
    expect(bar.field.height).toBe(address.length * 18 + 14);
    expect(bar.height).toBe(bar.field.y + bar.field.height + 12);
  });

  it('puts the time on its own line when the image is narrow', () => {
    const bar = layoutBar(info, 320, measure);
    expect(lines(bar, 'time')[0]!.y).toBeGreaterThan(lines(bar, 'title')[0]!.y);
    expect(lines(bar, 'time')[0]!.align).toBe('left');
  });
});

describe('bar time', () => {
  it('shows local date and time with the UTC offset', () => {
    const at = new Date(Date.UTC(2026, 11, 30, 14, 12, 8));
    // vitest runs with TZ=Asia/Kolkata
    expect(formatTime(at.getTime())).toBe('30 Dec 2026, 19:42:08 UTC+05:30');
  });
});

describe('bar options', () => {
  it('can show UTC instead of local time', () => {
    expect(formatTime(Date.UTC(2026, 11, 30, 14, 12, 8), 'utc')).toBe('30 Dec 2026, 14:12:08 UTC');
  });
});
