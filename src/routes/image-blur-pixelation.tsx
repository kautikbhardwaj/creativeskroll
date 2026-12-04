import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, EXPIRY_MS, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/image-blur-pixelation')({
  staticData: { seo: {
    title: 'Free Image Blur & Pixelation Tool Online | Creative Skroll',
    description: 'Blur or pixelate all or part of a JPG, PNG or WebP image, or cover a selected rectangle with solid black. Preview and download locally in your browser.',
  }},
  component: ImageBlurPixelation,
});

type Area = { x:number; y:number; width:number; height:number };
type Source = { file:File; url:string; width:number; height:number };
type Result = { url:string; filename:string; bytes:number; width:number; height:number };
type Mode = 'blur' | 'pixelate' | 'cover';
type Format = 'image/png' | 'image/jpeg' | 'image/webp';
const full: Area = { x:0, y:0, width:100, height:100 };
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';
const secondary = 'rounded-full border border-border px-5 py-3 hover:border-primary disabled:opacity-50';
const formats = [{ value:'image/png', label:'PNG', ext:'png' }, { value:'image/jpeg', label:'JPG', ext:'jpg' }, { value:'image/webp', label:'WebP', ext:'webp' }] as const;

function bounded(value:number,min:number,max:number) {
  return Math.max(min,Math.min(max,Math.round(Number.isFinite(value)?value:min)));
}
function normalize(area:Area): Area {
  const x=bounded(area.x,0,99), y=bounded(area.y,0,99);
  return {x,y,width:bounded(area.width,1,100-x),height:bounded(area.height,1,100-y)};
}
function pixelArea(area:Area,width:number,height:number):Area {
  const safe=normalize(area);
  const x=Math.min(width-1, Math.floor(safe.x * width/100)), y=Math.min(height-1, Math.floor(safe.y * height/100));
  const right=Math.min(width, Math.ceil((safe.x+safe.width)*width/100)), bottom=Math.min(height,Math.ceil((safe.y+safe.height)*height/100));
  return {x,y,width:Math.max(1,right-x),height:Math.max(1,bottom-y)};
}

async function validate(file:File) {
  if (!file.size || file.size>MAX_INPUT_BYTES) throw new Error('Choose a non-empty image up to 25 MB.');
  const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const webp=String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
  if(!png&&!jpg&&!webp) throw new Error('Only JPG, PNG and WebP raster images are supported.');
}
async function loadImage(url:string) {
  const img=new Image();
  try {
    await new Promise<void>((resolve,reject)=>{
      img.onload=()=>resolve();
      img.onerror=()=>reject(new Error('Unable to decode this image. Try another JPG, PNG or WebP.'));
      img.src=url;
    });
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>MAX_DECODED_PIXELS)
      throw new Error('The image exceeds the 40 megapixel input limit.');
    return img;
  } catch(error) { img.src='';throw error; }
}

