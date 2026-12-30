// Serves tests/pages for the end-to-end tests, to this computer only.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../tests/pages', import.meta.url));
const types = { html: 'text/html', png: 'image/png', svg: 'image/svg+xml' };

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // ?delay=ms holds the response back, for lazy-loading tests.
  await new Promise((r) => setTimeout(r, Number(url.searchParams.get('delay') ?? 0)));
  try {
    const name = url.pathname.slice(1) || 'basic.html';
    const file = resolve(root, name);
    if (!file.startsWith(root + sep)) throw new Error('outside the test pages');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[name.split('.').pop()] ?? 'text/plain', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(process.env.PORT ?? 4321), '127.0.0.1');
