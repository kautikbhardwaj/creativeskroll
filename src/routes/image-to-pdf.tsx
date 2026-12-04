import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_BATCH_BYTES, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';
import { buildImagePdf, pageGeometry, PDF_MAX_JPEG_BYTES, PDF_MAX_PAGES, type JpegPage, type Paper, type Orientation, type PageGeometry } from '@/lib/image-pdf';

export const Route = createFileRoute('/image-to-pdf')({
  staticData: { seo: {
    title: 'Free JPG, PNG & WebP to PDF Converter | Creative Skroll',
    description: 'Convert one or more JPG, PNG or WebP images into a downloadable PDF. Choose A4, US Letter or image-sized pages, arrange images, and convert privately in your browser.',
  }},
  component: ImageToPdf,
});

type Result = { url: string; preview: string; bytes: number; pages: number; first: PageGeometry };
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'rounded-full border border-border px-4 py-2 hover:border-primary disabled:cursor-not-allowed disabled:opacity-50';

async function imageToJpeg(file: File, quality: number): Promise<JpegPage> {
  if (!file.size || file.size > MAX_INPUT_BYTES) throw new Error('Each image must be non-empty and no larger than 25 MB.');
  const b = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const png = [137,80,78,71,13,10,26,10].every((v,i) => b[i] === v);
  const jpg = b[0] === 255 && b[1] === 216 && b[2] === 255;
  const webp = String.fromCharCode(...b.slice(0,4)) === 'RIFF' && String.fromCharCode(...b.slice(8,12)) === 'WEBP';
  if (!png && !jpg && !webp) throw new Error('Use JPG, PNG or WebP raster images only.');
  let bitmap: ImageBitmap | null = null;
  let img: HTMLImageElement | null = null;
  let sourceUrl: string | null = null;
  const canvas = document.createElement('canvas');
  try {
    if (typeof createImageBitmap === 'function') {
      try { bitmap = await createImageBitmap(file); } catch { /* Native raster decoder fallback. */ }
    }
    if (!bitmap) {
      sourceUrl = URL.createObjectURL(file);
      img = new Image();
      await new Promise<void>((resolve,reject) => {
        img!.onload = () => resolve();
        img!.onerror = () => reject(new Error('Could not decode one of the images.'));
        img!.src = sourceUrl!;
      });
    }
    const width = bitmap?.width ?? img!.naturalWidth;
    const height = bitmap?.height ?? img!.naturalHeight;
    if (!width || !height || width * height > MAX_DECODED_PIXELS) throw new Error('Each image must be no larger than 40 megapixels.');
    const size = boundedDimensions(width,height,4096,4096);
    canvas.width = size.width; canvas.height = size.height;
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) throw new Error('Canvas image processing is not available in this browser.');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,size.width,size.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap ?? img!,0,0,size.width,size.height);
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve,'image/jpeg',quality/100));
    if (!jpeg || jpeg.type !== 'image/jpeg') throw new Error('Your browser cannot encode JPEG files.');
    return { jpeg, ...size };
  } finally {
    bitmap?.close();
    if (img) img.src = '';
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    canvas.width = 0; canvas.height = 0;
  }
}

