import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import background from '../entrypoints/background';
import { allCaptures, deleteCapture, putCapture } from '../lib/store/temporary';
import type { CaptureRecord } from '../lib/types';

const record = (id: string, tabId: number): CaptureRecord => ({
  id, tabId, mode: 'visible', time: 0, title: 't', url: 'https://example.com', parts: [], width: 1, height: 1, dpr: 1, cut: false,
});
const ids = async () => (await allCaptures()).map((r) => r.id).sort();

beforeEach(async () => {
  fakeBrowser.reset();
  for (const id of await ids()) await deleteCapture(id);
  // The fake browser has no commands API.
  vi.spyOn(fakeBrowser.commands.onCommand, 'addListener').mockImplementation(() => {});
  background.main();
});

describe('temporary captures', () => {
  it('are deleted when their result tab closes, and only theirs', async () => {
    await putCapture(record('a', 1));
    await putCapture(record('b', 2));
    await fakeBrowser.tabs.onRemoved.trigger(1, { windowId: 1, isWindowClosing: false });
    await vi.waitFor(async () => expect(await ids()).toEqual(['b']));
  });

  it('left over from last time are deleted when the browser starts', async () => {
    await putCapture(record('a', 1));
    await fakeBrowser.runtime.onStartup.trigger();
    await vi.waitFor(async () => expect(await ids()).toEqual([]));
  });
});
