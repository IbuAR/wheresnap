import { copied, drag } from './editor';
import { expect, openPage, test } from './fixtures';
import { capture, savedCount } from './helpers';

/** Addresses the extension may load from: itself, and data it made. */
const OWN = /^(chrome-extension|data|blob):/;

test('privacy: no request leaves the extension in capture, edit, export or history', async ({ context, worker, extensionId }) => {
  const outside: string[] = [];
  context.on('request', (request) => {
    // Service worker requests have no page; everything they ask for counts.
    const from = request.serviceWorker() ? 'chrome-extension:' : request.frame().url();
    if (OWN.test(from) && !OWN.test(request.url())) outside.push(request.url());
    if (!OWN.test(request.url()) && !request.url().startsWith('http://localhost:4321/')) outside.push(request.url());
  });
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByRole('switch', { name: 'Keep finished screenshots' }).click();

  const page = await openPage(context, 'long.html');
  for (const mode of ['visible', 'full'] as const) {
    const result = await capture(context, worker, extensionId, page, mode);
    await result.getByRole('button', { name: 'Arrow', exact: true }).click();
    await drag(result, [100, 100], [300, 100]);
    await copied(result);
    for (const type of ['PNG', 'JPEG', 'PDF']) {
      const open = result.getByRole('button', { name: 'Download', exact: true });
      if ((await open.getAttribute('aria-expanded')) === 'true') await open.click();
      await open.click();
      await result.getByRole('button', { name: type, exact: true }).click();
      await result.getByRole('button', { name: `Download ${type}` }).click();
      await expect(result.getByTestId('fingerprint')).toBeVisible();
    }
    await expect.poll(() => savedCount(result)).toBeGreaterThan(0);
    await result.close();
  }
  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/screenshots.html`);
  const opened = context.waitForEvent('page');
  await history.getByRole('button', { name: /^Open/ }).first().click();
  await expect((await opened).getByTestId('capture')).toHaveAttribute('data-ready', 'true');
  expect(outside).toEqual([]);
});

test('privacy: the content security policy stops connections and remote code', async ({ context, extensionId }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  const blocked = await options.evaluate(async () => {
    const violations: string[] = [];
    document.addEventListener('securitypolicyviolation', (e) => violations.push(e.effectiveDirective));
    // A local address: without the policy, the test build could reach it.
    await fetch('http://localhost:4321/basic.html').catch(() => {});
    const image = new Image();
    image.src = 'http://localhost:4321/green.svg';
    const script = document.createElement('script');
    script.src = 'http://localhost:4321/remote.js';
    document.body.append(script);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return violations.sort();
  });
  expect(blocked).toEqual(['connect-src', 'img-src', 'script-src-elem']);
});
