import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/image-cropper')({
  staticData: { seo: {
    title: 'Free Image Cropper, Rotator & Flip Image Tool | Creative Skroll',
    description: 'Crop JPG, PNG and WebP images to pixel dimensions or a preset aspect ratio, rotate by 90 degrees or flip horizontally and vertically. Private, browser-based editing.',
  }},
  component: ImageCropper,
});

type Crop = { x: number; y: number; width: number; height: number };
type Source = { file: File; url: string; width: number; height: number };
type Result = { url: string; filename: string; width: number; height: number; bytes: number };
type Rotation = 0 | 90 | 180 | 270;
type Format = 'image/png' | 'image/jpeg' | 'image/webp';

function clampInt(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(value) ? value : min)));
}
function clampCrop(crop: Crop, width: number, height: number): Crop {
  const x = clampInt(crop.x, 0, width - 1);
  const y = clampInt(crop.y, 0, height - 1);
  return { x, y, width: clampInt(crop.width, 1, width - x), height: clampInt(crop.height, 1, height - y) };
}
function centeredCrop(width: number, height: number, ratio: number): Crop {
  const w = Math.max(1, Math.min(width, Math.round(height * ratio)));
  const h = Math.max(1, Math.min(height, Math.round(width / ratio)));
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h };
}

const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'rounded-full border border-border px-5 py-3 hover:border-primary disabled:opacity-50';
const formats = [{ value:'image/png', label:'PNG', ext:'png' }, { value:'image/jpeg', label:'JPG', ext:'jpg' }, { value:'image/webp', label:'WebP', ext:'webp' }] as const;

async function validate(file: File) {
  if (!file.size || file.size > MAX_INPUT_BYTES) throw new Error('Choose a non-empty JPG, PNG or WebP image up to 25 MB.');
  const b = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const png = [137,80,78,71,13,10,26,10].every((v,i) => b[i] === v);
  const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255;
  const webp = String.fromCharCode(...b.slice(0,4)) === 'RIFF' && String.fromCharCode(...b.slice(8,12)) === 'WEBP';
  if (!png && !jpeg && !webp) throw new Error('This tool accepts JPG, PNG and WebP raster images only.');
}
async function loadImage(url: string) {
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Your browser cannot decode the selected image.'));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > MAX_DECODED_PIXELS)
      throw new Error('The image exceeds the 40 megapixel input limit.');
    return img;
  } catch (error) { img.src = ''; throw error; }
}

