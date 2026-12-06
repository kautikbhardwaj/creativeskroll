import {useState} from 'react';
import { ArrowUpRight, ImageDown, RefreshCw, Square, Smartphone, Images, Maximize2, MonitorPlay, Signature, Palette, Contrast, Ruler, Stamp, Printer, LayoutGrid, Blend, Image, Crop, Pipette, Code, Scan, FileText, Type, Ratio, Layers, PanelTop, Contact, ImageMinus, CheckSquare, ClipboardList, type LucideIcon } from 'lucide-react';

import {tools, toolCategories, findTools} from '@/data/tool-catalog';

const icons: Record<(typeof tools)[number]['href'], LucideIcon> = {
  '/image-compressor': ImageDown,
  '/image-format-converter': RefreshCw,
  '/square-image-maker': Square,
  '/reel-size-maker': Smartphone,
  '/bulk-image-resizer': Images,
  '/image-resizer': Maximize2,
  '/youtube-thumbnail-resizer': MonitorPlay,
  '/photo-signature-resizer': Signature,
  '/image-watermark-maker': Stamp,
  '/image-dpi-calculator': Printer,
  '/photo-collage-maker': LayoutGrid,
  '/favicon-generator': Image,
  '/gradient-generator': Blend,
  '/image-cropper': Crop,
  '/image-blur-pixelation': Scan,
  '/image-color-picker': Pipette,
  '/color-code-converter': Code,
  '/image-to-pdf': FileText,
  '/font-pairing-generator': Type,
  '/aspect-ratio-calculator': Ratio,
  '/bulk-image-format-converter': Layers,
  '/social-banner-maker': PanelTop,
  '/bulk-image-compressor': ImageMinus,
  '/image-grayscale-converter': Contrast,
  '/business-card-maker': Contact,
  '/color-palette-generator': Palette,
  '/color-contrast-checker': Contrast,
  '/social-image-size-planner': Ruler,
  '/tools#brand-audit': CheckSquare,
  '/tools#design-brief': ClipboardList,
};

export function ToolkitCards({featured=false}:{featured?:boolean}) {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState<string>('All tools');
  const visible = featured ? tools.slice(0,8) : findTools(query, category);
  return <>
    {!featured && <div className="mt-8 space-y-4">
      <label className="block text-sm font-medium" htmlFor="tool-search">Search free tools</label>
      <div className="flex flex-wrap items-center gap-3"><input id="tool-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try JPG to PNG, 50 KB, 1080 × 1920 or brief" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-foreground"/><button type="button" onClick={()=>{setQuery('');setCategory('All tools')}} className="rounded-full border border-border px-4 py-3 text-sm">Clear filters</button></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tool categories">{toolCategories.map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>setCategory(item)} className={category===item?'rounded-full border border-primary bg-primary px-4 py-2 text-sm text-primary-foreground':'rounded-full border border-border px-4 py-2 text-sm hover:border-primary'}>{item}</button>)}</div>
      <p className="text-sm text-muted-foreground" role="status">{visible.length} of {tools.length} tools</p>
      {visible.length===0 && <p>No matching tools. Try another search or clear the filters.</p>}
    </div>}
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {visible.map(({href,title,description})=>{const Icon=icons[href];return <a key={href} href={href} className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
      <div className="flex items-center justify-between"><Icon aria-hidden="true" className="h-6 w-6 text-primary"/><ArrowUpRight aria-hidden="true" className="h-5 w-5 text-muted-foreground group-hover:text-primary"/></div>
      <h3 className="font-serif text-2xl">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </a>})}
  </div></>;
}

export function ToolkitSection() {
  return <section id="free-tools" aria-labelledby="toolkit-heading" className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs uppercase tracking-[.3em] text-primary">Free online image & design tools</p><h2 id="toolkit-heading" className="mt-4 font-serif text-4xl md:text-6xl">Skroll<span className="italic text-gold">Kit.</span></h2><p className="mt-2 text-sm text-primary">by Creative Skroll</p><p className="mt-4 max-w-xl text-muted-foreground">Compress image files, convert formats, resize square photos, prepare Reel covers and YouTube thumbnails, or resize photos and signatures. Free tools that work privately in your browser.</p></div><a href="/tools" className="rounded-full border border-primary px-6 py-3 text-sm text-primary hover:bg-primary hover:text-primary-foreground">Explore all free tools →</a></div>
    <ToolkitCards featured/>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6"><div><h3 className="font-serif text-2xl">Free brand planning templates</h3><p className="mt-2 text-muted-foreground">Download a brand brief, launch checklist and social media planner.</p></div><a className="rounded-full border border-primary px-6 py-3 text-primary" href="/resources">Explore free resources →</a></div>
  </section>;
}
