import { expect, openPage, openPopup, test } from './fixtures';
import { capture } from './helpers';

// Screenshots for comparing with the design. Runs only when SHOTS is a folder.
test('shots', async ({ context, worker, extensionId }) => {
  test.skip(!process.env.SHOTS, 'set SHOTS to a folder to save screenshots');
  const dir = process.env.SHOTS!;
  const page = await openPage(context, 'basic.html');
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.locator('main').screenshot({ path: `${dir}/popup.png` });
  await popup.close();
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.setViewportSize({ width: 1280, height: 800 });
  await expect(result.getByTestId('capture')).toBeVisible();
  await result.screenshot({ path: `${dir}/result.png` });
});
