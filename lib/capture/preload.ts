/**
 * Runs in the page, so it must be self-contained. Scrolls through the page once so lazy images
 * start loading, then waits for them, giving up after capMs.
 */
export async function loadLazyContent(capMs: number) {
  const deadline = Date.now() + capMs;
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const eager = () => {
    for (const image of document.querySelectorAll('img[loading="lazy"]')) image.setAttribute('loading', 'eager');
  };
  const root = document.scrollingElement ?? document.documentElement;
  eager();
  // Half the time at most goes on scrolling, so a page that grows for ever still ends.
  for (let y = root.clientHeight; y < root.scrollHeight && Date.now() < deadline - capMs / 2; y += root.clientHeight) {
    scrollTo({ top: y, behavior: 'instant' });
    await pause(120);
  }
  eager();
  while (Date.now() < deadline && [...document.images].some((image) => image.getAttribute('src') && !image.complete)) await pause(100);
  scrollTo({ top: 0, behavior: 'instant' });
}
