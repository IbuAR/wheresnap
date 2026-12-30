/** Removes everything from the first ? or #, which can hold private details. */
export const stripQuery = (url: string) => url.replace(/[?#].*$/s, '');

/** Host and path as compared, so the browser's spelling of an address matches the address. */
function place(address: string) {
  const { host, pathname } = new URL(address);
  return host.replace(/^www\./, '') + decodeURI(pathname).replace(/\/$/, '');
}

/**
 * A page without a title has its address as the title, sometimes without the scheme. Only such a title
 * loses its query: an ordinary one holding ? or # is left alone.
 */
export function safeTitle(title: string, url: string): string {
  const bare = stripQuery(title);
  if (bare === title) return title;
  const scheme = /^[a-z][\w+.-]*:\/\//i.test(bare) ? '' : url.startsWith('file:') ? 'file://' : `${url.split(':')[0]}://`;
  try {
    return place(scheme + bare) === place(url) ? bare : title;
  } catch {
    return title;
  }
}
