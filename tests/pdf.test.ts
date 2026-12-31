import { describe, expect, it } from 'vitest';
import { a4Slices, makePdf } from '../lib/export/pdf';

// A 1×1 JPEG.
const JPEG = Uint8Array.from(
  atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='),
  (c) => c.charCodeAt(0),
);
const URL_ = 'https://example.com/a?b=1';
const address = { url: URL_, field: { x: 12, y: 40, width: 736, height: 32 }, lines: [{ text: URL_, x: 26, y: 47, width: 160 }] };
const text = (pdf: ArrayBuffer) => Buffer.from(pdf).toString('latin1');
const pages = (pdf: ArrayBuffer) => [...text(pdf).matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('PDF', () => {
  it('holds one page the shape of the image, with the address as text and as a link', async () => {
    const pdf = await makePdf([{ jpeg: JPEG, width: 760, height: 1000 }], address);
    expect(pages(pdf)).toEqual([[570, 750]]);
    expect(text(pdf)).toContain(`(${URL_}) Tj`);
    expect(text(pdf)).toContain(`/URI (${URL_})`);
  });

  it('shrinks a very tall page to the largest size PDF allows', async () => {
    const pdf = await makePdf([{ jpeg: JPEG, width: 800, height: 40000 }]);
    expect(pages(pdf)).toEqual([[288, 14400]]);
    expect(text(pdf)).not.toContain('/URI');
  });
});

describe('A4 slices', () => {
  it('cover every part of the image exactly once', () => {
    const slices = a4Slices(800, 3000);
    expect(slices).toEqual([{ y: 0, height: 1131 }, { y: 1131, height: 1131 }, { y: 2262, height: 738 }]);
  });
});
