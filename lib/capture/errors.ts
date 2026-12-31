/** Pages the browsers don't let extensions read or capture. */
const STORES = ['chromewebstore.google.com', 'addons.mozilla.org'];

export function isBlocked(url: string | undefined): boolean {
  if (!url || !URL.canParse(url)) return true;
  const { protocol, hostname, pathname } = new URL(url);
  if (!['http:', 'https:', 'file:'].includes(protocol)) return true;
  return STORES.includes(hostname) || (hostname === 'chrome.google.com' && pathname.startsWith('/webstore'));
}

export type FailReason = 'blocked' | 'changed';

export const FAILURES: Record<FailReason, string> = {
  blocked: 'Your browser doesn’t allow captures on this page. Open a regular web page and try again.',
  changed: 'The page changed before the capture finished. Nothing was saved.',
};

/** Thrown when the page under capture navigates, reloads or loses focus. */
export class PageChanged extends Error {}
