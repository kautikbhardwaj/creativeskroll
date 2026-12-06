// Only anonymous, allowlisted click categories; never persist enquiry text,
// file contents, client identifiers, query strings or raw request headers.
import {recordConversion} from '../_shared/admin-data.js';
const devices = new Set(['desktop','tablet','mobile','unknown']);
const events = new Set(['whatsapp','enquiry_link','tool_download','resource_download']);
const toolDownloads = new Set(['image-compressor','image-format-converter','square-image-maker','reel-size-maker','bulk-image-resizer','image-resizer','youtube-thumbnail-resizer','photo-signature-resizer','image-watermark-maker','photo-collage-maker','favicon-generator','image-cropper','image-blur-pixelation','image-to-pdf','bulk-image-format-converter','social-banner-maker','bulk-image-compressor','image-grayscale-converter','business-card-maker']);
const resourceDownloads = new Set(['brand-brief','brand-launch-checklist','social-content-planner']);
const sections = new Set(['home','services','portfolio','tools','resources','journal','contact','other']);
export async function onRequestPost({request,env,waitUntil}) {
  const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  const result = status => new Response(null,{status,headers});
  const origin = new URL(request.url).origin;
  if (request.headers.get('Origin') !== origin) return result(403);
  if (request.headers.get('Content-Type') !== 'text/plain;charset=UTF-8') return result(415);
  if (request.headers.get('Sec-GPC') === '1' || ['1','yes'].includes((request.headers.get('DNT') ?? '').toLowerCase())) return result(204);
  if (!request.body) return result(400);
  // Bound the amount read even when Content-Length is absent or untrusted.
  const reader = request.body.getReader();
  let bytes = new Uint8Array(0);
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (bytes.length + value.length > 64) { await reader.cancel(); return result(413); }
      const next = new Uint8Array(bytes.length+value.length);
      next.set(bytes); next.set(value,bytes.length); bytes=next;
    }
  } catch { return result(400); }
  const parts = new TextDecoder().decode(bytes).split(':');
  if (parts.length !== 2 || !events.has(parts[0]) || !(parts[0] === 'tool_download' ? toolDownloads : parts[0] === 'resource_download' ? resourceDownloads : sections).has(parts[1])) return result(400);
  if (!env?.CONVERSIONS) return result(503);
  try {
    env.CONVERSIONS.writeDataPoint({indexes:[parts[0]],blobs:parts,doubles:[1]});
    // Optional D1 mirroring must never make successful Analytics Engine writes fail.
    if (env.ADMIN_DB) {
      const header = request.headers.get('X-CS-Device');
      const device = devices.has(header) ? header : 'unknown';
      const mirror = Promise.resolve().then(() => recordConversion(env,{event:parts[0],section:parts[1],device})).catch(() => {});
      if (typeof waitUntil === 'function') { try { waitUntil(mirror); } catch { await mirror; } } else await mirror;
    }
    return result(204);
  } catch { return result(503); }
}
export function onRequestGet(){return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});}
