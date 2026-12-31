import { expect, openPage, test } from './fixtures';
import { capture, imageInfo } from './helpers';

test.use({ dpr: 2, windowHeight: 2000 });

test('tall: a page over the limit is cut there, with a warning', { tag: '@slow' }, async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'tall.html');
  const result = await capture(context, worker, extensionId, page, 'full');
  expect((await imageInfo(result)).pageHeight).toBe(30000);
  await expect(result.getByRole('status')).toHaveText('This page is too tall to capture in full. The image stops before the end of the page.');
});
