import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { EXPIRY_MS, fitRect, MAX_BATCH_BYTES, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/photo-collage-maker')({
  staticData: { seo: {
    title: 'Free Online Photo Collage Maker | Creative Skroll',
    description: 'Arrange two to four photos in a grid, row or column. Adjust spacing, background and image fit, then download a collage privately.',
  }},
  component: CollageMaker,
});

const layouts = [
  { value: 'grid', label: 'Adaptive grid' },
  { value: 'horizontal', label: 'Horizontal row' },
  { value: 'vertical', label: 'Vertical column' },
] as const;
const sizes = [
  { value: '1080x1080', label: 'Square – 1080 × 1080 px' },
  { value: '1600x900', label: 'Landscape – 1600 × 900 px' },
  { value: '900x1600', label: 'Portrait – 900 × 1600 px' },
  { value: '2048x2048', label: 'Large square – 2048 × 2048 px' },
] as const;
type Layout = typeof layouts[number]['value'];
type Size = typeof sizes[number]['value'];
type Rect = { x: number; y: number; width: number; height: number };
type ImageFit = 'contain' | 'cover';
type Result = { url: string; filename: string; width: number; height: number; bytes: number };
const fieldClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const buttonClass = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';

// All cells fit inside the canvas, including outer margins. For three photos,
// the adaptive grid puts the third image across the full second row.
export function collageRects(count: number, width: number, height: number, gap: number, layout: Layout): Rect[] {
  const rows = layout === 'vertical' ? count : layout === 'horizontal' || count === 2 ? 1 : 2;
  const cols = layout === 'horizontal' ? count : layout === 'vertical' ? 1 : 2;
  const cellW = (width - (cols + 1) * gap) / cols;
  const cellH = (height - (rows + 1) * gap) / rows;
  return Array.from({ length: count }, (_, i) => {
    const wideLast = layout === 'grid' && count === 3 && i === 2;
    return {
      x: gap + (i % cols) * (cellW + gap),
      y: gap + Math.floor(i / cols) * (cellH + gap),
      width: wideLast ? width - 2 * gap : cellW,
      height: cellH,
    };
  });
}

async function drawImageFile(ctx: CanvasRenderingContext2D, file: File, cell: Rect, fit: ImageFit) {
  let bitmap: ImageBitmap | null = null;
  let image: HTMLImageElement | null = null;
  let sourceUrl: string | null = null;
  try {
    if (typeof createImageBitmap === 'function') {
      try { bitmap = await createImageBitmap(file); } catch { /* Native image decoder fallback. */ }
    }
    if (!bitmap) {
      sourceUrl = URL.createObjectURL(file);
      image = new Image();
      await new Promise<void>((resolve, reject) => {
        image!.onload = () => resolve();
        image!.onerror = () => reject(new Error('Unable to decode one of the selected images.'));
        image!.src = sourceUrl!;
      });
    }
    const width = bitmap?.width ?? image!.naturalWidth;
    const height = bitmap?.height ?? image!.naturalHeight;
    if (!width || !height || width * height > MAX_DECODED_PIXELS) throw new Error('Each input must be no larger than 40 megapixels.');
    const rect = fitRect(width, height, cell.width, cell.height, fit);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cell.x, cell.y, cell.width, cell.height);
    ctx.clip();
    ctx.drawImage(bitmap ?? image!, cell.x + rect.x, cell.y + rect.y, rect.width, rect.height);
    ctx.restore();
  } finally {
    bitmap?.close();
    if (image) image.src = '';
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }
}

