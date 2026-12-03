import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';

export const Route = createFileRoute('/image-dpi-calculator')({
  staticData: { seo: {
    title: 'Free Image DPI & Print Pixel Calculator | Creative Skroll',
    description: 'Calculate print pixel dimensions, effective PPI and image aspect ratios for inches, cm or mm. Free browser-based calculator; no image upload.',
  } },
  component: PrintCalculator,
});

const units = { in: 1, cm: 2.54, mm: 25.4 } as const;
type Unit = keyof typeof units;
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3';
const positive = (s: string, max: number) => s.trim() !== '' && Number.isFinite(Number(s)) && Number(s) > 0 && Number(s) <= max;
const wholePixels = (s: string) => positive(s, 10_000_000) && Number.isInteger(Number(s));
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
const display = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const presets = [
  { name: 'A4', unit: 'mm', width: '210', height: '297' },
  { name: 'A3', unit: 'mm', width: '297', height: '420' },
  { name: '4 × 6 in', unit: 'in', width: '4', height: '6' },
  { name: '8 × 10 in', unit: 'in', width: '8', height: '10' },
] as const;

function PrintCalculator() {
  const [unit, setUnit] = useState<Unit>('mm');
  const [width, setWidth] = useState('210');
  const [height, setHeight] = useState('297');
  const [ppi, setPpi] = useState('300');
  const [pixelWidth, setPixelWidth] = useState('2481');
  const [pixelHeight, setPixelHeight] = useState('3508');

  const maxDimension = 1000 * units[unit];
  const sizeValid = positive(width, maxDimension) && positive(height, maxDimension)
    && Number(width) >= .01 && Number(height) >= .01;
  const targetValid = positive(ppi, 2400) && Number(ppi) >= 1;
  const pixelsValid = wholePixels(pixelWidth) && wholePixels(pixelHeight);
  const widthInches = Number(width) / units[unit];
  const heightInches = Number(height) / units[unit];
  const requiredWidth = sizeValid && targetValid ? Math.ceil(widthInches * Number(ppi)) : null;
  const requiredHeight = sizeValid && targetValid ? Math.ceil(heightInches * Number(ppi)) : null;
  const xPpi = sizeValid && pixelsValid ? Number(pixelWidth) / widthInches : null;
  const yPpi = sizeValid && pixelsValid ? Number(pixelHeight) / heightInches : null;
  const ratioDivisor = pixelsValid ? gcd(Number(pixelWidth), Number(pixelHeight)) : 1;
  const scaleMismatch = xPpi !== null && yPpi !== null && Math.abs(xPpi - yPpi) / Math.max(xPpi, yPpi) > .01;
  const applyPreset = (preset: typeof presets[number]) => {
    setUnit(preset.unit);
    setWidth(preset.width);
    setHeight(preset.height);
  };

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">Image DPI &amp; print pixel calculator</h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Work out the pixel dimensions needed for a print at a target pixels-per-inch (PPI), check the effective PPI of your existing image, and simplify its aspect ratio. This free calculator does not upload, resize or modify image files.</p>

    <section className="mt-10 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="print-size-heading">
      <h2 id="print-size-heading" className="font-serif text-3xl">1. Calculate pixels for your print size</h2>
      <fieldset className="mt-6"><legend className="font-medium">Quick print size presets</legend><div className="mt-3 flex flex-wrap gap-2">
        {presets.map(p=><button key={p.name} type="button" aria-pressed={unit===p.unit && width===p.width && height===p.height} onClick={()=>applyPreset(p)} className={`rounded-full border px-4 py-2 text-sm ${unit===p.unit && width===p.width && height===p.height ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{p.name}</button>)}
      </div></fieldset>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Print measurement unit<select value={unit} onChange={e=>setUnit(e.target.value as Unit)} className={field}><option value="in">Inches (in)</option><option value="cm">Centimetres (cm)</option><option value="mm">Millimetres (mm)</option></select><span className="text-xs text-muted-foreground">Changing the unit interprets the entered numbers in that unit.</span></label>
        <label className="grid gap-2">Target image PPI<input type="number" min="1" max="2400" step="any" value={ppi} onChange={e=>setPpi(e.target.value)} className={field} aria-invalid={!targetValid}/><span className="text-xs text-muted-foreground">Use your print supplier’s requested raster resolution.</span></label>
        <label className="grid gap-2">Print width ({unit})<input type="number" min=".01" max={maxDimension} step="any" value={width} onChange={e=>setWidth(e.target.value)} className={field} aria-invalid={!positive(width,maxDimension)||Number(width)<.01}/></label>
        <label className="grid gap-2">Print height ({unit})<input type="number" min=".01" max={maxDimension} step="any" value={height} onChange={e=>setHeight(e.target.value)} className={field} aria-invalid={!positive(height,maxDimension)||Number(height)<.01}/></label>
      </div>
      <div aria-live="polite" className="mt-6 rounded-xl border border-border bg-background p-5">
        {requiredWidth!==null && requiredHeight!==null ? <>
          <p className="text-sm text-muted-foreground">Minimum calculated raster dimensions at your target PPI</p>
          <p className="mt-2 break-words font-serif text-3xl text-primary">{display(requiredWidth)} × {display(requiredHeight)} px</p>
          <p className="mt-2 text-sm text-muted-foreground">{display(requiredWidth * requiredHeight / 1_000_000)} megapixels · each dimension rounded up to a whole pixel</p>
        </> : <p role="status">Enter positive print dimensions from 0.01 {unit} up to {display(maxDimension)} {unit}, and a target PPI from 1 to 2,400.</p>}
      </div>
    </section>

    <section className="mt-8 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="effective-ppi-heading">
      <h2 id="effective-ppi-heading" className="font-serif text-3xl">2. Check your existing image resolution</h2>
      <p className="mt-3 text-muted-foreground">Enter the actual pixel width and height shown in your image properties. The calculator uses the print size from step 1 to estimate effective PPI.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Image width (pixels)<input type="number" min="1" max="10000000" step="1" value={pixelWidth} onChange={e=>setPixelWidth(e.target.value)} className={field} aria-invalid={!wholePixels(pixelWidth)}/></label>
        <label className="grid gap-2">Image height (pixels)<input type="number" min="1" max="10000000" step="1" value={pixelHeight} onChange={e=>setPixelHeight(e.target.value)} className={field} aria-invalid={!wholePixels(pixelHeight)}/></label>
      </div>
      <div aria-live="polite" className="mt-6 grid gap-4 rounded-xl border border-border bg-background p-5 sm:grid-cols-2">
        {pixelsValid ? <>
          <div><p className="text-sm text-muted-foreground">Exact image aspect ratio</p><p className="mt-2 break-words font-serif text-2xl">{display(Number(pixelWidth)/ratioDivisor)}:{display(Number(pixelHeight)/ratioDivisor)}</p><p className="mt-2 text-sm text-muted-foreground">{display(Number(pixelWidth)/Number(pixelHeight))}:1 width-to-height</p></div>
          <div><p className="text-sm text-muted-foreground">Effective PPI at the entered print size</p>
            {xPpi!==null && yPpi!==null ? <><p className="mt-2 font-serif text-2xl">{display(xPpi)} × {display(yPpi)} PPI</p><p className="mt-2 text-sm text-muted-foreground">Horizontal × vertical, assuming the full image fills the stated print dimensions.</p></> : <p className="mt-2 text-sm">Enter a valid print size above.</p>}
          </div>
          {scaleMismatch&&<p className="text-sm text-muted-foreground sm:col-span-2">Your image and print aspect ratios differ by more than 1%. Preserve proportions by cropping or padding rather than stretching the image. Cropping can change the effective resolution.</p>}
          {xPpi!==null && yPpi!==null && targetValid && <p className="text-sm sm:col-span-2">{Math.min(xPpi,yPpi)>=Number(ppi)?'Both calculated axes meet the selected PPI target, before any cropping.':'At least one calculated axis is below the selected PPI target. A smaller print or a higher-resolution source may help.'}</p>}
        </> : <p role="status" className="sm:col-span-2">Enter whole-number pixel dimensions between 1 and 10,000,000.</p>}
      </div>
    </section>

    <section className="mt-12 space-y-5" aria-labelledby="resolution-guide">
      <h2 id="resolution-guide" className="font-serif text-3xl">How to calculate print resolution</h2>
      <p className="text-muted-foreground">For raster artwork, multiply the intended width and height in inches by your target PPI. Divide centimetres by 2.54 or millimetres by 25.4 to convert to inches. To find effective PPI, divide the existing image’s pixel dimension by the print dimension in inches.</p>
      <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-left text-sm"><caption className="sr-only">Pixel requirements at 300 PPI, rounded up</caption><thead className="bg-card"><tr><th scope="col" className="p-3">Print size</th><th scope="col" className="p-3">Pixel dimensions at 300 PPI</th></tr></thead><tbody className="divide-y divide-border">
        <tr><th scope="row" className="p-3 font-medium">4 × 6 inches</th><td className="p-3">1,200 × 1,800</td></tr>
        <tr><th scope="row" className="p-3 font-medium">8 × 10 inches</th><td className="p-3">2,400 × 3,000</td></tr>
        <tr><th scope="row" className="p-3 font-medium">A4 (210 × 297 mm)</th><td className="p-3">2,481 × 3,508</td></tr>
        <tr><th scope="row" className="p-3 font-medium">A3 (297 × 420 mm)</th><td className="p-3">3,508 × 4,961</td></tr>
      </tbody></table></div>
      <p className="text-sm text-muted-foreground">Examples exclude bleed and trim allowances and use 300 PPI as an illustration, not a universal print requirement. Ask your printer for the final artwork specifications, including colour space, bleed and raster resolution.</p>
      <h3 className="font-serif text-2xl">Frequently asked questions</h3>
      <article><h4 className="font-medium">What is the difference between DPI and PPI?</h4><p className="mt-2 text-muted-foreground">PPI describes pixels per inch of a raster image at its intended print size. DPI refers to dots per inch produced by a printing device. They are often used interchangeably in everyday design requests, but they are not the same measurement.</p></article>
      <article><h4 className="font-medium">Will changing DPI metadata improve image quality?</h4><p className="mt-2 text-muted-foreground">No. Changing the resolution metadata alone does not create new pixel detail. The calculator reports dimensions and effective resolution, but does not change your files or their metadata.</p></article>
      <article><h4 className="font-medium">Can I use this calculator to check an image’s aspect ratio?</h4><p className="mt-2 text-muted-foreground">Yes. Enter the actual pixel width and height in step 2 to see the simplified width-to-height ratio. For example, 1,920 × 1,080 pixels simplifies to 16:9.</p></article>
      <article><h4 className="font-medium">Do I always need 300 PPI?</h4><p className="mt-2 text-muted-foreground">No. Suitable image resolution depends on the printing process, viewing distance, image content and supplier requirements. The number alone does not guarantee print quality.</p></article>
      <div className="flex flex-wrap gap-4 pt-2"><a href="/image-resizer" className="text-primary underline">Resize an image to pixel dimensions →</a><a href="/social-image-size-planner" className="text-primary underline">Explore social artwork aspect ratios →</a><a href="/services/print-packaging" className="text-primary underline">Discuss professional print artwork →</a></div>
    </section>
  </main><SiteFooter/></>;
}
