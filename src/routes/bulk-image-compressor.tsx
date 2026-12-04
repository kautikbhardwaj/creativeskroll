import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_BATCH_BYTES, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';
import { compressWithTarget } from '@/lib/bulk-compression';
import { rasterKind } from '@/lib/bulk-image-formats';

export const Route = createFileRoute('/bulk-image-compressor')({
  staticData: { seo: {
    title: 'Free Bulk Image Compressor Online | Creative Skroll',
    description: 'Compress up to ten JPG, PNG or WebP images in one batch. Choose a best-effort target size, maximum dimensions and quality, and download each file privately.',
  }},
  component: BulkImageCompressor,
});

const outputFormats = [{value:'image/webp',label:'WebP',extension:'webp'}, {value:'image/jpeg',label:'JPG',extension:'jpg'}, {value:'image/png',label:'PNG',extension:'png'}] as const;
type Format = typeof outputFormats[number]['value'];
type Output = {url:string;filename:string;width:number;height:number;bytes:number;originalSize:number;targetBytes:number};
type Failure = {position:number;filename:string;message:string};
const MAX_FILES = 10;
const MAX_BATCH_OUTPUT_PIXELS = 40_000_000;
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'rounded-full border border-border px-5 py-3 hover:border-primary disabled:opacity-50';

async function compressImage(file:File,format:Format,maxSide:number,quality:number,targetBytes:number,active:()=>boolean) {
  if(!file.size||file.size>MAX_INPUT_BYTES)throw new Error('Each image must be non-empty and up to 25 MB.');
  const kind=rasterKind(new Uint8Array(await file.slice(0,12).arrayBuffer()));
  if(kind!=='jpg'&&kind!=='png'&&kind!=='webp')throw new Error('Only JPG, PNG or WebP raster images are supported.');
  if(!active())throw new Error('Compression cancelled.');
  let bitmap:ImageBitmap|null=null;
  let img:HTMLImageElement|null=null;
  let sourceUrl:string|null=null;
  const canvas=document.createElement('canvas');
  try{
    if(typeof createImageBitmap==='function'){
      try{bitmap=await createImageBitmap(file);}catch{/* Native decoder fallback. */}
    }
    if(!active())throw new Error('Compression cancelled.');
    if(!bitmap){
      sourceUrl=URL.createObjectURL(file);img=new Image();
      await new Promise<void>((resolve,reject)=>{img!.onload=()=>resolve();img!.onerror=()=>reject(new Error('Could not decode the selected image.'));img!.src=sourceUrl!;});
    }
    if(!active())throw new Error('Compression cancelled.');
    const srcWidth=bitmap?.width??img!.naturalWidth;
    const srcHeight=bitmap?.height??img!.naturalHeight;
    if(!srcWidth||!srcHeight||srcWidth*srcHeight>MAX_DECODED_PIXELS)throw new Error('Each input must be no larger than 40 megapixels.');
    const size=boundedDimensions(srcWidth,srcHeight,maxSide,maxSide);
    return await compressWithTarget({
      ...size,quality:quality/100,targetBytes,lossless:format==='image/png',active,
      prepare(width,height){
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d');
        if(!ctx)throw new Error('Canvas image processing is unavailable.');
        if(format==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);}
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(bitmap??img!,0,0,width,height);
      },
      async encode(q){
        const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,format,format==='image/png'?undefined:q));
        if(!blob||blob.type!==format)throw new Error('Your browser cannot encode that format. Try JPG or PNG.');
        return blob;
      },
    });
  }finally{
    bitmap?.close();if(img)img.src='';if(sourceUrl)URL.revokeObjectURL(sourceUrl);
    canvas.width=0;canvas.height=0;
  }
}

