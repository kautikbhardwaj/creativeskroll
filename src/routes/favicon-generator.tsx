import { createFileRoute } from '@tanstack/react-router';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { EXPIRY_MS, MAX_DECODED_PIXELS, MAX_INPUT_BYTES, fitRect } from '@/lib/image-toolkit';
import { useEffect, useRef, useState } from 'react';

export const Route = createFileRoute('/favicon-generator')({
  staticData: { seo: {
    title: 'Free PNG Favicon Generator Online | Creative Skroll',
    description: 'Turn a JPG, PNG or WebP into 16, 32, 48, 180, 192 and 512 pixel PNG icons. Fit or crop your logo privately in your browser.',
  } },
  component: FaviconGenerator,
});

const iconSizes = [16, 32, 48, 180, 192, 512] as const;
type IconSize = typeof iconSizes[number];
type Fit = 'contain' | 'cover';
type Icon = { size: IconSize; url: string; bytes: number; filename: string };
const supportedTypes = ['image/png', 'image/jpeg', 'image/webp'];
const field = 'w-full rounded-xl border border-border bg-background px-4 py-3';

async function decodeSource(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch { /* Use the native image decoder if bitmap encoding is unavailable. */ }
  }
  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  function close() { img.src = ''; URL.revokeObjectURL(objectUrl); }
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode that image. Try another JPG, PNG or WebP.'));
      img.src = objectUrl;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close };
  } catch (error) {
    close();
    throw error;
  }
}

async function validRaster(file: File) {
  // Validate the selected bytes, not just the filename or MIME claim.
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => header[index] === value);
  const jpg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const webp = String.fromCharCode(...header.slice(0, 4)) === 'RIFF' && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
  return png || jpg || webp;
}

