import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

test('copy: puts the image with the bar on the clipboard and says so', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  // Extension pages can't be granted clipboard read, so note what is written and let the real write run.
  await result.evaluate(() => {
    const write = navigator.clipboard.write.bind(navigator.clipboard);
    navigator.clipboard.write = (items) => {
      (window as unknown as { written: ClipboardItem[] }).written = items;
      return write(items);
    };
  });
  // The clipboard is only writable from the focused window, which another test's window can take.
  await expect(async () => {
    await result.bringToFront();
    await result.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(result.getByRole('status')).toHaveText('Copied. Paste it into your bug report or message.', { timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  const copied = await result.evaluate(async () => {
    const [item] = (window as unknown as { written: ClipboardItem[] }).written;
    const bitmap = await createImageBitmap(await item!.getType('image/png'));
    return { width: bitmap.width, height: bitmap.height };
  });
  const shown = await result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => ({ width: c.width, height: c.height }));
  expect(copied).toEqual(shown);
});

test('copy: says when it did not work', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.evaluate(() => {
    navigator.clipboard.write = () => Promise.reject(new Error('denied'));
  });
  await result.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(result.getByRole('alert')).toHaveText('The image couldn’t be copied. Download it instead.');
});
