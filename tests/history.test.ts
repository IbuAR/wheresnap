import { beforeEach, describe, expect, it } from 'vitest';
import { clearHistory, deleteFromHistory, historyItems, saveToHistory, type HistoryItem } from '../lib/store/history';

const item = (id: string, time: number, bytes = 10): HistoryItem => ({
  id, time, title: id, url: 'https://example.com/', mode: 'visible', type: 'png',
  image: new Blob(['x'.repeat(bytes)]), thumb: new Blob(), width: 1, height: 1, dpr: 1,
});
const ids = async () => (await historyItems()).map((i) => i.id);

beforeEach(clearHistory);

describe('history store', () => {
  it('lists the newest first', async () => {
    await saveToHistory(item('old', 1));
    await saveToHistory(item('new', 2));
    expect(await ids()).toEqual(['new', 'old']);
  });

  it('keeps one entry for a capture, holding its latest image', async () => {
    await saveToHistory(item('a', 1, 10));
    await saveToHistory({ ...item('a', 1, 20), type: 'jpeg' });
    const [only, ...rest] = await historyItems();
    expect(rest).toEqual([]);
    expect([only!.type, only!.size]).toEqual(['jpeg', 20]);
  });
});

describe('deleting', () => {
  it('removes one, or everything', async () => {
    await saveToHistory(item('a', 1));
    await saveToHistory(item('b', 2));
    await deleteFromHistory('a');
    expect(await ids()).toEqual(['b']);
    await clearHistory();
    expect(await ids()).toEqual([]);
  });
});

describe('the storage cap', () => {
  it('removes the oldest first, until the new one fits', async () => {
    await saveToHistory(item('oldest', 1, 40), 100);
    await saveToHistory(item('middle', 2, 40), 100);
    await saveToHistory(item('newest', 3, 20), 100);
    expect(await ids()).toEqual(['newest', 'middle', 'oldest']);
    await saveToHistory(item('big', 4, 70), 100);
    expect(await ids()).toEqual(['big', 'newest']);
  });

  it('counts a replaced entry once, and keeps nothing too large to fit at all', async () => {
    await saveToHistory(item('a', 1, 60), 100);
    await saveToHistory(item('b', 2, 30), 100);
    await saveToHistory(item('a', 1, 70), 100);
    expect(await ids()).toEqual(['b', 'a']);
    await saveToHistory(item('huge', 3, 101), 100);
    expect(await ids()).toEqual(['b', 'a']);
  });
});
