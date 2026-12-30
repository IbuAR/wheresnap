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

// Chrome titles an untitled local file by its name, query and all.
describe('hiding the query of an untitled local file', () => {
  it.each([
    ['untitled.html?token=abc', 'file:///tmp/untitled.html?token=abc', 'untitled.html'],
    ['my page.html#secret', 'file:///tmp/my%20page.html#secret', 'my page.html'],
    ['a#1.html?token=abc', 'file:///tmp/a%231.html?token=abc', 'a#1.html'],
  ])('turns the title "%s" into the file name', (title, url, name) => expect(safeTitle(title, url)).toBe(name));

  // Chromium's own titles for these names keep some characters escaped.
  it.each([
    ['a%231.html?token=abc', 'file:///tmp/a%231.html?token=abc', 'a%231.html'],
    ['100%25.html?token=abc', 'file:///tmp/100%25.html?token=abc', '100%25.html'],
    ['a;b%5B1%5D.html?token=abc', 'file:///tmp/a;b%5B1%5D.html?token=abc', 'a;b%5B1%5D.html'],
  ])('strips the query from the escaped title "%s"', (title, url, bare) => expect(safeTitle(title, url)).toBe(bare));

  it('leaves an ordinary title of a local file alone', () => {
    expect(safeTitle('Why? A guide', 'file:///tmp/why.html?x=1')).toBe('Why? A guide');
  });
});

it('keeps a title when the file address cannot be decoded', () => {
  expect(safeTitle('50%.html?x', 'file:///tmp/50%.html?x')).toBe('50%.html');
});
