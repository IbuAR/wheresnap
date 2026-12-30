import { describe, expect, it } from 'vitest';
import { isBlocked } from '../lib/capture/errors';

describe('blocked pages', () => {
  it.each([
    'chrome://settings/', 'about:addons', 'edge://flags', 'view-source:https://example.com', 'data:text/html,hi',
    'chrome-extension://abc/page.html', 'moz-extension://abc/page.html', 'https://chromewebstore.google.com/detail/x',
    'https://chrome.google.com/webstore/category/extensions', 'https://addons.mozilla.org/en-GB/firefox/', '', undefined,
  ])('include %s', (url) => expect(isBlocked(url)).toBe(true));

  it.each(['https://example.com/', 'http://localhost:4321/a.html', 'file:///tmp/a.html', 'https://chrome.google.com/'])('do not include %s', (url) =>
    expect(isBlocked(url)).toBe(false),
  );
});
