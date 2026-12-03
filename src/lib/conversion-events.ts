// Anonymous CTA click counts, not a record of completed or unique leads.
export function pageSection(path: string): string {
  if (path === '/') return 'home';
  if (path.startsWith('/services') || path === '/pricing' || path === '/agency-partnerships') return 'services';
  if (path.startsWith('/portfolio')) return 'portfolio';
  if (path === '/tools' || /^\/(?:image-|bulk-image-|square-image-|reel-size-|color-|social-image-|youtube-thumbnail-|photo-|signature-)/.test(path)) return 'tools';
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
    if (navigator.doNotTrack === '1' || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl) return;
    const link = event.target.closest('a[href]');
    const href = link?.getAttribute('href');
    const kind = href && conversionType(href, location.origin);
    if (!kind) return;
    const payload = kind + ':' + pageSection(location.pathname);
    // Never delay navigation or retry failed telemetry.
    void fetch('/api/conversion', {method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:payload,keepalive:true,credentials:'omit'}).catch(()=>{});
  }, {passive:true,capture:true});
}
