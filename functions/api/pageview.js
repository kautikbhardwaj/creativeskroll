// Exact allowlist pageviews. Optional detailed logging requires affirmative
// visitor choice; full IP and approximate city/state come from the edge only.
import {recordPageview,VISIT_SOURCES,validVisitIp} from '../_shared/admin-data.js';
export const PAGEVIEW_PATHS = new Set([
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
const devices=new Set(['desktop','tablet','mobile','unknown']);
const browsers=new Set(['chrome','safari','firefox','edge','opera','other','unknown']);
const systems=new Set(['windows','macos','android','ios','linux','chromeos','other','unknown']);
const referrers=new Set(['direct','internal','search','social','other','unknown']);
const fields=['path','device','browser','system','referrer'];
const visitFields=[...fields,'detailConsent','source'];
const maxBytes=512;
export async function onRequestPost({request,env}) {
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  const result=status=>new Response(null,{status,headers});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return result(403);
  if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')??''))return result(415);
  if(request.headers.get('Sec-GPC')==='1'||['1','yes'].includes((request.headers.get('DNT')??'').toLowerCase()))return result(204);
  if(!request.body)return result(400);
  const length=request.headers.get('Content-Length');
  if(length&&/^\d+$/.test(length)&&Number(length)>maxBytes)return result(413);
  const reader=request.body.getReader();
  let bytes=new Uint8Array(0);
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(bytes.length+value.length>maxBytes){await reader.cancel();return result(413);}
      const combined=new Uint8Array(bytes.length+value.length);
      combined.set(bytes);combined.set(value,bytes.length);bytes=combined;
    }
  }catch{return result(400);}
  let data;
  try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return result(400);}
  if(!data||typeof data!=='object'||Array.isArray(data))return result(400);
  const extended=Object.hasOwn(data,'detailConsent')||Object.hasOwn(data,'source');
  const expected=extended?visitFields:fields;
  if(Object.keys(data).length!==expected.length||!expected.every(field=>Object.hasOwn(data,field)))return result(400);
  if(extended&&(typeof data.detailConsent!=='boolean'||!VISIT_SOURCES.has(data.source)))return result(400);
  const {path,device,browser,system,referrer}=data;
  if(extended&&data.source.startsWith('tagged_')&&referrer!=='direct')return result(400);
  if(!PAGEVIEW_PATHS.has(path)||!devices.has(device)||!browsers.has(browser)||!systems.has(system)||!referrers.has(referrer))return result(400);
  if(!env?.ADMIN_DB)return result(503);
  const cfCountry=request.cf?.country;
  const country=typeof cfCountry==='string'&&/^[A-Z]{2}$/.test(cfCountry)?cfCountry:'unknown';
  try{
    const consent=extended&&data.detailConsent===true;
    const edge=request.cf;
    // Ignore client-submitted IP/location and X-Forwarded-For. Only direct
    // Cloudflare edge metadata is used, and only when the visitor opted in.
    const details=extended?{consent,source:data.source,
      ip:consent&&edge?(validVisitIp(request.headers.get('CF-Connecting-IPv6'))||validVisitIp(request.headers.get('CF-Connecting-IP'))):null,
      city:consent?edge?.city:null,region:consent?edge?.region:null,
      asn:consent?edge?.asn:null,network:consent?edge?.asOrganization:null}:undefined;
    await recordPageview(env,{path,device,browser,system,referrer,country},details);
    return result(204);
  }catch{return result(503);}
}
export function onRequestGet(){return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});}
