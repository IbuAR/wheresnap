import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (dir: string) => JSON.parse(readFileSync(`.output/${dir}/manifest.json`, 'utf8'));
const chrome = () => read('chrome-mv3');
const firefox = () => read('firefox-mv3');

describe('built manifests', () => {
  it.each([chrome, firefox])('is V3 with only the four permissions and no host permissions', (get) => {
    const m = get();
    expect(m.manifest_version).toBe(3);
    expect([...m.permissions].sort()).toEqual(['activeTab', 'downloads', 'scripting', 'storage']);
    expect(m.host_permissions).toBeUndefined();
    expect(m.optional_host_permissions).toBeUndefined();
  });

  it.each([chrome, firefox])('replaces none of the browser’s own pages', (get) => {
    expect(get().chrome_url_overrides).toBeUndefined();
  });

  it('sets the minimum browser versions, add-on id and data collection', () => {
    expect(chrome().minimum_chrome_version).toBe('121');
    const gecko = firefox().browser_specific_settings.gecko;
    expect(gecko.id).toBe('wheresnap@wheresnap.app');
    expect(gecko.strict_min_version).toBe('127.0');
    expect(gecko.data_collection_permissions).toEqual({ required: ['none'] });
  });
});

describe('shortcuts', () => {
  it.each([chrome, firefox])('suggests Alt+Shift+1, 2 and 3', (get) => {
    const commands = get().commands ?? {};
    expect(Object.fromEntries(Object.entries(commands).map(([k, v]) => [k, (v as { suggested_key: { default: string } }).suggested_key.default]))).toEqual({
      'capture-visible': 'Alt+Shift+1',
      'capture-area': 'Alt+Shift+2',
      'capture-full': 'Alt+Shift+3',
    });
  });
});