function ImageToPdf() {
  const [files,setFiles] = useState<File[]>([]);
  const [paper,setPaper] = useState<Paper>('a4');
  const [orientation,setOrientation] = useState<Orientation>('auto');
  const [margin,setMargin] = useState(36);
  const [quality,setQuality] = useState(90);
  const [result,setResult] = useState<Result|null>(null);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const deadline = useRef<number|null>(null);
  const generation = useRef(0);
  const running = useRef(false);

  function release() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null; deadline.current = null;
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }
  function clearResult() { release(); setResult(null); setStatus(''); }
  function clearSources() { setFiles([]); if (picker.current) picker.current.value = ''; }
  function reset(message = '') {
    ++generation.current; running.current = false; setBusy(false);
    clearSources(); clearResult(); setStatus(message);
  }
  function expire() { reset('Temporary images and PDF cleared. Your downloaded file stays on your device.'); }
  useEffect(() => {
    function check() { if (deadline.current !== null && Date.now() >= deadline.current) expire(); }
    function leave() { reset(); }
    window.addEventListener('focus',check); document.addEventListener('visibilitychange',check); window.addEventListener('pagehide',leave);
    return () => {
      ++generation.current; running.current = false; release();
      window.removeEventListener('focus',check); document.removeEventListener('visibilitychange',check); window.removeEventListener('pagehide',leave);
    };
  },[]);

  function choose(list: FileList | null) {
    // Snapshot FileList before resetting the native input.
    const selected = Array.from(list ?? []);
    reset();
    if (!selected.length) return;
    if (selected.length > PDF_MAX_PAGES) { setStatus('Choose no more than ten images.'); return; }
    if (selected.some(f => !f.size || f.size > MAX_INPUT_BYTES) || selected.reduce((sum,f)=>sum+f.size,0)>MAX_BATCH_BYTES) {
      setStatus('Each image must be up to 25 MB, with a combined selection no larger than 60 MB.'); return;
    }
    if (selected.some(f => f.type && !['image/jpeg','image/png','image/webp'].includes(f.type))) {
      setStatus('Choose JPG, PNG or WebP raster images.'); return;
    }
    setFiles(selected);
    setStatus(selected.length === 1 ? 'One image selected.' : selected.length + ' images selected. Reorder them before conversion.');
  }
  function move(index: number, delta: number) {
    clearResult();
    setFiles(current => {
      const next = [...current]; const target = index+delta;
      if(target>=0 && target<next.length) [next[index],next[target]] = [next[target],next[index]];
      return next;
    });
    setStatus('Page order updated.');
  }

  async function convert() {
    if(!files.length || running.current) return;
    const run = ++generation.current;
    running.current = true; setBusy(true); clearResult();
    const pages: JpegPage[] = [];
    let bytes = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        setStatus('Preparing page ' + (i+1) + ' of ' + files.length + '…');
        const page = await imageToJpeg(files[i],quality);
        if (generation.current !== run) return;
        bytes += page.jpeg.size;
        if (bytes > PDF_MAX_JPEG_BYTES) throw new Error('Generated JPEG data exceeds 60 MB. Lower the quality or select fewer images.');
        pages.push(page);
      }
      const options = { paper,orientation,margin };
      const pdf = buildImagePdf(pages,options);
      const first = pageGeometry(pages[0].width,pages[0].height,options);
      const preview = URL.createObjectURL(pages[0].jpeg); urls.current.push(preview);
      const url = URL.createObjectURL(pdf); urls.current.push(url);
      setResult({ url,preview,bytes:pdf.size,pages:pages.length,first });
      setStatus('PDF is ready. Review the first-page layout and download your document.');
    } catch(error) {
      if (generation.current === run) { release(); setStatus(error instanceof Error?error.message:'Unable to create the PDF.'); }
    } finally {
      if (generation.current === run) { running.current=false; setBusy(false); }
    }
  }
  function download() {
    if (deadline.current !== null) return;
    clearSources();
    deadline.current = Date.now()+EXPIRY_MS;
    timer.current = setTimeout(expire,EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image to <span className="italic text-gold">PDF converter.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Turn JPG, PNG or WebP images into a real PDF document with one picture per page. Set the page size and margins, arrange your images in order, then download the result. No sign-up or server upload.</p>
    <section aria-labelledby="editor-heading" className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 id="editor-heading" className="font-serif text-3xl">Create a PDF from images</h2>
      <label className="grid gap-2">Choose up to ten JPG, PNG or WebP images<input className={field} type="file" ref={picker} accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>choose(e.target.files)}/></label>
      <p className="text-sm text-muted-foreground">Up to 25 MB and 40 megapixels per image, with a 60 MB combined input limit. Selecting new images replaces the previous list.</p>
      {files.length>0&&<div><h3 className="mb-3 font-medium">PDF page order</h3><ol className="space-y-2">{files.map((file,i)=><li key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"><div className="min-w-0 flex-1 break-words text-sm"><span className="font-medium">Page {i+1}: </span>{file.name}<p className="text-muted-foreground">{(file.size/1024).toFixed(1)} KB</p></div><div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy||i===0} onClick={()=>move(i,-1)} aria-label={'Move page '+(i+1)+' up'}>↑</button><button type="button" className={secondary} disabled={busy||i===files.length-1} onClick={()=>move(i,1)} aria-label={'Move page '+(i+1)+' down'}>↓</button><button type="button" className={secondary} disabled={busy} onClick={()=>{clearResult();setFiles(current=>current.filter((_,index)=>index!==i));setStatus('Page removed.');}} aria-label={'Remove page '+(i+1)}>Remove</button></div></li>)}</ol></div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Page size<select className={field} value={paper} disabled={busy} onChange={e=>{clearResult();setPaper(e.target.value as Paper);}}><option value="a4">A4 (210 × 297 mm)</option><option value="letter">US Letter (8.5 × 11 in)</option><option value="image">Fit page to image (96 PPI)</option></select></label>
        <label className="grid gap-2">Page orientation<select className={field} value={orientation} disabled={busy||paper==='image'} onChange={e=>{clearResult();setOrientation(e.target.value as Orientation);}}><option value="auto">Automatic by image shape</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
        <label className="grid gap-2">Page margin<select className={field} value={margin} disabled={busy} onChange={e=>{clearResult();setMargin(Number(e.target.value));}}><option value={0}>No margin</option><option value={18}>0.25 in (6.35 mm)</option><option value={36}>0.5 in (12.7 mm)</option><option value={54}>0.75 in (19.05 mm)</option></select></label>
        <label className="grid gap-2">Image encoding quality: {quality}%<input className="accent-primary" type="range" min={30} max={100} value={quality} disabled={busy} onChange={e=>{clearResult();setQuality(Number(e.target.value));}}/></label>
      </div>
      <p className="text-sm text-muted-foreground">Images are proportionally reduced if any side exceeds 4096 px, encoded as JPEG, and fitted to the page without stretching or cropping. Transparent regions become white; animation, original file metadata and editable text are not preserved.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={action} disabled={busy||!files.length} onClick={convert}>{busy?'Creating PDF…':'Create PDF'}</button><button type="button" className={secondary} onClick={()=>reset('All selected images and results cleared.')}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result&&<article className="rounded-2xl border border-border bg-background p-4">
        <p className="mb-3 text-sm">First-page layout preview</p>
        <div className="relative mx-auto overflow-hidden border border-border bg-white" style={{width:Math.min(300,400*result.first.pageWidth/result.first.pageHeight),maxWidth:'100%',aspectRatio:result.first.pageWidth/result.first.pageHeight}}>
          <img src={result.preview} alt="First image fitted inside the PDF page margins" className="absolute block object-fill" style={{left:`${result.first.x/result.first.pageWidth*100}%`,top:`${(result.first.pageHeight-result.first.y-result.first.height)/result.first.pageHeight*100}%`,width:`${result.first.width/result.first.pageWidth*100}%`,height:`${result.first.height/result.first.pageHeight*100}%`}}/>
        </div>
        <p className="mt-4 font-medium">skrollkit-images.pdf</p><p className="mt-2 text-sm text-muted-foreground">{result.pages} {result.pages===1?'page':'pages'} · {(result.bytes/1024).toFixed(1)} KB</p>
        <a href={result.url} download="skrollkit-images.pdf" onClick={download} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download PDF</a><p className="mt-3 text-xs text-muted-foreground">The first download click clears the originals and schedules temporary PDF and preview cleanup in ten minutes.</p>
      </article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private JPG, PNG and WebP to PDF conversion</h2><p className="text-muted-foreground">Selected images and the PDF are created locally in your browser. They are not uploaded or stored in a Creative Skroll database. Temporary results are cleared when you reset, replace the images, leave the page, or ten minutes after the first download click while the page is open. Browser suspension may delay cleanup. Your downloaded copy stays on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to convert images to PDF</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Choose one or more supported images.</li><li>Arrange their page order, then select the paper size, orientation and margin.</li><li>Adjust JPEG quality to trade off image fidelity and file size.</li><li>Create, download, and open the PDF in your PDF viewer to check every page before sharing.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I combine several images into one PDF?</h3><p className="mt-2 text-muted-foreground">Yes, up to ten images, with one image on each page and controls to rearrange their order before converting.</p></article><article><h3 className="font-serif text-xl">Is text in the PDF searchable or selectable?</h3><p className="mt-2 text-muted-foreground">No. These are image-only PDF pages, not OCR documents. Any text in the source photos remains part of the image.</p></article><article><h3 className="font-serif text-xl">Does the conversion preserve original quality?</h3><p className="mt-2 text-muted-foreground">The tool uses JPEG encoding with adjustable quality, flattens transparency to white, and reduces sides exceeding 4096 pixels. It does not guarantee pixel-identical or lossless output.</p></article><article><h3 className="font-serif text-xl">What is the image-sized page option?</h3><p className="mt-2 text-muted-foreground">Image-sized pages use a fixed 96 pixels per inch conversion scale plus your selected margins. A4 and Letter instead fit the image into the available paper space, preserving its aspect ratio.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/image-resizer" className="text-primary underline">Image resizer</a><a href="/image-format-converter" className="text-primary underline">Image format converter</a><a href="/services/print-packaging" className="text-primary underline">Professional print design</a></div></section>
  </main><SiteFooter/></>;
}
