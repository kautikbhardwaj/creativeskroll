import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { imageHeight } from '@/lib/design-math';

export const Route = createFileRoute('/social-image-size-planner')({
  staticData:{seo:{title:'Free Social Image Size Planner | Creative Skroll',description:'Calculate artwork pixel dimensions for square, portrait, landscape and vertical creative formats. Free and private.'}},
  component: Planner,
});
const ratios=[['Square','1:1',1,1],['Portrait','4:5',4,5],['Vertical','9:16',9,16],['Widescreen','16:9',16,9],['Landscape','3:2',3,2],['Tall portrait','2:3',2,3]] as const;
function Planner(){
  const [width,setWidth]=useState('1080');
  const n=Number(width), valid=Number.isInteger(n)&&n>=1&&n<=20000;
  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
  <a href="/tools" className="text-primary underline">All free design tools</a><h1 className="mt-4 font-serif text-5xl md:text-7xl">Social image size planner</h1><p className="mt-5 max-w-2xl text-lg text-muted-foreground">Enter your target artwork width to calculate approximate heights for six common aspect ratios. No uploads or account needed.</p>
  <label className="mt-8 grid max-w-sm gap-2">Artwork width (pixels)<input type="number" min="1" max="20000" step="1" value={width} onChange={e=>setWidth(e.target.value)} className="rounded-xl border border-border bg-background px-4 py-3"/></label>
  {!valid?<p role="status" className="mt-4">Enter a whole number between 1 and 20,000 pixels.</p>:<div aria-live="polite" className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">{ratios.map(([name,ratio,a,b])=><section key={ratio} className="rounded-2xl border border-border bg-card p-5"><div className="mx-auto mb-4 flex max-h-32 max-w-[120px] items-center justify-center rounded-lg border-2 border-primary" style={{aspectRatio:a+'/'+b,width:a>=b?'100%':Math.round(a/b*120)+'px'}} aria-hidden="true">{ratio}</div><h2 className="font-serif text-xl">{name} ({ratio})</h2><p className="mt-2 text-lg">{n} × {imageHeight(n,a,b)} px</p></section>)}</div>}
  <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to plan artwork for different formats</h2><p>Start with your intended crop, keep text and logos inside a comfortable safe area, and adapt your composition rather than simply stretching it. The calculated height is rounded to the nearest pixel. These are general aspect ratios rather than current specifications for any social platform; confirm the placement requirements before exporting.</p><a href="/image-compressor" className="block text-primary underline">Resize or compress an existing image →</a><a href="/contact?service=social-media-design" className="block text-primary underline">Discuss custom social media artwork →</a></section>
  </main><SiteFooter/></>;
}
