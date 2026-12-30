/** Removes everything from the first ? or #, which can hold private details. */
export const stripQuery = (url: string) => url.replace(/[?#].*$/s, '');
