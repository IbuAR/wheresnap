import { describe, expect, it } from 'vitest';
import { safeTitle, stripQuery } from '../lib/address';

describe('hiding the query', () => {
  it.each([
    ['https://example.com/a/b?token=s3cret&x=1#frag', 'https://example.com/a/b'],
    ['https://example.com/#/users/42', 'https://example.com/'],
    ['https://example.com/a', 'https://example.com/a'],
    ['file:///tmp/a.html?x', 'file:///tmp/a.html'],
  ])('turns %s into %s', (from, to) => expect(stripQuery(from)).toBe(to));
});

describe('hiding the query in a title', () => {
  it.each(['C# in depth', 'Why? A guide', 'Issue#42 fails', 'What is this?', 'example.org?q=1'])('leaves "%s" alone', (title) => {
    expect(safeTitle(title, 'https://example.com/a?token=1')).toBe(title);
  });

  // A page without a title has its address as the title, in the browser's own spelling.
  it.each([
    ['example.com/a?token=1', 'https://example.com/a?token=1', 'example.com/a'],
    ['https://example.com/a?token=1#x', 'https://example.com/a?token=1#x', 'https://example.com/a'],
    ['example.com/?token=1', 'https://www.example.com/?token=1', 'example.com/'],
    ['localhost:4321/a b?q=a b', 'http://localhost:4321/a%20b?q=a%20b', 'localhost:4321/a b'],
    ['bücher.example/x?token=1', 'https://xn--bcher-kva.example/x?token=1', 'bücher.example/x'],
    ['/tmp/a.html?token=1', 'file:///tmp/a.html?token=1', '/tmp/a.html'],
  ])('strips "%s"', (title, url, expected) => expect(safeTitle(title, url)).toBe(expected));
});
