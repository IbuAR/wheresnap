import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { copied, drag } from './editor';
import { expect, openPage, openPopup, test } from './fixtures';
import { capture, savedCount } from './helpers';

/** Serious and critical problems, as short lines that say what and where. */
async function problems(page: Page) {
  const found: string[] = [];
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    for (const v of violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')) {
      found.push(`${colorScheme} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    }
  }
  return found;
}

/** Tabs forward until the control has focus, and checks the focus can be seen. */
async function tabTo(page: Page, name: string | RegExp, role: 'button' | 'link' | 'switch' | 'searchbox' | 'textbox' = 'button') {
  const target = page.getByRole(role, { name, exact: typeof name === 'string' });
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      expect(await target.evaluate((el) => getComputedStyle(el).outlineStyle !== 'none' || getComputedStyle(el.parentElement!).borderTopWidth === '2px')).toBe(true);
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`${name} can't be reached with Tab`);
}

test('a11y: popup, options and history', async ({ context, worker, extensionId }) => {
  const base = `chrome-extension://${extensionId}`;
  const page = await openPage(context, 'basic.html');
  const popup = await openPopup(context, worker, extensionId, page);
  await expect(popup.getByRole('button', { name: 'Visible area' })).toBeVisible();
  expect(await problems(popup)).toEqual([]);
  // The mode buttons' names end with their shortcut keys.
  for (const name of ['History', 'Options', /^Visible area/, /^Selected area/, /^Full page/]) await tabTo(popup, name);

  const options = await context.newPage();
  await options.goto(`${base}/options.html`);
  await expect(options.getByRole('switch', { name: 'Keep finished screenshots' })).toBeVisible();
  expect(await problems(options)).toEqual([]);
  await options.getByRole('textbox', { name: 'File name' }).fill('{when}');
  expect(await problems(options)).toEqual([]);
  await tabTo(options, 'Keep finished screenshots', 'switch');
  await options.keyboard.press('Space');
  await expect(options.getByRole('switch', { name: 'Keep finished screenshots' })).toBeChecked();

  const history = await context.newPage();
  await history.goto(`${base}/screenshots.html`);
  await expect(history.getByRole('heading', { name: 'No screenshots yet' })).toBeVisible();
  expect(await problems(history)).toEqual([]);
  const result = await capture(context, worker, extensionId, page, 'visible');
  await copied(result);
  await expect.poll(() => savedCount(result)).toBe(1);
  await history.bringToFront();
  await history.reload();
  await expect(history.getByRole('listitem')).toHaveCount(1);
  expect(await problems(history)).toEqual([]);
  await tabTo(history, 'Search by title or address', 'searchbox');
  await tabTo(history, 'Open Basic test page');
  await tabTo(history, 'Delete Basic test page');
  await history.reload();
  await tabTo(history, 'Clear all');
  await history.keyboard.press('Enter');
  expect(await problems(history)).toEqual([]);
  await history.keyboard.press('Escape');
  await expect(history.getByRole('dialog')).toBeHidden();
});

test('a11y: result page and editor', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  expect(await problems(result)).toEqual([]);

  for (const name of ['Select', 'Crop', 'Arrow', 'Text', 'Highlight', 'Hide']) {
    await tabTo(result, name);
    await result.keyboard.press('Enter');
    await expect(result.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(await problems(result)).toEqual([]);
  }
  await tabTo(result, 'Solid box');
  await tabTo(result, 'Zoom in');

  // A mark is drawn with the pointer; everything about it afterwards works from the keyboard.
  await result.getByRole('button', { name: 'Arrow', exact: true }).click();
  await drag(result, [300, 200], [450, 200]);
  await tabTo(result, 'Undo');
  await result.keyboard.press('Enter');
  await tabTo(result, 'Redo');

  await tabTo(result, 'Download');
  await result.keyboard.press('Enter');
  expect(await problems(result)).toEqual([]);
  await result.keyboard.press('Tab');
  await expect(result.getByRole('dialog', { name: 'Download' }).locator(':focus')).toHaveCount(1);
  await result.keyboard.press('Escape');
  await expect(result.getByRole('dialog', { name: 'Download' })).toBeHidden();
  await expect(result.getByRole('button', { name: 'Download', exact: true })).toBeFocused();

  const gone = await context.newPage();
  await gone.goto(`${result.url().split('?')[0]}?id=none`);
  await expect(gone.getByRole('heading', { name: 'This capture is no longer available' })).toBeVisible();
  expect(await problems(gone)).toEqual([]);
});
