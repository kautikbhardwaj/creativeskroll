import {useState} from 'react';
import { ArrowUpRight, ImageDown, RefreshCw, Square, Smartphone, Images, Maximize2, MonitorPlay, Signature, Palette, Contrast, Ruler, Stamp, Printer, LayoutGrid, Blend, Image, Crop, Pipette, Code, Scan, FileText, Type, Ratio, Layers, PanelTop, Contact, ImageMinus } from 'lucide-react';

const tools = [
  {category:'File conversion', href:'/image-compressor', title:'Image compressor', description:'Reduce image file size for quicker uploads and websites.', icon:ImageDown},
  {category:'File conversion', href:'/image-format-converter', title:'Image format converter', description:'Convert supported images to JPG, PNG, WebP, BMP or AVIF where supported.', icon:RefreshCw},
  {category:'Resize & crop', href:'/square-image-maker', title:'Square image maker', description:'Crop or fit your image into a square canvas.', icon:Square},
  {category:'Resize & crop', href:'/reel-size-maker', title:'Reel image size maker', description:'Prepare a vertical 9:16 still image for Reels and Stories.', icon:Smartphone},
  {category:'Resize & crop', href:'/bulk-image-resizer', title:'Bulk image resizer', description:'Resize multiple images to consistent dimensions.', icon:Images},
  {category:'Resize & crop', href:'/image-resizer', title:'Image resizer', description:'Resize an image to your chosen pixel dimensions.', icon:Maximize2},
  {category:'Resize & crop', href:'/youtube-thumbnail-resizer', title:'YouTube thumbnail resizer', description:'Resize a thumbnail image to a 16:9 canvas with fit or crop controls.', icon:MonitorPlay},
  {category:'Resize & crop', href:'/photo-signature-resizer', title:'Photo & signature resizer', description:'Prepare an existing photo or signature image to exact pixel dimensions.', icon:Signature},
  {category:'Image editing', href:'/image-watermark-maker', title:'Image watermark maker', description:'Add a custom text watermark and download your image privately.', icon:Stamp},
  {category:'Size & print', href:'/image-dpi-calculator', title:'Image DPI & print pixel calculator', description:'Calculate print pixel dimensions, effective PPI and aspect ratios.', icon:Printer},
  {category:'Image editing', href:'/photo-collage-maker', title:'Photo collage maker', description:'Combine two to four photos in a custom layout.', icon:LayoutGrid},
  {category:'Image editing', href:'/favicon-generator', title:'Favicon generator', description:'Create six downloadable PNG favicon and icon sizes.', icon:Image},
  {category:'Colour & typography', href:'/gradient-generator', title:'CSS gradient generator', description:'Create custom colour gradients and copy CSS.', icon:Blend},
  {category:'Resize & crop', href:'/image-cropper', title:'Image cropper, rotator & flipper', description:'Crop to exact pixels, rotate and mirror images privately.', icon:Crop},
  {category:'Image editing', href:'/image-blur-pixelation', title:'Image blur & pixelation', description:'Create blur or pixel effects on an image locally.', icon:Scan},
  {category:'Colour & typography', href:'/image-color-picker', title:'Image colour picker', description:'Sample exact pixel colours from your image.', icon:Pipette},
  {category:'Colour & typography', href:'/color-code-converter', title:'Colour code converter', description:'Convert HEX, RGB and HSL colours instantly.', icon:Code},
  {category:'File conversion', href:'/image-to-pdf', title:'Image to PDF converter', description:'Combine up to ten JPG, PNG or WebP images into a PDF.', icon:FileText},
  {category:'Colour & typography', href:'/font-pairing-generator', title:'Font pairing generator', description:'Preview six typography pairs and copy CSS font stacks.', icon:Type},
  {category:'Size & print', href:'/aspect-ratio-calculator', title:'Aspect ratio calculator', description:'Calculate proportional sizes and compare centred crop or fit.', icon:Ratio},
  {category:'File conversion', href:'/bulk-image-format-converter', title:'Bulk image format converter', description:'Convert up to ten images to your chosen supported format.', icon:Layers},
  {category:'Image editing', href:'/social-banner-maker', title:'Social banner maker', description:'Create an original banner with text, typography and custom colours.', icon:PanelTop},
  {category:'File conversion', href:'/bulk-image-compressor', title:'Bulk image compressor', description:'Compress up to ten images individually to a target file size.', icon:ImageMinus},
  {category:'Image editing', href:'/image-grayscale-converter', title:'Black and white image converter', description:'Adjust grayscale strength or create a two-tone effect.', icon:Contrast},
  {category:'Image editing', href:'/business-card-maker', title:'Business card maker', description:'Design a single-sided card with trim, bleed and safe-area guides.', icon:Contact},
  {category:'Colour & typography', href:'/color-palette-generator', title:'Colour palette generator', description:'Generate coordinated brand colours and copy HEX codes.', icon:Palette},
  {category:'Colour & typography', href:'/color-contrast-checker', title:'Colour contrast checker', description:'Check text and background colours against WCAG thresholds.', icon:Contrast},
  {category:'Size & print', href:'/social-image-size-planner', title:'Social image size planner', description:'Calculate dimensions for common social aspect ratios.', icon:Ruler},
];

