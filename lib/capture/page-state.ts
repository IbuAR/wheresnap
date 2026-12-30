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
  for (const element of document.querySelectorAll<HTMLElement>('[data-wheresnap-fixed]')) delete element.dataset.wheresnapFixed;
  for (const [element, style] of state.styles) {
    if (style === null) element.removeAttribute('style');
    else element.setAttribute('style', style);
  }
  scrollTo({ left: state.x, top: state.y, behavior: 'instant' });
  state.sheet.remove();
  delete g.__wheresnap;
}

/**
 * Sticky elements go back into the normal flow, so they show once where they belong.
 * Fixed ones are shown only in the first part (those in the top half) or the last (the rest).
 */
export function hideRepeats(isFirst: boolean, isLast: boolean) {
  const state = (globalThis as unknown as { __wheresnap?: State }).__wheresnap;
  // Gone means the page was reloaded or replaced.
  if (!state) return false;
  const keep = (element: HTMLElement) => {
    if (!state.styles.has(element)) state.styles.set(element, element.getAttribute('style'));
  };
  for (const element of document.querySelectorAll<HTMLElement>('body *')) {
    const known = element.dataset.wheresnapFixed;
    const position = known ? 'fixed' : getComputedStyle(element).position;
    if (position === 'sticky') {
      keep(element);
      element.style.setProperty('position', 'relative', 'important');
      for (const side of ['top', 'right', 'bottom', 'left']) element.style.setProperty(side, 'auto', 'important');
    } else if (position === 'fixed') {
      keep(element);
      // Decided the first time it is seen, before we hide it.
      const where = known ?? (element.getBoundingClientRect().top < innerHeight / 2 ? 'top' : 'bottom');
      element.dataset.wheresnapFixed = where;
      const show = where === 'top' ? isFirst : isLast;
      element.style.setProperty('visibility', show ? 'visible' : 'hidden', 'important');
    }
  }
  return true;
}

/**
 * For capturing the whole page in one go: sticky elements go back into the flow, and fixed ones
 * that sit in the lower half of the window are moved to the bottom of the page.
 */
export function layOutWholePage(height: number) {
  const state = (globalThis as unknown as { __wheresnap?: State }).__wheresnap;
  if (!state) return false;
  scrollTo({ left: 0, top: 0, behavior: 'instant' });
  const root = document.scrollingElement ?? document.documentElement;
  for (const element of document.querySelectorAll<HTMLElement>('body *')) {
    const { position, translate } = getComputedStyle(element);
    if (position !== 'sticky' && position !== 'fixed') continue;
    if (!state.styles.has(element)) state.styles.set(element, element.getAttribute('style'));
    if (position === 'sticky') {
      element.style.setProperty('position', 'relative', 'important');
      for (const side of ['top', 'right', 'bottom', 'left']) element.style.setProperty(side, 'auto', 'important');
    } else if (element.getBoundingClientRect().top >= innerHeight / 2) {
      // The separate translate property leaves the page's own transform alone.
      const x = translate === 'none' ? '0px' : translate.split(' ')[0];
      element.style.setProperty('translate', `${x} ${height - root.clientHeight}px`, 'important');
    }
  }
  return true;
}