function FaviconGenerator() {
  const [file, setFile] = useState<File | null>(null);
  const [fit, setFit] = useState<Fit>('contain');
  const [icons, setIcons] = useState<Icon[]>([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const urls = useRef<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const alive = useRef(false);
  const running = useRef(false);

  function release() {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }

  function clearResults() {
    release();
    setIcons([]);
    setStatus('');
  }

  function reset() {
    generation.current++;
    running.current = false;
    clearResults();
    setFile(null);
    setBusy(false);
    if (picker.current) picker.current.value = '';
  }

  useEffect(() => {
    alive.current = true;
    function clearOnLeave() { reset(); }
    window.addEventListener('pagehide', clearOnLeave);
    return () => {
      window.removeEventListener('pagehide', clearOnLeave);
      alive.current = false;
      generation.current++;
      running.current = false;
      release();
    };
  }, []);

  function expire() {
    if (timer.current !== null) return;
    timer.current = setTimeout(() => {
      if (!alive.current) return;
      reset();
      setStatus('Temporary icons and selected image cleared. Downloads remain on your device.');
    }, EXPIRY_MS);
  }

  async function generate() {
    if (!file || running.current) return;
    running.current = true;
    const current = ++generation.current;
    const isCurrent = () => alive.current && generation.current === current;
    clearResults();
    setBusy(true);
    setStatus('Generating PNG icons…');
    const generated: Icon[] = [];
    let decoded: Awaited<ReturnType<typeof decodeSource>> | null = null;
    let canvas: HTMLCanvasElement | null = null;
    try {
      if (!file.size || file.size > MAX_INPUT_BYTES) throw new Error('Choose a non-empty image up to 25 MB.');
      if (!await validRaster(file)) throw new Error('Choose a JPG, PNG or WebP image.');
      if (!isCurrent()) return;
      decoded = await decodeSource(file);
      if (!isCurrent()) return;
      if (!decoded.width || !decoded.height || decoded.width * decoded.height > MAX_DECODED_PIXELS) throw new Error('The image exceeds the 40 megapixel input limit.');
      canvas = document.createElement('canvas');
      for (const size of iconSizes) {
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas image processing is unavailable in this browser.');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const rect = fitRect(decoded.width, decoded.height, size, size, fit);
        ctx.drawImage(decoded.source, rect.x, rect.y, rect.width, rect.height);
        const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, 'image/png'));
        if (!isCurrent()) return;
        if (!blob || blob.type !== 'image/png') throw new Error('Could not encode PNG icons in this browser.');
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        generated.push({ size, url, bytes: blob.size, filename: 'favicon-' + size + 'x' + size + '.png' });
      }
      if (isCurrent()) {
        setIcons(generated);
        setStatus('Six PNG icons ready to preview and download.');
      }
    } catch (error) {
      if (isCurrent()) {
        release();
        setStatus(error instanceof Error ? error.message : 'Could not generate the icons.');
      }
    } finally {
      decoded?.close();
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (isCurrent()) {
        running.current = false;
        setBusy(false);
      }
    }
  }

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-sm text-primary underline">← All SkrollKit tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">SkrollKit · by Creative Skroll</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">PNG favicon <span className="italic text-gold">generator.</span></h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Create a set of square PNG icons from your logo or image. Choose a transparent fit or a centred crop, then download each of the six sizes individually. No account or upload is needed.</p>
    <section className="mt-10 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9" aria-label="Favicon generator controls">
      <label className="grid gap-2">Choose a JPG, PNG or WebP image (up to 25 MB)
        <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" disabled={busy} className={field} onChange={event => {
          clearResults();
          const selected = event.target.files?.[0] ?? null;
          if (selected && (!selected.size || selected.size > MAX_INPUT_BYTES || (selected.type && !supportedTypes.includes(selected.type)))) {
            setFile(null);
            event.target.value = '';
            setStatus('Choose a non-empty JPG, PNG or WebP image up to 25 MB.');
          } else {
            setFile(selected);
            if (selected) setStatus('Selected ' + selected.name + '.');
          }
        }}/>
      </label>
      <label className="grid gap-2">Image fit
        <select value={fit} disabled={busy} className={field} onChange={event => {
          clearResults();
          setFit(event.target.value === 'cover' ? 'cover' : 'contain');
        }}>
          <option value="contain">Fit entire image (transparent padding)</option>
          <option value="cover">Fill square (centred crop)</option>
        </select>
        <span className="text-xs text-muted-foreground">Fit preserves the entire logo; crop removes parts outside the square. Both options retain transparency where the source contains it.</span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={generate} disabled={!file || busy} className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-50">{busy ? 'Generating…' : 'Generate six PNG icons'}</button>
        <button type="button" onClick={() => { reset(); setStatus('Temporary icons cleared.'); }} className="rounded-full border border-border px-6 py-3">Clear images</button>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {icons.length > 0 && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {icons.map(icon => <article key={icon.size} className="rounded-xl border border-border bg-background p-4">
          <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg" style={{backgroundColor:'#eeeeee',backgroundImage:'linear-gradient(45deg,#cccccc 25%,transparent 25%),linear-gradient(-45deg,#cccccc 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#cccccc 75%),linear-gradient(-45deg,transparent 75%,#cccccc 75%)',backgroundSize:'16px 16px',backgroundPosition:'0 0,0 8px,8px -8px,-8px 0'}}>
            <img src={icon.url} alt={icon.size + ' by ' + icon.size + ' pixel icon preview'} width={icon.size} height={icon.size} className="max-h-24 max-w-full object-contain" style={{width:Math.min(icon.size,96),height:Math.min(icon.size,96)}}/>
          </div>
          <h2 className="mt-3 font-medium">{icon.size} × {icon.size} px</h2>
          <p className="mt-1 text-xs text-muted-foreground">PNG · {icon.bytes.toLocaleString()} bytes ({(icon.bytes/1024).toFixed(1)} KB)</p>
          <a href={icon.url} download={icon.filename} onClick={expire} className="mt-4 inline-block rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">Download {icon.size} × {icon.size} PNG</a>
        </article>)}
      </div>}
      <p className="text-xs text-muted-foreground">The image and icons are processed locally. No server upload or image database. A generated batch is cleared ten minutes after its first download while this page is open, when you clear it, or when you leave. Browser suspension may delay timers. Downloaded files remain on your device.</p>
    </section>
    <section className="mt-10 space-y-5">
      <h2 className="font-serif text-3xl">Which favicon size should I use?</h2>
      <p className="text-muted-foreground">Start with a clear, square logo that is legible at small sizes. These six PNG exports cover common browser tab, touch icon and larger web app icon use cases. Platforms may have additional requirements, so check your destination before installing an icon.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-border p-4"><h3 className="font-medium">16, 32 and 48 pixels</h3><p className="mt-2 text-muted-foreground">Small icons for browser tab and bookmark contexts. Simplify your mark so it remains recognizable in the smallest preview.</p></article>
        <article className="rounded-xl border border-border p-4"><h3 className="font-medium">180, 192 and 512 pixels</h3><p className="mt-2 text-muted-foreground">Larger square touch and web app icon sizes. Check your site's manifest or platform settings before choosing an image.</p></article>
      </div>
      <h2 className="font-serif text-3xl">Frequently asked questions</h2>
      <h3 className="font-medium">Does this create an ICO file?</h3><p className="text-muted-foreground">No. This tool creates six separate PNG files only. It does not create an ICO archive, install icons on your site or generate a web app manifest.</p>
      <h3 className="font-medium">Can my favicon have a transparent background?</h3><p className="text-muted-foreground">Yes. Transparent input pixels are kept in PNG, and Fit adds transparent padding when the original is not square.</p>
      <h3 className="font-medium">Can I make a favicon from a website logo?</h3><p className="text-muted-foreground">Select a JPG, PNG or WebP logo that you own or are allowed to use. For legibility, use a simple logo symbol and inspect all previews before adding the files to your website.</p>
      <div className="flex flex-wrap gap-5"><a href="/image-resizer" className="text-primary underline">Free image resizer →</a><a href="/services/brand-identity" className="text-primary underline">Professional brand identity →</a></div>
    </section>
  </main><SiteFooter/></>;
}
