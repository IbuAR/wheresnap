import { at, copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

const RED = [0xd4, 0x2a, 0x3c];
const BLUE = [0x0b, 0x63, 0xce];
const WHITE = [255, 255, 255];

test('select mark: move, resize, recolour and delete, each undoable', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Arrow' }).click();
  await drag(result, [400, 120], [600, 120]);
  await result.getByRole('button', { name: 'Select' }).click();
  const colours = async (...points: [number, number][]) => (await copied(result, points)).at;

  await drag(result, [500, 120], [500, 160]); // move
  expect(await colours([500, 120], [500, 160])).toEqual([WHITE, RED]);
  await drag(result, [600, 160], [700, 160]); // the right-hand handle
  await expect(result.getByText('Arrow selected')).toBeVisible();
  expect(await colours([650, 160])).toEqual([RED]);
  // Pressing the arrow dismisses the "Copied" message and brings its options back.
  const middle = await at(result, 550, 160);
  await result.mouse.click(middle.x, middle.y);
  await result.getByRole('button', { name: 'blue' }).click();
  expect(await colours([650, 160])).toEqual([BLUE]);
  await result.mouse.click(middle.x, middle.y);
  await result.getByRole('button', { name: 'Delete' }).click();
  expect(await colours([650, 160])).toEqual([WHITE]);

  const undo = result.getByRole('button', { name: 'Undo' });
  await undo.click();
  expect(await colours([650, 160])).toEqual([BLUE]);
  await undo.click();
  expect(await colours([650, 160])).toEqual([RED]);
  await undo.click();
  expect(await colours([650, 160], [500, 160])).toEqual([WHITE, RED]);
  await undo.click();
  expect(await colours([500, 120], [500, 160])).toEqual([RED, WHITE]);

  // The keyboard deletes too.
  const p = await at(result, 500, 120);
  await result.mouse.click(p.x, p.y);
  await result.keyboard.press('Delete');
  expect(await colours([500, 120])).toEqual([WHITE]);
});