function CollageMaker() {
  const [files, setFiles] = useState<File[]>([]);
  const [layout, setLayout] = useState<Layout>('grid');
  const [size, setSize] = useState<Size>('1080x1080');
  const [gap, setGap] = useState(20);
  const [background, setBackground] = useState('#ffffff');
  const [fit, setFit] = useState<ImageFit>('cover');
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [result, setResult] = useState<Result | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const resultUrl = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadline = useRef<number | null>(null);
  const generation = useRef(0);

  function release() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    deadline.current = null;
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
  }
  function clearResult() {
    release();
    setResult(null);
    setStatus('');
  }
  function clearAll() {
    ++generation.current;
    clearResult();
    setFiles([]);
    setBusy(false);
    if (input.current) input.current.value = '';
  }
  function expire() {
    clearAll();
    setStatus('Temporary collage cleared. Your downloaded copy remains on your device.');
  }
  useEffect(() => {
    const expireOverdue = () => { if (deadline.current !== null && Date.now() >= deadline.current) expire(); };
    const clearOnHide = () => clearAll();
    window.addEventListener('focus', expireOverdue);
    window.addEventListener('pagehide', clearOnHide);
    document.addEventListener('visibilitychange', expireOverdue);
    return () => {
      ++generation.current;
      release();
      window.removeEventListener('focus', expireOverdue);
      window.removeEventListener('pagehide', clearOnHide);
      document.removeEventListener('visibilitychange', expireOverdue);
    };
  }, []);

  function chooseFiles(selected: File[]) {
    ++generation.current;
    clearResult();
    setFiles([]);
    if (!selected.length) return;
    const valid = selected.length >= 2 && selected.length <= 4 &&
      selected.every(file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= MAX_INPUT_BYTES) &&
      selected.reduce((sum, file) => sum + file.size, 0) <= MAX_BATCH_BYTES;
    if (!valid) {
      setStatus('Choose two to four non-empty JPG, PNG or WebP images. Each must be 25 MB or less; combined files must be 60 MB or less.');
      if (input.current) input.current.value = '';
      return;
    }
    setFiles(selected);
    setStatus(`${selected.length} images selected.`);
  }
  function moveFile(index: number, direction: -1 | 1) {
    clearResult();
    setFiles(previous => {
      const next = [...previous];
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      return next;
    });
  }
  async function createCollage() {
    if (files.length < 2 || files.length > 4 || busy) return;
    const run = ++generation.current;
    clearResult();
    setBusy(true);
    setStatus('Creating your photo collage…');
    let canvas: HTMLCanvasElement | null = null;
    try {
      const [width, height] = size.split('x').map(Number);
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser does not support canvas image processing.');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const cells = collageRects(files.length, width, height, gap, layout);
      for (const [i, file] of files.entries()) {
        if (generation.current !== run) return;
        setStatus(`Arranging image ${i + 1} of ${files.length}…`);
        await drawImageFile(ctx, file, cells[i], fit);
      }
      if (generation.current !== run) return;
      const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, format, .92));
      if (generation.current !== run) return;
      if (!blob || blob.type !== format) throw new Error('Your browser cannot encode this format. Try PNG or JPG.');
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
      setResult({ url, filename: 'photo-collage.' + extension, width, height, bytes: blob.size });
      setStatus('Your photo collage is ready to download.');
    } catch (error) {
      if (generation.current === run) setStatus(error instanceof Error ? error.message : 'Could not create the collage.');
    } finally {
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (generation.current === run) setBusy(false);
    }
  }
  function onDownload() {
    if (deadline.current !== null) return;
    setFiles([]);
    if (input.current) input.current.value = '';
    deadline.current = Date.now() + EXPIRY_MS;
    timer.current = setTimeout(expire, EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free photo <span className="italic text-gold">collage maker.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Combine two to four photos into one image. Arrange them in a grid, horizontal row or vertical column, choose your spacing and background, then download a new collage privately.</p>
    <section className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="collage-editor-heading">
      <h2 id="collage-editor-heading" className="font-serif text-3xl">Make your photo collage</h2>
      <label className="grid gap-2">Choose 2–4 JPG, PNG or WebP images<input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} className={fieldClass} onChange={e => chooseFiles(Array.from(e.target.files ?? []))}/></label>
      {files.length > 0 && <ol className="space-y-2" aria-label="Photo arrangement order">{files.map((file, i) => <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-3"><p className="min-w-0 flex-1 break-words text-sm">{i + 1}. {file.name}</p><button type="button" onClick={() => moveFile(i, -1)} disabled={busy || i === 0} aria-label={`Move photo ${i + 1} earlier`} className="rounded-full border border-border px-3 py-2 text-sm disabled:opacity-40">↑ Earlier</button><button type="button" onClick={() => moveFile(i, 1)} disabled={busy || i === files.length - 1} aria-label={`Move photo ${i + 1} later`} className="rounded-full border border-border px-3 py-2 text-sm disabled:opacity-40">↓ Later</button></li>)}</ol>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2">Layout<select value={layout} disabled={busy} onChange={e => { clearResult(); setLayout(e.target.value as Layout); }} className={fieldClass}>{layouts.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="grid gap-2">Canvas size<select value={size} disabled={busy} onChange={e => { clearResult(); setSize(e.target.value as Size); }} className={fieldClass}>{sizes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="grid gap-2">Image fit<select value={fit} disabled={busy} onChange={e => { clearResult(); setFit(e.target.value as ImageFit); }} className={fieldClass}><option value="cover">Fill each frame (crop edges)</option><option value="contain">Fit entire image (may add space)</option></select></label>
        <label className="grid gap-2">Output format<select value={format} disabled={busy} onChange={e => { clearResult(); setFormat(e.target.value as typeof format); }} className={fieldClass}><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label>
        <label className="grid gap-2">Spacing and outer padding: {gap}px<input type="range" min={0} max={60} value={gap} disabled={busy} onChange={e => { clearResult(); setGap(Number(e.target.value)); }} className="accent-primary"/></label>
        <label className="grid gap-2">Background colour<input type="color" value={background} disabled={busy} onChange={e => { clearResult(); setBackground(e.target.value); }} className="h-12 w-24 rounded-lg border border-border bg-background"/></label>
      </div>
      <p className="text-sm text-muted-foreground">Each input must be at most 25 MB and 40 megapixels; the combined input limit is 60 MB. Animated images are exported as still images. The adaptive grid uses two side-by-side frames for two images, a wide lower frame for three, and four equal frames for four.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={buttonClass} disabled={busy || files.length < 2} onClick={createCollage}>{busy ? 'Creating…' : 'Create collage'}</button><button type="button" className="rounded-full border border-border px-6 py-3" onClick={() => { clearAll(); setStatus('All selected files and results cleared.'); }}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result && <article className="rounded-2xl border border-border bg-background p-4">
        <img src={result.url} alt="Preview of your arranged photo collage" className="max-h-96 w-full object-contain"/>
        <p className="mt-4 font-medium">{result.filename}</p>
        <p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {(result.bytes / 1024).toFixed(1)} KB</p>
        <a href={result.url} download={result.filename} onClick={onDownload} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download collage</a>
        <p className="mt-3 text-xs text-muted-foreground">Your first download click clears the original selections and schedules temporary result cleanup for ten minutes later.</p>
      </article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private photo collage processing</h2><p className="text-muted-foreground">Photos are processed locally in this browser, not uploaded or stored in a Creative Skroll database. Temporary results are cleared when you reset, change files or settings, leave the page, or ten minutes after the first download click while the page remains open. Browser suspension may delay cleanup. Downloaded files remain on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to make a photo collage online</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Select two to four photos and arrange their order using the Earlier and Later buttons.</li><li>Choose a layout, canvas size, spacing and background colour.</li><li>Use Fill to cover each frame or Fit to preserve the whole photo.</li><li>Create the collage, preview the output and download it.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I make a collage without cropping my photos?</h3><p className="mt-2 text-muted-foreground">Yes. Choose Fit entire image; the selected background fills any unused space.</p></article><article><h3 className="font-serif text-xl">Can I combine portrait and landscape photos?</h3><p className="mt-2 text-muted-foreground">Yes. Each photo is independently fitted to its frame. Use Fill if you want edge-to-edge imagery and are happy to crop edges.</p></article><article><h3 className="font-serif text-xl">Can I change the photos' order?</h3><p className="mt-2 text-muted-foreground">Yes. The Earlier and Later buttons move photos in the selected list. The collage uses that order from left to right, then top to bottom.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/square-image-maker" className="text-primary underline">Square image maker</a><a href="/image-resizer" className="text-primary underline">Image resizer</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/services/social-media-design" className="text-primary underline">Professional social media design</a></div></section>
  </main><SiteFooter/></>;
}
