/** Both browsers encode 32,767 px high canvases (measured in T2); this leaves room for the info bar. */
export const MAX_PAGE_PIXELS = 30000;

export const maxPageHeight = (dpr: number) => Math.floor(MAX_PAGE_PIXELS / dpr);
