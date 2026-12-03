import { createFileRoute } from '@tanstack/react-router';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { useEffect, useRef, useState } from 'react';

export const Route = createFileRoute('/image-compressor')({
  staticData: { seo: { title: 'Free Image Compressor Online | Creative Skroll', description: 'Compress JPG, PNG or WebP images online, control quality or target KB and download a smaller WebP file. Private, no server upload.' } },
  component: Compressor,
});
const input = 'w-full rounded-xl border border-border bg-background px-4 py-3';
const expiryMs = 10 * 60 * 1000;
function Compressor() {
  const [file,setFile]=useState<File|null>(null), [quality,setQuality]=useState(80), [maxWidth,setMaxWidth]=useState(1600), [target,setTarget]=useState(''), [result,setResult]=useState<{url:string;size:number;width:number;height:number}|null>(null), [status,setStatus]=useState(''), [busy,setBusy]=useState(false);
  const blobRef=useRef<string|null>(null), timer=useRef<ReturnType<typeof setTimeout>|null>(null), picker=useRef<HTMLInputElement>(null), alive=useRef(true);
  function release(){if(timer.current){clearTimeout(timer.current);timer.current=null}if(blobRef.current){URL.revokeObjectURL(blobRef.current);blobRef.current=null}}
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;release()}},[]);
  function clear(){release();setResult(null)}
  function reset(){clear();setFile(null);if(picker.current)picker.current.value=''}
  function expire(){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{reset();setStatus('Temporary image cleared. Your downloaded file remains on your device.')},expiryMs)}
  async function compress(){
    if(!file||busy)return;
    setBusy(true);clear();setStatus('');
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
      const encode=async(q:number)=>{const blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/webp',q));if(!blob||blob.type!=='image/webp')throw Error('This browser cannot encode WebP.');return blob};
      let blob:Blob|null=null;
      for(let i=0;i<9;i++){
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable.');ctx.drawImage(bitmap,0,0,width,height);
        blob=await encode(quality/100);
        if(!targetBytes||blob.size<=targetBytes)break;
        let low=.05,high=quality/100, candidate=await encode(low);
        if(candidate.size<=targetBytes){for(let j=0;j<7;j++){const mid=(low+high)/2, b=await encode(mid);if(b.size<=targetBytes){low=mid;candidate=b}else high=mid}blob=candidate;break}
        blob=candidate;
        if(i===8||width===1&&height===1)break;
        const shrink=Math.max(.4,Math.min(.85,Math.sqrt(targetBytes/blob.size)*.9));
        width=Math.max(1,Math.floor(width*shrink));height=Math.max(1,Math.floor(height*shrink));
      }
      if(!blob||!alive.current)return;
      const url=URL.createObjectURL(blob);blobRef.current=url;setResult({url,size:blob.size,width,height});
      setStatus(targetBytes&&blob.size>targetBytes?'Target size could not be reached with these limits. Download the closest result or try another image.':'Image ready to download.');
    }catch(e){if(alive.current)setStatus(e instanceof Error?e.message:'Could not process this image.')}
    finally{bitmap?.close();if(canvas){canvas.width=0;canvas.height=0}if(alive.current)setBusy(false)}
  }
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image <span className="italic text-gold">compressor.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Reduce the file size of JPG, PNG or WebP images. Choose a quality or target size in KB and download the result as WebP.</p>
    <section className="mt-10 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <label className="grid gap-2">Choose an image (up to 25 MB)<input ref={picker} type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>{clear();setStatus('');const f=e.target.files?.[0]||null;setFile(f&&['image/jpeg','image/png','image/webp'].includes(f.type)?f:null);if(f&&!['image/jpeg','image/png','image/webp'].includes(f.type))setStatus('Choose a JPG, PNG or WebP image.')}} className="w-full rounded-xl border border-border p-4"/></label>
      <label className="grid gap-2">Maximum quality: {quality}%<input disabled={busy} type="range" min={20} max={95} value={quality} onChange={e=>{clear();setQuality(Number(e.target.value))}} className="accent-primary"/></label>
      <label className="grid gap-2">Maximum image width<select disabled={busy} value={maxWidth} onChange={e=>{clear();setMaxWidth(Number(e.target.value))}} className={input}>{[480,800,1200,1600,2400,4096].map(n=><option key={n} value={n}>{n}px</option>)}</select></label>
      <label className="grid gap-2">Target file size in KB (optional)<input type="number" min="1" step="1" placeholder="e.g. 100" disabled={busy} value={target} onChange={e=>{clear();setTarget(e.target.value)}} className={input}/><span className="text-xs text-muted-foreground">The target is best-effort; quality and dimensions may be reduced to reach it.</span></label>
      <div className="flex flex-wrap gap-3"><button disabled={!file||busy} onClick={compress} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50">{busy?'Compressing…':'Compress image'}</button><button disabled={busy} onClick={()=>{reset();setStatus('Temporary images cleared.')}} className="rounded-full border border-border px-6 py-3">Clear images</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result&&file&&<div className="rounded-xl border border-border bg-background p-5"><img src={result.url} alt="Compressed image preview" className="max-h-64 w-full object-contain"/><p className="mt-4">Original: {(file.size/1024).toFixed(1)} KB · Output: {(result.size/1024).toFixed(1)} KB · {result.width} × {result.height}px</p><p className="mt-2 text-muted-foreground">{result.size<file.size?`${Math.round((1-result.size/file.size)*100)}% smaller.`:'The selected settings produced a larger file; try reducing quality or dimensions.'}</p><a href={result.url} download={file.name.replace(/\.[^.]+$/,'')+'-compressed.webp'} onClick={expire} className="mt-5 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download WebP</a></div>}
      <p className="text-xs text-muted-foreground">No server upload or database storage. Temporary results are cleared 10 minutes after download begins or when you leave this page. Downloaded files remain on your device.</p>
    </section>
    <section className="mt-10"><h2 className="font-serif text-3xl">How do I reduce an image to a target file size?</h2><p className="mt-4 text-muted-foreground">Choose an image, enter a target such as 100 KB, then compress. SkrollKit tries lower WebP quality and, if necessary, smaller pixel dimensions. Check the result before downloading. Keep the original for high-quality print and archive use.</p><div className="mt-5 flex flex-wrap gap-5"><a href="/tools" className="text-primary underline">Explore all tools →</a><a href="/services" className="text-primary underline">Explore design services →</a></div></section>
  </main><SiteFooter/></>;
}
