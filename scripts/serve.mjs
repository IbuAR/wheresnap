// Serves tests/pages for the end-to-end tests.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const root = new URL('../tests/pages/', import.meta.url);
const types = { html: 'text/html', png: 'image/png', svg: 'image/svg+xml' };

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // ?delay=ms holds the response back, for lazy-loading tests.
  await new Promise((r) => setTimeout(r, Number(url.searchParams.get('delay') ?? 0)));
  try {
    const name = url.pathname.slice(1) || 'basic.html';
    const body = await readFile(new URL(name.replace(/\.\./g, ''), root));
    res.writeHead(200, { 'content-type': types[name.split('.').pop()] ?? 'text/plain', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4321);
