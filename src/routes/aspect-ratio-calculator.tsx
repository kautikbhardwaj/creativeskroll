import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';

export const Route=createFileRoute('/aspect-ratio-calculator')({
  staticData:{seo:{title:'Free Aspect Ratio & Crop Calculator | Creative Skroll',description:'Simplify an image aspect ratio, calculate a proportional resize, and compare print or display crop versus fit dimensions without uploading images.'}},
  component: AspectCalculator,
});
const field='w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const button='rounded-full border border-primary px-4 py-2 text-sm text-primary hover:bg-primary hover:text-primary-foreground';
const MAX_DIMENSION=1_000_000;
const validPixel=(value:string)=>/^\d+$/.test(value)&&Number(value)>=1&&Number(value)<=MAX_DIMENSION;
const validFrame=(value:string)=>/^\d+(?:\.\d{1,3})?$/.test(value)&&Number(value)>=.001&&Number(value)<=MAX_DIMENSION;
const show=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:3});

export function simplifyRatio(width:number,height:number):[number,number]{
  let a=width,b=height;
  while(b){const remainder=a%b;a=b;b=remainder;}
  return [width/a,height/a];
}
export function proportionalResize(w:number,h:number,known:number,axis:'width'|'height'){
  const width=axis==='width'?known:Math.max(1,Math.round(known*w/h));
  const height=axis==='height'?known:Math.max(1,Math.round(known*h/w));
  return {width,height,scale:axis==='width'?known/w:known/h};
}
export function cropAndFit(sourceWidth:number,sourceHeight:number,frameWidth:number,frameHeight:number){
  const cropWidth=Math.min(sourceWidth,sourceHeight*frameWidth/frameHeight);
  const cropHeight=Math.min(sourceHeight,sourceWidth*frameHeight/frameWidth);
  const fitWidth=Math.min(frameWidth,frameHeight*sourceWidth/sourceHeight);
  const fitHeight=Math.min(frameHeight,frameWidth*sourceHeight/sourceWidth);
  return {cropWidth,cropHeight,cropLeft:(sourceWidth-cropWidth)/2,cropTop:(sourceHeight-cropHeight)/2,
    retained:cropWidth*cropHeight/(sourceWidth*sourceHeight)*100,fitWidth,fitHeight,
    fitLeft:(frameWidth-fitWidth)/2,fitTop:(frameHeight-fitHeight)/2,filled:fitWidth*fitHeight/(frameWidth*frameHeight)*100};
}
function AspectCalculator(){
  const [width,setWidth]=useState('1920'),[height,setHeight]=useState('1080');
  const [axis,setAxis]=useState<'width'|'height'>('width'),[target,setTarget]=useState('1200');
  const [frameWidth,setFrameWidth]=useState('5'),[frameHeight,setFrameHeight]=useState('7');
  const [unit,setUnit]=useState('in');
  const sourceValid=validPixel(width)&&validPixel(height);
  const w=Number(width),h=Number(height),fw=Number(frameWidth),fh=Number(frameHeight);
  const ratio=sourceValid?simplifyRatio(w,h):null;
  const resized=sourceValid&&validPixel(target)?proportionalResize(w,h,Number(target),axis):null;
  const frameValid=validFrame(frameWidth)&&validFrame(frameHeight);
  const crop=sourceValid&&frameValid?cropAndFit(w,h,fw,fh):null;
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Aspect ratio <span className="italic text-gold">calculator.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Simplify an image’s width-to-height ratio, calculate a proportional resize in either direction, and compare the dimensions of a centred crop or fit in a target print or screen frame. No image upload required.</p>
    <section className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 className="font-serif text-3xl">1. Calculate your original ratio</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Original width (pixels)<input className={field} type="number" min="1" max={MAX_DIMENSION} step="1" value={width} aria-invalid={!validPixel(width)} onChange={e=>setWidth(e.target.value)}/></label>
        <label className="grid gap-2">Original height (pixels)<input className={field} type="number" min="1" max={MAX_DIMENSION} step="1" value={height} aria-invalid={!validPixel(height)} onChange={e=>setHeight(e.target.value)}/></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={()=>{setWidth(height);setHeight(width)}}>Swap width and height</button><button className={button} onClick={()=>{setWidth('1920');setHeight('1080');setAxis('width');setTarget('1200');setFrameWidth('5');setFrameHeight('7');setUnit('in')}}>Reset example</button></div>
      <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-background p-5">{ratio?<><p className="text-sm text-muted-foreground">Simplest whole-number aspect ratio</p><p className="mt-2 break-words font-serif text-3xl text-primary">{ratio[0]}:{ratio[1]}</p><p className="mt-2 text-sm">{(w/h).toLocaleString('en-US',{maximumFractionDigits:6})}:1 width to height · {w===h?'Square':w>h?'Landscape':'Portrait'}</p></>:<p>Enter whole pixel dimensions between 1 and 1,000,000.</p>}</div>
    </section>
    <section className="mt-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 className="font-serif text-3xl">2. Resize without stretching</h2>
      <p className="mt-3 text-muted-foreground">Choose the new width or height and calculate the matching dimension at the original ratio.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="grid gap-2">Match new<select className={field} value={axis} onChange={e=>setAxis(e.target.value as 'width'|'height')}><option value="width">Width</option><option value="height">Height</option></select></label><label className="grid gap-2">New {axis} (pixels)<input className={field} type="number" min="1" max={MAX_DIMENSION} step="1" value={target} aria-invalid={!validPixel(target)} onChange={e=>setTarget(e.target.value)}/></label></div>
      <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-background p-5">
        {resized?<><p className="text-sm text-muted-foreground">Calculated pixel dimensions</p><p className="mt-2 break-words font-serif text-3xl text-primary">{show(resized.width)} × {show(resized.height)} px</p><p className="mt-2 text-sm">Calculated scale: {show(resized.scale*100)}%. Other dimension rounded to the nearest whole pixel, minimum 1 px. Rounding can slightly change the final ratio.</p></>:<p>Enter valid original dimensions and a whole target dimension between 1 and 1,000,000 pixels.</p>}
      </div>
    </section>
    <section className="mt-6 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 className="font-serif text-3xl">3. Compare a crop and a fit for your frame</h2>
      <p className="mt-3 text-muted-foreground">Choose the target frame in one consistent unit. For example, a 5 × 7 inch print has a 5:7 ratio. See how much source image is retained when filling the frame and how much frame area is occupied when fitting the full image.</p>
      <div className="mt-4 flex flex-wrap gap-2">{[[4,6],[5,7],[8,10]].map(([a,b])=><button type="button" key={a+':'+b} className={button} onClick={()=>{setUnit('in');setFrameWidth(String(a));setFrameHeight(String(b));}}>{a} × {b} in</button>)}<button type="button" className={button} onClick={()=>{setUnit('mm');setFrameWidth('210');setFrameHeight('297');}}>A4 portrait</button><button type="button" className={button} onClick={()=>{setUnit('px');setFrameWidth('1080');setFrameHeight('1920');}}>9:16 screen</button></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3"><label className="grid gap-2">Frame unit<select value={unit} className={field} onChange={e=>setUnit(e.target.value)}><option value="in">Inches</option><option value="mm">Millimetres</option><option value="cm">Centimetres</option><option value="px">Pixels</option></select></label><label className="grid gap-2">Frame width ({unit})<input className={field} type="number" min=".001" max={MAX_DIMENSION} step=".001" value={frameWidth} aria-invalid={!validFrame(frameWidth)} onChange={e=>setFrameWidth(e.target.value)}/></label><label className="grid gap-2">Frame height ({unit})<input className={field} type="number" min=".001" max={MAX_DIMENSION} step=".001" value={frameHeight} aria-invalid={!validFrame(frameHeight)} onChange={e=>setFrameHeight(e.target.value)}/></label></div>
      <p className="mt-2 text-xs text-muted-foreground">Changing units interprets the current numbers in the selected unit, rather than converting them.</p>
      <div aria-live="polite" className="mt-5 grid gap-4 sm:grid-cols-2">
        {crop?<><div className="rounded-xl border border-border bg-background p-5"><p className="font-semibold">Fill (centred crop)</p><p className="mt-2 font-serif text-2xl">{show(crop.cropWidth)} × {show(crop.cropHeight)} px</p><p className="mt-2 text-sm">Ideal source crop rectangle; begins at ({show(crop.cropLeft)}, {show(crop.cropTop)}) px.</p><p className="mt-3 font-semibold text-primary">{show(crop.retained)}% source area retained</p><div className="mt-3 h-3 overflow-hidden rounded-full border border-border" aria-hidden="true"><div className="h-full bg-primary" style={{width:crop.retained+'%'}}/></div></div>
        <div className="rounded-xl border border-border bg-background p-5"><p className="font-semibold">Fit (keep full image)</p><p className="mt-2 font-serif text-2xl">{show(crop.fitWidth)} × {show(crop.fitHeight)} {unit}</p><p className="mt-2 text-sm">Centred inside the frame, with left/right margins of {show(crop.fitLeft)} {unit} and top/bottom margins of {show(crop.fitTop)} {unit} each.</p><p className="mt-3 font-semibold text-primary">{show(crop.filled)}% frame area filled</p><div className="mt-3 h-3 overflow-hidden rounded-full border border-border" aria-hidden="true"><div className="h-full bg-primary" style={{width:crop.filled+'%'}}/></div></div></>:<p>Enter valid positive frame dimensions from 0.001 to 1,000,000, with up to three decimal places.</p>}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">These are geometric estimates with fractional measurements, not actual image edits. When working with pixel crop rectangles, round to whole pixels and review the resulting ratio. For print, add any required bleed or trim allowance separately.</p>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">What is an aspect ratio?</h2><p>An aspect ratio describes width relative to height. For example, 1920 × 1080 pixels simplifies to 16:9 because both dimensions divide by 120. Scaling both by the same factor preserves proportions.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">What is the difference between cropping and fitting?</h3><p>Cropping fills the entire target frame by removing part of the source image. Fitting preserves the full source image and may leave blank space on two sides.</p>
      <h3 className="font-semibold text-foreground">Can I resize an image without changing its aspect ratio?</h3><p>Yes. Set a new width or height and multiply the other dimension by the same scale factor. Whole-pixel rounding can introduce a small difference. Use our <a href="/image-resizer" className="text-primary underline">image resizer</a> to process an actual file.</p>
      <h3 className="font-semibold text-foreground">Does this calculate print quality?</h3><p>No. Aspect ratio is independent of resolution. Check your image’s effective pixels per inch with our <a href="/image-dpi-calculator" className="text-primary underline">print pixel and DPI calculator</a>. For common screen compositions, use the <a href="/social-image-size-planner" className="text-primary underline">social image size planner</a>.</p>
      <a href="/services/print-packaging" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore professional print artwork →</a>
    </section>
  </main><SiteFooter/></>;
}
