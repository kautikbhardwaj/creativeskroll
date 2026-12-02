import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { contrastRatio } from '@/lib/design-math';

export const Route = createFileRoute('/color-contrast-checker')({
  staticData: {seo: {title:'Free Colour Contrast Checker | Creative Skroll', description:'Compare foreground and background colours against WCAG text contrast thresholds with a free, private browser-based checker.'}},
  component: Checker,
});
function Checker() {
  const [fg,setFg]=useState('#ffffff'), [bg,setBg]=useState('#1a1a1a');
  const ratio=contrastRatio(fg,bg);
  const result=[['AA normal text', 4.5],['AA large text',3],['AAA normal text',7],['AAA large text',4.5]] as const;
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Colour contrast checker</h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Check whether two solid colours meet WCAG text contrast thresholds. Your colours stay on your device.</p>
    <div className="mt-8 grid gap-6 rounded-3xl border border-border bg-card p-6 md:grid-cols-2">
      <label className="grid gap-2">Text colour <input type="color" value={fg} onChange={e=>setFg(e.target.value)} className="h-12 w-full"/><span>{fg}</span></label>
      <label className="grid gap-2">Background colour <input type="color" value={bg} onChange={e=>setBg(e.target.value)} className="h-12 w-full"/><span>{bg}</span></label>
      <div className="rounded-xl p-6 md:col-span-2" style={{color:fg,backgroundColor:bg}}><p className="text-3xl font-bold">Design that is easy to read</p><p className="mt-3">Example body text on your chosen background.</p></div>
      <div aria-live="polite" className="md:col-span-2"><p className="text-3xl font-serif">Contrast: {ratio.toFixed(2)} : 1</p><ul className="mt-4 space-y-3">{result.map(([label,min])=><li key={label} className="flex justify-between gap-4 border-b border-border pb-2"><span>{label} ({min}:1)</span><strong>{ratio>=min?'Pass':'Fail'}</strong></li>)}</ul></div>
    </div>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">What does the result mean?</h2><p>WCAG AA requires at least 4.5:1 for normal text and 3:1 for large text. AAA requires 7:1 and 4.5:1 respectively. Large text means at least 18 point regular or 14 point bold (or equivalent). Passing these thresholds alone does not guarantee full accessibility.</p>
    <p className="text-muted-foreground">Sources: <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" className="underline">W3C contrast minimum</a> and <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html" className="underline">enhanced contrast</a>. Results apply to solid colours only, not gradients or images.</p><a className="text-primary underline" href="/contact?service=brand-identity">Discuss an accessible brand colour system →</a></section>
  </main><SiteFooter/></>;
}
