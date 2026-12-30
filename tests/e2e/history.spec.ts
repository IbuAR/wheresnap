import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture, ready } from './helpers';

/** What history holds, read straight from the database. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ title: string; url: string; type: string; hidden: number[] }[]>((resolve, reject) => {
        const open = indexedDB.open('wheresnap');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('history').objectStore('history').getAll();
          all.onsuccess = async () =>
            resolve(
              await Promise.all(
                all.result.map(async (item) => {
                  const bitmap = await createImageBitmap(item.image);
                  const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
                  ctx.drawImage(bitmap, 0, 0);
                  const shown = document.querySelector<HTMLCanvasElement>('[data-testid="capture"]')!;
                  const hidden = [...ctx.getImageData(50, Number(shown.dataset.pageTop) + 50, 1, 1).data].slice(0, 3);
                  return { title: item.title, url: item.url, type: item.type, hidden };
                }),
              ),
            );
        };
      }),
  );

async function turnOnHistory(context: import('@playwright/test').BrowserContext, extensionId: string) {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByRole('switch', { name: 'Hide the query in addresses' }).click();
  await options.getByRole('switch', { name: 'Keep finished screenshots' }).click();
  await expect(options.getByRole('switch', { name: 'Keep finished screenshots' })).toBeChecked();
  await options.close();
}

test('history keep: nothing while off', async ({ context, worker, extensionId }) => {
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await copied(result);
  expect(await stored(result)).toEqual([]);
});

test('history keep: only the final image, without the query or what was hidden', async ({ context, worker, extensionId }) => {
  await turnOnHistory(context, extensionId);
  const page = await openPage(context, 'basic.html?token=abc123#part');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Hide' }).click();
  await drag(result, [20, 20], [90, 90]);
  expect(await stored(result)).toEqual([]);

  await copied(result);
  await expect.poll(async () => (await stored(result)).length).toBe(1);
  expect(await stored(result)).toEqual([{ title: 'Basic test page', url: 'http://localhost:4321/basic.html', type: 'png', hidden: [20, 24, 27] }]);

  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await result.getByRole('button', { name: 'JPEG', exact: true }).click();
  await result.getByRole('button', { name: 'Download JPEG' }).click();
  await expect.poll(async () => (await stored(result))[0]!.type).toBe('jpeg');
  expect((await stored(result)).length).toBe(1);

  // A cover over the bar takes the title and address out of what is stored too.
  await result.getByRole('button', { name: 'Download', exact: true }).click();
  await drag(result, [20, -40], [320, -15]);
  await copied(result);
  await expect.poll(async () => (await stored(result))[0]!.url).toBe('http://localhost:4321');
  expect((await stored(result))[0]!.title).toBe('');
});

test('history keep: a cover on the bar still counts after a crop', async ({ context, worker, extensionId }) => {
  await turnOnHistory(context, extensionId);
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  await result.getByRole('button', { name: 'Hide' }).click();
  await drag(result, [20, -36], [320, -20]);
  await result.getByRole('button', { name: 'Crop' }).click();
  for (let i = 0; i < 3; i++) await result.getByRole('button', { name: 'Zoom out' }).click();
  await drag(result, [1, 1], [100, 100]);
  await result.getByRole('button', { name: 'Apply crop' }).click();
  await copied(result);
  await expect.poll(async () => (await stored(result)).length).toBe(1);
  expect((await stored(result))[0]).toMatchObject({ title: '', url: 'http://localhost:4321' });
});

/** Keeps a copy of basic.html in history and reopens it from there. */
async function reopened(context: import('@playwright/test').BrowserContext, worker: import('@playwright/test').Worker, extensionId: string, change?: 'legacy') {
  await turnOnHistory(context, extensionId);
  const page = await openPage(context, 'basic.html');
  const result = await capture(context, worker, extensionId, page, 'visible');
  const barHeight = await result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => Number(c.dataset.pageTop));
  await copied(result);
  await expect.poll(async () => (await stored(result)).length).toBe(1);
  const id = await result.evaluate(
    (legacy) =>
      new Promise<string>((resolve) => {
        const open = indexedDB.open('wheresnap');
        open.onsuccess = () => {
          const store = open.result.transaction('history', 'readwrite').objectStore('history');
          store.getAll().onsuccess = (e) => {
            const item = (e.target as IDBRequest).result[0];
            // As saved before the bar's position was kept.
            if (legacy) delete item.bar;
            store.put(item).onsuccess = () => resolve(item.id);
          };
        };
      }),
    change === 'legacy',
  );
  const saved = await context.newPage();
  await saved.goto(`chrome-extension://${extensionId}/result.html?saved=${id}`);
  await ready(saved);
  return { saved, barHeight };
}

test('history keep: covering the bar of a reopened screenshot takes the title and address out', async ({ context, worker, extensionId }) => {
  const { saved, barHeight } = await reopened(context, worker, extensionId);
  await saved.getByRole('button', { name: 'Hide' }).click();
  await drag(saved, [20, barHeight - 36], [320, barHeight - 20]);
  await copied(saved);
  await expect.poll(async () => (await stored(saved))[0]!.url).toBe('http://localhost:4321');
  expect((await stored(saved))[0]!.title).toBe('');
});

test('history keep: a cover elsewhere leaves a reopened screenshot its title', async ({ context, worker, extensionId }) => {
  const { saved, barHeight } = await reopened(context, worker, extensionId);
  await saved.getByRole('button', { name: 'Hide' }).click();
  await drag(saved, [20, barHeight + 20], [90, barHeight + 90]);
  await copied(saved);
  await expect.poll(async () => (await stored(saved))[0]!.hidden).toBeDefined();
  expect((await stored(saved))[0]!.url).toBe('http://localhost:4321/basic.html');
});

test('history keep: an older item, with no record of its bar, is scrubbed by any cover', async ({ context, worker, extensionId }) => {
  const { saved, barHeight } = await reopened(context, worker, extensionId, 'legacy');
  await saved.getByRole('button', { name: 'Hide' }).click();
  await drag(saved, [20, barHeight + 20], [90, barHeight + 90]);
  await copied(saved);
  await expect.poll(async () => (await stored(saved))[0]!.url).toBe('http://localhost:4321');
});

test('history reopen: the PDF keeps its link through a crop and its undo', async ({ context, worker, extensionId }) => {
  const { saved, barHeight } = await reopened(context, worker, extensionId);
  const pdf = async () => {
    const panel = saved.getByRole('button', { name: 'Download', exact: true });
    if ((await panel.getAttribute('aria-expanded')) === 'true') await panel.click();
    await panel.click();
    await saved.getByRole('button', { name: 'PDF', exact: true }).click();
    const file = saved.waitForEvent('download');
    await saved.getByRole('button', { name: 'Download PDF' }).click();
    const path = await (await file).path();
    await panel.click();
    return readFileSync(path).toString('latin1');
  };
  const link = '/URI (http://localhost:4321/basic.html)';
  expect(await pdf()).toContain(link);

  const height = () => saved.getByTestId('capture').evaluate((c: HTMLCanvasElement) => c.height);
  const full = await height();
  await saved.getByRole('button', { name: 'Crop' }).click();
  for (let i = 0; i < 3; i++) await saved.getByRole('button', { name: 'Zoom out' }).click();
  // Below the bar, which is cut away.
  await drag(saved, [1, 1], [1, barHeight + 20]);
  await saved.getByRole('button', { name: 'Apply crop' }).click();
  await expect.poll(height).toBeLessThan(full);
  expect(await pdf()).not.toContain('/URI');

  await saved.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(height).toBe(full);
  expect(await pdf()).toContain(link);
});
