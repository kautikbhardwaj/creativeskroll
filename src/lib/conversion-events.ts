import { browserPrivacyOptOut, classifyClient } from './admin-analytics.ts';
// Anonymous click counts, not a record of completed or unique leads/downloads.
const additionalToolPaths = new Set(['/favicon-generator','/gradient-generator','/font-pairing-generator','/aspect-ratio-calculator','/social-banner-maker','/business-card-maker']);
const downloadableTools = new Set(['image-compressor','image-format-converter','square-image-maker','reel-size-maker','bulk-image-resizer','image-resizer','youtube-thumbnail-resizer','photo-signature-resizer','image-watermark-maker','photo-collage-maker','favicon-generator','image-cropper','image-blur-pixelation','image-to-pdf','bulk-image-format-converter','social-banner-maker','bulk-image-compressor','image-grayscale-converter','business-card-maker']);
export function downloadTool(path:string,href:string,origin:string,hasDownload:boolean):string|null {
  const slug=path.replace(/^\//,'').replace(/\/$/,'');
  if (!hasDownload || !downloadableTools.has(slug)) return null;
  try { const url=new URL(href); return url.protocol==='blob:' && url.origin===origin ? slug : null; } catch { return null; }
}
const resourceFiles = new Map([
  ['/resources/downloads/brand-brief.pdf','brand-brief'],
  ['/resources/downloads/brand-brief.md','brand-brief'],
  ['/resources/downloads/brand-launch-checklist.pdf','brand-launch-checklist'],
  ['/resources/downloads/brand-launch-checklist.md','brand-launch-checklist'],
  ['/resources/downloads/social-content-planner.csv','social-content-planner'],
]);
export function downloadResource(path:string,href:string,origin:string,hasDownload:boolean):string|null {
  if (!hasDownload || path.replace(/\/$/,'') !== '/resources') return null;
  try {
    const url=new URL(href,origin);
    return url.origin===origin && !url.search && !url.hash ? resourceFiles.get(url.pathname)??null : null;
  } catch { return null; }
}
export function pageSection(path: string): string {
  if (path === '/') return 'home';
  if (path.startsWith('/services') || path === '/pricing' || path === '/agency-partnerships' || path === '/international-graphic-design') return 'services';
  if (path.startsWith('/portfolio')) return 'portfolio';
  if (path === '/tools' || additionalToolPaths.has(path) || /^\/(?:image-|bulk-image-|square-image-|reel-size-|color-|social-image-|youtube-thumbnail-|photo-|signature-)/.test(path)) return 'tools';
  if (path === '/resources') return 'resources';
  if (path.startsWith('/blog')) return 'journal';
  if (path === '/contact') return 'contact';
  return 'other';
}
export function conversionType(href: string, origin: string): string | null {
  try {
    const url = new URL(href, origin);
    if (url.protocol === 'https:' && ['wa.me','api.whatsapp.com'].includes(url.hostname)) return 'whatsapp';
    if (url.origin === origin && url.pathname.replace(/\/$/,'') === '/contact') return 'enquiry_link';
  } catch {}
  return null;
}
export function installConversionEvents() {
  document.addEventListener('click', (event) => {
    if (!event.isTrusted || event.defaultPrevented || !(event.target instanceof Element)) return;
    // Honor browser privacy signals without creating cookies or identifiers.
    if (browserPrivacyOptOut()) return;
    const link = event.target.closest('a[href]');
    const href = link?.getAttribute('href');
    if (!href) return;
    const tool = downloadTool(location.pathname, href, location.origin, link?.hasAttribute('download') ?? false);
    const resource = downloadResource(location.pathname,href,location.origin,link?.hasAttribute('download') ?? false);
    const kind = conversionType(href, location.origin);
    if (!tool && !resource && !kind) return;
    const payload = tool ? 'tool_download:'+tool : resource ? 'resource_download:'+resource : kind + ':' + pageSection(location.pathname);
    // Never delay navigation or retry failed telemetry.
    void fetch('/api/conversion', {method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8','X-CS-Device':classifyClient(navigator).device},body:payload,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});
  }, {passive:true,capture:true});
}
