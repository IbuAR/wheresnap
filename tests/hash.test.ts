import { describe, expect, it } from 'vitest';
import { sha256 } from '../lib/export/hash';

describe('fingerprint', () => {
  it('is the SHA-256 of the file in hex', async () => {
    // The published test vector for "abc".
    expect(await sha256(new Blob(['abc']))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
