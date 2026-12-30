import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { DEFAULTS, getSettings, updateSettings } from '../lib/settings';

beforeEach(() => fakeBrowser.reset());

describe('settings', () => {
  it('start with the info bar on and history off', async () => {
    expect(await getSettings()).toEqual(DEFAULTS);
    expect(DEFAULTS).toMatchObject({ version: 1, bar: true, history: false, fileName: '{domain}_{date}_{time}' });
  });

  it('keep what was changed and the rest at its default', async () => {
    await updateSettings({ bar: false });
    await updateSettings({ time: 'utc' });
    expect(await getSettings()).toEqual({ ...DEFAULTS, bar: false, time: 'utc' });
  });
});
