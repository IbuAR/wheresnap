import { expect, openPopup, test } from './fixtures';

test('shortcuts: all three keys are assigned, with no conflict, and shown in the popup', async ({ context, worker, extensionId }) => {
  const assigned = await worker.evaluate(async () => (await chrome.commands.getAll()).filter((c) => c.name!.startsWith('capture-')).map((c) => c.shortcut));
  expect(assigned).toHaveLength(3);
  for (const key of assigned) expect(key).toBeTruthy();
  const popup = await openPopup(context, worker, extensionId);
  for (const key of assigned) await expect(popup.getByText(key!, { exact: true })).toBeVisible();
});
