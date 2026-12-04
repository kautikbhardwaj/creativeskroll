import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';

export const Route = createFileRoute('/color-code-converter')({
  staticData: {seo: {title:'Free HEX, RGB & HSL Colour Code Converter | Creative Skroll', description:'Convert HEX, RGB and HSL colour codes instantly, preview your colour and copy CSS-ready values. Free, private browser-based colour converter.'}},
  component: ColourConverter,
});

type RGB = [number, number, number];
type Format = 'hex' | 'rgb' | 'hsl';
const inputClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const buttonClass = 'rounded-full border border-primary px-4 py-2 text-sm text-primary hover:bg-primary hover:text-primary-foreground';

export function rgbHex(rgb: RGB): string {
  return '#' + rgb.map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function rgbHsl(rgb: RGB): RGB {
  const [r,g,b] = rgb.map(v => v/255);
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max-min, l = (max+min)/2;
  const s = d === 0 ? 0 : d/(1-Math.abs(2*l-1));
  const h = d === 0 ? 0 : max === r ? ((g-b)/d)%6 : max === g ? (b-r)/d+2 : (r-g)/d+4;
  return [(h*60+360)%360,s*100,l*100];
}
export function hslRgb(h: number,s: number,l: number): RGB {
  h = ((h%360)+360)%360;
  s /= 100; l /= 100;
  const c = (1-Math.abs(2*l-1))*s, x=c*(1-Math.abs(h/60%2-1)), m=l-c/2;
  const rgb = h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return rgb.map(v=>Math.min(255, Math.max(0, Math.round((v+m)*255)))) as RGB;
}
export function parseColour(format: Format, value: string): RGB|null {
  const text = value.trim();
  if (format === 'hex') {
    const m = text.match(/^#?([a-f0-9]{3}|[a-f0-9]{6})$/i);
    if (!m) return null;
    const full = m[1].length === 3 ? m[1].split('').map(c=>c+c).join('') : m[1];
    return [0,2,4].map(i=>parseInt(full.slice(i,i+2),16)) as RGB;
  }
  let body = text;
  const fn = format === 'rgb' ? /^rgb\((.*)\)$/i : /^hsl\((.*)\)$/i;
  const match = text.match(fn);
  if (match) body=match[1].trim();
  const pieces = body.includes(',') ? body.split(',').map(v=>v.trim()) : body.split(/\s+/);
  if (pieces.length !== 3) return null;
  const isNum = (v: string) => /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v);
  if (format === 'rgb') {
    if (!pieces.every(isNum)) return null;
    const rgb=pieces.map(Number);
    return rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=255) ? rgb.map(Math.round) as RGB : null;
  }
  const h=pieces[0].replace(/deg$/i,'');
  if (!isNum(h) || !pieces.slice(1).every(v=>v.endsWith('%')&&isNum(v.slice(0,-1)))) return null;
  const [s,l]=pieces.slice(1).map(v=>Number(v.slice(0,-1)));
  return Number.isFinite(Number(h))&&[s,l].every(v=>Number.isFinite(v)&&v>=0&&v<=100) ? hslRgb(Number(h),s,l) : null;
}

