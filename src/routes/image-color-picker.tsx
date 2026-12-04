import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { boundedDimensions, MAX_DECODED_PIXELS, MAX_INPUT_BYTES } from '@/lib/image-toolkit';

export const Route = createFileRoute('/image-color-picker')({
  staticData:{seo:{
    title:'Free Image Colour Picker: Extract HEX & RGB | Creative Skroll',
    description:'Pick a colour from a JPG, PNG or WebP image and copy the HEX, RGB and opacity values. Sample exact pixel coordinates privately in your browser.',
  }},
  component: ImageColourPicker,
});

type Pixel = {x:number;y:number;r:number;g:number;b:number;a:number};
type Source = {image:ImageBitmap|HTMLImageElement;width:number;height:number;release:()=>void};
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const button = 'rounded-full border border-primary px-4 py-2 text-sm text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50';
export function imagePixelCoordinates(clientX:number,clientY:number,left:number,top:number,displayWidth:number,displayHeight:number,width:number,height:number){
  return {
    x: Math.max(0,Math.min(width-1,Math.floor((clientX-left)*width/displayWidth))),
    y: Math.max(0,Math.min(height-1,Math.floor((clientY-top)*height/displayHeight))),
  };
}
export function pixelCodes(p:Pixel){
  return { hex:'#'+[p.r,p.g,p.b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase(), rgb:`rgb(${p.r}, ${p.g}, ${p.b})`, rgba:`rgba(${p.r}, ${p.g}, ${p.b}, ${Number((p.a/255).toFixed(4))})` };
}
async function isSupportedImage(file:File){
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const tag=(offset:number,n:number)=>String.fromCharCode(...header.slice(offset,offset+n));
  return file.type==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v)
    || file.type==='image/jpeg'&&header[0]===255&&header[1]===216&&header[2]===255
    || file.type==='image/webp'&&tag(0,4)==='RIFF'&&tag(8,4)==='WEBP';
}
async function decode(file: File): Promise<Source>{
  if(typeof createImageBitmap==='function'){
    try{const image=await createImageBitmap(file);return {image,width:image.width,height:image.height,release:()=>image.close()};}catch{/* fallback */}
  }
  const url=URL.createObjectURL(file);
  const image=new Image();
  try{
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Unable to decode this image.'));image.src=url;});
    return {image,width:image.naturalWidth,height:image.naturalHeight,release:()=>{image.src='';}};
  }finally{URL.revokeObjectURL(url);}
}

