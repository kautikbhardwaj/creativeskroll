import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';

export const Route=createFileRoute('/font-pairing-generator')({
  staticData:{seo:{title:'Free Font Pairing Generator | Creative Skroll',description:'Preview heading and body font combinations, customise typography scale and weight, and copy CSS font stacks. No sign-up or external font API.'}},
  component: FontPairing,
});

const fonts={
  inter:{name:'Inter',stack:'"Inter", system-ui, sans-serif',detail:'Bundled web font'},
  playfair:{name:'Playfair Display',stack:'"Playfair Display", Georgia, serif',detail:'Bundled web font'},
  system:{name:'System UI',stack:'system-ui, sans-serif',detail:'Device font'},
  georgia:{name:'Georgia',stack:'Georgia, "Times New Roman", serif',detail:'System font with serif fallback'},
  arial:{name:'Arial',stack:'Arial, Helvetica, sans-serif',detail:'System font with sans-serif fallback'},
  times:{name:'Times New Roman',stack:'"Times New Roman", Times, serif',detail:'System font with serif fallback'},
  mono:{name:'System monospace',stack:'ui-monospace, SFMono-Regular, Consolas, monospace',detail:'Device font'},
} as const;
type Font=keyof typeof fonts;
const presets=[
  {name:'Editorial',heading:'playfair',body:'inter',note:'Expressive serif headings with a clean sans-serif body.'},
  {name:'Minimal',heading:'inter',body:'system',note:'Neutral heading and body with a clear size hierarchy.'},
  {name:'Classic',heading:'georgia',body:'arial',note:'Traditional serif headings with straightforward sans-serif text.'},
  {name:'Technical',heading:'mono',body:'system',note:'Monospaced headings with a device-native reading font.'},
  {name:'Contemporary',heading:'inter',body:'georgia',note:'Modern sans-serif headings over a familiar serif body.'},
  {name:'Traditional',heading:'times',body:'times',note:'A consistent serif family differentiated through size and weight.'},
] as const;
const field='w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const button='rounded-full border border-primary px-4 py-2 text-sm text-primary hover:bg-primary hover:text-primary-foreground';
const defaultText={heading:'Ideas that take shape',body:'An intentional pairing brings clarity, personality and rhythm to your design. Use a distinctive heading and a readable body style, then review the hierarchy at every intended screen size.'};

