import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { EXPIRY_MS } from '@/lib/image-toolkit';

export const Route=createFileRoute('/social-banner-maker')({
  staticData:{seo:{title:'Free Social Media Banner Maker | Creative Skroll',description:'Create original text-based social banners in square, portrait, landscape or vertical sizes. Customise colours and typography, preview and download PNG privately.'}},
  component: SocialBannerMaker,
});
const presets={
  square:{label:'Square · 1:1',width:1080,height:1080},
  portrait:{label:'Portrait · 4:5',width:1080,height:1350},
  landscape:{label:'Landscape · 16:9',width:1280,height:720},
  vertical:{label:'Vertical · 9:16',width:1080,height:1920},
} as const;
type Preset=keyof typeof presets;
type Layout='stripes'|'frame'|'minimal';
const defaults={preset:'square' as Preset,layout:'stripes' as Layout,heading:'Make space for good ideas.',subtitle:'A little creativity changes the way we see the everyday.',eyebrow:'THE GOOD IDEA CLUB',background:'#18252A',foreground:'#F7F4E8',accent:'#D8B36A',font:'serif' as 'serif'|'sans-serif',align:'left' as 'left'|'center'};
type Design=typeof defaults;
const field='w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const action='rounded-full border border-border px-5 py-3 text-sm';
type TextBlock={lines:string[];truncated:boolean};
export function wrapBannerText(text:string,width:number,maxLines:number,measure:(s:string)=>number):TextBlock{
  const normalized=text.trim().replace(/\s+/g,' ');
  if(!normalized)return {lines:[],truncated:false};
  const words=normalized.split(' ');
  const lines:string[]=[];
  let line='';
  for(const word of words){
    const combined=line?line+' '+word:word;
    if(measure(combined)<=width){line=combined;continue;}
    if(line){lines.push(line);line='';}
    if(measure(word)<=width){line=word;continue;}
    for(const char of Array.from(word)){
      if(line&&measure(line+char)>width){lines.push(line);line='';}
      if(measure(char)>width){lines.push(char);continue;}
      line+=char;
    }
  }
  if(line)lines.push(line);
  if(lines.length<=maxLines)return {lines,truncated:false};
  const shown=lines.slice(0,maxLines);
  const last=Array.from(shown[maxLines-1]);
  while(last.length&&measure(last.join('')+'…')>width)last.pop();
  shown[maxLines-1]=last.join('')+'…';
  return {lines:shown,truncated:true};
}
export function bannerLayout(width:number,height:number){
  const base=Math.min(width,height);
  return {
    pad:Math.round(base*.105),
    eyebrowSize:Math.round(base*.042),
    headingSize:Math.round(base*.092),
    bodySize:Math.round(base*.039),
    gap:Math.round(base*.04),
    accentWidth:Math.max(4,Math.round(base*.012)),
    lineLength:Math.round(base*.15),
  };
}
function drawBanner(canvas:HTMLCanvasElement,design:Design):boolean{
  const {width,height}=presets[design.preset];
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Your browser does not support canvas drawing.');
  const g=bannerLayout(width,height);
  const contentWidth=width-2*g.pad;
  ctx.fillStyle=design.background;ctx.fillRect(0,0,width,height);
  ctx.save();
  ctx.strokeStyle=design.accent;ctx.fillStyle=design.accent;
  ctx.lineWidth=g.accentWidth;
  if(design.layout==='stripes'){
    ctx.fillRect(0,0,width,g.accentWidth*2);ctx.fillRect(width-g.accentWidth*2,height*.65,g.accentWidth*2,height*.35);
  }else if(design.layout==='frame'){
    const inset=Math.round(g.pad/3);
    ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
  }
  ctx.restore();
  const family=design.font==='serif'?'Georgia, "Times New Roman", serif':'Arial, Helvetica, sans-serif';
  const x=design.align==='left'?g.pad:width/2;
  ctx.textAlign=design.align;ctx.textBaseline='middle';
  ctx.font='600 '+g.eyebrowSize+'px Arial, sans-serif';
  const eyebrow=wrapBannerText(design.eyebrow,contentWidth,1,s=>ctx.measureText(s).width);
  ctx.font='700 '+g.headingSize+'px '+family;
  const heading=wrapBannerText(design.heading,contentWidth,height/width<.8?2:4,s=>ctx.measureText(s).width);
  ctx.font='400 '+g.bodySize+'px Arial, sans-serif';
  const body=wrapBannerText(design.subtitle,contentWidth,height/width<.8?2:3,s=>ctx.measureText(s).width);
  const blocks=[{content:eyebrow,size:g.eyebrowSize,lineHeight:g.eyebrowSize*1.25,font:'600 '+g.eyebrowSize+'px Arial, sans-serif',color:design.accent},{content:heading,size:g.headingSize,lineHeight:g.headingSize*1.16,font:'700 '+g.headingSize+'px '+family,color:design.foreground},{content:body,size:g.bodySize,lineHeight:g.bodySize*1.35,font:'400 '+g.bodySize+'px Arial, sans-serif',color:design.foreground}].filter(b=>b.content.lines.length);
  const totalHeight=blocks.reduce((sum,b)=>sum+b.content.lines.length*b.lineHeight,0)+g.gap*Math.max(0,blocks.length-1)+g.accentWidth;
  let y=Math.max(g.pad,(height-totalHeight)/2);
  for(const block of blocks){
    ctx.font=block.font;ctx.fillStyle=block.color;
    for(const line of block.content.lines){
      ctx.fillText(line,x,y+block.lineHeight/2,contentWidth);y+=block.lineHeight;
    }
    y+=g.gap;
  }
  ctx.fillStyle=design.accent;
  ctx.fillRect(design.align==='left'?g.pad:(width-g.lineLength)/2,Math.min(height-g.pad,y),g.lineLength,g.accentWidth);
  return eyebrow.truncated||heading.truncated||body.truncated;
}

