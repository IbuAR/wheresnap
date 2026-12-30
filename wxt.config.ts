import { defineConfig } from 'wxt';

const e2e = process.env.WHERESNAP_E2E === '1';

export default defineConfig({
  modules: ['@wxt-dev/module-svelte'],
  outDir: e2e ? '.output-e2e' : '.output',
  manifestVersion: 3,
  manifest: ({ browser }) => ({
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
