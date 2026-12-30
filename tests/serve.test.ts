import { spawn, type ChildProcess } from 'node:child_process';
import { request } from 'node:http';
import { networkInterfaces } from 'node:os';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PORT = 4329;
let server: ChildProcess;

const get = (path: string, host = '127.0.0.1') =>
  new Promise<number>((resolve, reject) => {
    request({ host, port: PORT, path }, (res) => (res.resume(), resolve(res.statusCode!))).on('error', reject).end();
  });

beforeAll(async () => {
  server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) } });
  for (let tries = 0; (await get('/basic.html').catch(() => 0)) !== 200; tries++) {
    if (tries === 100) throw new Error('the test server did not start');
    await new Promise((r) => setTimeout(r, 50));
  }
});
afterAll(() => void server.kill());

describe('test server', () => {
  it.each(['/file:///etc/hosts', '//etc/hosts', '/%2e%2e/%2e%2e/package.json', '/..%2f..%2fpackage.json', '/../../package.json'])(
    'does not serve %s',
    async (path) => expect(await get(path)).toBe(404),
  );

  const outside = Object.values(networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal)?.address;
  it.skipIf(!outside)('is not reachable from the network', async () => {
    await expect(get('/basic.html', outside)).rejects.toThrow();
  });
});
