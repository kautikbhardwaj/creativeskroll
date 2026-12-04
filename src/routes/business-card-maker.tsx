import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { EXPIRY_MS } from '@/lib/image-toolkit';

export const Route=createFileRoute('/business-card-maker')({
  staticData:{seo:{title:'Free Business Card Maker & Print Size Preview | Creative Skroll',description:'Design a single-sided business card with custom colours and contact details. Preview trim and safe area, and export a high-resolution PNG privately.'}},
  component: BusinessCardMaker,
});

const sizes={
  metric:{label:'85 × 55 mm',width:85,height:55},
  wide:{label:'90 × 50 mm',width:90,height:50},
  inch:{label:'3.5 × 2 inches',width:88.9,height:50.8},
} as const;
type Size=keyof typeof sizes;
const defaults={size:'metric' as Size,bleed:3,name:'Your Name',role:'Your role or specialty',company:'Your Studio',email:'hello@yourstudio.example',phone:'Your phone number',website:'yourstudio.example',background:'#1C302E',ink:'#FAF3DF',accent:'#D6B16D',style:'editorial' as 'editorial'|'split'};
type Design=typeof defaults;
const field='w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action='rounded-full border border-border px-5 py-3 text-sm';
const PPI=300;
const SAFE_MM=4;
export function cardGeometry(widthMm:number,heightMm:number,bleedMm:number){
  const width=Math.ceil((widthMm+bleedMm*2)*PPI/25.4-1e-9);
  const height=Math.ceil((heightMm+bleedMm*2)*PPI/25.4-1e-9);
  const bleedX=width*bleedMm/(widthMm+bleedMm*2),bleedY=height*bleedMm/(heightMm+bleedMm*2);
  const trim={x:bleedX,y:bleedY,width:width-2*bleedX,height:height-2*bleedY};
  const safeX=trim.width*SAFE_MM/widthMm,safeY=trim.height*SAFE_MM/heightMm;
  return {width,height,trim,safe:{x:trim.x+safeX,y:trim.y+safeY,width:trim.width-2*safeX,height:trim.height-2*safeY}};
}
export function fitCardText(text:string,maxWidth:number,preferred:number,minimum:number,measure:(value:string,size:number)=>number){
  const value=text.trim().replace(/\s+/g,' ');
  let size=preferred;
  while(size>minimum&&measure(value,size)>maxWidth)size--;
  if(measure(value,size)<=maxWidth)return {text:value,size,truncated:false};
  const chars=Array.from(value);
  while(chars.length&&measure(chars.join('')+'…',size)>maxWidth)chars.pop();
  return {text:chars.join('')+'…',size,truncated:true};
}
function drawCard(canvas:HTMLCanvasElement,d:Design,guides:boolean){
  const preset=sizes[d.size],g=cardGeometry(preset.width,preset.height,d.bleed);
  canvas.width=g.width;canvas.height=g.height;
  const context=canvas.getContext('2d');
  if(!context)throw new Error('Your browser does not support canvas drawing.');
  const ctx:CanvasRenderingContext2D=context;
  ctx.fillStyle=d.background;ctx.fillRect(0,0,g.width,g.height);
  const {x,y,width:w,height:h}=g.safe;
  const rule=Math.max(3,Math.round(h*.013));
  let truncated=false;
  ctx.textBaseline='middle';ctx.textAlign='left';
  function text(value:string,tx:number,ty:number,available:number,preferred:number,minimum:number,weight:number,serif:boolean,colour:string){
    const family=serif?'Georgia, "Times New Roman", serif':'Arial, Helvetica, sans-serif';
    const font=(size:number)=>weight+' '+size+'px '+family;
    const result=fitCardText(value,available,Math.round(preferred),Math.round(minimum),(s,size)=>{ctx.font=font(size);return ctx.measureText(s).width;});
    truncated=truncated||result.truncated;
    ctx.font=font(result.size);ctx.fillStyle=colour;ctx.fillText(result.text,tx,ty,available);
  }
  const accent=(tx:number,ty:number,tw:number,th:number)=>{ctx.fillStyle=d.accent;ctx.fillRect(tx,ty,tw,th);};
  if(d.style==='editorial'){
    accent(x,y,w*.19,rule);
    text(d.company,x,y+h*.09,w,h*.087,h*.045,600,false,d.accent);
    text(d.name,x,y+h*.28,w,h*.18,h*.065,700,true,d.ink);
    text(d.role,x,y+h*.43,w,h*.085,h*.045,400,false,d.ink);
    accent(x,y+h*.56,w,rule);
    const contacts=[d.email,d.phone,d.website].filter(t=>t.trim());
    contacts.forEach((value,i)=>text(value,x,y+h*.67+h*.125*i,w,h*.082,h*.043,400,false,d.ink));
  }else{
    const gap=w*.07,left=w*.47,right=w-left-gap;
    accent(x,y+h*.06,left*.4,rule);
    text(d.company,x,y+h*.19,left,h*.09,h*.045,600,false,d.accent);
    text(d.name,x,y+h*.43,left,h*.17,h*.065,700,true,d.ink);
    text(d.role,x,y+h*.65,left,h*.08,h*.043,400,false,d.ink);
    accent(x+left+gap*.45,y,rule,h);
    const rx=x+left+gap;
    const contacts=[d.email,d.phone,d.website].filter(t=>t.trim());
    contacts.forEach((value,i)=>text(value,rx,y+h*.31+h*.19*i,right,h*.082,h*.043,400,false,d.ink));
  }
  if(guides){
    // Guide overlay appears only on the preview canvas, never the exported PNG.
    for(const [rect,colour,dash] of [[g.trim,'#F5A623',[12,5]],[g.safe,'#64F0DA',[5,5]]] as const){
      ctx.lineWidth=5;ctx.strokeStyle='#171717';ctx.setLineDash([]);ctx.strokeRect(rect.x,rect.y,rect.width,rect.height);
      ctx.lineWidth=2;ctx.strokeStyle=colour;ctx.setLineDash([...dash]);ctx.strokeRect(rect.x,rect.y,rect.width,rect.height);
    }
    ctx.setLineDash([]);
  }
  return truncated;
}
function BusinessCardMaker(){
  const [design,setDesign]=useState<Design>(defaults);
  const [guides,setGuides]=useState(true);
  const [status,setStatus]=useState('');
  const [truncated,setTruncated]=useState(false);
  const [busy,setBusy]=useState(false);
  const [out,setOut]=useState<{url:string;bytes:number}|null>(null);
  const preview=useRef<HTMLCanvasElement>(null);
  const url=useRef<string|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const deadline=useRef<number|null>(null);
  const generation=useRef(0);
  function release(){
    if(timer.current!==null)clearTimeout(timer.current);
    timer.current=null;deadline.current=null;
    if(url.current)URL.revokeObjectURL(url.current);
    url.current=null;
  }
  function clear(message=''){
    generation.current++;release();setOut(null);setBusy(false);setDesign({...defaults});setGuides(true);setStatus(message);
  }
  function update<K extends keyof Design>(key:K,value:Design[K]){
    generation.current++;release();setOut(null);setBusy(false);setStatus('');setDesign(previous=>({...previous,[key]:value}));
  }
  useEffect(()=>{
    if(!preview.current)return;
    try{setTruncated(drawCard(preview.current,design,guides));}
    catch(e){setStatus(e instanceof Error?e.message:'Unable to draw preview.');}
  },[design,guides]);
  useEffect(()=>{
    const expire=()=>{if(deadline.current&&Date.now()>=deadline.current)clear('Temporary card result and entered details cleared. Your downloaded copy remains on your device.');};
    const hide=()=>clear();
    window.addEventListener('pagehide',hide);window.addEventListener('focus',expire);document.addEventListener('visibilitychange',expire);
    return ()=>{generation.current++;release();window.removeEventListener('pagehide',hide);window.removeEventListener('focus',expire);document.removeEventListener('visibilitychange',expire);};
  },[]);
  async function create(){
    if(busy)return;
    const run=++generation.current;
    release();setOut(null);setBusy(true);setStatus('Preparing your card…');
    const canvas=document.createElement('canvas');
    try{
      const clipped=drawCard(canvas,design,false);
      if(clipped){setStatus('Some text is shortened. Reduce the copy before creating your artwork.');return;}
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create a PNG.')),'image/png'));
      if(run!==generation.current)return;
      if(blob.type!=='image/png')throw new Error('Your browser did not create a valid PNG.');
      url.current=URL.createObjectURL(blob);setOut({url:url.current,bytes:blob.size});setStatus('Your high-resolution PNG is ready.');
    }catch(e){if(run===generation.current)setStatus(e instanceof Error?e.message:'Unable to generate card.');}
    finally{canvas.width=canvas.height=0;if(run===generation.current)setBusy(false);}
  }
  function startExpiry(){
    if(deadline.current)return;
    deadline.current=Date.now()+EXPIRY_MS;
    timer.current=setTimeout(()=>clear('Temporary card result and entered details cleared. Your downloaded copy remains on your device.'),EXPIRY_MS);
    setStatus('Download started. The temporary result will be cleared in ten minutes.');
  }
  const selected=sizes[design.size],dims=cardGeometry(selected.width,selected.height,design.bleed);
  const textFields=[['name','Name',65],['role','Role or specialty',95],['company','Organisation',65],['email','Email',100],['phone','Phone',55],['website','Website',100]] as const;
  const colourLabels={background:'Background',ink:'Text',accent:'Accent'};
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Business card <span className="italic text-gold">maker.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Create a simple single-sided business card, choose a physical trim size and preview a suggested safe area. Add your own contact details and download a high-resolution PNG. No server uploads or registration.</p>
    <section className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-serif text-3xl">Card settings</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-2">Trim size<select className={field} value={design.size} onChange={e=>update('size',e.target.value as Size)}>{Object.entries(sizes).map(([key,s])=><option key={key} value={key}>{s.label}</option>)}</select></label>
            <label className="grid gap-2">Bleed per side<select className={field} value={design.bleed} onChange={e=>update('bleed',Number(e.target.value))}><option value={0}>None</option><option value={3}>3 mm</option></select></label>
          </div>
          <label className="grid gap-2">Original layout<select className={field} value={design.style} onChange={e=>update('style',e.target.value as Design['style'])}><option value="editorial">Editorial stacked</option><option value="split">Split columns</option></select></label>
          <h3 className="font-medium">Contact information</h3>
          <div className="grid gap-3 sm:grid-cols-2">{textFields.map(([key,label,max])=><label className="grid min-w-0 gap-2 text-sm" key={key}>{label}<input className={field} value={design[key]} maxLength={max} onChange={e=>update(key,e.target.value)} autoComplete="off"/></label>)}</div>
          <p className="text-xs text-muted-foreground">All fields are optional. The example text is illustrative; replace it before export.</p>
          <div className="grid grid-cols-3 gap-3">{(['background','ink','accent'] as const).map(key=><label key={key} className="grid gap-2 text-sm">{colourLabels[key]}<input type="color" className="h-12 w-full rounded border border-border bg-background" value={design[key].toLowerCase()} onChange={e=>update(key,e.target.value)}/><span className="break-all font-mono text-xs">{design[key]}</span></label>)}</div>
          <button type="button" className={action} onClick={()=>clear()}>Reset example</button>
        </div>
        <div>
          <h2 className="font-serif text-3xl">Card preview</h2>
          <label className="mt-4 flex items-center gap-2"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)} className="accent-primary"/>Show trim and safe-area guides</label>
          <canvas ref={preview} width={dims.width} height={dims.height} className="mt-4 block h-auto w-full rounded-lg border border-border" aria-label="Business card artwork preview">{design.name} — {design.company}</canvas>
          {guides&&<div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"><span>Gold dashed line: trim boundary</span><span>Teal dashed line: suggested 4 mm text safe inset</span></div>}
          {truncated&&<p role="status" className="mt-3 text-sm text-primary">Some text is shortened. Reduce the text or choose the stacked layout before exporting.</p>}
          <div className="mt-5 rounded-xl border border-border bg-background p-4 text-sm space-y-2">
            <p><strong>Trim:</strong> {selected.label}</p><p><strong>Artwork including bleed:</strong> {(selected.width+2*design.bleed).toFixed(1)} × {(selected.height+2*design.bleed).toFixed(1)} mm</p>
            <p><strong>PNG pixels:</strong> {dims.width} × {dims.height} at a nominal 300 PPI calculation.</p><p className="text-muted-foreground">The exported image excludes the preview guides. Pixel dimensions are rounded up; PNG metadata may not report 300 PPI.</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" disabled={busy||truncated} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50" onClick={()=>void create()}>{busy?'Creating PNG…':'Create PNG'}</button>{out&&<a className="rounded-full border border-primary px-6 py-3 text-primary hover:bg-primary hover:text-primary-foreground" href={out.url} download={'skrollkit-business-card-'+dims.width+'x'+dims.height+'.png'} onClick={startExpiry}>Download PNG ({(out.bytes/1024).toFixed(1)} KB)</a>}</div>
          <p className="mt-3 min-h-6 text-sm" role="status">{status}</p>
          <p className="text-xs text-muted-foreground">Your details are processed locally, not stored on our server. Editing invalidates the previous PNG. After the first download starts, temporary artwork and entered contact fields are cleared after ten minutes.</p>
        </div>
      </div>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">How to prepare a business card design</h2><p>Confirm the final trim dimensions and bleed with your printer first. Extend the background into any bleed and keep the important text inside the safe area. Use concise details and inspect the artwork at its intended physical size.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">Is the downloaded PNG a print-ready business card?</h3><p>Not necessarily. This tool creates single-sided raster artwork at nominal 300 PPI pixel dimensions. It does not generate PDF/X, CMYK or vector artwork, colour profiles, crop marks or guaranteed printer-approved files. Ask your printer what format, bleed and colour space they require.</p>
      <h3 className="font-semibold text-foreground">What does the safe-area guide mean?</h3><p>It marks a suggested 4 mm inset from trim. Keep important text inside it; your actual printer may require a different allowance. The guides do not appear in the exported image.</p>
      <h3 className="font-semibold text-foreground">Will my PNG always have 300 PPI metadata?</h3><p>No. Browsers may encode resolution metadata differently. The pixel dimensions are calculated from the physical size at 300 PPI, but you must confirm the artwork size and resolution in your printing workflow. See the <a href="/image-dpi-calculator" className="text-primary underline">image DPI calculator</a> for more information.</p>
      <a href="/services/print-packaging" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore professional print and packaging design →</a>
    </section>
  </main><SiteFooter/></>;
}
