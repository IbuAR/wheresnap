import { beforeEach, describe, expect, it } from 'vitest';
import { clearHistory, historyItems, saveToHistory, type HistoryItem } from '../lib/store/history';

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
