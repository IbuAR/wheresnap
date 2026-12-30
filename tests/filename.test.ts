import { describe, expect, it } from 'vitest';
import { defaultName, fileName, safeName, unknownPart } from '../lib/export/filename';

const at = Date.UTC(2026, 11, 30, 14, 12, 8); // 19:42:08 in Asia/Kolkata

describe('file names', () => {
  it('default to domain, date and time', () => {
    expect(defaultName('https://staging.fernhill.example/checkout?step=1', at)).toBe('staging.fernhill.example_2026-12-30_19-42-08');
    expect(defaultName('file:///tmp/a.html', at)).toBe('page_2026-12-30_19-42-08');
  });

  it('never contain characters that are illegal on Windows, macOS or Linux', () => {
    expect(safeName('a<b>c:d"e/f\\g|h?i*j\u0001k')).toBe('a-b-c-d-e-f-g-h-i-j-k');
    expect(safeName('  ..hidden. ')).toBe('hidden');
    expect(safeName('CON')).toBe('CON_');
    expect(safeName('x'.repeat(400))).toHaveLength(180);
    expect(safeName(' / ')).toBe('screenshot');
  });

  it('drop the invisible and leading characters that downloads refuse', () => {
    expect(safeName('~a\u200Db\u200Ec\u0085d\uFFFFe')).toBe('abcde');
    expect(safeName('👩\u200D💻 notes')).toBe('👩💻 notes');
    // Never half a character at the cut.
    expect(safeName('x'.repeat(179) + '😀y')).toBe('x'.repeat(179) + '😀');
  });
});

describe('file name pattern', () => {
  const about = { url: 'https://shop.example/x?y=1', title: 'Pay: 1/2 | Shop', time: at, mode: 'full' as const };

  it('fills domain, title, date, time and mode', () => {
    expect(fileName('{mode}-{domain} {title} {date} {time}', about)).toBe('full-shop.example Pay- 1-2 - Shop 2026-12-30 19-42-08');
  });

  it('names the first part it does not know', () => {
    expect(unknownPart('{domain}_{when}_{who}')).toBe('{when}');
    expect(unknownPart('{domain}_{title}_{date}_{time}_{mode} literal')).toBeUndefined();
  });
});
