/* Functions that run in the page. Each must be self-contained. */

export function measurePage() {
  const root = document.scrollingElement ?? document.documentElement;
  return { width: root.clientWidth, height: root.scrollHeight, viewportHeight: root.clientHeight, dpr: devicePixelRatio };
}

/** Scrolls, waits for the page to paint there, and says where it actually ended up. */
export function scrollPage(y: number) {
  scrollTo({ left: 0, top: y, behavior: 'instant' });
  return new Promise<number>((resolve) => {
    const done = () => resolve(scrollY);
    setTimeout(done, 500);
    requestAnimationFrame(() => requestAnimationFrame(done));
  });
}
