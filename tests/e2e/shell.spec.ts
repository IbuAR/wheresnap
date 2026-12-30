import { expect, openPopup, test } from './fixtures';

test('shell: the popup opens with the Wheresnap name', async ({ context, worker, extensionId }) => {
  const popup = await openPopup(context, worker, extensionId);
  await expect(popup.getByRole('heading', { name: 'Wheresnap' })).toBeVisible();
});
