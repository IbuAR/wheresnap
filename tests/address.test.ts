import { describe, expect, it } from 'vitest';
import { stripQuery } from '../lib/address';

describe('hiding the query', () => {
  it.each([
    ['https://example.com/a/b?token=s3cret&x=1#frag', 'https://example.com/a/b'],
    ['https://example.com/#/users/42', 'https://example.com/'],
    ['https://example.com/a', 'https://example.com/a'],
    ['file:///tmp/a.html?x', 'file:///tmp/a.html'],
  ])('turns %s into %s', (from, to) => expect(stripQuery(from)).toBe(to));
});