function ImageCropper() {
  const [source, setSource] = useState<Source | null>(null);
  const [crop, setCrop] = useState<Crop>({ x:0, y:0, width:1, height:1 });
  const [rotation, setRotation] = useState<Rotation>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<Format>('image/png');
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const sourceUrl = useRef<string | null>(null);
  const resultUrl = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadline = useRef<number | null>(null);
  const generation = useRef(0);
  const running = useRef(false);

  function revokeSource() {
    if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
    sourceUrl.current = null;
  }
  function revokeResult() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    deadline.current = null;
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
  }
  function clearResult() { revokeResult(); setResult(null); }
  function clearSource() {
    revokeSource();
    setSource(null);
    if (picker.current) picker.current.value = '';
  }
  function reset(message = '') {
    ++generation.current;
    running.current = false;
    setBusy(false);
    clearSource();
    clearResult();
    setCrop({ x:0, y:0, width:1, height:1 });
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setStatus(message);
  }
  function expire() { reset('Temporary source and result cleared. Downloaded copies remain on your device.'); }
  useEffect(() => {
    function checkDeadline() { if (deadline.current !== null && Date.now() >= deadline.current) expire(); }
    function onLeave() { reset(); }
    window.addEventListener('focus', checkDeadline);
    document.addEventListener('visibilitychange', checkDeadline);
    window.addEventListener('pagehide', onLeave);
    return () => {
      ++generation.current;
      running.current = false;
      revokeSource();
      revokeResult();
      window.removeEventListener('focus', checkDeadline);
      document.removeEventListener('visibilitychange', checkDeadline);
      window.removeEventListener('pagehide', onLeave);
    };
  }, []);

  async function choose(file: File | null) {
    reset();
    if (!file) return;
    const run = ++generation.current;
    setBusy(true); running.current = true;
    setStatus('Reading your image…');
    let img: HTMLImageElement | null = null;
    try {
      await validate(file);
      if (generation.current !== run) return;
      const url = URL.createObjectURL(file);
      sourceUrl.current = url;
      img = await loadImage(url);
      if (generation.current !== run) return;
      setSource({ file, url, width:img.naturalWidth, height:img.naturalHeight });
      setCrop({ x:0, y:0, width:img.naturalWidth, height:img.naturalHeight });
      setStatus('Image loaded. Choose a crop area or an aspect ratio.');
    } catch (err) {
      if (generation.current === run) { revokeSource(); setStatus(err instanceof Error ? err.message : 'Unable to load image.'); }
    } finally {
      if (img) img.src = '';
      if (generation.current === run) { setBusy(false); running.current = false; }
    }
  }
  function updateCrop(patch: Partial<Crop>) {
    if (!source) return;
    clearResult(); setStatus('');
    setCrop(old => clampCrop({ ...old, ...patch }, source.width, source.height));
  }
  function preset(ratio: number | null) {
    if (!source) return;
    clearResult(); setStatus('');
    setCrop(ratio === null ? { x:0, y:0, width:source.width, height:source.height } : centeredCrop(source.width, source.height, ratio));
  }
  const swapped = rotation === 90 || rotation === 270;
  const dims = boundedDimensions(swapped ? crop.height : crop.width, swapped ? crop.width : crop.height, 4096, 4096);

  async function createImage() {
    if (!source || running.current) return;
    const run = ++generation.current;
    running.current = true;
    setBusy(true);
    clearResult();
    setStatus('Creating your edited image…');
    let img: HTMLImageElement | null = null;
    let canvas: HTMLCanvasElement | null = null;
    try {
      img = await loadImage(source.url);
      if (generation.current !== run) return;
      const rect = clampCrop(crop, img.naturalWidth, img.naturalHeight);
      canvas = document.createElement('canvas');
      canvas.width = dims.width; canvas.height = dims.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser does not support local canvas image processing.');
      if (format === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,dims.width,dims.height); }
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(dims.width / 2, dims.height / 2);
      // Flip in the output's coordinate space after the crop has been rotated.
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.rotate(rotation * Math.PI / 180);
      const dw = swapped ? dims.height : dims.width;
      const dh = swapped ? dims.width : dims.height;
      ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height, -dw/2, -dh/2, dw, dh);
      const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, format, .92));
      if (generation.current !== run) return;
      if (!blob || blob.type !== format) throw new Error('This browser cannot export that format. Try PNG or JPG.');
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      const ext = formats.find(f => f.value === format)!.ext;
      setResult({ url, filename:(source.file.name.replace(/\.[^.]+$/, '') || 'image') + '-edited.' + ext, bytes:blob.size, ...dims });
      setStatus('Edited image ready. Check the preview and download.');
    } catch (err) {
      if (generation.current === run) setStatus(err instanceof Error ? err.message : 'Could not edit your image.');
    } finally {
      if (img) img.src = '';
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (generation.current === run) { setBusy(false); running.current = false; }
    }
  }
  function download() {
    if (deadline.current !== null) return;
    clearSource();
    deadline.current = Date.now() + EXPIRY_MS;
    timer.current = setTimeout(expire, EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image <span className="italic text-gold">cropper.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Crop an image to exact pixels, choose a centred aspect ratio, rotate it by a quarter turn or flip it into a mirror image. Download a new edited copy without uploading your image to a server.</p>
    <section aria-labelledby="editor-heading" className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 id="editor-heading" className="font-serif text-3xl">Crop, rotate and flip an image</h2>
      <label className="grid gap-2">Choose a JPG, PNG or WebP (up to 25 MB)<input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className={field} onChange={e=>choose(e.target.files?.[0] ?? null)}/></label>
      {source && <div>
        <p className="mb-3 break-words text-sm text-muted-foreground">{source.file.name} · {source.width} × {source.height} px · {(source.file.size/1024).toFixed(1)} KB</p>
        <p className="mb-2 text-sm">Source preview. The outlined rectangle is the crop area before rotation or flipping.</p>
        <div className="relative inline-block max-w-full align-top overflow-hidden rounded-xl" style={{width:Math.min(source.width,420*source.width/source.height)}}>
          <img src={source.url} alt="Source image with selected crop area" className="block h-auto w-full object-contain"/>
          <div aria-hidden="true" className="pointer-events-none absolute outline outline-2 outline-white ring-2 ring-black" style={{ left:`${100*crop.x/source.width}%`, top:`${100*crop.y/source.height}%`, width:`${100*crop.width/source.width}%`, height:`${100*crop.height/source.height}%`, boxShadow:'0 0 0 9999px rgba(0,0,0,.45)' }}/>
        </div>
      </div>}
      <div><p className="mb-3 font-medium">Centred crop presets</p><div className="flex flex-wrap gap-2">{[{label:'Original',ratio:null},{label:'Square (1:1)',ratio:1},{label:'Portrait (4:5)',ratio:4/5},{label:'Landscape (16:9)',ratio:16/9},{label:'Vertical (9:16)',ratio:9/16}].map(p=><button type="button" key={p.label} className={secondary} disabled={!source||busy} onClick={()=>preset(p.ratio)}>{p.label}</button>)}</div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Left offset (px)<input className={field} type="number" min={0} max={(source?.width ?? 1)-1} value={crop.x} disabled={!source||busy} onChange={e=>updateCrop({x:e.target.valueAsNumber})}/></label>
        <label className="grid gap-2">Top offset (px)<input className={field} type="number" min={0} max={(source?.height ?? 1)-1} value={crop.y} disabled={!source||busy} onChange={e=>updateCrop({y:e.target.valueAsNumber})}/></label>
        <label className="grid gap-2">Crop width (px)<input className={field} type="number" min={1} max={(source?.width ?? 1)-crop.x} value={crop.width} disabled={!source||busy} onChange={e=>updateCrop({width:e.target.valueAsNumber})}/></label>
        <label className="grid gap-2">Crop height (px)<input className={field} type="number" min={1} max={(source?.height ?? 1)-crop.y} value={crop.height} disabled={!source||busy} onChange={e=>updateCrop({height:e.target.valueAsNumber})}/></label>
        <label className="grid gap-2">Clockwise rotation<select className={field} value={rotation} disabled={!source||busy} onChange={e=>{clearResult();setRotation(Number(e.target.value) as Rotation);}}>{[0,90,180,270].map(r=><option key={r} value={r}>{r}°</option>)}</select></label>
        <label className="grid gap-2">Output format<select className={field} value={format} disabled={!source||busy} onChange={e=>{clearResult();setFormat(e.target.value as Format);}}>{formats.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
        <label className="flex items-center gap-3"><input className="accent-primary" type="checkbox" checked={flipH} disabled={!source||busy} onChange={e=>{clearResult();setFlipH(e.target.checked);}}/>Flip horizontally</label>
        <label className="flex items-center gap-3"><input className="accent-primary" type="checkbox" checked={flipV} disabled={!source||busy} onChange={e=>{clearResult();setFlipV(e.target.checked);}}/>Flip vertically</label>
      </div>
      {source && <p className="text-sm text-muted-foreground">Output: {dims.width} × {dims.height} px. Crop is applied first, followed by rotation and flipping. Exports are limited to 4096 px per side; larger crops are proportionally reduced. JPG uses white behind transparent areas.</p>}
      <div className="flex flex-wrap gap-3"><button type="button" className={action} disabled={!source||busy} onClick={createImage}>{busy?'Processing…':'Create edited image'}</button><button type="button" className={secondary} onClick={()=>reset('All selected images and results cleared.')}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result && <article className="rounded-2xl border border-border bg-background p-4">
        <img src={result.url} alt="Edited image preview" className="max-h-96 w-full object-contain"/>
        <p className="mt-4 break-words font-medium">{result.filename}</p><p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {(result.bytes/1024).toFixed(1)} KB</p>
        <a href={result.url} download={result.filename} onClick={download} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a>
        <p className="mt-3 text-xs text-muted-foreground">The first download click clears the source and schedules result cleanup in ten minutes.</p>
      </article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private image editing</h2><p className="text-muted-foreground">Selected images and previews are handled locally by your browser. No server upload or database storage is used. Temporary data is cleared when you reset, change files or leave the page. The result is also cleared ten minutes after the first download click while the page is open; browser suspension may delay the timer. Downloaded files stay on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to crop and rotate a photo</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Select a JPG, PNG or WebP image that you have permission to edit.</li><li>Choose a centred crop preset or adjust the four pixel values to keep the area you need.</li><li>Set rotation or mirroring, choose an output format, then create the edited image.</li><li>Review the result and download a copy. Your original file remains unchanged.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">What is the difference between cropping and resizing?</h3><p className="mt-2 text-muted-foreground">Cropping keeps only a rectangular portion of an image. Resizing changes its pixel dimensions. A crop can also be proportionally reduced for the export size limit.</p></article><article><h3 className="font-serif text-xl">Can I mirror an image without cropping it?</h3><p className="mt-2 text-muted-foreground">Yes. Choose Original, leave the rotation at zero and select the horizontal or vertical flip option. The exported image may be scaled down if it exceeds the output limit.</p></article><article><h3 className="font-serif text-xl">Does the tool support animated images?</h3><p className="mt-2 text-muted-foreground">Animated PNG and WebP inputs produce a single still image; animation and original file metadata are not preserved.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-resizer" className="text-primary underline">Image resizer</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/square-image-maker" className="text-primary underline">Square image maker</a><a href="/services" className="text-primary underline">Professional graphic design</a></div></section>
  </main><SiteFooter/></>;
}
