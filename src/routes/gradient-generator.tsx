import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { contrastRatio } from '@/lib/design-math';

export const Route = createFileRoute('/gradient-generator')({
  staticData: { seo: {
    title: 'Free CSS Gradient Generator | Creative Skroll',
    description: 'Create two- or three-colour linear gradients with custom angles and colour stops. Preview your gradient and copy CSS free in your browser.',
  } },
  component: GradientGenerator,
});

type Stop = { color: string; position: number };
const initialStops: Stop[] = [
  { color: '#1A1A1A', position: 0 },
  { color: '#735A37', position: 50 },
  { color: '#C19A52', position: 100 },
];
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3';
const action = 'rounded-full border border-border px-5 py-3 text-sm';

function GradientGenerator() {
  const [stops, setStops] = useState<Stop[]>(initialStops.map(stop => ({ ...stop })));
  const [three, setThree] = useState(false);
  const [angle, setAngle] = useState(135);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [copyStatus, setCopyStatus] = useState('');
  const activeIndices = three ? [0, 1, 2] : [0, 2];
  const activeStops = activeIndices.map(i => stops[i]);
  const gradient = `linear-gradient(${angle}deg, ${activeStops.map(s => `${s.color.toUpperCase()} ${s.position}%`).join(', ')})`;
  const css = `background: ${gradient};`;
  const updateColor = (index: number, color: string) => {
    setStops(previous => previous.map((s, i) => i === index ? { ...s, color } : s));
    setCopyStatus('');
  };
  const updatePosition = (index: number, position: number) => {
    if (!Number.isFinite(position)) return;
    setStops(previous => previous.map((s, i) => {
      if (i !== index) return s;
      // Clamp the active stops to maintain ascending CSS positions. Hidden middle
      // stop is re-clamped when the three-colour mode is enabled.
      const lower = index === 0 ? 0 : previous[0].position;
      const upper = index === 2 ? 100 : previous[2].position;
      const min = three && index === 2 ? previous[1].position : lower;
      const max = three && index === 0 ? previous[1].position : upper;
      return { ...s, position: Math.max(min, Math.min(max, Math.round(position))) };
    }));
    setCopyStatus('');
  };
  const changeMode = (enabled: boolean) => {
    if (enabled) setStops(previous => previous.map((s, i) => i === 1 ? { ...s, position: Math.max(previous[0].position, Math.min(previous[2].position, s.position)) } : s));
    setThree(enabled);
    setCopyStatus('');
  };
  const reset = () => {
    setStops(initialStops.map(s => ({ ...s })));
    setThree(false);
    setAngle(135);
    setTextColor('#FFFFFF');
    setCopyStatus('');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(css); setCopyStatus('CSS copied.'); }
    catch { setCopyStatus('Copy unavailable. Select the CSS text below and copy it manually.'); }
  };

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">CSS gradient generator</h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Create a linear colour gradient for a website, banner or design mockup. Choose two or three colours, adjust the direction and stop positions, preview the result and copy the CSS. No uploads or sign-up required.</p>

    <section className="mt-10 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="gradient-heading">
      <h2 id="gradient-heading" className="font-serif text-3xl">Customize your gradient</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <label className="grid gap-2">Number of colours<select className={field} value={three ? '3' : '2'} onChange={e=>changeMode(e.target.value==='3')}><option value="2">Two colours</option><option value="3">Three colours</option></select></label>
        <label className="grid gap-2">Gradient angle: {angle}°<input className="accent-primary" type="range" min="0" max="360" step="1" value={angle} onChange={e=>{setAngle(Number(e.target.value));setCopyStatus('')}}/><span className="text-xs text-muted-foreground">0° points up, 90° points right, 180° points down.</span></label>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {activeIndices.map((index, i)=><fieldset key={index} className="grid gap-3 rounded-xl border border-border bg-background p-4">
          <legend className="px-1 font-medium">Colour {i+1}</legend>
          <label className="grid gap-2">Choose colour {i+1}<input type="color" value={stops[index].color.toLowerCase()} onChange={e=>updateColor(index,e.target.value)} className="h-14 w-full rounded-lg border border-border bg-background"/><span className="font-mono text-sm">{stops[index].color.toUpperCase()}</span></label>
          <label className="grid gap-2">Stop {i+1}: {stops[index].position}%<input className="accent-primary" type="range" min={i===0?0:stops[activeIndices[i-1]].position} max={i===activeIndices.length-1?100:stops[activeIndices[i+1]].position} step="1" value={stops[index].position} onChange={e=>updatePosition(index,Number(e.target.value))}/></label>
        </fieldset>)}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Stop positions stay in ascending order. Equal positions create a sharp boundary instead of a smooth transition.</p>

      <h3 className="mt-8 font-serif text-2xl">Gradient preview</h3>
      <label className="mt-4 flex flex-wrap items-center gap-3">Preview text colour<input className="h-12 w-20 rounded border border-border" type="color" value={textColor.toLowerCase()} onChange={e=>setTextColor(e.target.value)}/><span className="font-mono text-sm">{textColor.toUpperCase()}</span></label>
      <div role="img" aria-label="Custom gradient preview" className="mt-4 flex min-h-56 items-center justify-center rounded-2xl p-6" style={{ background: gradient, color: textColor }}>
        <p aria-hidden="true" className="text-center text-3xl font-bold md:text-5xl">Your gradient</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {activeStops.map((stop, i)=><div className="rounded-xl border border-border p-3" key={i}>
          <div className="mb-2 h-7 rounded border border-border" style={{background:stop.color}} aria-hidden="true"/>
          <p className="text-sm">Text against colour {i+1}</p>
          <p className="font-mono font-medium">{contrastRatio(textColor, stop.color).toFixed(2)}:1</p>
        </div>)}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">These indicative ratios compare the text colour with each individual stop, not every intermediate colour or text location. They are not a full contrast or accessibility test of this gradient.</p>

      <div className="mt-8">
        <label className="grid gap-2">Generated CSS<textarea readOnly rows={3} className={`${field} resize-y font-mono text-sm`} value={css} onFocus={e=>e.target.select()}/></label>
        <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={copy} className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Copy CSS</button><button type="button" onClick={reset} className={action}>Reset gradient</button></div>
        <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground">{copyStatus}</p>
      </div>
    </section>

    <section className="mt-12 space-y-5" aria-labelledby="guide-heading">
      <h2 id="guide-heading" className="font-serif text-3xl">How to use a CSS linear gradient</h2>
      <p className="text-muted-foreground">A CSS linear gradient makes a transition along a straight line between colour stops. Copy the generated background declaration and paste it into the CSS rule for your section, card or banner. Set the angle to control the direction, and move the colour stops to control where each colour appears.</p>
      <h3 className="font-serif text-2xl">Tips for readable gradient backgrounds</h3>
      <ul className="list-disc space-y-2 pl-5 text-muted-foreground"><li>Choose colours that work with your brand palette and match the surrounding layout.</li><li>Check readability where text actually appears at different screen sizes, especially when the gradient contains both light and dark colours.</li><li>If contrast varies too much, place text over a solid background or an opaque panel. A gradient should not be the only way to communicate a status or important distinction.</li></ul>
      <div className="flex flex-wrap gap-4"><a href="/color-palette-generator" className="text-primary underline">Explore colour palette generator →</a><a href="/color-contrast-checker" className="text-primary underline">Check two solid colours →</a><a href="/services/brand-identity" className="text-primary underline">Discuss brand identity design →</a></div>
      <h3 className="font-serif text-2xl">Frequently asked questions</h3>
      <article><h4 className="font-medium">Can I make a three-colour gradient?</h4><p className="mt-2 text-muted-foreground">Yes. Select three colours, choose the middle colour and adjust all three stop positions. The preview and CSS update immediately.</p></article>
      <article><h4 className="font-medium">What is a CSS gradient colour stop?</h4><p className="mt-2 text-muted-foreground">A colour stop associates a colour with a position along the gradient line, such as 40%. Moving stops changes the relative amount of each colour and the length of the transitions.</p></article>
      <article><h4 className="font-medium">Does this generate a gradient image file?</h4><p className="mt-2 text-muted-foreground">No. The generator outputs CSS for a linear gradient, so websites can render it directly without an external image. Use the preview as a visual reference in other design software.</p></article>
    </section>
  </main><SiteFooter/></>;
}