function BulkImageCompressor(){
  const [files,setFiles]=useState<File[]>([]);
  const [format,setFormat]=useState<Format>('image/webp');
  const [quality,setQuality]=useState(80);
  const [maxSide,setMaxSide]=useState(1600);
  const [target,setTarget]=useState('');
  const [outputs,setOutputs]=useState<Output[]>([]);
  const [failures,setFailures]=useState<Failure[]>([]);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const picker=useRef<HTMLInputElement>(null);
  const urls=useRef<string[]>([]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const deadline=useRef<number|null>(null);
  const generation=useRef(0);
  const running=useRef(false);

  function release(){
    if(timer.current!==null)clearTimeout(timer.current);
    timer.current=null;deadline.current=null;
    for(const url of urls.current)URL.revokeObjectURL(url);
    urls.current=[];
  }
  function clearResults(){release();setOutputs([]);setFailures([]);setStatus('');}
  function clearSources(){setFiles([]);if(picker.current)picker.current.value='';}
  function reset(message=''){
    ++generation.current;running.current=false;setBusy(false);
    clearSources();clearResults();setStatus(message);
  }
  function expire(){reset('Temporary input files and compressed results cleared. Downloaded files remain on your device.');}
  useEffect(()=>{
    function check(){if(deadline.current!==null&&Date.now()>=deadline.current)expire();}
    function leave(){reset();}
    window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);window.addEventListener('pagehide',leave);
    return()=>{
      ++generation.current;running.current=false;release();
      window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('pagehide',leave);
    };
  },[]);
  function choose(list:FileList|null){
    const selected=Array.from(list??[]);reset();
    if(!selected.length)return;
    if(selected.length>MAX_FILES){setStatus('Choose up to ten images per batch.');return;}
    if(selected.some(file=>!file.size||file.size>MAX_INPUT_BYTES)||selected.reduce((sum,file)=>sum+file.size,0)>MAX_BATCH_BYTES){
      setStatus('Each file must be non-empty and up to 25 MB, with a combined input limit of 60 MB.');return;
    }
    setFiles(selected);setStatus(selected.length+' '+(selected.length===1?'image selected.':'images selected.'));
  }
  async function compress(){
    if(!files.length||running.current)return;
    const targetBytes=target.trim()?Math.round(Number(target)*1024):0;
    if(!Number.isFinite(targetBytes)||targetBytes<0||(target.trim()&&targetBytes<1024)||targetBytes>MAX_BATCH_BYTES){
      setStatus('Enter a target from 1 to 61,440 KB, or leave it blank.');return;
    }
    const run=++generation.current;
    const active=()=>generation.current===run;
    running.current=true;setBusy(true);clearResults();
    const completed:Output[]=[],skipped:Failure[]=[];
    let totalBytes=0,totalPixels=0;
    try{
      for(let i=0;i<files.length;i++){
        if(!active())return;
        const file=files[i];setStatus('Compressing image '+(i+1)+' of '+files.length+'…');
        try{
          const result=await compressImage(file,format,maxSide,quality,targetBytes,active);
          if(!active())return;
          const bytes=result.blob.size,pixels=result.width*result.height;
          if(totalBytes+bytes>MAX_BATCH_BYTES||totalPixels+pixels>MAX_BATCH_OUTPUT_PIXELS)throw new Error('The batch exceeds the 60 MB or 40 megapixel combined output limit. Reduce dimensions, quality or number of files.');
          const url=URL.createObjectURL(result.blob);urls.current.push(url);
          const extension=outputFormats.find(f=>f.value===format)!.extension;
          const filename=(file.name.replace(/\.[^.]+$/,'')||'image')+'-compressed-'+String(i+1).padStart(2,'0')+'.'+extension;
          completed.push({url,filename,width:result.width,height:result.height,bytes,originalSize:file.size,targetBytes});
          totalBytes+=bytes;totalPixels+=pixels;
        }catch(error){if(!active())return;skipped.push({position:i+1,filename:file.name,message:error instanceof Error?error.message:'Could not compress this image.'});}
      }
      if(!active())return;
      setOutputs(completed);setFailures(skipped);
      const reached=targetBytes?completed.filter(x=>x.bytes<=targetBytes).length:0;
      setStatus(completed.length+' of '+files.length+' images processed. '+(targetBytes?reached+' met the target. ':'')+(skipped.length?skipped.length+' skipped. ':'')+(completed.length?'Review each result before downloading.':'Review the errors and try again.'));
    }finally{if(active()){running.current=false;setBusy(false);}}
  }
  function download(){
    if(deadline.current!==null)return;
    clearSources();deadline.current=Date.now()+EXPIRY_MS;timer.current=setTimeout(expire,EXPIRY_MS);
  }
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free bulk image <span className="italic text-gold">compressor.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Compress up to ten JPG, PNG or WebP images with common settings. Choose your output format, quality, maximum dimensions and an optional best-effort target size for each file. Work privately in your browser without uploading images.</p>
    <section aria-labelledby="editor-heading" className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 id="editor-heading" className="font-serif text-3xl">Compress multiple images</h2>
      <label className="grid gap-2">Choose up to ten JPG, PNG or WebP images<input type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" ref={picker} disabled={busy} className={field} onChange={e=>choose(e.target.files)}/></label>
      <p className="text-sm text-muted-foreground">Up to 25 MB and 40 megapixels per input; 60 MB total input, and 60 MB / 40 megapixels total output. Selecting new images replaces the previous list.</p>
      {files.length>0&&<div><h3 className="mb-3 font-medium">Selected images ({files.length})</h3><ol className="space-y-2">{files.map((file,i)=><li key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"><div className="min-w-0 flex-1 break-words text-sm"><span className="font-medium">{i+1}. </span>{file.name}<p className="text-muted-foreground">{(file.size/1024).toFixed(1)} KB</p></div><button type="button" className={secondary} disabled={busy} aria-label={'Remove image '+(i+1)} onClick={()=>{clearResults();setFiles(current=>current.filter((_,index)=>index!==i));setStatus('Image removed.');}}>Remove</button></li>)}</ol></div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Output format<select value={format} className={field} disabled={busy||!files.length} onChange={e=>{clearResults();setFormat(e.target.value as Format);}}>{outputFormats.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
        <label className="grid gap-2">Maximum dimension<select value={maxSide} className={field} disabled={busy||!files.length} onChange={e=>{clearResults();setMaxSide(Number(e.target.value));}}>{[480,800,1200,1600,2048,4096].map(px=><option key={px} value={px}>{px} px per side</option>)}</select></label>
        {format!=='image/png'&&<label className="grid gap-2 sm:col-span-2">Maximum encoding quality: {quality}%<input type="range" min={20} max={95} value={quality} className="accent-primary" disabled={busy||!files.length} onChange={e=>{clearResults();setQuality(Number(e.target.value));}}/></label>}
      </div>
      <fieldset className="grid gap-3"><legend className="mb-2 font-medium">Best-effort file size per image</legend><div className="flex flex-wrap gap-2">{[20,50,100,200,500,1024].map(kb=><button type="button" key={kb} aria-pressed={target===String(kb)} disabled={busy||!files.length} className={'rounded-full border px-4 py-2 text-sm disabled:opacity-50 '+(target===String(kb)?'border-primary bg-primary text-primary-foreground':'border-border')} onClick={()=>{clearResults();setTarget(String(kb));}}>{kb===1024?'1 MB':kb+' KB'}</button>)}<button type="button" disabled={busy||!files.length} aria-pressed={!target} className={'rounded-full border px-4 py-2 text-sm disabled:opacity-50 '+(!target?'border-primary bg-primary text-primary-foreground':'border-border')} onClick={()=>{clearResults();setTarget('');}}>No target</button></div></fieldset>
      <label className="grid gap-2">Custom target in KB per file (optional)<input type="number" min={1} max={61440} step={1} value={target} placeholder="e.g. 100" className={field} disabled={busy||!files.length} onChange={e=>{clearResults();setTarget(e.target.value);}}/><span className="text-xs text-muted-foreground">A target is an attempted maximum, not an exact file size. 1 KB = 1024 bytes.</span></label>
      <p className="text-sm text-muted-foreground">Smaller files may require reduced image quality or pixel dimensions. PNG encoding is lossless but may require smaller dimensions. JPG flattens transparent regions to white; outputs contain a single still image. Original metadata is not preserved. Some outputs may be larger than the input.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={action} disabled={busy||!files.length} onClick={compress}>{busy?'Compressing…':'Compress images'}</button><button type="button" className={secondary} onClick={()=>reset('All selected images and results cleared.')}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {outputs.length>0&&<section aria-labelledby="results-heading" className="space-y-4">
        <div><h3 id="results-heading" className="font-serif text-2xl">Compressed image files</h3><p className="text-sm text-muted-foreground">Download each result individually. The first download click clears selected originals and schedules temporary result cleanup in ten minutes.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">{outputs.map(out=><article key={out.url} className="rounded-2xl border border-border bg-background p-4"><img loading="lazy" decoding="async" src={out.url} alt={'Preview of '+out.filename} className="h-40 w-full object-contain"/><p className="mt-4 break-words font-medium">{out.filename}</p><p className="mt-2 text-sm text-muted-foreground">{out.width} × {out.height} px · {(out.originalSize/1024).toFixed(1)} KB input → {(out.bytes/1024).toFixed(1)} KB output</p><p className="mt-1 text-sm">{out.bytes<out.originalSize?Math.round(100*(1-out.bytes/out.originalSize))+'% smaller':out.bytes===out.originalSize?'Same file size':'Larger than the input'}{out.targetBytes?' · '+(out.bytes<=out.targetBytes?'Target met':'Target not reached'):''}</p><a href={out.url} download={out.filename} aria-label={'Download '+out.filename} onClick={download} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a></article>)}</div>
      </section>}
      {failures.length>0&&<section aria-labelledby="errors-heading" className="rounded-2xl border border-border p-4"><h3 id="errors-heading" className="font-serif text-2xl">Skipped files</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">{failures.map(f=><li key={f.position} className="break-words"><strong className="text-foreground">{f.position}. {f.filename}:</strong> {f.message}</li>)}</ul></section>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private batch compression</h2><p className="text-muted-foreground">Your selected images are compressed locally in your browser. No server upload or Creative Skroll database storage is used. Temporary results are cleared when you reset, choose replacement files, leave the page or ten minutes after the first download click while the page remains open. Browser suspension may delay cleanup; downloaded copies stay on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to compress images in bulk</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Select up to ten images that you have permission to process.</li><li>Choose a preferred format, maximum dimensions and appropriate quality.</li><li>Optionally set a maximum target file size for each image and start compression.</li><li>Review the target and reduction status of every output, then download each acceptable copy.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I compress every image to 50 KB?</h3><p className="mt-2 text-muted-foreground">Select the 50 KB preset to attempt that maximum on each selected image. The compressor tries lower encoding quality for JPG or WebP and smaller dimensions when needed. A precise size or even reaching the maximum is not guaranteed; review each output.</p></article><article><h3 className="font-serif text-xl">Can PNG files be compressed without changing the dimensions?</h3><p className="mt-2 text-muted-foreground">PNG uses lossless encoding, and compression may vary with the original. A strict file-size target may require reduced dimensions. Keep the original file if exact dimensions and image detail matter.</p></article><article><h3 className="font-serif text-xl">Why is one result larger than the original?</h3><p className="mt-2 text-muted-foreground">Originals may already be efficient, and encoding different formats or settings can create a larger file. Compare displayed sizes and retain the acceptable smaller version.</p></article><article><h3 className="font-serif text-xl">What if only one file fails?</h3><p className="mt-2 text-muted-foreground">The other images continue processing. The skipped-file list shows any decoding, format or batch-limit errors.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-compressor" className="text-primary underline">Single image compressor</a><a href="/bulk-image-resizer" className="text-primary underline">Bulk image resizer</a><a href="/bulk-image-format-converter" className="text-primary underline">Bulk format converter</a><a href="/services" className="text-primary underline">Creative design services</a></div></section>
  </main><SiteFooter/></>;
}
