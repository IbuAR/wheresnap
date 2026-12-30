import { defineConfig } from 'vitest/config';

/** Reads the built extensions, so it runs after `pnpm build && pnpm build:firefox`. */
export default defineConfig({ test: { include: ['tests/manifest.build.test.ts'] } });
