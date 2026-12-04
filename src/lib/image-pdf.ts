/** Minimal PDF 1.4 writer for browser-generated RGB JPEG pages. No third-party
 * parser, network calls or external resources. Byte offsets are exact, even
 * when binary JPEG streams contain arbitrary non-ASCII bytes. */
export type Paper = 'a4' | 'letter' | 'image';
export type Orientation = 'portrait' | 'landscape' | 'auto';
export type PageOptions = { paper: Paper; orientation: Orientation; margin: number };
export type JpegPage = { jpeg: Blob; width: number; height: number };
export type PageGeometry = { pageWidth: number; pageHeight: number; x: number; y: number; width: number; height: number };
export const PDF_MAX_PAGES = 10;
export const PDF_MAX_JPEG_BYTES = 60 * 1024 * 1024;

export function pageGeometry(width: number, height: number, options: PageOptions): PageGeometry {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width > 4096 || height > 4096)
    throw new Error('Image dimensions must be 1–4096 pixels per side.');
  const { paper, orientation, margin } = options;
  if (!Number.isFinite(margin) || margin < 0 || margin > 72) throw new Error('Invalid page margin.');
  if (paper === 'image') {
    // 96 pixels per inch × 72 points per inch.
    return { pageWidth: width * .75 + 2 * margin, pageHeight: height * .75 + 2 * margin, x: margin, y: margin, width: width * .75, height: height * .75 };
  }
  if (paper !== 'a4' && paper !== 'letter') throw new Error('Invalid paper size.');
  let [pageWidth, pageHeight] = paper === 'a4' ? [595.28, 841.89] : [612, 792];
  if (orientation === 'landscape' || (orientation === 'auto' && width > height)) [pageWidth, pageHeight] = [pageHeight, pageWidth];
  const ratio = Math.min((pageWidth - 2 * margin) / width, (pageHeight - 2 * margin) / height);
  const drawnWidth = width * ratio, drawnHeight = height * ratio;
  return { pageWidth, pageHeight, x: (pageWidth - drawnWidth) / 2, y: (pageHeight - drawnHeight) / 2, width: drawnWidth, height: drawnHeight };
}

const decimal = (value: number) => value.toFixed(6).replace(/\.?0+$/, '') || '0';

export function buildImagePdf(pages: JpegPage[], options: PageOptions): Blob {
  if (pages.length < 1 || pages.length > PDF_MAX_PAGES) throw new Error('Choose one to ten images.');
  if (pages.some(page => page.jpeg.type !== 'image/jpeg' || !page.jpeg.size)) throw new Error('PDF pages require browser-generated JPEG data.');
  if (pages.reduce((sum, page) => sum + page.jpeg.size, 0) > PDF_MAX_JPEG_BYTES)
    throw new Error('The generated images exceed 60 MB. Choose lower quality or fewer images.');
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let offset = 0;
  const write = (value: string | Blob | Uint8Array<ArrayBuffer>) => {
    const data = typeof value === 'string' ? encoder.encode(value) : value;
    offset += data instanceof Blob ? data.size : data.byteLength;
    parts.push(data);
  };
  function begin(id: number) { offsets[id] = offset; write(id + ' 0 obj\n'); }
  function end() { write('endobj\n'); }
  write('%PDF-1.4\n');
  write(Uint8Array.from([37, 226, 227, 207, 211, 10])); // PDF binary-file marker
  begin(1); write('<< /Type /Catalog /Pages 2 0 R >>\n'); end();
  begin(2); write('<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>\n'); end();
  pages.forEach((page, i) => {
    const id = 3 + i * 3;
    const g = pageGeometry(page.width, page.height, options);
    begin(id);
    write('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + decimal(g.pageWidth) + ' ' + decimal(g.pageHeight) + '] /Resources << /XObject << /Im0 ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>\n');
    end();
    begin(id + 1);
    write('<< /Type /XObject /Subtype /Image /Width ' + page.width + ' /Height ' + page.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + page.jpeg.size + ' >>\nstream\n');
    write(page.jpeg);
    write('\nendstream\n'); end();
    const content = 'q\n' + decimal(g.width) + ' 0 0 ' + decimal(g.height) + ' ' + decimal(g.x) + ' ' + decimal(g.y) + ' cm\n/Im0 Do\nQ\n';
    begin(id + 2);
    write('<< /Length ' + encoder.encode(content).byteLength + ' >>\nstream\n');
    write(content); write('endstream\n'); end();
  });
  const xref = offset;
  write('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const n of offsets.slice(1)) write(String(n).padStart(10, '0') + ' 00000 n \n');
  write('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