function ImageBlurPixelation() {
  const [source,setSource]=useState<Source|null>(null);
  const [area,setArea]=useState<Area>(full);
  const [region,setRegion]=useState(false);
  const [mode,setMode]=useState<Mode>('pixelate');
  const [strength,setStrength]=useState(20);
  const [format,setFormat]=useState<Format>('image/png');
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const picker=useRef<HTMLInputElement>(null);
  const sourceUrl=useRef<string|null>(null);
  const resultUrl=useRef<string|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const deadline=useRef<number|null>(null);
  const generation=useRef(0);
  const running=useRef(false);

  function revokeSource(){if(sourceUrl.current)URL.revokeObjectURL(sourceUrl.current);sourceUrl.current=null;}
  function revokeResult(){
    if(timer.current!==null)clearTimeout(timer.current);
    timer.current=null; deadline.current=null;
    if(resultUrl.current)URL.revokeObjectURL(resultUrl.current);resultUrl.current=null;
  }
  function clearResult(){revokeResult();setResult(null);}
  function clearSource(){revokeSource();setSource(null);if(picker.current)picker.current.value='';}
  function reset(message=''){
    ++generation.current; running.current=false;setBusy(false);
    clearSource();clearResult();setArea(full);setRegion(false);setStatus(message);
  }
  function expire(){reset('Temporary source image and edited result cleared. Your downloaded copy remains on your device.');}
  useEffect(()=>{
    function check(){if(deadline.current!==null&&Date.now()>=deadline.current)expire();}
    function leave(){reset();}
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    window.addEventListener('pagehide',leave);
    return()=>{
      ++generation.current;running.current=false;revokeSource();revokeResult();
      window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('pagehide',leave);
    };
  },[]);

  async function choose(file:File|null){
    reset();
    if(!file)return;
    const run=++generation.current;running.current=true;setBusy(true);setStatus('Reading your image…');
    let img:HTMLImageElement|null=null;
    try{
      await validate(file);
      if(generation.current!==run)return;
      const url=URL.createObjectURL(file);sourceUrl.current=url;
      img=await loadImage(url);
      if(generation.current!==run)return;
      setSource({file,url,width:img.naturalWidth,height:img.naturalHeight});
      setStatus('Image loaded. Choose the effect and area.');
    }catch(error){if(generation.current===run){revokeSource();setStatus(error instanceof Error?error.message:'Could not load image.');}}
    finally{if(img)img.src='';if(generation.current===run){running.current=false;setBusy(false);}}
  }
  function changeArea(patch:Partial<Area>){clearResult();setStatus('');setArea(a=>normalize({...a,...patch}));}
  const activeArea=region?area:full;
  const dims=source?boundedDimensions(source.width,source.height,4096,4096):null;
  const selected=dims?pixelArea(activeArea,dims.width,dims.height):null;

  async function createImage(){
    if(!source||!dims||!selected||running.current)return;
    const run=++generation.current;running.current=true;setBusy(true);clearResult();setStatus('Applying effect…');
    let img:HTMLImageElement|null=null;
    let canvas:HTMLCanvasElement|null=null;
    let effect:HTMLCanvasElement|null=null;
    try{
      img=await loadImage(source.url);
      if(generation.current!==run)return;
      canvas=document.createElement('canvas');canvas.width=dims.width;canvas.height=dims.height;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('This browser does not support canvas image processing.');
      ctx.imageSmoothingQuality='high';
      if(format==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,dims.width,dims.height);}
      ctx.drawImage(img,0,0,dims.width,dims.height);
      const {x,y,width,height}=selected;
      if(mode==='cover'){
        ctx.fillStyle='#000000';ctx.fillRect(x,y,width,height);
      }else{
        effect=document.createElement('canvas');
        if(mode==='pixelate'){
          effect.width=Math.max(1,Math.ceil(width/strength));effect.height=Math.max(1,Math.ceil(height/strength));
          const small=effect.getContext('2d');
          if(!small)throw new Error('Canvas image processing unavailable.');
          small.imageSmoothingQuality='high';
          small.drawImage(canvas,x,y,width,height,0,0,effect.width,effect.height);
        }else{
          effect.width=width;effect.height=height;
          const blur=effect.getContext('2d');
          if(!blur||typeof blur.filter!=='string')throw new Error('Canvas blur is unavailable in this browser. Try pixelation instead.');
          blur.filter=`blur(${strength}px)`;
          if(blur.filter==='none')throw new Error('Canvas blur is unavailable in this browser. Try pixelation instead.');
          blur.drawImage(canvas,-x,-y);
        }
        ctx.clearRect(x,y,width,height);
        if(format==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(x,y,width,height);}
        ctx.imageSmoothingEnabled=mode==='blur';
        ctx.drawImage(effect,0,0,effect.width,effect.height,x,y,width,height);
      }
      const blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,format,.92));
      if(generation.current!==run)return;
      if(!blob||blob.type!==format)throw new Error('Your browser cannot export that format. Try PNG or JPG.');
      const url=URL.createObjectURL(blob);resultUrl.current=url;
      const ext=formats.find(f=>f.value===format)!.ext;
      setResult({url,filename:(source.file.name.replace(/\.[^.]+$/,'')||'image')+'-'+mode+'.'+ext,bytes:blob.size,...dims});
      setStatus('Edited image ready. Inspect the preview before downloading.');
    }catch(error){if(generation.current===run)setStatus(error instanceof Error?error.message:'Could not apply the selected effect.');}
    finally{
      if(img)img.src='';
      if(effect){effect.width=0;effect.height=0;}
      if(canvas){canvas.width=0;canvas.height=0;}
      if(generation.current===run){running.current=false;setBusy(false);}
    }
  }
  function download(){
    if(deadline.current!==null)return;
    clearSource();deadline.current=Date.now()+EXPIRY_MS;timer.current=setTimeout(expire,EXPIRY_MS);
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Free image blur <span className="italic text-gold">&amp; pixelation.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Create a soft blur or blocky mosaic effect across a whole image or a selected rectangle. You can also apply a solid black cover. Preview the result and download a new copy, without a server upload.</p>
    <section aria-labelledby="editor-heading" className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 id="editor-heading" className="font-serif text-3xl">Apply an image effect</h2>
      <label className="grid gap-2">Choose a JPG, PNG or WebP (up to 25 MB)<input className={field} type="file" accept="image/jpeg,image/png,image/webp" ref={picker} disabled={busy} onChange={e=>choose(e.target.files?.[0]??null)}/></label>
      {source&&<div>
        <p className="mb-3 break-words text-sm text-muted-foreground">{source.file.name} · {source.width} × {source.height} px · {(source.file.size/1024).toFixed(1)} KB</p>
        <p className="mb-2 text-sm">Source preview. The outline shows where your effect will be applied.</p>
        <div className="relative inline-block max-w-full align-top overflow-hidden rounded-xl" style={{width:Math.min(source.width,420*source.width/source.height)}}>
          <img className="block h-auto w-full object-contain" src={source.url} alt="Original image with selected effect area"/>
          <div aria-hidden="true" className="pointer-events-none absolute border-2 border-white bg-black/15 ring-2 ring-black" style={{left:`${activeArea.x}%`,top:`${activeArea.y}%`,width:`${activeArea.width}%`,height:`${activeArea.height}%`}}/>
        </div>
      </div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Effect<select className={field} value={mode} disabled={!source||busy} onChange={e=>{clearResult();setMode(e.target.value as Mode);}}><option value="pixelate">Pixelation (mosaic)</option><option value="blur">Soft blur (where supported)</option><option value="cover">Solid black cover</option></select></label>
        <label className="grid gap-2">Output format<select className={field} value={format} disabled={!source||busy} onChange={e=>{clearResult();setFormat(e.target.value as Format);}}>{formats.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
        {mode!=='cover'&&<label className="grid gap-2">{mode==='blur'?'Blur radius':'Approximate block size'}: {strength} px<input className="accent-primary" type="range" min={2} max={80} value={strength} disabled={!source||busy} onChange={e=>{clearResult();setStrength(Number(e.target.value));}}/></label>}
        <label className="flex items-center gap-3"><input className="accent-primary" type="checkbox" checked={region} disabled={!source||busy} onChange={e=>{clearResult();setRegion(e.target.checked);}}/>Apply only to a selected rectangle</label>
      </div>
      {region&&<div className="grid gap-4 sm:grid-cols-2">
        <p className="text-sm text-muted-foreground sm:col-span-2">Adjust the rectangle as percentages of the original image dimensions.</p>
        <label className="grid gap-2">Left offset: {area.x}%<input className="accent-primary" type="range" min={0} max={99} value={area.x} disabled={!source||busy} onChange={e=>changeArea({x:Number(e.target.value)})}/></label>
        <label className="grid gap-2">Top offset: {area.y}%<input className="accent-primary" type="range" min={0} max={99} value={area.y} disabled={!source||busy} onChange={e=>changeArea({y:Number(e.target.value)})}/></label>
        <label className="grid gap-2">Width: {area.width}%<input className="accent-primary" type="range" min={1} max={100-area.x} value={area.width} disabled={!source||busy} onChange={e=>changeArea({width:Number(e.target.value)})}/></label>
        <label className="grid gap-2">Height: {area.height}%<input className="accent-primary" type="range" min={1} max={100-area.y} value={area.height} disabled={!source||busy} onChange={e=>changeArea({height:Number(e.target.value)})}/></label>
        <button type="button" className={secondary+" sm:col-span-2"} disabled={!source||busy} onClick={()=>{clearResult();setArea({x:25,y:25,width:50,height:50});}}>Centre rectangle</button>
      </div>}
      {dims&&selected&&<p className="text-sm text-muted-foreground">Output: {dims.width} × {dims.height} px; affected area: {selected.width} × {selected.height} px. Images are proportionally reduced if needed to fit 4096 px per side. JPG uses white behind transparency.</p>}
      <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground"><strong className="text-foreground">Important:</strong> Blur and pixelation are visual effects, not reliable anonymisation or security redaction. A solid black cover overwrites that rectangle in the exported image; it cannot detect or remove sensitive information elsewhere. Inspect the complete result carefully before sharing.</p>
      <div className="flex flex-wrap gap-3"><button type="button" className={action} disabled={!source||busy} onClick={createImage}>{busy?'Processing…':'Create edited image'}</button><button type="button" className={secondary} onClick={()=>reset('All selected images and results cleared.')}>Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {result&&<article className="rounded-2xl border border-border bg-background p-4"><img className="max-h-96 w-full object-contain" src={result.url} alt="Preview of image with applied effect"/><p className="mt-4 break-words font-medium">{result.filename}</p><p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {(result.bytes/1024).toFixed(1)} KB</p><a href={result.url} download={result.filename} onClick={download} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Download image</a><p className="mt-3 text-xs text-muted-foreground">The first download click clears the source and schedules preview cleanup in ten minutes.</p></article>}
    </section>
    <section className="mt-10 space-y-4 rounded-2xl border border-border p-6"><h2 className="font-serif text-3xl">Private image processing</h2><p className="text-muted-foreground">Selected images are processed in your browser, not sent to a Creative Skroll server or database. Temporary files and previews are cleared on reset, choosing a replacement image or leaving the page. Results are cleared ten minutes after the first download click while the page is open; browser suspension may delay the timer. Downloaded copies stay on your device.</p><a href="/privacy" className="text-primary underline">Read our privacy notice</a></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to blur or pixelate an image</h2><ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Select the image you want to edit.</li><li>Choose a mosaic, blur or black cover, then adjust the effect strength when available.</li><li>Apply the effect to the whole image or use the percentage controls and preview to choose a rectangle.</li><li>Generate the result, inspect it carefully, and download the edited copy.</li></ol></section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2><article><h3 className="font-serif text-xl">Can I blur only a portion of a photo?</h3><p className="mt-2 text-muted-foreground">Yes. Enable the selected rectangle option and adjust the offsets, width and height. Blur requires browser support for canvas filters. Pixelation and black cover work through standard canvas rendering.</p></article><article><h3 className="font-serif text-xl">What is the difference between blur and pixelation?</h3><p className="mt-2 text-muted-foreground">Blur softens local image detail, while pixelation reduces detail into visible rectangular blocks. Neither technique guarantees that underlying information cannot be inferred.</p></article><article><h3 className="font-serif text-xl">Does the output include the original image?</h3><p className="mt-2 text-muted-foreground">The editor creates a new flattened image from rendered pixels rather than embedding a separate original image or keeping editable effect layers. Original file metadata and animations are not preserved. The original remains on your device.</p></article></section>
    <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6"><h2 className="font-serif text-3xl">More free design tools</h2><div className="mt-4 flex flex-wrap gap-4"><a href="/image-cropper" className="text-primary underline">Crop and rotate images</a><a href="/image-compressor" className="text-primary underline">Image compressor</a><a href="/image-format-converter" className="text-primary underline">Image format converter</a><a href="/services" className="text-primary underline">Creative design services</a></div></section>
  </main><SiteFooter/></>;
}
