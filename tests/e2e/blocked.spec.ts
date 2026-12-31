import { expect, openPopup, test } from './fixtures';

const MESSAGE = 'Your browser doesn’t allow captures on this page. Open a regular web page and try again.';

test('blocked: the popup explains and turns the modes off', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto('chrome://version');
  const popup = await openPopup(context, worker, extensionId, page);
  await expect(popup.getByRole('alert')).toHaveText(MESSAGE);
  for (const name of [/Visible area/, /Selected area/, /Full page/]) await expect(popup.getByRole('button', { name })).toBeDisabled();
});

test('blocked: a capture started anyway marks the toolbar icon', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto('chrome://version');
  const popup = await openPopup(context, worker, extensionId, page);
  const tabId = Number(new URL(popup.url()).searchParams.get('tab'));
  await popup.evaluate((id) => chrome.runtime.sendMessage({ type: 'capture', mode: 'visible', tabId: id }), tabId);
  await expect.poll(() => worker.evaluate((id) => chrome.action.getBadgeText({ tabId: id }), tabId)).toBe('!');
  expect(await worker.evaluate((id) => chrome.action.getTitle({ tabId: id }), tabId)).toContain('doesn’t allow captures');
});
