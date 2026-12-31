import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

// Details where the built screens had drifted from the design.
test('design: a new result shows no tool as chosen, until one is', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await expect(result.getByRole('toolbar').locator('[aria-pressed="true"]')).toHaveCount(0);
  await result.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(result.getByRole('button', { name: 'Select', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('design: colour swatches are 32px around a 20px dot, ringed only when chosen', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Arrow' }).click();
  const look = (name: string) =>
    result.getByRole('button', { name, exact: true }).evaluate((b) => {
      const dot = getComputedStyle(b, '::before');
      const own = getComputedStyle(b);
      return { size: b.getBoundingClientRect().width, dot: dot.width, ringed: own.borderTopColor !== 'rgba(0, 0, 0, 0)', shadow: own.boxShadow };
    });
  expect(await look('blue')).toEqual({ size: 32, dot: '20px', ringed: false, shadow: 'none' });
  expect(await look('red')).toEqual({ size: 32, dot: '20px', ringed: true, shadow: 'none' });
});

test('design: a message that replaces the capture sits in the middle of the space under the header', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`chrome-extension://${extensionId}/result.html?id=gone`);
  const title = (await page.getByRole('heading', { name: 'This capture is no longer available' }).boundingBox())!;
  const button = (await page.getByRole('button', { name: 'Open history options' }).boundingBox())!;
  // The header is 64px of the 800.
  expect((title.y + button.y + button.height) / 2).toBeCloseTo(432, -1);
});
