import { describe, expect, it, vi } from 'vitest';
import { patiently } from '../lib/capture/api';

const quota = new Error('This request exceeds the MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND quota.');

describe('the browser’s limit of two captures a second', () => {
  it('is waited out', async () => {
    const take = vi.fn().mockRejectedValueOnce(quota).mockResolvedValue('image');
    const wait = vi.fn().mockResolvedValue(undefined);
    expect(await patiently(take, wait)).toBe('image');
    expect(wait).toHaveBeenCalledOnce();
  });

  it('does not hide other failures, or retry for ever', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    await expect(patiently(() => Promise.reject(new Error('No access')), wait)).rejects.toThrow('No access');
    expect(wait).not.toHaveBeenCalled();
    await expect(patiently(() => Promise.reject(quota), wait)).rejects.toThrow('quota');
    expect(wait).toHaveBeenCalledTimes(3);
  });
});
