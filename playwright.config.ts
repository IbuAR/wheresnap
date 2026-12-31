import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  // Chrome's capture work keeps the processor busy: 8 workers were slower than 4.
  workers: 4,
  // Projects start in this order, so the longest tests never run alone at the end.
  projects: [
    { name: 'slow', grep: /@slow/ },
    { name: 'quick', grepInvert: /@slow/ },
  ],
  webServer: { command: 'node scripts/serve.mjs', port: 4321, reuseExistingServer: false },
  reporter: [['list']],
});
