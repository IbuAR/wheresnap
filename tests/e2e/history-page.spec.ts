import { copied } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture, savedCount } from './helpers';

test('history browse: off, empty, list, search and reopen', async ({ context, worker, extensionId }) => {
  const base = `chrome-extension://${extensionId}`;
  const history = await context.newPage();
  await history.goto(`${base}/screenshots.html`);
  await expect(history.getByRole('heading', { name: 'History is off' })).toBeVisible();
  await history.getByRole('button', { name: 'Turn on history' }).click();
  await expect(history.getByRole('heading', { name: 'No screenshots yet' })).toBeVisible();

  for (const [saved, name] of ['basic.html', 'long.html'].entries()) {
    const page = await openPage(context, name);
    const result = await capture(context, worker, extensionId, page, 'visible');
    await copied(result);
    await expect.poll(() => savedCount(result)).toBe(saved + 1);
    await result.close();
    await page.close();
  }

  await history.reload();
  const items = history.getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.nth(1)).toContainText('Basic test page');
  await expect(items.nth(1)).toContainText('localhost:4321/basic.html');
  await expect(items.nth(1)).toContainText(/Today, \d\d:\d\d\. Visible area, PNG/);
  await expect(history.getByText(/^Using .+ of 500 MB\./)).toBeVisible();

  const search = history.getByRole('searchbox', { name: 'Search by title or address' });
  await search.fill('BASIC');
  await expect(items).toHaveCount(1);
  await search.fill('long.html');
  await expect(items).toHaveCount(1);
  await search.fill('invoice');
  await expect(history.getByRole('heading', { name: 'No screenshots match "invoice"' })).toBeVisible();
  await history.getByRole('button', { name: 'Clear search' }).click();
  await expect(items).toHaveCount(2);

  const opened = context.waitForEvent('page');
  await items.nth(1).getByRole('button', { name: /^Open/ }).click();
  const result = await opened;
  const canvas = result.getByTestId('capture');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  await expect(canvas).toHaveAttribute('aria-label', /Basic test page/);
  // The bar is part of the stored image, so no second one is added.
  await expect(canvas).toHaveAttribute('data-page-top', '0');
  await expect(result.getByRole('button', { name: 'Copy', exact: true })).toBeEnabled();
});

test('history delete: one at once, all only after asking', async ({ context, worker, extensionId }) => {
  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/screenshots.html`);
  await history.getByRole('button', { name: 'Turn on history' }).click();
  for (const [saved, name] of ['basic.html', 'long.html', 'secret.html'].entries()) {
    const page = await openPage(context, name);
    const result = await capture(context, worker, extensionId, page, 'visible');
    await copied(result);
    await expect.poll(() => savedCount(result)).toBe(saved + 1);
    await result.close();
    await page.close();
  }
  await history.reload();
  const items = history.getByRole('listitem');
  await expect(items).toHaveCount(3);

  await history.getByRole('button', { name: 'Delete Basic test page' }).click();
  await expect(items).toHaveCount(2);

  await history.getByRole('button', { name: 'Clear all' }).click();
  const dialog = history.getByRole('dialog', { name: 'Delete all 2 screenshots?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(items).toHaveCount(2);

  await history.getByRole('button', { name: 'Clear all' }).click();
  await dialog.getByRole('button', { name: 'Delete all' }).click();
  await expect(history.getByRole('heading', { name: 'No screenshots yet' })).toBeVisible();
  await history.reload();
  await expect(history.getByRole('heading', { name: 'No screenshots yet' })).toBeVisible();
});

test('history delete: asking about a single screenshot reads naturally', async ({ context, worker, extensionId }) => {
  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/screenshots.html`);
  await history.getByRole('button', { name: 'Turn on history' }).click();
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await copied(result);
  await expect.poll(() => savedCount(result)).toBe(1);
  await history.reload();
  await history.getByRole('button', { name: 'Clear all' }).click();
  await expect(history.getByRole('dialog', { name: 'Delete this screenshot?' })).toBeVisible();
});
