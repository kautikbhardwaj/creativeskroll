import { createFileRoute } from '@tanstack/react-router';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { useEffect, useRef, useState } from 'react';

export const Route = createFileRoute('/image-compressor')({
  staticData: { seo: { title: 'Free Image Compressor Online | Creative Skroll', description: 'Compress images to 20 KB, 50 KB, 100 KB or 200 KB with JPG, PNG or WebP output. Free browser-based image compression without uploading.', image: '/assets/pinterest/image-compressor.png' } },
  component: Compressor,
});
const input = 'w-full rounded-xl border border-border bg-background px-4 py-3';
const expiryMs = 10 * 60 * 1000;
const targetPresets = [20, 50, 100, 200, 500, 1024];
const formats = {
  'image/webp': { label: 'WebP', extension: 'webp' },
  'image/jpeg': { label: 'JPG', extension: 'jpg' },
  'image/png': { label: 'PNG', extension: 'png' },
} as const;
type OutputFormat = keyof typeof formats;
type CompressedImage = { url: string; size: number; width: number; height: number; format: OutputFormat };

function Compressor() {
  const [file,setFile]=useState<File|null>(null), [quality,setQuality]=useState(80), [maxWidth,setMaxWidth]=useState(1600), [target,setTarget]=useState(''), [format,setFormat]=useState<OutputFormat>('image/webp'), [result,setResult]=useState<CompressedImage|null>(null), [status,setStatus]=useState(''), [busy,setBusy]=useState(false);
  const blobRef=useRef<string|null>(null), timer=useRef<ReturnType<typeof setTimeout>|null>(null), picker=useRef<HTMLInputElement>(null), alive=useRef(true);
  function release(){if(timer.current){clearTimeout(timer.current);timer.current=null}if(blobRef.current){URL.revokeObjectURL(blobRef.current);blobRef.current=null}}
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;release()}},[]);
  function clear(){release();setResult(null);setStatus('')}
  function reset(){clear();setFile(null);if(picker.current)picker.current.value=''}
  function expire(){if(timer.current)return;timer.current=setTimeout(()=>{reset();setStatus('Temporary image cleared. Your downloaded file remains on your device.')},expiryMs)}
  async function compress(){
    if(!file||busy)return;
    setBusy(true);clear();
    const lossless = format === 'image/png';
    let bitmap:ImageBitmap|null=null;let canvas:HTMLCanvasElement|null=null;
    try{
      if(file.size>25*1024*1024)throw Error('Choose an image smaller than 25 MB.');
      bitmap=await createImageBitmap(file);
      if(bitmap.width*bitmap.height>40_000_000)throw Error('Image exceeds the 40 megapixel processing limit.');
      const targetBytes=target.trim()?Number(target)*1024:0;
      if(!Number.isFinite(targetBytes)||targetBytes<0||(target.trim()&&targetBytes<1024))throw Error('Enter a target of at least 1 KB.');
      const scale=Math.min(1,maxWidth/bitmap.width,4096/bitmap.height);
      let width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
      canvas=document.createElement('canvas');
      const encode=async(q:number)=>{
        const blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,format,lossless?undefined:q));
        if(!blob||blob.type!==format)throw Error('This browser cannot encode '+formats[format].label+'. Choose another output format.');
        return blob;
      };
      let blob:Blob|null=null;
      for(let i=0;i<9;i++){
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable.');
        // JPEG has no alpha; use a predictable white background rather than transparent areas turning black.
        if(format==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height)}
        ctx.drawImage(bitmap,0,0,width,height);
        blob=await encode(quality/100);
        if(!targetBytes||blob.size<=targetBytes)break;
        // PNG encodes losslessly: changing a quality parameter does not reduce its file size.
        if(!lossless){
          let low=.05,high=quality/100, candidate=await encode(low);
          if(candidate.size<=targetBytes){for(let j=0;j<7;j++){const mid=(low+high)/2, b=await encode(mid);if(b.size<=targetBytes){low=mid;candidate=b}else high=mid}blob=candidate;break}
          if(candidate.size<blob.size)blob=candidate;
        }
        if(i===8||width===1&&height===1)break;
        const shrink=Math.max(.4,Math.min(.85,Math.sqrt(targetBytes/blob.size)*.9));
        width=Math.max(1,Math.floor(width*shrink));height=Math.max(1,Math.floor(height*shrink));
      }
      if(!blob||!alive.current)return;
      const url=URL.createObjectURL(blob);blobRef.current=url;setResult({url,size:blob.size,width,height,format});
      setStatus(targetBytes ? blob.size>targetBytes ? 'Target size could not be reached with these limits. Download the closest result or try another image.' : 'Target size reached. Check the preview and download your '+formats[format].label+'.' : 'Image ready to download.');
    }catch(e){if(alive.current)setStatus(e instanceof Error?e.message:'Could not process this image.')}
    finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0}if(alive.current)setBusy(false)}
  }
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image <span className="italic text-gold">compressor.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Reduce the file size of JPG, PNG or WebP images. Choose your output format and target size in KB without uploading your image.</p>
    <section className="mt-10 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <label className="grid gap-2">Choose an image (up to 25 MB)<input ref={picker} type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>{clear();setStatus('');const f=e.target.files?.[0]||null;setFile(f&&['image/jpeg','image/png','image/webp'].includes(f.type)?f:null);if(f&&!['image/jpeg','image/png','image/webp'].includes(f.type))setStatus('Choose a JPG, PNG or WebP image.')}} className="w-full rounded-xl border border-border p-4"/></label>
      <label className="grid gap-2">Output format<select disabled={busy} value={format} onChange={e=>{clear();setFormat(e.target.value as OutputFormat)}} className={input}>{Object.entries(formats).map(([mime,info])=><option key={mime} value={mime}>{info.label}</option>)}</select><span className="text-xs text-muted-foreground">{format==='image/png'?'PNG uses lossless encoding and supports transparency. A smaller size may require reduced dimensions.':format==='image/jpeg'?'JPG is widely compatible, but transparent backgrounds become white.':'WebP supports transparency and efficient compression in compatible applications.'}</span></label>
      {format!=='image/png'&&<label className="grid gap-2">Maximum quality: {quality}%<input disabled={busy} type="range" min={20} max={95} value={quality} onChange={e=>{clear();setQuality(Number(e.target.value))}} className="accent-primary"/></label>}
      <label className="grid gap-2">Maximum image width<select disabled={busy} value={maxWidth} onChange={e=>{clear();setMaxWidth(Number(e.target.value))}} className={input}>{[480,800,1200,1600,2400,4096].map(n=><option key={n} value={n}>{n}px</option>)}</select></label>
      <fieldset className="grid gap-3"><legend className="mb-2 font-medium">Quick target file size</legend><div className="flex flex-wrap gap-2">{targetPresets.map(kb=><button key={kb} type="button" disabled={busy} aria-pressed={target===String(kb)} onClick={()=>{clear();setStatus('');setTarget(String(kb));}} className={`rounded-full border px-4 py-2 text-sm disabled:opacity-50 ${target===String(kb)?'border-primary bg-primary text-primary-foreground':'border-border'}`}>{kb===1024?'1 MB':kb+' KB'}</button>)}<button type="button" disabled={busy} aria-pressed={!target} onClick={()=>{clear();setStatus('');setTarget('');}} className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-50">No target</button></div></fieldset>
      <label className="grid gap-2">Target file size in KB (optional)<input type="number" min="1" step="1" placeholder="e.g. 100" disabled={busy} value={target} onChange={e=>{clear();setTarget(e.target.value)}} className={input}/><span className="text-xs text-muted-foreground">The target is a best-effort maximum (1 KB = 1024 bytes). JPG and WebP quality or image dimensions may be reduced; PNG may need smaller dimensions.</span></label>
      <div className="flex flex-wrap gap-3"><button disabled={!file||busy} onClick={compress} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50">{busy?'Compressing…':'Compress image'}</button><button disabled={busy} onClick={()=>{reset();setStatus('Temporary images cleared.')}} className="rounded-full border border-border px-6 py-3">Clear images</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result&&file&&<div className="rounded-xl border border-border bg-background p-5"><img src={result.url} alt="Compressed image preview" className="max-h-64 w-full object-contain"/><p className="mt-4">Original: {(file.size/1024).toFixed(1)} KB · {formats[result.format].label} output: {(result.size/1024).toFixed(1)} KB · {result.width} × {result.height}px</p><p className="mt-2 text-muted-foreground">{result.size<file.size?`${Math.round((1-result.size/file.size)*100)}% smaller.`:result.size===file.size?'The output is the same size as the original.':'The selected settings produced a larger file; try smaller dimensions or an alternative format.'}</p><a href={result.url} download={file.name.replace(/\.[^.]+$/,'')+'-compressed.'+formats[result.format].extension} onClick={expire} className="mt-5 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download {formats[result.format].label}</a></div>}
      <p className="text-xs text-muted-foreground">No server upload or database storage. Temporary results are cleared 10 minutes after the first download click while the page remains open, or when you leave this page. Browser suspension may delay cleanup. Downloaded files remain on your device.</p>
    </section>
    <section className="mt-10 space-y-5"><h2 className="font-serif text-3xl">Compress an image to 20 KB, 50 KB, 100 KB or 200 KB</h2><p className="text-muted-foreground">Choose a quick target or enter a custom maximum size, select your image, and compress. The tool attempts to fit within your chosen size; it does not guarantee an exact file size or preserve all original detail.</p>
      <div className="grid gap-4 sm:grid-cols-2">{[
        ['20 KB or 50 KB','Very small web images. Expect more visible quality loss or smaller dimensions; inspect text and faces carefully.'],
        ['100 KB or 200 KB','A practical starting point for small website or email images. Compare the result with the original before use.'],
        ['500 KB or 1 MB','A less restrictive starting point when larger dimensions or more detail matter. The output may be considerably smaller.'],
        ['Custom maximum','Check your destination’s required file type, byte limit and pixel dimensions before choosing a target.']
      ].map(([heading,body])=><article key={heading} className="rounded-xl border border-border p-4"><h3 className="font-medium">{heading}</h3><p className="mt-2 text-muted-foreground">{body}</p></article>)}</div>
      <h3 className="font-serif text-2xl">Frequently asked questions</h3>
      <h4 className="font-medium">Can I compress a JPG to 50 KB and keep it as JPG?</h4><p className="text-muted-foreground">Yes. Choose JPG output and a 50 KB target. The compressor tries a lower quality and smaller dimensions if needed. It cannot guarantee an exact byte count; check the resulting file size before using it.</p>
      <h4 className="font-medium">Does reducing file size change image dimensions?</h4><p className="text-muted-foreground">It may. For JPG and WebP, the tool tries lower encoding quality and then smaller dimensions if needed. PNG uses lossless encoding, but can also have reduced dimensions. Use the <a href="/image-resizer" className="text-primary underline">image resizer</a> if exact dimensions matter.</p>
      <h4 className="font-medium">Can I compress a PNG while preserving transparency?</h4><p className="text-muted-foreground">Choose PNG to retain transparent areas and lossless encoding. A low target can still require smaller dimensions. WebP also supports transparency; JPG does not.</p>
      <h4 className="font-medium">Why is my compressed file larger than the original?</h4><p className="text-muted-foreground">A different encoding or quality setting may produce a larger file, especially if your original is already optimized. Compare the displayed sizes and keep the smaller acceptable copy.</p>
    </section>
    <section className="mt-10"><h2 className="font-serif text-3xl">How do I reduce an image to a target file size?</h2><p className="mt-4 text-muted-foreground">Choose an image, select JPG, PNG or WebP output, enter a target such as 100 KB, then compress. SkrollKit tries lower encoding quality for JPG and WebP, or smaller pixel dimensions if necessary in any format. Check the result before downloading. Keep the original for high-quality print and archive use.</p><div className="mt-5 flex flex-wrap gap-5"><a href="/tools" className="text-primary underline">Explore all tools →</a><a href="/services" className="text-primary underline">Explore design services →</a></div></section>
  </main><SiteFooter/></>;
}