function ImageColourPicker(){
  const source=useRef<Source|null>(null);
  const preview=useRef<HTMLCanvasElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const run=useRef(0);
  const [dimensions,setDimensions]=useState<{width:number;height:number}|null>(null);
  const [pixel,setPixel]=useState<Pixel|null>(null);
  const [x,setX]=useState('0'),[y,setY]=useState('0');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const clearSource=()=>{
    source.current?.release();
    source.current=null;
    if(preview.current){preview.current.width=0;preview.current.height=0;}
  };
  function clear(){
    run.current++;
    clearSource();setDimensions(null);setPixel(null);setX('0');setY('0');setStatus('');setBusy(false);
    if(input.current)input.current.value='';
  }
  useEffect(()=>{
    window.addEventListener('pagehide',clear);
    return ()=>{run.current++;clearSource();window.removeEventListener('pagehide',clear);};
  },[]);
  function sample(px:number,py:number,from:Source){
    const canvas=document.createElement('canvas');
    canvas.width=1;canvas.height=1;
    try{
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx) throw new Error('Canvas unavailable.');
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(from.image,px,py,1,1,0,0,1,1);
      const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
      setPixel({x:px,y:py,r,g,b,a});
      setX(String(px));setY(String(py));setStatus('Colour sampled.');
    }catch{setPixel(null);setStatus('Your browser could not read this pixel.');}
    finally{canvas.width=0;canvas.height=0;}
  }
  async function choose(file:File|null){
    const id=++run.current;
    clearSource();setDimensions(null);setPixel(null);setStatus('');setBusy(false);
    if(!file)return;
    if(!file.size||file.size>MAX_INPUT_BYTES||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setStatus('Choose a non-empty JPG, PNG or WebP file no larger than 25 MB.');if(input.current)input.current.value='';return;
    }
    setBusy(true);setStatus('Opening image privately…');
    let decoded:Source|null=null;
    try{
      if(!await isSupportedImage(file)) throw new Error('File contents do not match a supported image format.');
      if(id!==run.current)return;
      decoded=await decode(file);
      if(id!==run.current)return;
      const {width,height}=decoded;
      if(!width||!height||width*height>MAX_DECODED_PIXELS)throw new Error('Image exceeds the 40 megapixel input limit.');
      const canvas=preview.current;
      if(!canvas) throw new Error('Image preview unavailable.');
      const bounds=boundedDimensions(width,height,1600,1600);
      canvas.width=bounds.width;canvas.height=bounds.height;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('Your browser does not support canvas processing.');
      ctx.drawImage(decoded.image,0,0,bounds.width,bounds.height);
      source.current=decoded;decoded=null;
      setDimensions({width,height});
      sample(Math.floor(width/2),Math.floor(height/2),source.current);
    }catch(e){if(id===run.current){clearSource();setDimensions(null);setPixel(null);setStatus(e instanceof Error?e.message:'Unable to open the image.');if(input.current)input.current.value='';}}
    finally{decoded?.release();if(id===run.current)setBusy(false);}
  }
  function clickImage(e:MouseEvent<HTMLCanvasElement>){
    if(!source.current)return;
    const r=e.currentTarget.getBoundingClientRect();
    const {x:px,y:py}=imagePixelCoordinates(e.clientX,e.clientY,r.left,r.top,r.width,r.height,source.current.width,source.current.height);
    sample(px,py,source.current);
  }
  function sampleCoordinates(){
    const from=source.current,px=Number(x),py=Number(y);
    if(!from||x.trim()===''||y.trim()===''||!Number.isInteger(px)||!Number.isInteger(py)||px<0||py<0||px>=from.width||py>=from.height){
      setStatus('Enter whole-number coordinates inside the image.');return;
    }
    sample(px,py,from);
  }
  async function copy(code:string){
    try{await navigator.clipboard.writeText(code);setStatus('Colour code copied.');}
    catch{setStatus('Clipboard unavailable. Select and copy the code manually.');}
  }
  const codes=pixel?pixelCodes(pixel):null;
  const checker={backgroundImage:'conic-gradient(#cbd5e1 25%, #fff 0 50%, #cbd5e1 0 75%, #fff 0)',backgroundSize:'16px 16px'};
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Image colour <span className="italic text-gold">picker.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Select an image, pick a pixel and copy its HEX, RGB or RGBA colour code. The original image is sampled locally, with no server uploads or registration.</p>
    <section className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9" aria-label="Image colour picker">
      <div className="flex flex-wrap items-end gap-4"><label className="grid min-w-0 flex-1 gap-2">Choose JPG, PNG or WebP <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={e=>void choose(e.currentTarget.files?.[0]??null)}/></label><button type="button" className={button} onClick={clear}>Clear image</button></div>
      <p className="mt-3 text-sm text-muted-foreground">Maximum 25 MB and 40 megapixels. The preview may be scaled down; sampling uses the original decoded pixels.</p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <div hidden={!dimensions}>
          <p className="mb-2 text-sm">Click or tap a point on the image. Alternatively, enter original pixel coordinates below.</p>
          <canvas ref={preview} onClick={clickImage} width={0} height={0} className="h-auto max-w-full cursor-crosshair rounded-lg" style={checker} aria-label="Image preview for picking colours"/>
          {dimensions&&<p className="mt-2 text-sm text-muted-foreground">Original image: {dimensions.width} × {dimensions.height} px</p>}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="grid gap-2 text-sm">X (0 to {(dimensions?.width??1)-1})<input className={field} type="number" min={0} max={(dimensions?.width??1)-1} step={1} value={x} onChange={e=>setX(e.target.value)}/></label>
            <label className="grid gap-2 text-sm">Y (0 to {(dimensions?.height??1)-1})<input className={field} type="number" min={0} max={(dimensions?.height??1)-1} step={1} value={y} onChange={e=>setY(e.target.value)}/></label>
            <button type="button" className={button+' col-span-2'} disabled={busy||!dimensions} onClick={sampleCoordinates}>Sample coordinates</button>
          </div>
        </div>
        {pixel&&codes&&<div>
          <div className="overflow-hidden rounded-lg border border-border" style={checker}><div className="h-32" style={{backgroundColor:codes.rgba}} aria-label={'Sampled colour '+codes.rgba}/></div>
          <p className="mt-3 text-sm">Pixel ({pixel.x}, {pixel.y}) · Opacity {(pixel.a/255*100).toFixed(1)}%</p>
          {pixel.a===0&&<p className="mt-2 text-sm">This pixel is fully transparent. A visible colour cannot be recovered from it.</p>}
          {Object.entries(codes).map(([label,code])=><div key={label} className="mt-3 flex items-end gap-2"><label className="grid min-w-0 flex-1 gap-2 text-sm">{label.toUpperCase()}<input className={field+' font-mono'} value={code} readOnly onFocus={e=>e.currentTarget.select()}/></label><button type="button" onClick={()=>void copy(code)} className={button}>Copy {label.toUpperCase()}</button></div>)}
        </div>}
      </div>
      <p className="mt-4 min-h-6 text-sm" role="status">{status}</p>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">How to pick a colour from an image</h2><p>Choose a supported image. Tap the desired point in the preview, or use the coordinate fields to sample an exact source pixel. Copy its HEX code for websites or RGB and RGBA values for design work. RGBA includes opacity.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">Are my images uploaded?</h3><p>No. The selected file is decoded and sampled in your browser. Clear the image or leave the page to discard temporary working data.</p>
      <h3 className="font-semibold text-foreground">Why is my sampled colour different from my original design?</h3><p>JPEG compression, transparency, embedded colour profiles and browser decoding can affect sampled values. The picker reads decoded sRGB pixel values, not the original print or wide-gamut design specification.</p>
      <h3 className="font-semibold text-foreground">Can I use these colours for my website?</h3><p>Yes. Copy HEX or RGB, and use our <a href="/color-contrast-checker" className="text-primary underline">contrast checker</a> to compare readable foreground and background colours. Use the <a href="/color-palette-generator" className="text-primary underline">palette generator</a> to build supporting colours.</p>
      <a href="/services/brand-identity" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore brand identity design →</a>
    </section>
  </main><SiteFooter/></>;
}