export function typographyCss(heading:Font,body:Font,headingSize:number,bodySize:number,headingWeight:number,bodyWeight:number,bodyLineHeight:number){
  return `h1 {\n  font-family: ${fonts[heading].stack};\n  font-size: ${headingSize}px;\n  font-weight: ${headingWeight};\n  line-height: 1.2;\n}\n\nbody {\n  font-family: ${fonts[body].stack};\n  font-size: ${bodySize}px;\n  font-weight: ${bodyWeight};\n  line-height: ${bodyLineHeight};\n}`;
}
function FontPairing(){
  const [heading,setHeading]=useState<Font>('playfair'),[body,setBody]=useState<Font>('inter');
  const [headingSize,setHeadingSize]=useState(48),[bodySize,setBodySize]=useState(17);
  const [headingWeight,setHeadingWeight]=useState(600),[bodyWeight,setBodyWeight]=useState(400);
  const [lineHeight,setLineHeight]=useState(1.6);
  const [headingText,setHeadingText]=useState(defaultText.heading),[bodyText,setBodyText]=useState(defaultText.body);
  const [dark,setDark]=useState(false),[status,setStatus]=useState('');
  const css=typographyCss(heading,body,headingSize,bodySize,headingWeight,bodyWeight,lineHeight);
  function reset(){
    setHeading('playfair');setBody('inter');setHeadingSize(48);setBodySize(17);setHeadingWeight(600);setBodyWeight(400);setLineHeight(1.6);
    setHeadingText(defaultText.heading);setBodyText(defaultText.body);setDark(false);setStatus('');
  }
  async function copy(){
    try{await navigator.clipboard.writeText(css);setStatus('CSS copied.');}
    catch{setStatus('Clipboard unavailable. Select and copy the CSS manually below.');}
  }
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Font pairing <span className="italic text-gold">generator.</span></h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Explore heading and body font combinations, make the hierarchy your own, and copy the typography CSS. Preview local and bundled fonts without requesting a third-party font service.</p>
    <section aria-label="Font pairing controls" className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9">
      <h2 className="font-serif text-3xl">Choose a starting combination</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{presets.map(p=><button key={p.name} type="button" aria-pressed={heading===p.heading&&body===p.body} className={'rounded-xl border p-4 text-left '+(heading===p.heading&&body===p.body?'border-primary':'border-border hover:border-primary/60')} onClick={()=>{setHeading(p.heading);setBody(p.body);setStatus('')}}><span className="block text-xl" style={{fontFamily:fonts[p.heading].stack}}>{p.name}</span><span className="mt-2 block text-sm text-muted-foreground" style={{fontFamily:fonts[p.body].stack}}>{p.note}</span><span className="mt-2 block text-xs text-primary">{fonts[p.heading].name} + {fonts[p.body].name}</span></button>)}</div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <fieldset className="space-y-4 rounded-xl border border-border p-4"><legend className="px-2 font-semibold">Heading</legend>
          <label className="grid gap-2">Heading font<select value={heading} className={field} onChange={e=>{setHeading(e.target.value as Font);setStatus('')}}>{Object.entries(fonts).map(([key,font])=><option key={key} value={key}>{font.name}</option>)}</select><span className="text-xs text-muted-foreground">{fonts[heading].detail}</span></label>
          <label className="grid gap-2">Heading size: {headingSize}px<input type="range" min="24" max="80" value={headingSize} onChange={e=>{setHeadingSize(Number(e.target.value));setStatus('')}} className="w-full accent-primary"/></label>
          <label className="grid gap-2">Heading weight<select className={field} value={headingWeight} onChange={e=>{setHeadingWeight(Number(e.target.value));setStatus('')}}>{[400,500,600,700].map(w=><option key={w} value={w}>{w}</option>)}</select></label>
        </fieldset>
        <fieldset className="space-y-4 rounded-xl border border-border p-4"><legend className="px-2 font-semibold">Body</legend>
          <label className="grid gap-2">Body font<select value={body} className={field} onChange={e=>{setBody(e.target.value as Font);setStatus('')}}>{Object.entries(fonts).map(([key,font])=><option key={key} value={key}>{font.name}</option>)}</select><span className="text-xs text-muted-foreground">{fonts[body].detail}</span></label>
          <label className="grid gap-2">Body size: {bodySize}px<input type="range" min="12" max="28" value={bodySize} onChange={e=>{setBodySize(Number(e.target.value));setStatus('')}} className="w-full accent-primary"/></label>
          <label className="grid gap-2">Body weight<select className={field} value={bodyWeight} onChange={e=>{setBodyWeight(Number(e.target.value));setStatus('')}}>{[400,500,600,700].map(w=><option key={w} value={w}>{w}</option>)}</select></label>
          <label className="grid gap-2">Body line height: {lineHeight.toFixed(1)}<input type="range" min="1.2" max="2" step=".1" value={lineHeight} onChange={e=>{setLineHeight(Number(e.target.value));setStatus('')}} className="w-full accent-primary"/></label>
        </fieldset>
      </div>
      <div className="mt-5 grid gap-4"><label className="grid gap-2">Sample heading<input value={headingText} maxLength={120} className={field} onChange={e=>setHeadingText(e.target.value)}/></label><label className="grid gap-2">Sample paragraph<textarea rows={4} value={bodyText} maxLength={1000} className={field} onChange={e=>setBodyText(e.target.value)}/></label></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-2xl">Live typography preview</h2><label className="flex items-center gap-2"><input type="checkbox" checked={dark} onChange={e=>setDark(e.target.checked)} className="accent-primary"/>Dark preview</label></div>
      <div className="mt-3 overflow-hidden rounded-xl border border-border p-5 sm:p-8" style={{backgroundColor:dark?'#161616':'#faf8f4',color:dark?'#faf8f4':'#161616'}}>
        <p className="break-words" style={{fontFamily:fonts[heading].stack,fontSize:headingSize,fontWeight:headingWeight,lineHeight:1.2,overflowWrap:'anywhere'}}>{headingText||'Your sample heading'}</p>
        <p className="mt-5 whitespace-pre-wrap break-words" style={{fontFamily:fonts[body].stack,fontSize:bodySize,fontWeight:bodyWeight,lineHeight,overflowWrap:'anywhere'}}>{bodyText||'Your sample paragraph'}</p>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Available system fonts and weights vary by device; the browser may use a fallback font or approximate an unavailable weight. Inter and Playfair Display are included on this website.</p>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="rounded-full bg-primary px-6 py-3 text-primary-foreground" onClick={()=>void copy()}>Copy CSS</button><button type="button" className={button} onClick={reset}>Reset</button></div>
      <label className="mt-4 grid gap-2">Generated CSS<textarea rows={13} readOnly value={css} className={field+' font-mono text-sm'} onFocus={e=>e.currentTarget.select()}/></label>
      <p className="mt-2 text-xs text-muted-foreground">The snippet sets font stacks and typography styles. If you use Inter or Playfair Display on your own website, include those font files separately with appropriate licensing; this CSS does not load them.</p><p role="status" className="mt-3 min-h-6 text-sm">{status}</p>
    </section>
    <section className="mt-12 max-w-3xl space-y-4 text-muted-foreground">
      <h2 className="font-serif text-3xl text-foreground">How to choose fonts that work together</h2><p>Start with the personality of the heading, then choose a body font that reads comfortably. Use differences in size, weight and spacing to create a hierarchy. A serif and sans-serif combination can provide contrast, but a single family with distinct weights can work equally well.</p>
      <h2 className="font-serif text-3xl text-foreground">Frequently asked questions</h2>
      <h3 className="font-semibold text-foreground">Do I need two different fonts?</h3><p>No. One versatile family is often enough. Try the same font for both heading and body, then use size and weight differences to organise the content.</p>
      <h3 className="font-semibold text-foreground">Which typography is good for a brand website?</h3><p>The appropriate pairing depends on the brand’s audience, tone, language support and reading context. Test real copy and smaller screens before committing to a choice. There is no universally best pairing.</p>
      <h3 className="font-semibold text-foreground">Why does my font look different on another device?</h3><p>System fonts may not be installed on every device. CSS font stacks specify fallback families; rendering can also differ by browser and operating system.</p>
      <p><a href="/color-palette-generator" className="text-primary underline">Generate a brand colour palette</a> and <a href="/color-contrast-checker" className="text-primary underline">check text contrast</a> alongside your font selections.</p>
      <a href="/services/brand-identity" className="inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">Explore professional brand identity →</a>
    </section>
  </main><SiteFooter/></>;
}