function SocialBannerMaker(){
  const [design,setDesign]=useState<Design>(defaults);
  const [status,setStatus]=useState('');
  const [truncated,setTruncated]=useState(false);
  const [busy,setBusy]=useState(false);
  const [output,setOutput]=useState<{url:string;bytes:number}|null>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const objectUrl=useRef<string|null>(null);
  const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  const deadline=useRef<number|null>(null);
  const generation=useRef(0);
  function release(){
    if(timeout.current!==null)clearTimeout(timeout.current);
    timeout.current=null;deadline.current=null;
    if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);
    objectUrl.current=null;
  }
  function clear(message=''){
    generation.current++;
    release();setOutput(null);setBusy(false);setDesign({...defaults});setStatus(message);
  }
  function update<K extends keyof Design>(key:K,value:Design[K]){
    generation.current++;release();setOutput(null);setBusy(false);setStatus('');
    setDesign(previous=>({...previous,[key]:value}));
  }
  useEffect(()=>{
    if(!canvas.current)return;
    try{setTruncated(drawBanner(canvas.current,design));}
    catch(e){setStatus(e instanceof Error?e.message:'Unable to create banner preview.');}
  },[design]);
  useEffect(()=>{
    const expire=()=>{if(deadline.current&&Date.now()>=deadline.current)clear('Temporary banner result cleared. Your downloaded PNG remains on your device.');};
    const hide=()=>clear();
    window.addEventListener('pagehide',hide);window.addEventListener('focus',expire);document.addEventListener('visibilitychange',expire);
    return ()=>{generation.current++;release();window.removeEventListener('pagehide',hide);window.removeEventListener('focus',expire);document.removeEventListener('visibilitychange',expire);};
  },[]);
  async function createPng(){
    if(busy||!canvas.current)return;
    const run=++generation.current;
    release();setOutput(null);setBusy(true);setStatus('Preparing PNG…');
    try{
      drawBanner(canvas.current,design);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.current!.toBlob(b=>b?resolve(b):reject(new Error('Could not create a PNG file.')),'image/png'));
      if(run!==generation.current)return;
      if(blob.type!=='image/png')throw new Error('Your browser did not create a valid PNG.');
      objectUrl.current=URL.createObjectURL(blob);
      setOutput({url:objectUrl.current,bytes:blob.size});
      setStatus('Your PNG is ready to download.');
    }catch(e){if(run===generation.current)setStatus(e instanceof Error?e.message:'Unable to prepare PNG.');}
    finally{if(run===generation.current)setBusy(false);}
  }
  function startExpiry(){
    if(deadline.current)return;
    deadline.current=Date.now()+EXPIRY_MS;
    timeout.current=setTimeout(()=>clear('Temporary banner result cleared. Your downloaded PNG remains on your device.'),EXPIRY_MS);
    setStatus('Download started. The temporary result will be cleared in ten minutes.');
  }
  const dims=presets[design.preset];
  const colorLabel={background:'Background colour',foreground:'Text colour',accent:'Accent colour'};
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Social banner <span className="italic text-gold">maker.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Create a simple, original typographic banner for announcements, quotes or promotional art. Choose a canvas size, enter text, adjust colours and download a PNG. Everything is generated locally in your browser.</p>
    <section className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-serif text-3xl">Customise your banner</h2>
          <label className="grid gap-2">Canvas size<select value={design.preset} className={field} onChange={e=>update('preset',e.target.value as Preset)}>{Object.entries(presets).map(([key,preset])=><option key={key} value={key}>{preset.label} · {preset.width} × {preset.height} px</option>)}</select></label>
          <label className="grid gap-2">Small heading <input value={design.eyebrow} maxLength={50} className={field} onChange={e=>update('eyebrow',e.target.value)}/></label>
          <label className="grid gap-2">Main heading <textarea rows={3} value={design.heading} maxLength={100} className={field} onChange={e=>update('heading',e.target.value)}/></label>
          <label className="grid gap-2">Supporting text <textarea rows={3} value={design.subtitle} maxLength={160} className={field} onChange={e=>update('subtitle',e.target.value)}/></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-2">Heading style<select value={design.font} className={field} onChange={e=>update('font',e.target.value as Design['font'])}><option value="serif">Classic serif</option><option value="sans-serif">Modern sans serif</option></select></label><label className="grid gap-2">Alignment<select value={design.align} className={field} onChange={e=>update('align',e.target.value as Design['align'])}><option value="left">Left</option><option value="center">Centre</option></select></label></div>
          <label className="grid gap-2">Decorative style<select value={design.layout} className={field} onChange={e=>update('layout',e.target.value as Layout)}><option value="stripes">Accent edges</option><option value="frame">Inset frame</option><option value="minimal">Minimal underline</option></select></label>
          <div className="grid grid-cols-3 gap-3">{(['background','foreground','accent'] as const).map(key=><label key={key} className="grid gap-2 text-sm">{colorLabel[key]}<input className="h-12 w-full rounded border border-border bg-background" type="color" value={design[key].toLowerCase()} onChange={e=>update(key,e.target.value)}/><span className="break-all font-mono text-xs">{design[key]}</span></label>)}</div>
          <button type="button" className={action} onClick={()=>clear()}>Reset example</button>
        </div>
        <div>
          <h2 className="font-serif text-3xl">Live banner preview</h2>
          <p className="mt-2 text-sm text-muted-foreground">{dims.width} × {dims.height} px · Preview of the downloadable design.</p>
          <canvas ref={canvas} width={dims.width} height={dims.height} className="mx-auto mt-4 block h-auto max-h-[600px] max-w-full rounded-xl border border-border object-contain" aria-label="Banner artwork preview">{design.heading} — {design.subtitle}</canvas>
          {truncated&&<p className="mt-3 text-sm text-primary" role="status">Some text is shortened to fit. Reduce your copy or choose a taller canvas for more room.</p>}
          <div className="mt-5 flex flex-wrap items-center gap-4"><button type="button" disabled={busy} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50" onClick={()=>void createPng()}>{busy?'Creating PNG…':'Create PNG'}</button>{output&&<a className="rounded-full border border-primary px-6 py-3 text-primary hover:bg-primary hover:text-primary-foreground" href={output.url} download={'skrollkit-social-banner-'+dims.width+'x'+dims.height+'.png'} onClick={startExpiry}>Download PNG ({(output.bytes/1024).toFixed(1)} KB)</a>}</div>
          <p className="mt-3 min-h-6 text-sm" role="status">{status}</p>
          <p className="text-xs text-muted-foreground">No uploaded files or server storage. Editing clears the previously generated file. After the first download starts, temporary result and custom content are cleared after ten minutes.</p>
        </div>
      </div>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">How to make a simple social media banner</h2><p>Start with the composition ratio, then enter a short heading and a supporting sentence. Choose readable colours, preview the artwork and export the PNG. Keep important details in the central area if your destination may crop the edges.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">Can I upload my own photograph?</h3><p>This is a text-based banner maker. It creates original typography and geometric accents without image uploads. To resize an existing photograph, use the <a href="/image-resizer" className="text-primary underline">image resizer</a>.</p>
      <h3 className="font-semibold text-foreground">Are these official social media banner dimensions?</h3><p>These are general composition ratios and pixel presets, not guaranteed current platform requirements. Check your intended placement, cropping and safe areas before publishing. See the <a href="/social-image-size-planner" className="text-primary underline">social image size planner</a> for more dimensions.</p>
      <h3 className="font-semibold text-foreground">How can I make the banner text easier to read?</h3><p>Keep your copy concise and choose strongly contrasting colours. The <a href="/color-contrast-checker" className="text-primary underline">colour contrast checker</a> can help you compare solid colour pairs.</p>
      <a href="/services/social-media-design" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore professional social media design →</a>
    </section>
  </main><SiteFooter/></>;
}
