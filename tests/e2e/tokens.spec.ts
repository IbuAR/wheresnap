import { expect, openPopup, test } from './fixtures';

for (const [scheme, surface] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(26, 36, 47)']] as const) {
  test(`tokens: the popup follows the system ${scheme} setting and uses the bundled font`, async ({ context, worker, extensionId }) => {
    const remote: string[] = [];
    context.on('request', (r) => { if (!r.url().startsWith('chrome-extension://')) remote.push(r.url()); });
    const popup = await openPopup(context, worker, extensionId);
    await popup.emulateMedia({ colorScheme: scheme });
    await expect(popup.locator('body')).toHaveCSS('background-color', surface);
    expect(await popup.evaluate(async () => (await document.fonts.load('600 14px Overpass')).length)).toBeGreaterThan(0);
    expect(remote).toEqual([]);
  });
}
