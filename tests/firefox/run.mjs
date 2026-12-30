// pnpm test:firefox : the Firefox half of the manual checklist, automated.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { button, capture, css, info, PAGES, pixel, resultTab, start, openTab, EXT } from './harness.mjs';
import { cases } from './cases.mjs';

const server = spawn('node', ['scripts/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
let failed = 0;
const only = process.argv[2];
try {
  for (const [name, run, options] of cases) {
    if (only && !name.includes(only)) continue;
    const ff = await start(options);
    try {
      await run({ ...ff, assert, capture, resultTab, info, pixel, button, css, openTab, EXT, PAGES, readdirSync, readFileSync, path });
      console.log(`  ok    ${name}`);
    } catch (e) {
      failed++;
      console.log(`  FAIL  ${name}\n        ${String(process.env.TRACE ? e.stack : (e.message ?? e)).split('\n').slice(0, 14).join('\n        ')}`);
    } finally {
      await ff.quit();
    }
  }
} finally {
  server.kill();
}
process.exit(failed ? 1 : 0);
