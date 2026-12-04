import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/image-grayscale-converter')({
  staticData: { seo: {
    title: 'Free Black and White Image Converter | Creative Skroll',
    description: 'Convert a photo to grayscale or pure black and white. Adjust desaturation strength or threshold, then export PNG, JPG or WebP locally.',
  } },
  component: GrayscaleConverter,
});

const formats = [
  { mime: 'image/png', label: 'PNG', extension: 'png' },
  { mime: 'image/jpeg', label: 'JPG', extension: 'jpg' },
  { mime: 'image/webp', label: 'WebP', extension: 'webp' },
] as const;
type Format = typeof formats[number]['mime'];
type Mode = 'grayscale' | 'threshold';
type Result = { url: string; filename: string; bytes: number; width: number; height: number };
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';

function GrayscaleConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<Mode>('grayscale');
  const [strength, setStrength] = useState(100);
  const [threshold, setThreshold] = useState(128);
  const [format, setFormat] = useState<Format>('image/png');
  const [result, setResult] = useState<Result | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const url = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadline = useRef<number | null>(null);
  const runId = useRef(0);
  const running = useRef(false);

  function release() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    deadline.current = null;
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
  }
  function clearResult() {
    release();
    setResult(null);
    setStatus('');
  }
  function clearAll() {
    ++runId.current;
    running.current = false;
    clearResult();
    setFile(null);
    setBusy(false);
    if (picker.current) picker.current.value = '';
  }
  function expire() {
    clearAll();
    setStatus('Temporary image and result cleared. Your downloaded copy stays on your device.');
  }
  useEffect(() => {
    const expireOverdue = () => { if (deadline.current !== null && Date.now() >= deadline.current) expire(); };
    const clearOnHide = () => clearAll();
    window.addEventListener('focus', expireOverdue);
    document.addEventListener('visibilitychange', expireOverdue);
    window.addEventListener('pagehide', clearOnHide);
    return () => {
      ++runId.current;
      running.current = false;
      release();
      window.removeEventListener('focus', expireOverdue);
      document.removeEventListener('visibilitychange', expireOverdue);
      window.removeEventListener('pagehide', clearOnHide);
    };
  }, []);

  function chooseFile(selected: File | null) {
    ++runId.current;
    clearResult();
    setFile(null);
    if (!selected) return;
    if (!selected.size || selected.size > MAX_INPUT_BYTES || !['image/jpeg','image/png','image/webp'].includes(selected.type)) {
      setStatus('Choose a non-empty JPG, PNG or WebP image up to 25 MB.');
      if (picker.current) picker.current.value = '';
      return;
    }
    setFile(selected);
    setStatus('Image selected.');
  }

  async function convert() {
    if (!file || running.current) return;
    const run = ++runId.current;
    const valid = () => runId.current === run;
    running.current = true;
    clearResult();
    setBusy(true);
    setStatus('Converting your image…');
    let bitmap: ImageBitmap | null = null;
    let img: HTMLImageElement | null = null;
    let sourceUrl: string | null = null;
    let canvas: HTMLCanvasElement | null = null;
    try {
      // Validate file signature too, rather than relying solely on selection MIME.
      const header = new Uint8Array(await file.slice(0,12).arrayBuffer());
      const png = [137,80,78,71,13,10,26,10].every((byte,index) => header[index] === byte);
      const jpg = header[0] === 255 && header[1] === 216 && header[2] === 255;
      const webp = String.fromCharCode(...header.slice(0,4)) === 'RIFF' && String.fromCharCode(...header.slice(8,12)) === 'WEBP';
      if (!png && !jpg && !webp) throw new Error('Choose a valid JPG, PNG or WebP image.');
      if (!valid()) return;
      if (typeof createImageBitmap === 'function') {
        try { bitmap = await createImageBitmap(file); } catch { /* Native image decoder fallback. */ }
      }
      if (!valid()) return;
      if (!bitmap) {
        sourceUrl = URL.createObjectURL(file);
        img = new Image();
        await new Promise<void>((resolve,reject) => {
          img!.onload = () => resolve();
          img!.onerror = () => reject(new Error('Could not decode the selected image.'));
          img!.src = sourceUrl!;
        });
      }
      if (!valid()) return;
      const originalWidth = bitmap?.width ?? img!.naturalWidth;
      const originalHeight = bitmap?.height ?? img!.naturalHeight;
      if (!originalWidth || !originalHeight || originalWidth * originalHeight > MAX_DECODED_PIXELS) throw new Error('The image exceeds the 40 megapixel input limit.');
      const { width, height } = boundedDimensions(originalWidth, originalHeight, 4096, 4096);
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas image processing is unavailable.');
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(bitmap ?? img!, 0, 0, width, height);
      const pixels = ctx.getImageData(0, 0, width, height);
      const data = pixels.data;
      const amount = strength / 100;
      for (let i = 0; i < data.length; i += 4) {
        // Perceptual brightness weighted towards green; alpha channel is retained.
        const luminance = .2126 * data[i] + .7152 * data[i+1] + .0722 * data[i+2];
        if (mode === 'threshold') {
          const binary = luminance >= threshold ? 255 : 0;
          data[i] = binary;
          data[i+1] = binary;
          data[i+2] = binary;
        } else {
          data[i] += (luminance - data[i]) * amount;
          data[i+1] += (luminance - data[i+1]) * amount;
          data[i+2] += (luminance - data[i+2]) * amount;
        }
      }
      ctx.putImageData(pixels, 0, 0);
      // Preserve exact binary colors in the default lossless PNG. Other encoders may introduce artifacts.
      const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, format, .95));
      if (!valid()) return;
      if (!blob || blob.type !== format) throw new Error('Could not encode that format. Try PNG or JPG.');
      const preview = URL.createObjectURL(blob);
      url.current = preview;
      const extension = formats.find(item => item.mime === format)!.extension;
      const suffix = mode === 'threshold' ? 'black-white' : 'grayscale';
      setResult({ url: preview, filename: (file.name.replace(/\.[^.]+$/, '') || 'image') + '-' + suffix + '.' + extension, bytes: blob.size, width, height });
      setStatus('Your converted image is ready to download.');
    } catch (error) {
      if (valid()) setStatus(error instanceof Error ? error.message : 'Could not convert the selected image.');
    } finally {
      bitmap?.close();
      if (img) img.src = '';
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (valid()) {
        running.current = false;
        setBusy(false);
      }
    }
  }

  function download() {
    if (deadline.current !== null) return;
    // Free the source after the first download; keep only the result temporarily.
    setFile(null);
    if (picker.current) picker.current.value = '';
    deadline.current = Date.now() + EXPIRY_MS;
    timer.current = setTimeout(expire, EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Grayscale &amp; black and white <span className="italic text-gold">image converter.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Remove colour from a photo or logo at your preferred strength, or create a two-tone black and white version with an adjustable brightness threshold. Convert JPG, PNG and WebP images directly in your browser, then download a new raster image.</p>
    <section className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="converter-heading">
      <h2 id="converter-heading" className="font-serif text-3xl">Convert your image</h2>
      <label className="grid gap-2">Choose JPG, PNG or WebP (up to 25 MB)<input type="file" ref={picker} accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => chooseFile(e.target.files?.[0] ?? null)} className={field}/></label>
      {file && <p className="break-words text-sm text-muted-foreground">Selected: {file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
      <label className="grid gap-2">Conversion mode
        <select className={field} value={mode} disabled={busy} onChange={e => { clearResult(); setMode(e.target.value as Mode); }}>
          <option value="grayscale">Grayscale / desaturate</option>
          <option value="threshold">Black and white threshold</option>
        </select>
      </label>
      {mode === 'grayscale' ? <label className="grid gap-2">Grayscale strength: {strength}%<input type="range" min={0} max={100} value={strength} disabled={busy} onChange={e => { clearResult(); setStrength(Number(e.target.value)); }} className="accent-primary"/><span className="text-xs text-muted-foreground">0% keeps the original colours; 100% removes all colour while retaining intermediate shades of gray.</span></label>
      : <label className="grid gap-2">Black and white threshold: {threshold} / 255<input type="range" min={0} max={255} value={threshold} disabled={busy} onChange={e => { clearResult(); setThreshold(Number(e.target.value)); }} className="accent-primary"/><span className="text-xs text-muted-foreground">Pixels below this brightness become black; pixels at or above it become white. A higher threshold creates more black areas.</span></label>}
      <label className="grid gap-2">Output format
        <select className={field} value={format} disabled={busy} onChange={e => { clearResult(); setFormat(e.target.value as Format); }}>{formats.map(item => <option key={item.mime} value={item.mime}>{item.label}</option>)}</select>
        <span className="text-xs text-muted-foreground">Choose PNG for crisp, lossless black and white tones and transparency. JPG uses a white background for transparent areas. JPG and WebP compression may introduce slight tonal artifacts.</span>
      </label>
      <p className="text-sm text-muted-foreground">Images are limited to 40 megapixels and exported at a maximum of 4096 pixels per side, preserving aspect ratio. Animated images are converted to a still image.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!file || busy} onClick={convert} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50">{busy ? 'Converting…' : 'Convert image'}</button>
        <button type="button" onClick={() => { clearAll(); setStatus('All selected files and results cleared.'); }} className="rounded-full border border-border px-6 py-3">Clear all</button>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result && <article className="rounded-2xl border border-border bg-background p-4">
        <img src={result.url} alt="Preview of converted image" className="max-h-96 w-full object-contain"/>
        <p className="mt-4 break-words font-medium">{result.filename}</p>
        <p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {(result.bytes / 1024).toFixed(1)} KB ({result.bytes.toLocaleString()} bytes)</p>
        <a href={result.url} download={result.filename} onClick={download} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a>
        <p className="mt-3 text-xs text-muted-foreground">The original selection is cleared on first download; the temporary result is cleared ten minutes after that click.</p>
      </article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6">
      <h2 className="font-serif text-3xl">Private photo conversion</h2>
      <p className="text-muted-foreground">Selected images are processed in your browser without server upload or database storage. Temporary results clear when replaced, reset, or when you leave, and ten minutes after the first download click while the page is open. Browser suspension can delay timers; downloaded files remain on your device.</p>
      <a href="/privacy" className="text-primary underline">Read our privacy notice</a>
    </section>
    <section className="mt-10 space-y-4">
      <h2 className="font-serif text-3xl">Grayscale versus pure black and white</h2>
      <p className="text-muted-foreground">Grayscale preserves differences in brightness through many shades of gray, making it useful for photography and mockups. A black and white threshold uses two brightness levels before encoding, making it useful for exploring high-contrast line work or simple monochrome logo variations. Inspect the result at the dimensions you need before relying on it.</p>
      <h2 className="font-serif text-3xl">Frequently asked questions</h2>
      <article><h3 className="font-serif text-xl">Can I keep some of the original colour?</h3><p className="mt-2 text-muted-foreground">Yes, choose grayscale mode and set strength below 100%. Lower settings blend the original colour with gray.</p></article>
      <article><h3 className="font-serif text-xl">Is this the same as converting to a one-bit bitmap?</h3><p className="mt-2 text-muted-foreground">No. Threshold mode converts pixel colours to black or white before image encoding but exports standard PNG, JPG or WebP, not a specialized one-bit bitmap. Transparency can remain, and lossy formats can add slight variation.</p></article>
      <article><h3 className="font-serif text-xl">Can I restore the original colours after conversion?</h3><p className="mt-2 text-muted-foreground">No. A desaturated or thresholded copy does not contain all the original colour information. Keep a separate copy of your original image.</p></article>
      <div className="flex flex-wrap gap-4"><a href="/image-format-converter" className="text-primary underline">Image format converter</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/services/brand-identity" className="text-primary underline">Professional brand identity</a></div>
    </section>
  </main><SiteFooter/></>;
}
