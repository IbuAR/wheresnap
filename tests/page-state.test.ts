import { describe, expect, it } from 'vitest';
import { captureFullPage } from '../lib/capture/scroll-stitch';
import { fakePage, TAB } from './fake-page';

const page = () => fakePage({ width: 800, height: 1800, viewportHeight: 600 });

describe('the page is put back', () => {
  it('after a successful capture', async () => {
    const fake = page();
    await captureFullPage(fake.api, TAB);
    expect(fake.log.indexOf('preparePage')).toBeLessThan(fake.log.indexOf('scrollPage'));
    expect(fake.log.at(-1)).toBe('restorePage');
  });

  it('after a failure part way through', async () => {
    const fake = page();
    const capture = fake.api.captureVisible;
    let n = 0;
    fake.api.captureVisible = (w) => (++n === 2 ? Promise.reject(new Error('boom')) : capture(w));
    await expect(captureFullPage(fake.api, TAB)).rejects.toThrow('boom');
    expect(fake.log.at(-1)).toBe('restorePage');
  });

  it('after a cancel', async () => {
    const fake = page();
    await expect(captureFullPage(fake.api, TAB, { isCancelled: () => fake.captures.length === 1 })).rejects.toThrow('cancelled');
    expect(fake.log.at(-1)).toBe('restorePage');
    expect(fake.captures).toHaveLength(1);
  });
});
