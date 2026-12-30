import { copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture } from './helpers';

test('highlight: the page shows through, in the copied image too', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'secret.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Highlight' }).click();
  await drag(result, [380, 80], [520, 160]);
  const [white, black] = (await copied(result, [[390, 90], [450, 120]])).at;
  // Yellow over white stays light yellow; black stays dark under it.
  expect(white![0]).toBe(255);
  expect(white![2]).toBeGreaterThan(150);
  expect(white![2]).toBeLessThan(210);
  expect(Math.max(...black!)).toBeLessThan(120);
});
