import { writeFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { capture } from './helpers';

// Full-page captures of real sites, to look at by eye. Runs only when SITES is a folder.
for (const [name, url] of [
  ['wikipedia', 'https://en.wikipedia.org/wiki/Screenshot'],
  ['mdn', 'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API'],
  ['hn', 'https://news.ycombinator.com/'],
  ['github', 'https://github.com/wxt-dev/wxt'],
  ['svelte', 'https://svelte.dev/'],
] as const) {
  test(`site ${name}`, async ({ context, worker, extensionId }) => {
    test.skip(!process.env.SITES, 'set SITES to a folder');
    test.setTimeout(120_000);
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'load' });
    const result = await capture(context, worker, extensionId, page, 'full');
    const out = await result.getByTestId('capture').evaluate((c: HTMLCanvasElement) => {
      const scale = Math.min(1, 1800 / c.height);
      const small = document.createElement('canvas');
      small.width = c.width * scale;
      small.height = c.height * scale;
      small.getContext('2d')!.drawImage(c, 0, 0, small.width, small.height);
      return { size: [c.width, c.height], url: small.toDataURL() };
    });
    console.log(name, out.size.join('x'));
    writeFileSync(`${process.env.SITES}/${name}.png`, Buffer.from(out.url.split(',')[1]!, 'base64'));
    expect(out.size[1]).toBeGreaterThan(600);
  });
}
