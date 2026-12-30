import { expect, openPage, openPopup, PAGES, test } from './fixtures';
import { capture } from './helpers';

test('query: with hiding on, it is in neither the bar, the file name nor the store', async ({ context, worker, extensionId }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByRole('switch', { name: 'Hide the query in addresses' }).click();

  const page = await openPage(context, 'basic.html');
  await page.goto(`${PAGES}/basic.html?token=s3cret#part`);
  const result = await capture(context, worker, extensionId, page, 'visible');
  const label = await result.getByTestId('capture').getAttribute('aria-label');
  expect(label).toContain(`${PAGES}/basic.html,`);
  expect(label).not.toContain('s3cret');
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  expect(await result.getByLabel('File name').inputValue()).not.toContain('s3cret');

  const probe = await openPopup(context, worker, extensionId);
  const stored = await probe.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const open = indexedDB.open('wheresnap');
        open.onsuccess = () => {
          const all = open.result.transaction('temporary').objectStore('temporary').getAll();
          all.onsuccess = () => resolve(JSON.stringify(all.result));
        };
      }),
  );
  expect(stored).toContain('basic.html');
  expect(stored).not.toContain('s3cret');
});
