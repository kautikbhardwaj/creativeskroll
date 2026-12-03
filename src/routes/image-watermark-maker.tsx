import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/image-watermark-maker')({
  staticData: { seo: {
    title: 'Free Image Watermark Maker Online | Creative Skroll',
    description: 'Add a custom text watermark to JPG, PNG or WebP images. Choose position, size, colour and opacity, then download privately with no upload.',
  }},
  component: WatermarkMaker,
});

const formats = [
  { mime: 'image/png', label: 'PNG', extension: 'png' },
  { mime: 'image/jpeg', label: 'JPG', extension: 'jpg' },
  { mime: 'image/webp', label: 'WebP', extension: 'webp' },
] as const;
const positions = [
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'top-right', label: 'Top right' },
  { value: 'top-left', label: 'Top left' },
  { value: 'center', label: 'Centre' },
] as const;
type Position = typeof positions[number]['value'];
type Format = typeof formats[number]['mime'];
type Result = { url: string; filename: string; bytes: number; width: number; height: number };
const fieldClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const buttonClass = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';

function WatermarkMaker() {
  const [file, setFile] = useState<File | null>(null);
  const [mark, setMark] = useState('');
  const [position, setPosition] = useState<Position>('bottom-right');
  const [opacity, setOpacity] = useState(60);
  const [size, setSize] = useState(7);
  const [colour, setColour] = useState('#ffffff');
  const [outline, setOutline] = useState(true);
  const [format, setFormat] = useState<Format>('image/png');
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
    setFile(null);
    setBusy(false);
    if (input.current) input.current.value = '';
  }
  function expire() {
    clearAll();
    setStatus('Temporary image and watermark result cleared. Your downloaded copy remains on your device.');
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

  function chooseFile(selected: File | null) {
    ++generation.current;
    clearResult();
    setFile(null);
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type) || !selected.size || selected.size > MAX_INPUT_BYTES) {
      setStatus('Choose a non-empty JPG, PNG or WebP image no larger than 25 MB.');
      if (input.current) input.current.value = '';
      return;
    }
    setFile(selected);
    setStatus('Image selected.');
  }

  async function createWatermark() {
    if (!file || !mark.trim() || busy) return;
    const run = ++generation.current;
    clearResult();
    setBusy(true);
    setStatus('Creating your watermarked image…');
    let bitmap: ImageBitmap | null = null;
    let source: HTMLImageElement | null = null;
    let sourceUrl: string | null = null;
    let canvas: HTMLCanvasElement | null = null;
    try {
      if (!file.size || file.size > MAX_INPUT_BYTES) throw new Error('Choose a non-empty image no larger than 25 MB.');
      if (typeof createImageBitmap === 'function') {
        try { bitmap = await createImageBitmap(file); } catch { /* Native image decoder fallback. */ }
      }
      if (!bitmap) {
        sourceUrl = URL.createObjectURL(file);
        source = new Image();
        await new Promise<void>((resolve, reject) => {
          source!.onload = () => resolve();
          source!.onerror = () => reject(new Error('Unable to decode the selected image.'));
          source!.src = sourceUrl!;
        });
      }
      if (generation.current !== run) return;
      const originalWidth = bitmap?.width ?? source!.naturalWidth;
      const originalHeight = bitmap?.height ?? source!.naturalHeight;
      if (!originalWidth || !originalHeight || originalWidth * originalHeight > MAX_DECODED_PIXELS) throw new Error('The image exceeds the 40 megapixel input limit.');
      const { width, height } = boundedDimensions(originalWidth, originalHeight, 4096, 4096);
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser does not support canvas image processing.');
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(bitmap ?? source!, 0, 0, width, height);
      const text = mark.trim();
      const margin = Math.max(0, Math.min(12, Math.floor(Math.min(width, height) * .05)));
      let fontSize = Math.max(1, Math.min(Math.floor(Math.min(width, height) * size / 100), height - 2 * margin));
      ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      const maxTextWidth = Math.max(1, width - 2 * margin);
      const measured = ctx.measureText(text).width;
      if (measured > maxTextWidth) {
        fontSize = Math.max(1, Math.floor(fontSize * maxTextWidth / measured));
        ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      }
      const center = position === 'center';
      const left = position.endsWith('left');
      const top = position.startsWith('top');
      ctx.textAlign = center ? 'center' : left ? 'left' : 'right';
      ctx.textBaseline = center ? 'middle' : top ? 'top' : 'bottom';
      const x = center ? width / 2 : left ? margin : width - margin;
      const y = center ? height / 2 : top ? margin : height - margin;
      ctx.globalAlpha = opacity / 100;
      ctx.fillStyle = colour;
      if (outline) {
        ctx.strokeStyle = colour.toLowerCase() === '#000000' ? '#ffffff' : '#000000';
        ctx.lineWidth = Math.max(.5, fontSize * .05);
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y, maxTextWidth);
      }
      ctx.fillText(text, x, y, maxTextWidth);
      const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, format, .92));
      if (generation.current !== run) return;
      if (!blob || blob.type !== format) throw new Error('Your browser cannot export this format. Try PNG or JPG.');
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      const extension = formats.find(item => item.mime === format)!.extension;
      setResult({ url, filename: (file.name.replace(/\.[^.]+$/, '') || 'image') + '-watermarked.' + extension, bytes: blob.size, width, height });
      setStatus('Your watermarked image is ready to download.');
    } catch (error) {
      if (generation.current === run) setStatus(error instanceof Error ? error.message : 'Could not create the watermark.');
    } finally {
      bitmap?.close();
      if (source) source.src = '';
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (generation.current === run) setBusy(false);
    }
  }

  function onDownload() {
    if (deadline.current !== null) return;
    setFile(null);
    if (input.current) input.current.value = '';
    deadline.current = Date.now() + EXPIRY_MS;
    timer.current = setTimeout(expire, EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image <span className="italic text-gold">watermark maker.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Add visible text, copyright notices or a brand name to your image. Choose the position, colour, opacity and size, then download a new watermarked copy. No sign-up or server upload.</p>
    <section className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="editor-heading">
      <h2 id="editor-heading" className="font-serif text-3xl">Make your watermarked image</h2>
      <label className="grid gap-2">Choose a JPG, PNG or WebP (up to 25 MB)<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className={fieldClass} onChange={e => chooseFile(e.target.files?.[0] ?? null)}/></label>
      {file && <p className="break-words text-sm text-muted-foreground">Selected: {file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
      <label className="grid gap-2">Watermark text<input maxLength={100} placeholder="e.g. © Your brand" value={mark} disabled={busy} className={fieldClass} onChange={e => { clearResult(); setMark(e.target.value); }}/></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2">Position<select value={position} disabled={busy} onChange={e => { clearResult(); setPosition(e.target.value as Position); }} className={fieldClass}>{positions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="grid gap-2">Output format<select value={format} disabled={busy} onChange={e => { clearResult(); setFormat(e.target.value as Format); }} className={fieldClass}>{formats.map(item => <option key={item.mime} value={item.mime}>{item.label}</option>)}</select></label>
        <label className="grid gap-2">Watermark opacity: {opacity}%<input type="range" min={10} max={100} value={opacity} disabled={busy} onChange={e => { clearResult(); setOpacity(Number(e.target.value)); }} className="accent-primary"/></label>
        <label className="grid gap-2">Relative size: {size}%<input type="range" min={2} max={20} value={size} disabled={busy} onChange={e => { clearResult(); setSize(Number(e.target.value)); }} className="accent-primary"/></label>
        <label className="grid gap-2">Watermark colour<input type="color" value={colour} disabled={busy} onChange={e => { clearResult(); setColour(e.target.value); }} className="h-12 w-24 rounded-lg border border-border bg-background"/></label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={outline} disabled={busy} onChange={e => { clearResult(); setOutline(e.target.checked); }} className="accent-primary"/> Add contrasting text outline</label>
      </div>
      <p className="text-sm text-muted-foreground">The size is relative to the image’s shorter side. Images larger than 4096 pixels on either side are proportionally reduced. Maximum input: 40 megapixels. JPG output uses a white background for transparent areas. Animated inputs export as a still image.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={buttonClass} disabled={busy || !file || !mark.trim()} onClick={createWatermark}>{busy ? 'Creating…' : 'Create watermark'}</button><button type="button" className="rounded-full border border-border px-6 py-3" onClick={() => { clearAll(); setStatus('All selected files and results cleared.'); }}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result && <article className="rounded-2xl border border-border bg-background p-4">
        <img src={result.url} alt="Preview of your watermarked image" className="max-h-96 w-full object-contain"/>
        <p className="mt-4 break-words font-medium">{result.filename}</p>
        <p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {(result.bytes / 1024).toFixed(1)} KB</p>
        <a href={result.url} download={result.filename} onClick={onDownload} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a>
        <p className="mt-3 text-xs text-muted-foreground">On the first download click, the original selection is cleared. Temporary result cleanup is scheduled ten minutes later.</p>
      </article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private watermark processing</h2><p className="text-muted-foreground">Your selected image is processed in this browser, not uploaded or stored in a Creative Skroll database. Temporary previews are cleared when you reset the tool, select a replacement image, leave the page or ten minutes after the first download click while the page remains open. Browser suspension can delay automatic cleanup; downloaded copies stay on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to add a text watermark to an image</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Choose an image that you have permission to use.</li><li>Enter your watermark text and adjust the placement, colour, relative text size and opacity.</li><li>Choose the output format and create the image.</li><li>Check that the text is readable and download the new copy. Keep the unmodified original separately.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I add a transparent watermark?</h3><p className="mt-2 text-muted-foreground">Yes, lower the opacity to make the text semi-transparent. The watermark is part of the exported image, not a separate editable layer.</p></article><article><h3 className="font-serif text-xl">Does a watermark prevent copying?</h3><p className="mt-2 text-muted-foreground">No. A watermark identifies or labels an image but can be cropped or altered. It cannot guarantee protection or prove ownership on its own.</p></article><article><h3 className="font-serif text-xl">Can I upload my own logo as a watermark?</h3><p className="mt-2 text-muted-foreground">This version supports text watermarks only, including a brand name or copyright notice. You can choose the position, colour and opacity.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-resizer" className="text-primary underline">Image resizer</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/image-format-converter" className="text-primary underline">Image format converter</a><a href="/services/brand-identity" className="text-primary underline">Professional brand identity design</a></div></section>
  </main><SiteFooter/></>;
}