const categories = ['All tools', 'File conversion', 'Resize & crop', 'Image editing', 'Colour & typography', 'Size & print'] as const;
const normalize = (value:string) => value.toLowerCase().replace(/colour/g,'color').trim();
export function ToolkitCards({featured=false}:{featured?:boolean}) {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState<string>('All tools');
  const keywords=normalize(query).split(/\s+/).filter(Boolean);
  const visible = featured ? tools.slice(0,8) : tools.filter(tool =>
    (category==='All tools'||tool.category===category) && keywords.every(word=>normalize(tool.title+' '+tool.description+' '+tool.category).includes(word)));
  return <>
    {!featured && <div className="mt-8 space-y-4">
      <label className="block text-sm font-medium" htmlFor="tool-search">Search free tools</label>
      <div className="flex flex-wrap items-center gap-3"><input id="tool-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try PDF, compressor, colour or resize" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-foreground"/><button type="button" onClick={()=>{setQuery('');setCategory('All tools')}} className="rounded-full border border-border px-4 py-3 text-sm">Clear filters</button></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tool categories">{categories.map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>setCategory(item)} className={category===item?'rounded-full border border-primary bg-primary px-4 py-2 text-sm text-primary-foreground':'rounded-full border border-border px-4 py-2 text-sm hover:border-primary'}>{item}</button>)}</div>
      <p className="text-sm text-muted-foreground" role="status">{visible.length} of {tools.length} tools</p>
      {visible.length===0 && <p>No matching tools. Try another search or clear the filters. Brand planning tools are available below.</p>}
    </div>}
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {visible.map(({href,title,description,icon:Icon})=><a key={href} href={href} className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
      <div className="flex items-center justify-between"><Icon aria-hidden="true" className="h-6 w-6 text-primary"/><ArrowUpRight aria-hidden="true" className="h-5 w-5 text-muted-foreground group-hover:text-primary"/></div>
      <h3 className="font-serif text-2xl">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </a>)}
  </div></>;
}

export function ToolkitSection() {
  return <section id="free-tools" aria-labelledby="toolkit-heading" className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs uppercase tracking-[.3em] text-primary">Free online image & design tools</p><h2 id="toolkit-heading" className="mt-4 font-serif text-4xl md:text-6xl">Skroll<span className="italic text-gold">Kit.</span></h2><p className="mt-2 text-sm text-primary">by Creative Skroll</p><p className="mt-4 max-w-xl text-muted-foreground">Compress image files, convert formats, resize square photos, prepare Reel covers and YouTube thumbnails, or resize photos and signatures. Free tools that work privately in your browser.</p></div><a href="/tools" className="rounded-full border border-primary px-6 py-3 text-sm text-primary hover:bg-primary hover:text-primary-foreground">Explore all free tools →</a></div>
    <ToolkitCards featured/>
  </section>;
}
