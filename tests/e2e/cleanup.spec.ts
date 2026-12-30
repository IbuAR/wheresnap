import { expect, openPage, openPopup, test } from './fixtures';
import { capture } from './helpers';

const stored = (popup: import('@playwright/test').Page) =>
  popup.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open('wheresnap');
        open.onsuccess = () => {
          const req = open.result.transaction('temporary').objectStore('temporary').count();
          req.onsuccess = () => resolve(req.result);
        };
      }),
  );

test('cleanup: closing the result tab deletes its capture and the screen says so', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const url = result.url();
  const probe = await openPopup(context, worker, extensionId);
  expect(await stored(probe)).toBe(1);
  await result.close();
  await expect.poll(() => stored(probe)).toBe(0);
  const again = await context.newPage();
  await again.goto(url);
  await expect(again.getByRole('heading', { name: 'This capture is no longer available' })).toBeVisible();
});
