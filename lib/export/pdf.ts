import { jsPDF } from 'jspdf';

export type PdfPage = { jpeg: Uint8Array; /** Size in CSS pixels. */ width: number; height: number };
type Box = { x: number; y: number; width: number; height: number };
/** Where the address sits on the first page, in CSS pixels. */
export type PdfAddress = { url: string; field: Box; lines: { text: string; x: number; y: number; width: number }[] };

/** A CSS pixel is 0.75 pt. */
const POINTS = 0.75;
/** PDF readers stop at 200 inches. */
const LARGEST = 14400;
const A4 = { width: 595.28, height: 841.89 };

/** Heights, in CSS pixels, of an image cut into pages with the shape of A4. */
export function a4Slices(width: number, height: number) {
  const each = Math.floor((width * A4.height) / A4.width);
  return Array.from({ length: Math.ceil(height / each) }, (_, i) => ({ y: i * each, height: Math.min(each, height - i * each) }));
}

/**
 * Each image fills the width of its page. With a4, pages are A4 and a short last image leaves the
 * rest of its page blank; otherwise the page takes the image's shape.
 */
export async function makePdf(pages: PdfPage[], address?: PdfAddress, { a4 = false, addressPage = 0 } = {}): Promise<ArrayBuffer> {
  const scaleOf = (p: PdfPage) => (a4 ? A4.width / p.width : Math.min(POINTS, LARGEST / Math.max(p.width, p.height)));
  const format = (p: PdfPage): [number, number] => (a4 ? [A4.width, A4.height] : [p.width * scaleOf(p), p.height * scaleOf(p)]);
  const orientation = ([w, h]: [number, number]) => (w > h ? 'l' : 'p');

  let pdf!: jsPDF;
  for (const [i, page] of pages.entries()) {
    const size = format(page);
    if (i === 0) pdf = new jsPDF({ unit: 'pt', format: size, orientation: orientation(size), compress: false });
    else pdf.addPage(size, orientation(size));
    const s = scaleOf(page);
    pdf.addImage(page.jpeg, 'JPEG', 0, 0, page.width * s, page.height * s);
    if (address && i === addressPage) addAddress(pdf, address, s);
  }
  return pdf.output('arraybuffer');
}

/** Invisible text over the drawn address, so it can be selected, and a link over its field. */
function addAddress(pdf: jsPDF, { url, field, lines }: PdfAddress, s: number) {
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(13 * s);
  for (const line of lines) {
    const natural = pdf.getTextWidth(line.text);
    pdf.text(line.text, line.x * s, (line.y + 13) * s, { renderingMode: 'invisible', horizontalScale: natural ? (line.width * s) / natural : 1 });
  }
  pdf.link(field.x * s, field.y * s, field.width * s, field.height * s, { url });
}
