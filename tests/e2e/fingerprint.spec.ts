import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, openPage, test } from './fixtures';
import { capture, downloaded } from './helpers';

for (const type of ['PNG', 'JPEG', 'PDF']) {
  test(`fingerprint: matches the downloaded ${type}`, async ({ context, worker, extensionId }) => {
    const page = await openPage(context, 'basic.html');
    const result = await capture(context, worker, extensionId, page, 'visible');
    await result.getByRole('button', { name: 'Download', exact: true }).click();
    await result.getByRole('button', { name: type, exact: true }).click();
    await result.getByRole('button', { name: `Download ${type}` }).click();
    const shown = await result.getByTestId('fingerprint').innerText();
    const file = readFileSync((await downloaded(worker)).filename);
    expect(shown.replace(/\s/g, '')).toBe(createHash('sha256').update(file).digest('hex'));
    await expect(result.getByRole('button', { name: 'Copy fingerprint' })).toBeVisible();
  });
}
