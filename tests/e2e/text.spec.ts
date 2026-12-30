import { at, copied } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

const RED = [0xd4, 0x2a, 0x3c];
const WHITE = [255, 255, 255];

test('text tool: appears as typed, and can be edited later', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Text' }).click();
  const start = await at(result, 300, 200);
  await result.mouse.click(start.x, start.y);
  const field = result.getByRole('textbox', { name: 'Text on the image' });
  await field.fill('Bad');
  await field.press('Enter');

  // Inside the left and right padding of a short box, and well past its end.
  const points: [number, number][] = [[304, 214], [520, 214]];
  expect((await copied(result, points)).at).toEqual([RED, WHITE]);

  await result.mouse.dblclick(start.x + 10, start.y + 10);
  await expect(field).toHaveValue('Bad');
  await field.fill('Bad total, the button covers it completely');
  await field.press('Enter');
  expect((await copied(result, [[304, 214], [500, 204]])).at).toEqual([RED, RED]);

  await result.getByRole('button', { name: 'Undo' }).click();
  expect((await copied(result, points)).at).toEqual([RED, WHITE]);

  // Text still being typed is included when you copy.
  await result.mouse.click(start.x, start.y + 100);
  await field.fill('Second');
  expect((await copied(result, [[304, 314]])).at).toEqual([RED]);
});