function ColourConverter(){
  const [format,setFormat]=useState<Format>('hex');
  const [value,setValue]=useState('#C19A52');
  const [status,setStatus]=useState('');
  const rgb=parseColour(format,value);
  const output=rgb ? [
    ['HEX',rgbHex(rgb)],['RGB',`rgb(${rgb.join(', ')})`],
    ['HSL',`hsl(${rgbHsl(rgb).map((v,i)=>Number(v.toFixed(2))+(i?'%':'')).join(', ')})`],
  ] : [];
  function chooseFormat(next: Format){
    if(rgb) setValue(output[next==='hex'?0:next==='rgb'?1:2][1]);
    else setValue(next==='hex'?'#C19A52':next==='rgb'?'rgb(193, 154, 82)':'hsl(39, 47.23%, 53.92%)');
    setFormat(next); setStatus('');
  }
  async function copy(label:string,code:string){
    try{await navigator.clipboard.writeText(code);setStatus(label+' copied.');}
    catch{setStatus('Clipboard unavailable. Select and copy the displayed code manually.');}
  }
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Colour code <span className="italic text-gold">converter.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Convert HEX, RGB and HSL colour values for websites, brand guidelines and digital design. Preview the result instantly, then copy the code you need. No sign-up or uploads.</p>
    <section aria-label="Colour code converter" className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Input format <select className={inputClass} value={format} onChange={e=>chooseFormat(e.target.value as Format)}><option value="hex">HEX</option><option value="rgb">RGB</option><option value="hsl">HSL</option></select></label>
        <label className="grid gap-2">Colour code <input className={inputClass} value={value} maxLength={100} onChange={e=>{setValue(e.target.value);setStatus('')}} aria-invalid={!rgb} aria-describedby="format-help" spellCheck={false} autoComplete="off"/></label>
      </div>
      <p id="format-help" className="mt-3 text-sm text-muted-foreground">{format==='hex'?'Enter a 3- or 6-digit HEX value, such as #F80 or #FF8800.':format==='rgb'?'Enter three values from 0 to 255, such as rgb(255, 136, 0).':'Enter hue in degrees and saturation/lightness percentages, such as hsl(32, 100%, 50%).'}</p>
      {!rgb?<p role="status" className="mt-4 text-primary">Enter a valid colour code to see the conversion.</p>:<>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <div className="h-28 min-w-24 flex-1 rounded-xl border border-border" style={{backgroundColor:rgbHex(rgb)}} aria-label={'Colour preview '+rgbHex(rgb)}/>
          <label className="grid gap-2 text-sm">Choose visually <input type="color" value={rgbHex(rgb).toLowerCase()} onChange={e=>{setFormat('hex');setValue(e.target.value);setStatus('')}} className="h-14 w-24 rounded-lg border border-border bg-background"/></label>
        </div>
        <div className="mt-6 grid gap-3">{output.map(([label,code])=><div key={label} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4"><label className="grid min-w-0 flex-1 gap-2 text-sm">{label}<input readOnly value={code} className={inputClass+' font-mono'} onFocus={e=>e.currentTarget.select()}/></label><button className={buttonClass} onClick={()=>copy(label,code)}>Copy {label}</button></div>)}</div>
      </>}
      <p className="mt-4 min-h-6 text-sm" role="status">{status}</p>
      <button type="button" className={buttonClass} onClick={()=>{setFormat('hex');setValue('#C19A52');setStatus('')}}>Reset</button>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">What is the difference between HEX, RGB and HSL?</h2>
      <p>HEX represents red, green and blue as hexadecimal digits. RGB expresses those same channels numerically, from zero to 255. HSL describes a colour by hue, saturation and lightness. These are different notations for colours in the standard sRGB colour space.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">Can I convert shorthand HEX codes?</h3><p>Yes. Each digit of a three-digit code is repeated, so #F80 becomes #FF8800.</p>
      <h3 className="font-semibold text-foreground">Does conversion change the colour?</h3><p>The converter rounds RGB channels to eight-bit integers and HSL to two decimal places. Small rounding differences can occur. Transparency, wide-gamut and print colour formats are not supported.</p>
      <h3 className="font-semibold text-foreground">Can I paste CSS colour values directly?</h3><p>Yes, use three- or six-digit HEX codes, rgb() with numeric channels, or hsl() with degrees and percentages. Comma-separated and space-separated values are accepted.</p>
      <p><a href="/color-palette-generator" className="text-primary underline">Build a palette</a> or <a href="/color-contrast-checker" className="text-primary underline">check text contrast</a> with your converted colours.</p>
      <a href="/services/brand-identity" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore brand identity design →</a>
    </section>
  </main><SiteFooter/></>;
}
