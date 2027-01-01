/** First-party pageviews. No IP, full URL, raw referrer, raw user-agent,
 * file content or persistent identifier is sent by the browser. */
export const PUBLIC_ANALYTICS_PATHS = new Set([
  '/','/about','/hire-graphic-designer-jaipur','/agency-partnerships','/international-graphic-design','/aspect-ratio-calculator',
  '/blog','/blog/design-file-handover-checklist','/blog/fashion-brand-launch-design','/blog/logo-design-quote',
  '/blog/logo-vs-brand-identity','/blog/meta-ad-creative-brief','/blog/motion-graphics-vs-video-editing','/blog/motion-graphics-cost-india-2026','/blog/motion-graphics-vs-static-design','/blog/social-media-design-packages-india-2026','/blog/prepare-a-design-brief',
  '/blog/print-ready-packaging-design','/blog/restaurant-branding-checklist','/blog/social-media-design-consistency','/blog/youtube-thumbnail-design-cost-india-2026','/bulk-image-compressor',
  '/bulk-image-format-converter','/bulk-image-resizer','/business-card-maker','/color-code-converter',
  '/color-contrast-checker','/color-palette-generator','/contact','/faqs',
  '/favicon-generator','/font-pairing-generator','/gradient-generator','/image-blur-pixelation',
  '/image-color-picker','/image-compressor','/image-cropper','/image-dpi-calculator',
  '/image-format-converter','/image-grayscale-converter','/image-resizer','/image-to-pdf',
  '/image-watermark-maker','/photo-collage-maker','/photo-signature-resizer','/portfolio',
  '/portfolio/letterhead-chhaunk','/portfolio/logo-1','/portfolio/logo-4','/portfolio/menu-restaurant',
  '/portfolio/tedx-1','/pricing','/privacy','/reel-size-maker','/resources',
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
export type AnalyticsPreference='anonymous'|'detailed'|'off';
// Version 2 adds network organization/ASN to detailed analytics, so previous
// detailed choices are not reused for this expanded collection.
const preferenceKey='cs-visit-analytics-v2';
const legacyPreferenceKey='cs-visit-analytics-v1';
const preferenceEvent='cs-visit-analytics-choice';
export const PAGEVIEW_CHOICE_WAIT_MS=15000;
let memoryPreference:AnalyticsPreference|null=null;
export function getAnalyticsPreference():AnalyticsPreference|null {
  try {
    const stored=localStorage.getItem(preferenceKey);
    if(stored==='anonymous'||stored==='detailed'||stored==='off')return stored;
    const legacy=localStorage.getItem(legacyPreferenceKey);
    // Keep earlier anonymous/off choices. Earlier detailed consent did not
    // cover network organization/ASN, so ask again before collecting those.
    if(legacy==='anonymous'||legacy==='off')return legacy;
  }catch{}
  return memoryPreference;
}
export function setAnalyticsPreference(preference:AnalyticsPreference):void {
  memoryPreference=preference;
  try{localStorage.setItem(preferenceKey,preference);}catch{}
  window.dispatchEvent(new Event(preferenceEvent));
}
export function browserSignalOptOut():boolean {
  return privacyOptOut(navigator,(window as Window&{doNotTrack?:string|null}).doNotTrack);
}
export function browserPrivacyOptOut():boolean {
  return browserSignalOptOut()||getAnalyticsPreference()==='off';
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

/** Allowlisted platform names only; never send arbitrary hostnames or URLs. */
export function identifySource(referrer:string,origin:string):string {
  const channel=categorizeReferrer(referrer,origin);
  if(['direct','internal','unknown'].includes(channel))return channel;
  let host:string;
  try{host=new URL(referrer).hostname.toLowerCase().replace(/\.$/,'');}catch{return 'unknown';}
  const sources:[string,string[]][]=[
    ['google',searchHosts.filter(x=>x.startsWith('google.'))],
    ['bing',['bing.com']],['duckduckgo',['duckduckgo.com']],['yahoo',['search.yahoo.com','search.yahoo.co.jp']],
    ['chatgpt',['chatgpt.com','chat.openai.com']],['perplexity',['perplexity.ai']],['gemini',['gemini.google.com']],['copilot',['copilot.microsoft.com']],
    ['instagram',['instagram.com']],['facebook',['facebook.com']],['linkedin',['linkedin.com']],
    ['pinterest',['pinterest.com']],['youtube',['youtube.com','youtu.be']],['x',['twitter.com','x.com','t.co']],
    ['reddit',['reddit.com']],['whatsapp',['whatsapp.com','wa.me']],
  ];
  // Match specific AI hosts before the broader google/search name.
  if(matchesHost(host,'gemini.google.com'))return 'gemini';
  for(const [source,domains] of sources)if(domains.some(domain=>matchesHost(host,domain)))return source;
  return channel==='search'?'other_search':channel==='social'?'other_social':'other';
}

/** A fixed channel label for our explicitly tagged organic-social links,
 * only when no browser referrer is available. This is self-declared marketing
 * attribution, not a verified referring site. Never store URL/tag values. */
export function identifyLandingSource(referrer:string,origin:string,search:string):string {
  const source=identifySource(referrer,origin);
  if(source!=='direct')return source;
  const params=new URLSearchParams(search);
  if(params.getAll('utm_medium').length!==1||params.get('utm_medium')!=='organic_social'||params.getAll('utm_source').length!==1)return source;
  const tagged=params.get('utm_source');
  const known=['linkedin','instagram','pinterest','facebook','reddit','youtube','whatsapp','x'];
  return tagged&&known.includes(tagged)?'tagged_'+tagged:source;
}

/** Called on initial router load and after resolved path navigations. Same
 * canonical path (including query/hash-only changes) is not counted again.
 * While a first-time visitor is deciding, hold only the coarse event in memory
 * briefly. Record it once on choice, timeout, navigation or page exit. Never
 * upgrade an already-recorded event or associate it with a persistent ID. */
export function createPageviewTracker(): (path:string)=>void {
  let lastPath:string|null=null;
  let trackedNavigation=false;
  type PendingPageview={path:string;device:Device;browser:Browser;system:System;referrer:Referrer;source:string};
  let pending:PendingPageview|null=null;
  let timer:ReturnType<typeof setTimeout>|undefined;
  function flush(){
    if(!pending)return;
    const event=pending;
    pending=null;
    if(timer!==undefined)clearTimeout(timer);
    timer=undefined;
    window.removeEventListener(preferenceEvent,flush);
    window.removeEventListener('pagehide',flush);
    document.removeEventListener('visibilitychange',flushHidden);
    if(browserPrivacyOptOut())return;
    const payload={...event,detailConsent:getAnalyticsPreference()==='detailed'};
    // Browser-level privacy opt-outs are honored server-side too.
    void fetch('/api/pageview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  function flushHidden(){if(document.visibilityState==='hidden')flush();}
  return rawPath=>{
    const path=canonicalAnalyticsPath(rawPath);
    if(path!==null && path===lastPath)return;
    flush(); // Keep the preceding page's own source/path before moving on.
    const initial=!trackedNavigation;
    trackedNavigation=true;
    lastPath=path;
    if(!path||browserPrivacyOptOut())return;
    pending={path,...classifyClient(navigator),referrer:initial?categorizeReferrer(document.referrer,location.origin):'internal',
      source:initial?identifyLandingSource(document.referrer,location.origin,location.search):'internal'};
    if(getAnalyticsPreference()!==null){flush();return;}
    // A choice is optional; visits from people who do not choose are counted
    // anonymously. The timer never grants detailed consent by itself.
    window.addEventListener(preferenceEvent,flush);
    window.addEventListener('pagehide',flush);
    document.addEventListener('visibilitychange',flushHidden);
    timer=setTimeout(flush,PAGEVIEW_CHOICE_WAIT_MS);
  };
}
