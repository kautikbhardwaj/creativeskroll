import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost,onRequestGet} from '../functions/api/conversion.js';
import {conversionType,pageSection,downloadTool} from '../src/lib/conversion-events.ts';
const origin='https://www.creativeskroll.com';
const request=(body,headers={})=>new Request(origin+'/api/conversion',{method:'POST',headers:{Origin:origin,'Content-Type':'text/plain;charset=UTF-8',...headers},body});
test('stores categories only',async()=>{
  let point;
  const r=await onRequestPost({request:request('whatsapp:tools'),env:{CONVERSIONS:{writeDataPoint:p=>{point=p}}}});
  assert.equal(r.status,204);
  assert.deepEqual(point,{indexes:['whatsapp'],blobs:['whatsapp','tools'],doubles:[1]});
});
test('rejects invalid, oversized, cross-origin and unbound requests',async()=>{
  assert.equal((await onRequestPost({request:request('whatsapp:private-name'),env:{}})).status,400);
  assert.equal((await onRequestPost({request:request('x'.repeat(100)),env:{}})).status,413);
  assert.equal((await onRequestPost({request:request('whatsapp:home',{Origin:'https://other.example'}),env:{}})).status,403);
  assert.equal((await onRequestPost({request:request('whatsapp:home'),env:{}})).status,503);
  assert.equal(onRequestGet().status,405);
});
test('categorizes known links without returning query text',()=>{
  assert.equal(conversionType('https://wa.me/123?text=private',origin),'whatsapp');
  assert.equal(conversionType('/contact?name=private',origin),'enquiry_link');
  assert.equal(conversionType('https://other.example/contact',origin),null);
  assert.equal(conversionType('https://wa.me.evil.example/',origin),null);
  assert.equal(pageSection('/image-resizer'),'tools');
  assert.equal(pageSection('/contact'),'contact');
  assert.equal(pageSection('/international-graphic-design'),'services');
});

test('downloads use only allowlisted tool identifiers; never blob URL or file name',async()=>{
  const blob='blob:'+origin+'/synthetic-id';
  assert.equal(downloadTool('/image-to-pdf',blob,origin,true),'image-to-pdf');
  assert.equal(downloadTool('/image-to-pdf',blob,origin,false),null);
  assert.equal(downloadTool('/image-to-pdf','blob:https://other.example/other-id',origin,true),null);
  assert.equal(downloadTool('/image-to-pdf','https://www.creativeskroll.com/private-file',origin,true),null);
  assert.equal(downloadTool('/image-color-picker',blob,origin,true),null);
  assert.equal(pageSection('/favicon-generator'),'tools');
  assert.equal(pageSection('/font-pairing-generator'),'tools');
  let point;
  const env={CONVERSIONS:{writeDataPoint:p=>{point=p}}};
  assert.equal((await onRequestPost({request:request('tool_download:image-to-pdf'),env})).status,204);
  assert.deepEqual(point,{indexes:['tool_download'],blobs:['tool_download','image-to-pdf'],doubles:[1]});
  for(const payload of ['tool_download:private-file.jpg','tool_download:tools','whatsapp:image-to-pdf','tool_download:image-to-pdf:extra'])
    assert.equal((await onRequestPost({request:request(payload),env})).status,400);
});
