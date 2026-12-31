import { expect, openPage, test } from './fixtures';
import { capture, imageInfo, pixel, viewport } from './helpers';

for (const dpr of [1, 2]) {
  test.describe(() => {
    test.use({ dpr });

    test(`visible: the result matches the viewport at pixel ratio ${dpr}`, async ({ context, worker, extensionId }) => {
      const page = await openPage(context, 'basic.html');
      const vp = await viewport(page);
      expect(vp.dpr).toBe(dpr);
      const result = await capture(context, worker, extensionId, page, 'visible');
      const info = await imageInfo(result);
      expect([info.width, info.pageHeight]).toEqual([vp.width * dpr, vp.height * dpr]);
      expect(await pixel(result, 50 * dpr, 50 * dpr)).toEqual([255, 0, 0]);
      expect(await pixel(result, 250 * dpr, 200 * dpr)).toEqual([0, 255, 0]);
    });
  });
}
