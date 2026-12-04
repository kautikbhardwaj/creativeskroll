/** Anonymous page-view categories. The analytics payload never includes an
 * identifier, full URL, query, arbitrary pathname, raw referrer or raw user-agent. */
export const PUBLIC_ANALYTICS_PATHS = new Set([
  '/','/about','/agency-partnerships','/aspect-ratio-calculator',
  '/blog','/blog/design-file-handover-checklist','/blog/fashion-brand-launch-design','/blog/logo-design-quote',
  '/blog/logo-vs-brand-identity','/blog/meta-ad-creative-brief','/blog/motion-graphics-vs-video-editing','/blog/prepare-a-design-brief',
  '/blog/print-ready-packaging-design','/blog/restaurant-branding-checklist','/blog/social-media-design-consistency','/bulk-image-compressor',
  '/bulk-image-format-converter','/bulk-image-resizer','/business-card-maker','/color-code-converter',
  '/color-contrast-checker','/color-palette-generator','/contact','/faqs',
  '/favicon-generator','/font-pairing-generator','/gradient-generator','/image-blur-pixelation',
  '/image-color-picker','/image-compressor','/image-cropper','/image-dpi-calculator',
  '/image-format-converter','/image-grayscale-converter','/image-resizer','/image-to-pdf',
  '/image-watermark-maker','/photo-collage-maker','/photo-signature-resizer','/portfolio',
  '/portfolio/letterhead-chhaunk','/portfolio/logo-1','/portfolio/logo-4','/portfolio/menu-restaurant',
  '/portfolio/tedx-1','/pricing','/privacy','/reel-size-maker',
  '/services','/services/brand-identity','/services/logo-design','/services/meta-ad-creatives',
  '/services/monthly-design-support','/services/motion-graphics','/services/print-packaging','/services/restaurant-menu-design',
  '/services/social-media-design','/services/youtube-thumbnail-design','/social-banner-maker','/social-image-size-planner',
  '/square-image-maker','/tools','/youtube-thumbnail-resizer',
]);
export type Device = 'desktop'|'tablet'|'mobile'|'unknown';
export type Browser = 'chrome'|'safari'|'firefox'|'edge'|'opera'|'other'|'unknown';
export type System = 'windows'|'macos'|'android'|'ios'|'linux'|'chromeos'|'other'|'unknown';
export type Referrer = 'direct'|'internal'|'search'|'social'|'other'|'unknown';
type ClientSignals = {
  userAgent?: string;
  maxTouchPoints?: number;
  userAgentData?: { mobile?: boolean; platform?: string };
  doNotTrack?: string|null;
  globalPrivacyControl?: boolean;
};

export function canonicalAnalyticsPath(path:string):string|null {
  // Remove only a conventional trailing slash. No decoding or prefix matching.
  const canonical=path==='/'?'/':path.replace(/\/$/,'');
  return PUBLIC_ANALYTICS_PATHS.has(canonical)?canonical:null;
}
export function privacyOptOut(signals:ClientSignals,legacyTrack?:string|null):boolean {
  return signals.globalPrivacyControl===true || ['1','yes'].includes((signals.doNotTrack??'').toLowerCase()) || ['1','yes'].includes((legacyTrack??'').toLowerCase());
}
export function browserPrivacyOptOut():boolean {
  return privacyOptOut(navigator,(window as Window&{doNotTrack?:string|null}).doNotTrack);
}

export function classifyClient(signals:ClientSignals):{device:Device;browser:Browser;system:System} {
  const ua=signals.userAgent??'';
  const low=ua.toLowerCase();
  const platform=(signals.userAgentData?.platform??'').toLowerCase();
  const ipad=/ipad/.test(low)||(/macintosh/.test(low)&&(signals.maxTouchPoints??0)>1);
  const ios=ipad||/iphone|ipod/.test(low)||platform==='ios';
  const android=/android/.test(low)||platform==='android';
  let system:System='unknown';
  if(ios)system='ios';
  else if(android)system='android';
  else if(/cros/.test(low)||platform==='chrome os'||platform==='chromeos')system='chromeos';
  else if(/windows/.test(low)||platform==='windows')system='windows';
  else if(/macintosh|mac os x/.test(low)||platform==='macos')system='macos';
  else if(/linux/.test(low)||platform==='linux')system='linux';
  else if(ua||platform)system='other';

  let device:Device='unknown';
  if(ipad||(android&&!/mobile/.test(low)&&signals.userAgentData?.mobile!==true)||/tablet/.test(low))device='tablet';
  else if(ios||android||signals.userAgentData?.mobile===true||/mobile/.test(low))device='mobile';
  else if(['windows','macos','linux','chromeos'].includes(system))device='desktop';

  let browser:Browser='unknown';
  // Check vendor-specific tokens before Chrome/Safari compatibility tokens.
  if(/edg(?:e|a|ios)?\//.test(low))browser='edge';
  else if(/opr\/|opera\//.test(low))browser='opera';
  else if(/firefox\/|fxios\//.test(low))browser='firefox';
  else if(/chrome\/|crios\//.test(low))browser='chrome';
  else if(/safari\//.test(low))browser='safari';
  else if(ua)browser='other';
  return {device,browser,system};
}

const searchHosts=['google.com','google.co.in','google.co.uk','google.ca','google.com.au','google.ae','google.de','google.fr','google.co.jp','google.com.br','bing.com','duckduckgo.com','search.yahoo.com','search.yahoo.co.jp','baidu.com','yandex.ru','yandex.com','ecosia.org','startpage.com','search.brave.com'];
const socialHosts=['facebook.com','instagram.com','linkedin.com','pinterest.com','twitter.com','x.com','reddit.com','t.co','youtube.com','youtu.be','threads.net','tiktok.com','whatsapp.com','wa.me'];
function matchesHost(host:string,domain:string){return host===domain||host.endsWith('.'+domain);}
export function categorizeReferrer(referrer:string,origin:string):Referrer {
  if(!referrer)return 'direct';
  try{
    const from=new URL(referrer), own=new URL(origin);
    if(!['http:','https:'].includes(from.protocol))return 'unknown';
    const host=from.hostname.toLowerCase().replace(/\.$/,'');
    const ownHost=own.hostname.toLowerCase().replace(/^www\./,'');
    if(from.origin===own.origin||host===ownHost||host==='www.'+ownHost)return 'internal';
    if(searchHosts.some(domain=>matchesHost(host,domain)))return 'search';
    if(socialHosts.some(domain=>matchesHost(host,domain)))return 'social';
    return 'other';
  }catch{return 'unknown';}
}

/** Called on initial router load and after resolved path navigations. Same
 * canonical path (including query/hash-only changes) is not counted again. */
export function createPageviewTracker(): (path:string)=>void {
  let lastPath:string|null=null;
  let trackedNavigation=false;
  return rawPath=>{
    const path=canonicalAnalyticsPath(rawPath);
    if(path!==null && path===lastPath)return;
    const initial=!trackedNavigation;
    trackedNavigation=true;
    lastPath=path;
    if(!path||browserPrivacyOptOut())return;
    const payload={path,...classifyClient(navigator),referrer:initial?categorizeReferrer(document.referrer,location.origin):'internal'};
    // Browser-level privacy opt-outs are honored server-side too.
    void fetch('/api/pageview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  };
}
