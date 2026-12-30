import { expect, openPage, openPopup, test } from './fixtures';
import { capture } from './helpers';

// Screenshots for comparing with the design. Runs only when SHOTS is a folder.
test('shots', async ({ context, worker, extensionId }) => {
  test.skip(!process.env.SHOTS, 'set SHOTS to a folder to save screenshots');
  const dir = process.env.SHOTS!;
  const page = await openPage(context, 'long.html');
  await page.goto(page.url() + '?step=payment&cart=8842&session=7f3a91c2e8&returnTo=%2Forders%2Fconfirmation&campaign=winter-planting&items=pot-30%2Ccompost-40');
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.locator('main').screenshot({ path: `${dir}/popup.png` });
  await popup.close();
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.setViewportSize({ width: 1280, height: 800 });
  await expect(result.getByTestId('capture')).toBeVisible();
  await result.screenshot({ path: `${dir}/result.png` });
});
