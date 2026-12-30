/* Functions that run in the page. Each must be self-contained. */

type State = { x: number; y: number; styles: Map<HTMLElement, string | null>; sheet: HTMLStyleElement };

/** Remembers how the page was and stops it animating while it is captured. */
export function preparePage() {
  const g = globalThis as unknown as { __wheresnap?: State };
  const sheet = document.createElement('style');
  sheet.textContent = '*,*::before,*::after{transition:none!important;scroll-behavior:auto!important;scroll-snap-type:none!important}';
  g.__wheresnap = { x: scrollX, y: scrollY, styles: new Map(), sheet };
  document.documentElement.append(sheet);
}

export function restorePage() {
  const g = globalThis as unknown as { __wheresnap?: State };
  const state = g.__wheresnap;
  if (!state) return;
  for (const [element, style] of state.styles) {
    if (style === null) element.removeAttribute('style');
    else element.setAttribute('style', style);
  }
  scrollTo({ left: state.x, top: state.y, behavior: 'instant' });
  state.sheet.remove();
  delete g.__wheresnap;
}
