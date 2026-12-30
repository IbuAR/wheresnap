import { fileURLToPath } from 'node:url';
import { defineConfig } from 'wxt';

const e2e = process.env.WHERESNAP_E2E === '1';

export default defineConfig({
  modules: ['@wxt-dev/module-svelte'],
  outDir: e2e ? '.output-e2e' : '.output',
  manifestVersion: 3,
  // What Mozilla's reviewers need to rebuild the add-on, and nothing else.
  zip: { excludeSources: ['design/**', 'prototypes/**', 'docs/**', 'test-results/**'] },
  vite: () => ({
    resolve: {
      // Optional jsPDF features we don't use; bundling them would add weight and remote-code checks.
      alias: Object.fromEntries(['canvg', 'dompurify', 'html2canvas'].map((name) => [name, fileURLToPath(new URL('./lib/shims/empty.ts', import.meta.url))])),
    },
    plugins: [
      {
        // jsPDF carries a CDN script address for a viewer we don't use. Stores reject remote code.
        name: 'wheresnap:no-remote-code',
        transform: (code: string, id: string) =>
          id.includes('jspdf') ? code.replace(/https:\/\/cdnjs\.cloudflare\.com\/[^"'`]+/g, '') : undefined,
      },
    ],
  }),
  manifest: ({ browser, command }) => ({
    // Nothing is loaded or contacted outside the extension. Left off in development, for reloading.
    ...(command === 'build'
      ? {
          content_security_policy: {
            extension_pages:
              "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'",
          },
        }
      : {}),
    name: 'Wheresnap',
    permissions: ['activeTab', 'scripting', 'storage', 'downloads'],
    // Automated tests cannot click the toolbar button, which is what grants activeTab.
    ...(e2e ? { host_permissions: ['<all_urls>'] } : {}),
    action: { default_title: 'Wheresnap' },
    commands: {
      'capture-visible': { suggested_key: { default: 'Alt+Shift+1' }, description: 'Capture the visible area' },
      'capture-area': { suggested_key: { default: 'Alt+Shift+2' }, description: 'Capture a selected area' },
      'capture-full': { suggested_key: { default: 'Alt+Shift+3' }, description: 'Capture the full page' },
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'wheresnap@wheresnap.app',
              strict_min_version: '127.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '121' }),
  }),
});
