import { ArrowUpRight, ImageDown, RefreshCw, Square, Smartphone, Images, Maximize2, MonitorPlay, Signature, Palette, Contrast, Ruler, Stamp, Printer, LayoutGrid, Blend, Image, Crop, Pipette, Code, Scan } from 'lucide-react';

const tools = [
  {href:'/image-compressor', title:'Image compressor', description:'Reduce image file size for quicker uploads and websites.', icon:ImageDown},
  {href:'/image-format-converter', title:'Image format converter', description:'Convert supported images to JPG, PNG, WebP, BMP or AVIF where supported.', icon:RefreshCw},
  {href:'/square-image-maker', title:'Square image maker', description:'Crop or fit your image into a square canvas.', icon:Square},
  {href:'/reel-size-maker', title:'Reel image size maker', description:'Prepare a vertical 9:16 still image for Reels and Stories.', icon:Smartphone},
  {href:'/bulk-image-resizer', title:'Bulk image resizer', description:'Resize multiple images to consistent dimensions.', icon:Images},
  {href:'/image-resizer', title:'Image resizer', description:'Resize an image to your chosen pixel dimensions.', icon:Maximize2},
  {href:'/youtube-thumbnail-resizer', title:'YouTube thumbnail resizer', description:'Resize a thumbnail image to a 16:9 canvas with fit or crop controls.', icon:MonitorPlay},
  {href:'/photo-signature-resizer', title:'Photo & signature resizer', description:'Prepare an existing photo or signature image to exact pixel dimensions.', icon:Signature},
  {href:'/image-watermark-maker', title:'Image watermark maker', description:'Add a custom text watermark and download your image privately.', icon:Stamp},
  {href:'/image-dpi-calculator', title:'Image DPI & print pixel calculator', description:'Calculate print pixel dimensions, effective PPI and aspect ratios.', icon:Printer},
  {href:'/photo-collage-maker', title:'Photo collage maker', description:'Combine two to four photos in a custom layout.', icon:LayoutGrid},
  {href:'/favicon-generator', title:'Favicon generator', description:'Create six downloadable PNG favicon and icon sizes.', icon:Image},
  {href:'/gradient-generator', title:'CSS gradient generator', description:'Create custom colour gradients and copy CSS.', icon:Blend},
  {href:'/image-cropper', title:'Image cropper, rotator & flipper', description:'Crop to exact pixels, rotate and mirror images privately.', icon:Crop},
  {href:'/image-blur-pixelation', title:'Image blur & pixelation', description:'Create blur or pixel effects on an image locally.', icon:Scan},
  {href:'/image-color-picker', title:'Image colour picker', description:'Sample exact pixel colours from your image.', icon:Pipette},
  {href:'/color-code-converter', title:'Colour code converter', description:'Convert HEX, RGB and HSL colours instantly.', icon:Code},
  {href:'/color-palette-generator', title:'Colour palette generator', description:'Generate coordinated brand colours and copy HEX codes.', icon:Palette},
  {href:'/color-contrast-checker', title:'Colour contrast checker', description:'Check text and background colours against WCAG thresholds.', icon:Contrast},
  {href:'/social-image-size-planner', title:'Social image size planner', description:'Calculate dimensions for common social aspect ratios.', icon:Ruler},
];

export function ToolkitCards({featured=false}:{featured?:boolean}) {
  return <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {(featured?tools.slice(0,8):tools).map(({href,title,description,icon:Icon})=><a key={href} href={href} className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
      <div className="flex items-center justify-between"><Icon aria-hidden="true" className="h-6 w-6 text-primary"/><ArrowUpRight aria-hidden="true" className="h-5 w-5 text-muted-foreground group-hover:text-primary"/></div>
      <h3 className="font-serif text-2xl">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </a>)}
  </div>;
}

export function ToolkitSection() {
  return <section id="free-tools" aria-labelledby="toolkit-heading" className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs uppercase tracking-[.3em] text-primary">Free online image & design tools</p><h2 id="toolkit-heading" className="mt-4 font-serif text-4xl md:text-6xl">Skroll<span className="italic text-gold">Kit.</span></h2><p className="mt-2 text-sm text-primary">by Creative Skroll</p><p className="mt-4 max-w-xl text-muted-foreground">Compress image files, convert formats, resize square photos, prepare Reel covers and YouTube thumbnails, or resize photos and signatures. Free tools that work privately in your browser.</p></div><a href="/tools" className="rounded-full border border-primary px-6 py-3 text-sm text-primary hover:bg-primary hover:text-primary-foreground">Explore all free tools →</a></div>
    <ToolkitCards featured/>
  </section>;
}
