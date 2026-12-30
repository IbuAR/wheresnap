const two = (n: number) => String(n).padStart(2, '0');

export const EXTENSIONS = { png: 'png', jpeg: 'jpg', pdf: 'pdf' } as const;

export const domainOf = (url: string) => (URL.canParse(url) && new URL(url).hostname) || 'page';

/** Local date and time, in a form every file system accepts. */
export function stamp(ms: number) {
  const d = new Date(ms);
  return {
    date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
    time: `${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`,
  };
}

/** A name without the extension that is legal on Windows, macOS and Linux. */
export function safeName(name: string): string {
  const clean = name
    // eslint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '-')
    .slice(0, 180)
    .replace(/^[\s.-]+|[\s.-]+$/g, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean)) return `${clean}_`;
  return clean || 'screenshot';
}

export function defaultName(url: string, ms: number): string {
  const { date, time } = stamp(ms);
  return safeName(`${domainOf(url)}_${date}_${time}`);
}
