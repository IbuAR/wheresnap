import { drag, copied } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

test.use({ dpr: 2 });
const RED = [0xd4, 0x2a, 0x3c]; // mark/red
const WHITE = [255, 255, 255];

test('arrow: exported where it was drawn, at full resolution, with undo and redo', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Arrow' }).click();
  await drag(result, [400, 120], [600, 120]);
  // Middle of the shaft, in image pixels, and well clear of it.
  const points: [number, number][] = [[1000, 240], [1000, 270]];
  expect((await copied(result, points)).at).toEqual([RED, WHITE]);
  await result.getByRole('button', { name: 'Undo' }).click();
  expect((await copied(result, points)).at).toEqual([WHITE, WHITE]);
  await result.getByRole('button', { name: 'Redo' }).click();
  expect((await copied(result, points)).at).toEqual([RED, WHITE]);
});
