import { describe, expect, it } from 'vitest';
import { whenLabel } from '../lib/store/when';

// Vitest runs in Asia/Kolkata (UTC+05:30).
const now = Date.UTC(2026, 11, 30, 15, 0);

describe('when a screenshot was taken', () => {
  it('says today, yesterday, or the date', () => {
    expect(whenLabel(Date.UTC(2026, 11, 30, 14, 12), now)).toBe('Today, 19:42');
    expect(whenLabel(Date.UTC(2026, 11, 29, 6, 0), now)).toBe('Yesterday, 11:30');
    expect(whenLabel(Date.UTC(2026, 11, 28, 3, 44), now)).toBe('28 Dec 2026, 09:14');
  });
});
