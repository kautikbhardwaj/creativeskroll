import { useEffect, useRef, useState } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { imageTools, type ImageToolInfo } from '@/data/image-tools';
import { EXPIRY_MS, MAX_BATCH_BYTES, MAX_INPUT_BYTES, formats, processImage, type ImageFit, type OutputFormat, type ProcessedImage } from '@/lib/image-toolkit';

const fieldClass = 'w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground';
const buttonClass = 'rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50';

type Result = Omit<ProcessedImage, 'blob'> & { id: string; url: string; size: number; downloaded: boolean };
const MAX_RESULT_BYTES = 100 * 1024 * 1024;
const sizeLabel = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;

export function LocalImageTool({ tool }: { tool: ImageToolInfo }) {
  const multiple = tool.mode === 'bulk';
  const converter = tool.mode === 'convert';
  const youtube = tool.mode === 'youtube';
  const documentPhoto = tool.mode === 'document';
  const preset = tool.mode === 'square' || tool.mode === 'reel' || youtube;
  const presets = youtube ? [[640,360],[1280,720],[1920,1080],[2560,1440]] : tool.mode === 'square' ? [[512,512],[800,800],[1080,1080],[1200,1200],[2048,2048]] : [[540,960],[720,1280],[1080,1920],[1440,2560],[2160,3840]];
  const [files, setFiles] = useState<File[]>([]);
  const [width, setWidth] = useState(youtube ? 1280 : documentPhoto ? 300 : tool.mode === 'reel' || tool.mode === 'square' ? 1080 : 1200);
  const [height, setHeight] = useState(youtube ? 720 : documentPhoto ? 400 : tool.mode === 'reel' ? 1920 : tool.mode === 'square' ? 1080 : 1200);
  const [format, setFormat] = useState<OutputFormat>(youtube || documentPhoto ? 'image/jpeg' : 'image/webp');
  const [quality, setQuality] = useState(85);
  const [fit, setFit] = useState<ImageFit>(youtube ? 'cover' : 'contain');
  const [background, setBackground] = useState(documentPhoto ? '#ffffff' : 'transparent');
  const [customBackground, setCustomBackground] = useState('#ffffff');
  const [constrain, setConstrain] = useState(!preset && !converter && !documentPhoto);
  const [keepSize, setKeepSize] = useState(converter);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const urls = useRef(new Map<string, string>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const expiry = useRef(new Map<string, number>());
  const generation = useRef(0);

  function clearResources() {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    expiry.current.clear();
    for (const url of urls.current.values()) URL.revokeObjectURL(url);
    urls.current.clear();
  }

  function expireResult(id: string) {
    const url = urls.current.get(id);
    if (url) URL.revokeObjectURL(url);
    urls.current.delete(id);
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    expiry.current.delete(id);
    setResults(previous => previous.filter(item => item.id !== id));
    setStatus('A downloaded result was cleared after ten minutes.');
  }

  useEffect(() => {
    function expireOverdue() {
      for (const [id, deadline] of expiry.current.entries()) {
        if (deadline <= Date.now()) expireResult(id);
      }
    }
    function clearOnPageHide() {
      generation.current++;
      clearResources();
      setFiles([]);
      setResults([]);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
    window.addEventListener('focus', expireOverdue);
    window.addEventListener('pagehide', clearOnPageHide);
    document.addEventListener('visibilitychange', expireOverdue);
    return () => {
      generation.current++;
      clearResources();
      window.removeEventListener('focus', expireOverdue);
      window.removeEventListener('pagehide', clearOnPageHide);
      document.removeEventListener('visibilitychange', expireOverdue);
    };
  }, []);

  function clearOutputs() {
    clearResources();
    setResults([]);
    setErrors([]);
    setStatus('');
  }

  function resetAll() {
    generation.current++;
    clearOutputs();
    setFiles([]);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
    setStatus('All selected files and results cleared.');
  }

  function selectFiles(selected: File[]) {
    generation.current++;
    clearOutputs();
    setFiles([]);
    if (!selected.length) return;
    if (selected.length > 10 || (!multiple && selected.length > 1)) {
      setErrors([multiple ? 'Choose at most ten images.' : 'Choose one image.']);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (selected.some(file => !file.size || file.size > MAX_INPUT_BYTES)) {
      setErrors(['Each file must be non-empty and no larger than 25 MB.']);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (selected.reduce((bytes, file) => bytes + file.size, 0) > MAX_BATCH_BYTES) {
      setErrors(['The combined file size must be 60 MB or less.']);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setFiles(selected);
    setStatus(`${selected.length} image${selected.length === 1 ? '' : 's'} selected.`);
  }

  async function run() {
    if (!files.length || busy) return;
    const runId = ++generation.current;
    const inputFiles = [...files];
    clearOutputs();
    setBusy(true);
    setStatus('Preparing image processing…');
    const failures: string[] = [];
    let bytes = 0;
    let count = 0;
    for (const [index, file] of inputFiles.entries()) {
      if (generation.current !== runId) return;
      setStatus(`Processing ${index + 1} of ${inputFiles.length}…`);
      try {
        const output = await processImage(file, {
          width, height, format, quality, fit,
          background: background === 'custom' ? customBackground : background,
          keepOriginalSize: converter && keepSize,
          constrain: converter ? !keepSize : !preset && constrain,
        }, tool.mode);
        if (generation.current !== runId) return;
        if (bytes + output.blob.size > MAX_RESULT_BYTES) throw new Error('Result would exceed this session’s combined 100 MB output limit. Try fewer files or smaller dimensions.');
        const id = `${runId}-${index}`;
        const url = URL.createObjectURL(output.blob);
        urls.current.set(id, url);
        bytes += output.blob.size;
        count++;
        const { blob, ...properties } = output;
        setResults(previous => [...previous, { ...properties, id, url, size: blob.size, downloaded: false }]);
      } catch (error) {
        if (generation.current !== runId) return;
        failures.push(`${file.name}: ${error instanceof Error ? error.message : 'Unable to process this image.'}`);
      }
    }
    if (generation.current !== runId) return;
    setErrors(failures);
    setBusy(false);
    setStatus(count ? `${count} image${count === 1 ? '' : 's'} ready to download.` : 'No results created. Check the error and try another file.');
  }

  function onDownload(result: Result) {
    if (timers.current.has(result.id)) return;
    setFiles([]);
    if (inputRef.current) inputRef.current.value = '';
    setResults(previous => previous.map(item => item.id === result.id ? { ...item, downloaded: true } : item));
    expiry.current.set(result.id, Date.now() + EXPIRY_MS);
    timers.current.set(result.id, setTimeout(() => expireResult(result.id), EXPIRY_MS));
  }

  function choosePreset(value: string) {
    const [w, h] = value.split('x').map(Number);
    setWidth(w);
    setHeight(h);
  }
  const dimensionInputs = (!converter || !keepSize) && !preset;
  const lossy = formats.find(item => item.value === format)?.lossy;
  const opaque = format === 'image/jpeg' || format === 'image/bmp';

  return <><SiteNav/><main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-6 pt-36 pb-24 md:px-10">
    <a href="/tools" className="text-primary underline">All free design tools</a>
    <p className="mt-5 text-xs uppercase tracking-widest text-primary">Free online image tool · No sign-up</p>
    <h1 className="mt-4 font-serif text-5xl md:text-7xl">{tool.name}</h1>
    <p className="mt-5 max-w-3xl text-lg text-muted-foreground">{tool.intro}</p>
    <section className="mt-9 grid gap-6 rounded-3xl border border-border bg-card p-6 md:p-9" aria-labelledby="image-editor-heading">
      <h2 id="image-editor-heading" className="font-serif text-3xl">Make your image</h2>
      <p className="text-sm text-muted-foreground">Files are processed on your device, not uploaded to a server. Select {multiple ? 'up to ten raster images (60 MB total)' : 'one raster image'}; 25 MB per file, 40 megapixels per input. The maximum output size is 4096 × 4096 pixels.</p>
      <label className="grid gap-2">Choose {multiple ? 'images' : 'an image'}<input ref={inputRef} type="file" className={fieldClass} disabled={busy} multiple={multiple} accept="image/*,.avif,.heic,.heif,.tif,.tiff" onChange={event=>selectFiles(Array.from(event.target.files ?? []))}/></label>
      {files.length>0&&<ul className="space-y-1 break-words text-xs text-muted-foreground" aria-label="Selected files">{files.map((file,i)=><li key={i}>{file.name} · {sizeLabel(file.size)}</li>)}</ul>}

      {preset && <label className="grid gap-2">Select {youtube?'16:9 thumbnail':tool.mode==='square'?'square':'vertical'} size
        <select className={fieldClass} value={`${width}x${height}`} disabled={busy} onChange={event=>choosePreset(event.target.value)}>
          {presets.map(([w,h])=><option key={w} value={`${w}x${h}`}>{w} × {h} px</option>)}
        </select>
      </label>}
      {converter&&<label className="flex items-start gap-3"><input type="checkbox" checked={keepSize} disabled={busy} onChange={event=>setKeepSize(event.target.checked)} className="mt-1 accent-primary"/> Keep original dimensions (up to 4096 px per side)</label>}
      {documentPhoto&&<aside className="rounded-xl border border-border p-4 text-sm text-muted-foreground"><strong>Match your form’s instructions:</strong> Enter its exact dimensions below, choose an output format and check the preview and file size before submitting. The initial dimensions are examples, not official requirements. Use an existing photograph or signature image that you have permission to use.</aside>}
      {dimensionInputs&&<>
        {!converter&&!documentPhoto&&<label className="grid gap-2">Resize mode
          <select value={constrain?'max':'exact'} disabled={busy} className={fieldClass} onChange={event=>setConstrain(event.target.value==='max')}>
            <option value="max">Maximum dimensions (keep proportions; no enlargement)</option>
            <option value="exact">Exact size (fit, crop or stretch)</option>
          </select>
        </label>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2">{constrain||converter?'Maximum width':'Width'} (px)<input type="number" min={1} max={4096} step={1} disabled={busy} value={width} onChange={event=>setWidth(Number(event.target.value))} className={fieldClass}/></label>
          <label className="grid gap-2">{constrain||converter?'Maximum height':'Height'} (px)<input type="number" min={1} max={4096} step={1} disabled={busy} value={height} onChange={event=>setHeight(Number(event.target.value))} className={fieldClass}/></label>
        </div>
      </>}
      {(preset||(!converter&&!constrain))&&<label className="grid gap-2">How should the image fit?
        <select value={fit} disabled={busy} className={fieldClass} onChange={event=>setFit(event.target.value as ImageFit)}>
          <option value="contain">Fit entire image (padding; preserve proportions)</option>
          <option value="cover">Fill canvas (centre crop; preserve proportions)</option>
          {!preset&&!documentPhoto&&<option value="stretch">Stretch to exact size (may distort image)</option>}
        </select>
      </label>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">Output format<select value={format} disabled={busy} className={fieldClass} onChange={event=>setFormat(event.target.value as OutputFormat)}>{formats.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="grid gap-2">Background / padding<select value={background} disabled={busy} className={fieldClass} onChange={event=>setBackground(event.target.value)}>
          <option value="transparent">{opaque?'White when transparency exists':'Transparent'}</option>
          <option value="#ffffff">White</option><option value="#000000">Black</option><option value="custom">Custom colour</option>
        </select></label>
      </div>
      {background==='custom'&&<label className="grid gap-2">Custom background colour <input type="color" disabled={busy} value={customBackground} onChange={event=>setCustomBackground(event.target.value)} className="h-12 w-full"/></label>}
      {lossy&&<label className="grid gap-2">Export quality: {quality}%<input type="range" value={quality} min={10} max={100} step={5} disabled={busy} onChange={event=>setQuality(Number(event.target.value))} className="accent-primary"/></label>}
      <p className="text-sm text-muted-foreground">Only browser-supported raster images are accepted. GIF and animated formats export as still images. Original metadata is not intentionally retained, and SVG, PDF and videos are unsupported.</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={run} disabled={busy||!files.length||(dimensionInputs&&(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096))} className={buttonClass}>{busy?'Processing…':converter?'Convert image':multiple?'Resize images':'Create image'}</button><button type="button" onClick={resetAll} className="rounded-full border border-border px-6 py-3">Clear all</button></div>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</p>
      {errors.length>0&&<ul role="alert" className="list-disc space-y-2 pl-5 text-sm text-destructive">{errors.map((error,i)=><li className="break-words" key={i}>{error}</li>)}</ul>}
      {results.length>0&&<div className="grid gap-4 sm:grid-cols-2" aria-label="Processed images">{results.map(result=><article key={result.id} className="min-w-0 rounded-xl border border-border bg-background p-4">
        <img src={result.url} alt={`Processed preview, ${result.width} × ${result.height} pixels`} loading="lazy" decoding="async" className="h-56 w-full rounded-lg object-contain"/>
        <p className="mt-3 break-words font-medium">{result.filename}</p>
        <p className="mt-2 text-sm text-muted-foreground">{result.width} × {result.height} px · {sizeLabel(result.size)}<br/>Original: {sizeLabel(result.originalSize)}</p>
        {busy?<p className="mt-4 text-sm text-muted-foreground">Waiting for the rest of the batch…</p>:<a href={result.url} download={result.filename} onClick={()=>onDownload(result)} className="mt-4 inline-block rounded-full bg-primary px-5 py-3 text-primary-foreground">Download image</a>}
        {result.downloaded&&<p className="mt-2 text-xs text-muted-foreground">Preview will be cleared ten minutes after the first download click, or sooner if you leave or reset.</p>}
      </article>)}</div>}
    </section>

    <section className="mt-10 rounded-2xl border border-border p-6">
      <h2 className="font-serif text-3xl">Private processing and automatic cleanup</h2>
      <p className="mt-3 text-muted-foreground">We do not send or store your image in a database. It stays in your browser’s temporary memory. The source selection is cleared on the first download click. Each downloadable preview and its temporary object URL are cleared ten minutes after its first download click, or sooner when you clear the editor, select a replacement file, or leave the page. Timers may be deferred by your browser while the tab is suspended. Downloaded copies remain on your device; we cannot delete them.</p>
      <p className="mt-3"><a href="/privacy" className="text-primary underline">Read our privacy notice</a></p>
    </section>
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">How to use this tool</h2>
      <ol className="list-decimal space-y-2 pl-5 text-muted-foreground"><li>Choose {multiple?'your images':'an image'} from your device.</li><li>Select the output dimensions, format and any fitting or quality options.</li><li>Create the result, check its preview and download it.</li></ol>
      <p><strong>Practical example:</strong> {tool.useCase}</p>
      <ul className="list-disc space-y-2 pl-5 text-muted-foreground">{tool.tips.map(tip=><li key={tip}>{tip}</li>)}</ul>
    </section>
    {converter && <section className="mt-10 space-y-5" aria-labelledby="format-guide-heading">
      <h2 id="format-guide-heading" className="font-serif text-3xl">JPG vs PNG vs WebP vs AVIF: which image format should you choose?</h2>
      <p className="text-muted-foreground">Choose JPG for ordinary photos and broad compatibility, PNG for sharp graphics or transparent backgrounds, and WebP or AVIF for efficient website imagery when the destination supports them. Use BMP only when a specific workflow requires it.</p>
      <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[36rem] text-left text-sm"><caption className="sr-only">Image format comparison</caption><thead className="bg-card"><tr><th scope="col" className="p-3">Format</th><th scope="col" className="p-3">Best for</th><th scope="col" className="p-3">Transparency</th><th scope="col" className="p-3">Compression</th></tr></thead><tbody className="divide-y divide-border">{[
        ['JPG / JPEG','Photos and compatibility','No','Lossy'],
        ['PNG','Logos, screenshots and graphics','Yes','Lossless'],
        ['WebP','Website photos and graphics','Yes','Lossy or lossless'],
        ['AVIF','Efficient web imagery','Yes','Lossy or lossless'],
        ['BMP','Specific legacy workflows','No in this tool','Uncompressed export in this tool']
      ].map(([formatName,use,alpha,compression])=><tr key={formatName}><th scope="row" className="p-3 font-medium">{formatName}</th><td className="p-3">{use}</td><td className="p-3">{alpha}</td><td className="p-3">{compression}</td></tr>)}</tbody></table></div>
      <p className="text-sm text-muted-foreground">These are format capabilities, not a promise that every browser encoder supports every option. SkrollKit exports still images only. File sizes and visual quality vary by source image and export settings.</p>
      <h3 className="font-serif text-2xl">Common conversion tasks</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-border p-4"><h4 className="font-medium">PNG to JPG</h4><p className="mt-2 text-muted-foreground">Choose a PNG, select JPG and set a background colour if the original has transparency. Preview before downloading.</p></article>
        <article className="rounded-xl border border-border p-4"><h4 className="font-medium">JPG to PNG</h4><p className="mt-2 text-muted-foreground">Choose a JPG and select PNG. The conversion does not restore lost photo detail or remove an existing background.</p></article>
        <article className="rounded-xl border border-border p-4"><h4 className="font-medium">WebP to JPG</h4><p className="mt-2 text-muted-foreground">Select a WebP image and export as JPG when an application does not accept WebP. Transparent pixels become a solid background.</p></article>
        <article className="rounded-xl border border-border p-4"><h4 className="font-medium">PNG or JPG to WebP</h4><p className="mt-2 text-muted-foreground">Select WebP, compare the preview and output file size with your original, and keep the original as a backup.</p></article>
      </div>
      <p className="text-muted-foreground">Need a smaller file instead of a different format? Try the <a href="/image-compressor" className="text-primary underline">free image compressor</a>. Need exact pixel dimensions? Use the <a href="/image-resizer" className="text-primary underline">image resizer</a>.</p>
      <p className="text-sm text-muted-foreground">Further reading: <a href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" className="text-primary underline" target="_blank" rel="noreferrer">MDN image file type and format guide</a>.</p>
    </section>}
    <section className="mt-10 space-y-4"><h2 className="font-serif text-3xl">Frequently asked questions</h2>{tool.faqs.map(faq=><article key={faq.question}><h3 className="font-serif text-xl">{faq.question}</h3><p className="mt-2 text-muted-foreground">{faq.answer}</p></article>)}</section>
    <section className="mt-10"><h2 className="font-serif text-3xl">Related free image tools</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{imageTools.filter(item=>item.path!==tool.path).map(item=><li key={item.path}><a href={item.path} className="block rounded-xl border border-border p-4 text-primary underline">{item.name} →</a></li>)}<li><a className="block rounded-xl border border-border p-4 text-primary underline" href="/image-compressor">Image compressor →</a></li></ul></section>
    {tool.mode !== 'document' && <section className="mt-10 rounded-3xl border border-primary/25 bg-card p-6 md:p-9" aria-labelledby="design-support-heading">
      <p className="text-xs uppercase tracking-widest text-primary">Optional professional design support</p>
      <h2 id="design-support-heading" className="mt-3 font-serif text-3xl">{tool.mode === 'youtube' ? 'Need a custom thumbnail?' : tool.mode === 'reel' ? 'Need original reel or campaign artwork?' : 'Need original artwork for your brand?'}</h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">{tool.mode === 'youtube' ? 'Resizing changes dimensions; it does not create a thumbnail concept, typography or visual hierarchy. Discuss original creator graphics with Creative Skroll.' : tool.mode === 'reel' ? 'This tool prepares still images. For original branded covers, campaign artwork or motion graphics, discuss your brief with Creative Skroll.' : 'Free tools help prepare existing images. If you need new artwork, coordinated campaign graphics or brand assets, Creative Skroll can discuss a project-specific or recurring design scope.'} Your free downloads remain available without an enquiry.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href={`/contact?service=${tool.mode === 'youtube' ? 'youtube-thumbnail-design' : 'social-media-design'}`} className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Request a design quote →</a>
        <a href={tool.mode === 'youtube' ? '/services/youtube-thumbnail-design' : tool.mode === 'reel' ? '/services/motion-graphics' : '/services/monthly-design-support'} className="rounded-full border border-border px-6 py-3">Explore {tool.mode === 'youtube' ? 'thumbnail design' : tool.mode === 'reel' ? 'motion design' : 'monthly design support'}</a>
      </div>
      {tool.mode === 'youtube' && <p className="mt-4 text-sm"><a href="/blog/youtube-thumbnail-design-cost-india-2026" className="text-primary underline">Read our thumbnail design cost and quote guide</a>.</p>}
      <p className="mt-4 text-xs text-muted-foreground">Enquiries are optional; your selected images are never attached or transmitted by these links.</p>
    </section>}
  </main><SiteFooter/></>;
}
