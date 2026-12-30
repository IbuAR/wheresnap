import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

const state = () => ({ y: scrollY, html: document.documentElement.getAttribute('style'), band: document.querySelector('.band')!.getAttribute('style') });

test('restore: scroll position and styles are as before', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'markers.html?n=12');
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'smooth';
    scrollTo({ top: 450, behavior: 'instant' });
  });
  const before = await page.evaluate(state);
  await capture(context, worker, extensionId, page, 'full');
  expect(await page.evaluate(state)).toEqual(before);
});
