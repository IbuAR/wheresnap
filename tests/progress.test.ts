import { describe, expect, it } from 'vitest';
import { capture } from '../lib/capture';
import { PageChanged } from '../lib/capture/errors';
import { Cancelled, captureFullPage } from '../lib/capture/scroll-stitch';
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

describe('the pre-scroll', () => {
  it('has progress to show before it starts', async () => {
    const fake = page();
    const order: string[] = [];
    fake.answers.loadLazyContent = () => void order.push('pre-scroll');
    await captureFullPage(fake.api, TAB, { onPart: (done, total) => void order.push(`${done}/${total}`) });
    expect(order.slice(0, 3)).toEqual(['0/4', 'pre-scroll', '1/4']);
  });

  it.each(['stitch', 'rect'] as const)('can be cancelled, which stops the scrolling and restores the page (%s)', async (fullPage) => {
    const fake = page();
    fake.api.fullPage = fullPage;
    let cancelled = false;
    let finish = () => {};
    fake.answers.loadLazyContent = () => ((cancelled = true), new Promise<void>((resolve) => (finish = resolve)));
    fake.answers.stopLoading = () => finish();
    await expect(capture(fake.api, TAB, 'full', { isCancelled: () => cancelled })).rejects.toBeInstanceOf(Cancelled);
    expect(fake.captures).toHaveLength(0);
    expect(fake.log.slice(-2)).toEqual(['stopLoading', 'restorePage']);
  });
});
