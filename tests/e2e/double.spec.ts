import { expect, openPage, openPopup, test } from './fixtures';

test('two triggers at once start one capture', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const popup = await openPopup(context, worker, extensionId, page);
  const tabId = Number(new URL(popup.url()).searchParams.get('tab'));
  await popup.evaluate((tabId) => {
    for (let i = 0; i < 2; i++) void chrome.runtime.sendMessage({ type: 'capture', mode: 'visible', tabId });
  }, tabId);
  const results = () => context.pages().filter((p) => p.url().includes('result.html')).length;
  await expect.poll(results).toBeGreaterThan(0);
  // Chrome takes two shots a second, so a second capture would have arrived by now.
  await popup.waitForTimeout(1500);
  expect(results()).toBe(1);
});
