import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 4,
  webServer: { command: 'node scripts/serve.mjs', port: 4321, reuseExistingServer: false },
  reporter: [['list']],
});
