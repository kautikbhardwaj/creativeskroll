import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { EXPIRY_MS, MAX_BATCH_BYTES, MAX_INPUT_BYTES, formats, processImage, type OutputFormat } from '@/lib/image-toolkit';
import { conversionSuffix, rasterKind } from '@/lib/bulk-image-formats';

export const Route = createFileRoute('/bulk-image-format-converter')({
  staticData: { seo: {
    title: 'Free Bulk Image Format Converter | Creative Skroll',
    description: 'Convert up to ten JPG, PNG, WebP, GIF, BMP or supported AVIF images to your chosen output format. Download each converted file privately in your browser.',
  }},
  component: BulkImageFormatConverter,
});

type Output = { url:string; filename:string; width:number; height:number; bytes:number; originalSize:number };
type Failure = { position:number; filename:string; message:string };
const MAX_FILES = 10;
const MAX_BATCH_OUTPUT_PIXELS = 40_000_000;
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'rounded-full border border-border px-5 py-3 hover:border-primary disabled:opacity-50';
const accept = 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif';

function BulkImageFormatConverter() {
  const [files,setFiles] = useState<File[]>([]);
  const [format,setFormat] = useState<OutputFormat>('image/webp');
  const [quality,setQuality] = useState(90);
  const [maxSide,setMaxSide] = useState(4096);
  const [outputs,setOutputs] = useState<Output[]>([]);
  const [failures,setFailures] = useState<Failure[]>([]);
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
  function clearResults() { release(); setOutputs([]); setFailures([]); setStatus(''); }
  function clearSources() { setFiles([]); if (picker.current) picker.current.value = ''; }
  function reset(message = '') {
    ++generation.current; running.current = false; setBusy(false);
    clearSources(); clearResults(); setStatus(message);
  }
  function expire() { reset('Temporary input images and converted files cleared. Your downloaded copies remain on your device.'); }
  useEffect(() => {
    function check() { if (deadline.current !== null && Date.now() >= deadline.current) expire(); }
    function leave() { reset(); }
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    window.addEventListener('pagehide',leave);
    return () => {
      ++generation.current; running.current = false; release();
      window.removeEventListener('focus',check);
      document.removeEventListener('visibilitychange',check);
      window.removeEventListener('pagehide',leave);
    };
  },[]);

  function choose(list: FileList|null) {
    const selected = Array.from(list ?? []); // snapshot before resetting native picker
    reset();
    if (!selected.length) return;
    if (selected.length>MAX_FILES) { setStatus('Choose up to ten images per batch.'); return; }
    if (selected.some(f=>!f.size||f.size>MAX_INPUT_BYTES)||selected.reduce((sum,f)=>sum+f.size,0)>MAX_BATCH_BYTES) {
      setStatus('Each input must be non-empty and up to 25 MB, with a combined selection no larger than 60 MB.'); return;
    }
    setFiles(selected);
    setStatus(selected.length+' '+(selected.length===1?'image selected.':'images selected.'));
  }
  async function convert() {
    if (!files.length||running.current) return;
    const run = ++generation.current;
    running.current = true; setBusy(true); clearResults();
    const converted: Output[] = [], skipped: Failure[] = [];
    let total = 0, totalPixels = 0;
    try {
      for (let i=0;i<files.length;i++) {
        if(generation.current!==run)return;
        const file=files[i];
        setStatus('Converting image '+(i+1)+' of '+files.length+'…');
        try {
          const header=new Uint8Array(await file.slice(0,256).arrayBuffer());
          if(generation.current!==run)return;
          if(!rasterKind(header)) throw new Error('Unrecognised raster image. Choose JPG, PNG, WebP, GIF, BMP or AVIF.');
          const output=await processImage(file,{
            width:maxSide,height:maxSide,format,quality,fit:'contain',
            background:'transparent',constrain:true,
          }, conversionSuffix(i));
          if(generation.current!==run)return;
          if(total+output.blob.size>MAX_BATCH_BYTES)throw new Error('The batch exceeds the 60 MB output limit. Reduce dimensions, quality or number of files.');
          if(totalPixels+output.width*output.height>MAX_BATCH_OUTPUT_PIXELS)throw new Error('The batch exceeds the 40 megapixel combined output limit. Reduce maximum dimensions or number of images.');
          const url=URL.createObjectURL(output.blob); urls.current.push(url);
          total+=output.blob.size;
          totalPixels+=output.width*output.height;
          converted.push({url,filename:output.filename,width:output.width,height:output.height,bytes:output.blob.size,originalSize:output.originalSize});
        }catch(error){
          if(generation.current!==run)return;
          skipped.push({position:i+1,filename:file.name,message:error instanceof Error?error.message:'Could not convert this file.'});
        }
      }
      if(generation.current!==run)return;
      setOutputs(converted);setFailures(skipped);
      setStatus(converted.length+' of '+files.length+' images converted. '+(skipped.length?skipped.length+' file'+(skipped.length===1?' was':'s were')+' skipped. ':'')+(converted.length?'Download each result below.':'Review the errors below and try again.'));
    }finally{
      if(generation.current===run){running.current=false;setBusy(false);}
    }
  }
  function download(){
    if(deadline.current!==null)return;
    clearSources();
    deadline.current=Date.now()+EXPIRY_MS;
    timer.current=setTimeout(expire,EXPIRY_MS);
  }
  const lossy = formats.find(f=>f.value===format)?.lossy ?? false;
  const totalBytes = outputs.reduce((sum,out)=>sum+out.bytes,0);

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free bulk image <span className="italic text-gold">format converter.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Convert a batch of images to one chosen format in your browser. Select JPG, PNG, WebP, BMP or browser-supported AVIF output, choose maximum dimensions and download each converted file. No sign-up or server upload.</p>
    <section aria-labelledby="editor-heading" className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 id="editor-heading" className="font-serif text-3xl">Convert multiple images</h2>
      <label className="grid gap-2">Choose up to ten images<input type="file" className={field} accept={accept} multiple ref={picker} disabled={busy} onChange={e=>choose(e.target.files)}/></label>
      <p className="text-sm text-muted-foreground">JPG, PNG, WebP, GIF, BMP and AVIF inputs (subject to your browser decoder). Up to 25 MB and 40 megapixels each; 60 MB combined input; 60 MB and 40 megapixels combined output limits. Selecting new files replaces the list.</p>
      {files.length>0&&<div><h3 className="mb-3 font-medium">Selected images ({files.length})</h3><ol className="space-y-2">{files.map((file,i)=><li key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"><div className="min-w-0 flex-1 break-words text-sm"><span className="font-medium">{i+1}. </span>{file.name}<p className="text-muted-foreground">{(file.size/1024).toFixed(1)} KB</p></div><button type="button" className={secondary} disabled={busy} aria-label={'Remove image '+(i+1)} onClick={()=>{clearResults();setFiles(current=>current.filter((_,index)=>index!==i));setStatus('Image removed.');}}>Remove</button></li>)}</ol></div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Output format<select className={field} value={format} disabled={busy||!files.length} onChange={e=>{clearResults();setFormat(e.target.value as OutputFormat);}}>{formats.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
        <label className="grid gap-2">Maximum pixel dimension<select className={field} value={maxSide} disabled={busy||!files.length} onChange={e=>{clearResults();setMaxSide(Number(e.target.value));}}>{[4096,2048,1600,1280,800,512].map(value=><option key={value} value={value}>{value} px per side</option>)}</select></label>
        {lossy&&<label className="grid gap-2 sm:col-span-2">Encoding quality: {quality}%<input type="range" className="accent-primary" min={10} max={100} value={quality} disabled={busy||!files.length} onChange={e=>{clearResults();setQuality(Number(e.target.value));}}/></label>}
      </div>
      <p className="text-sm text-muted-foreground">Images are proportionally reduced only when a side exceeds your maximum; smaller images are not enlarged. JPG and BMP flatten transparency to white. Original metadata and animations are not preserved. AVIF output is only available if the browser actually provides an AVIF encoder.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={action} disabled={busy||!files.length} onClick={convert}>{busy?'Converting…':'Convert images'}</button><button type="button" className={secondary} onClick={()=>reset('All selected images and results cleared.')}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {outputs.length>0&&<section aria-labelledby="results-heading" className="space-y-4">
        <div><h3 id="results-heading" className="font-serif text-2xl">Converted image files</h3><p className="text-sm text-muted-foreground">{outputs.length} files · {(totalBytes/1024).toFixed(1)} KB total. Download each file individually. The first download click clears the selected originals and starts a ten-minute cleanup timer for all results.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">{outputs.map(out=><article key={out.url} className="rounded-2xl border border-border bg-background p-4"><img src={out.url} alt={'Preview of '+out.filename} loading="lazy" decoding="async" className="h-40 w-full object-contain"/><p className="mt-4 break-words font-medium">{out.filename}</p><p className="mt-2 text-sm text-muted-foreground">{out.width} × {out.height} px · {(out.originalSize/1024).toFixed(1)} KB input → {(out.bytes/1024).toFixed(1)} KB output</p><a href={out.url} download={out.filename} onClick={download} aria-label={'Download '+out.filename} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a></article>)}</div>
      </section>}
      {failures.length>0&&<section aria-labelledby="errors-heading" className="rounded-2xl border border-border p-4"><h3 id="errors-heading" className="font-serif text-2xl">Skipped files</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">{failures.map(f=><li key={f.position} className="break-words"><strong className="text-foreground">{f.position}. {f.filename}:</strong> {f.message}</li>)}</ul></section>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private batch image conversion</h2><p className="text-muted-foreground">Files are processed locally by your browser, not uploaded or stored in a Creative Skroll database. Temporary results are cleared when you reset, select replacement files or leave the page, and ten minutes after the first download click while the page is open. Browser suspension can delay the timer. Files you've downloaded stay on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to convert multiple images at once</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Select up to ten supported images that you own or have permission to edit.</li><li>Choose the target format and maximum dimensions; adjust encoding quality for lossy formats.</li><li>Convert the batch, review previews and any skipped-file messages.</li><li>Download each converted file before temporary cleanup. Keep originals separately.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I convert a batch of PNG images to WebP?</h3><p className="mt-2 text-muted-foreground">Yes. Select multiple PNG images, choose WebP as the output format and convert. WebP encoding must be supported in the browser. Each file is downloadable individually.</p></article><article><h3 className="font-serif text-xl">Will the file size always become smaller?</h3><p className="mt-2 text-muted-foreground">No. Output size depends on the image, encoding settings and chosen format. PNG or BMP may produce a larger file. Use the image compressor when you need a particular size target.</p></article><article><h3 className="font-serif text-xl">What happens if one image cannot be converted?</h3><p className="mt-2 text-muted-foreground">The converter continues processing the remaining images and lists the files that failed. Invalid files, unsupported encoders and files exceeding memory or batch limits may be skipped.</p></article><article><h3 className="font-serif text-xl">Will animations and transparency be preserved?</h3><p className="mt-2 text-muted-foreground">Output is a still raster image. JPG and BMP use a white background for transparent pixels; other formats may retain transparency when supported by the browser.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-format-converter" className="text-primary underline">Single image converter</a><a href="/bulk-image-resizer" className="text-primary underline">Bulk image resizer</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/services" className="text-primary underline">Creative design services</a></div></section>
  </main><SiteFooter/></>;
}
