import { describe, expect, it } from 'vitest';
import { defaultName, safeName } from '../lib/export/filename';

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
});
