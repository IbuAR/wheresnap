import { describe, expect, it } from 'vitest';
import { capture } from '../lib/capture';
import { PageChanged } from '../lib/capture/errors';
import { captureFullPage } from '../lib/capture/scroll-stitch';
import { fakePage, TAB } from './fake-page';

const page = () => fakePage({ width: 800, height: 2400, viewportHeight: 600 });

describe('full-page progress', () => {
  it('reports each part', async () => {
    const seen: string[] = [];
    await captureFullPage(page().api, TAB, { onPart: (done, total) => void seen.push(`${done}/${total}`) });
    expect(seen).toEqual(['0/4', '1/4', '2/4', '3/4', '4/4']);
  });

  it('fails when the tab stops showing, without keeping what it has', async () => {
    const fake = page();
    let checks = 0;
    fake.api.isShowing = async () => ++checks < 4;
    await expect(captureFullPage(fake.api, TAB)).rejects.toBeInstanceOf(PageChanged);
    expect(fake.log.at(-1)).toBe('restorePage');
  });

  it('fails when the page reloads under it', async () => {
    const fake = page();
    fake.answers.hideRepeats = () => false;
    await expect(captureFullPage(fake.api, TAB)).rejects.toBeInstanceOf(PageChanged);
    expect(fake.captures).toHaveLength(0);
  });
});

describe('a restore that fails', () => {
  it.each(['stitch', 'rect'] as const)('keeps the page-changed error (%s)', async (fullPage) => {
    const fake = page();
    fake.api.fullPage = fullPage;
    fake.answers.hideRepeats = () => false;
    fake.answers.layOutWholePage = () => false;
    fake.answers.restorePage = () => {
      throw new Error('Cannot access contents of the page');
    };
    await expect(capture(fake.api, TAB, 'full')).rejects.toBeInstanceOf(PageChanged);
  });
});
