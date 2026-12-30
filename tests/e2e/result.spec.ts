import { expect, test } from './fixtures';

test('result that fails to load: says so and what to do', async ({ context, extensionId }) => {
  const page = await context.newPage();
  // The options page sets up the database.
  await page.goto(`chrome-extension://${extensionId}/screenshots.html`);
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.waitForTimeout(500);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('wheresnap');
        open.onsuccess = () => {
          const broken = { id: 'broken', time: 0, title: 'Broken', url: 'https://example.com/', mode: 'visible', type: 'png', image: new Blob(['not an image']), thumb: new Blob(), width: 10, height: 10, dpr: 1 };
          // Waits for the commit: leaving the page sooner would drop the write.
          const tx = open.result.transaction('history', 'readwrite');
          tx.objectStore('history').put(broken);
          tx.oncomplete = () => resolve();
        };
      }),
  );
  await page.goto(`chrome-extension://${extensionId}/result.html?saved=broken`);
  await expect(page.getByRole('heading', { name: 'This screenshot couldn’t be opened' })).toBeVisible();
  await expect(page.getByText('Take the screenshot again to continue.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(0);
});
