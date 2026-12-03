/** Local-only image processing: no fetch, storage, upload or network calls. */
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const MAX_BATCH_BYTES = 60 * 1024 * 1024;
export const MAX_DECODED_PIXELS = 40_000_000;
export const MAX_EXPORT_PIXELS = 16_777_216;
export const EXPIRY_MS = 10 * 60 * 1000;

export const formats = [
  { value: 'image/jpeg', label: 'JPG / JPEG', extension: 'jpg', lossy: true },
  { value: 'image/png', label: 'PNG', extension: 'png', lossy: false },
  { value: 'image/webp', label: 'WebP', extension: 'webp', lossy: true },
  { value: 'image/bmp', label: 'BMP (uncompressed)', extension: 'bmp', lossy: false },
  { value: 'image/avif', label: 'AVIF (where browser supports encoding)', extension: 'avif', lossy: true },
] as const;
export type OutputFormat = typeof formats[number]['value'];
export type ImageFit = 'contain' | 'cover' | 'stretch';
export type ImageSettings = { width: number; height: number; format: OutputFormat; quality: number; fit: ImageFit; background: string; keepOriginalSize?: boolean; constrain?: boolean };
export type ProcessedImage = { blob: Blob; width: number; height: number; originalSize: number; filename: string };

export function fitRect(sourceWidth: number, sourceHeight: number, width: number, height: number, fit: ImageFit) {
  if (fit === 'stretch') return { x: 0, y: 0, width, height };
  const scale = fit === 'contain' ? Math.min(width / sourceWidth, height / sourceHeight) : Math.max(width / sourceWidth, height / sourceHeight);
  const drawnWidth = sourceWidth * scale, drawnHeight = sourceHeight * scale;
  return { x: (width - drawnWidth) / 2, y: (height - drawnHeight) / 2, width: drawnWidth, height: drawnHeight };
}

export function boundedDimensions(sourceWidth: number, sourceHeight: number, maxWidth: number, maxHeight: number, allowUpscale = false) {
  const scale = Math.min(allowUpscale ? Infinity : 1, maxWidth / sourceWidth, maxHeight / sourceHeight);
  return { width: Math.max(1, Math.round(sourceWidth * scale)), height: Math.max(1, Math.round(sourceHeight * scale)) };
}

async function decode(file: File): Promise<{ image: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close() };
    } catch { /* some browsers can display formats they cannot decode via createImageBitmap */ }
  }
  // Object URLs remain local to this document; the browser's native image decoder handles the format.
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This browser cannot decode the selected format. Try a JPEG, PNG, WebP, GIF, BMP or AVIF image.'));
      image.src = url;
    });
    return { image, width: image.naturalWidth, height: image.naturalHeight, cleanup: () => { image.src = ''; URL.revokeObjectURL(url); } };
  } catch (e) { image.src = ''; URL.revokeObjectURL(url); throw e; }
}

/** Basic Windows 24-bit BMP encoder, padded rows and bottom-up BGR pixels. */
export function encodeBmp(rgba: Uint8ClampedArray, width: number, height: number): Blob {
  const stride = Math.ceil(width * 3 / 4) * 4;
  const size = stride * height;
  const bytes = new Uint8Array(54 + size);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, 0x4d42, true);
  view.setUint32(2, bytes.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, size, true);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = ((height - 1 - y) * width + x) * 4;
      const to = 54 + y * stride + x * 3;
      bytes[to] = rgba[from + 2];
      bytes[to + 1] = rgba[from + 1];
      bytes[to + 2] = rgba[from];
    }
  }
  return new Blob([bytes], { type: 'image/bmp' });
}

export async function processImage(file: File, settings: ImageSettings, suffix: string): Promise<ProcessedImage> {
  if (!file.size || file.size > MAX_INPUT_BYTES) throw new Error('Choose a non-empty image up to 25 MB.');
  if (file.type === 'image/svg+xml' || /\.svgz?$/i.test(file.name)) throw new Error('SVG vector files are not supported by this raster image tool. Export the SVG to PNG first.');
  if (file.type && !file.type.startsWith('image/') && file.type !== 'application/octet-stream')
    throw new Error('Choose an image file, not a document or video.');
  const decoded = await decode(file);
  const canvas = document.createElement('canvas');
  try {
    if (decoded.width <= 0 || decoded.height <= 0 || decoded.width * decoded.height > MAX_DECODED_PIXELS) throw new Error('The image exceeds the 40 megapixel input limit.');
    const dims = settings.keepOriginalSize
      ? { width: decoded.width, height: decoded.height }
      : settings.constrain
        ? boundedDimensions(decoded.width, decoded.height, settings.width, settings.height)
        : { width: settings.width, height: settings.height };
    if (!Number.isInteger(dims.width) || !Number.isInteger(dims.height) || dims.width < 1 || dims.height < 1 || dims.width > 4096 || dims.height > 4096 || dims.width * dims.height > MAX_EXPORT_PIXELS)
      throw new Error('Output dimensions must be 1–4096 pixels per side (up to 16.8 megapixels). Use the image resizer first for larger originals.');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser does not support Canvas image processing.');
    const opaque = settings.format === 'image/jpeg' || settings.format === 'image/bmp';
    if (settings.background !== 'transparent' || opaque) {
      ctx.fillStyle = settings.background === 'transparent' ? '#ffffff' : settings.background;
      ctx.fillRect(0, 0, dims.width, dims.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const rect = fitRect(decoded.width, decoded.height, dims.width, dims.height, settings.fit);
    ctx.drawImage(decoded.image, rect.x, rect.y, rect.width, rect.height);
    const blob = settings.format === 'image/bmp'
      ? encodeBmp(ctx.getImageData(0, 0, dims.width, dims.height).data, dims.width, dims.height)
      : await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, settings.format, settings.quality / 100));
    if (!blob || blob.type !== settings.format) throw new Error('Your browser cannot encode this output format. Choose JPEG, PNG, WebP or BMP.');
    const extension = formats.find(format => format.value === settings.format)?.extension ?? 'png';
    return { blob, ...dims, originalSize: file.size, filename: `${file.name.replace(/\.[^.]+$/, '') || 'image'}-${suffix}.${extension}` };
  } finally {
    decoded.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }
}
