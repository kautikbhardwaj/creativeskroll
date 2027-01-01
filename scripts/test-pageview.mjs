import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGEVIEW_PATHS,onRequestPost as pageview,onRequestGet} from '../functions/api/pageview.js';
import {onRequestPost as conversion} from '../functions/api/conversion.js';
import {PUBLIC_ANALYTICS_PATHS,canonicalAnalyticsPath,privacyOptOut,classifyClient,categorizeReferrer,identifySource,identifyLandingSource,createPageviewTracker,getAnalyticsPreference,setAnalyticsPreference} from '../src/lib/admin-analytics.ts';

const origin='https://www.creativeskroll.com';
const payload={path:'/image-compressor',device:'mobile',browser:'chrome',system:'android',referrer:'search'};
function request(body=JSON.stringify(payload),headers={},country='IN'){
  const req=new Request(origin+'/api/pageview',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body});
  Object.defineProperty(req,'cf',{value:{country}});
  return req;
}
function mockDb(){
  const rows=[];
  return {rows,db:{
    prepare(sql){return {async run(){},bind(...params){return {async run(){rows.push(params);}};},sql};},
    async batch(){return [];},
  }};
}
test('client and server paths match exactly; private, random and query paths are rejected',()=>{
  assert.deepEqual([...PUBLIC_ANALYTICS_PATHS].sort(),[...PAGEVIEW_PATHS].sort());
  assert.equal(canonicalAnalyticsPath('/blog/'),'/blog');
  assert.equal(canonicalAnalyticsPath('/blog/youtube-thumbnail-design-cost-india-2026'),'/blog/youtube-thumbnail-design-cost-india-2026');
  assert.equal(canonicalAnalyticsPath('/blog/restaurant-menu-design'),null);
  assert.equal(canonicalAnalyticsPath('/'),'/');
  assert.equal(canonicalAnalyticsPath('/resources'),'/resources');
  assert.equal(canonicalAnalyticsPath('/resources/downloads/brand-brief.pdf'),null);
  for (const path of ['/admin','/admin.html','/api/admin/stats','/services/private-name','/portfolio/private-client','/contact?name=private','/tools#private','/tools//','/%74ools','https://www.creativeskroll.com/tools'])
    assert.equal(canonicalAnalyticsPath(path),null);
});
test('coarse client classification and opt-outs',()=>{
  assert.deepEqual(classifyClient({userAgent:'Mozilla Windows NT 10.0 Chrome/124 Safari/537.36 Edg/124'}),{device:'desktop',browser:'edge',system:'windows'});
  assert.deepEqual(classifyClient({userAgent:'Mozilla Android 13 Mobile Chrome/123 Safari/537.36'}),{device:'mobile',browser:'chrome',system:'android'});
  assert.deepEqual(classifyClient({userAgent:'Mozilla Macintosh Intel Mac OS X Safari/605.1.15',maxTouchPoints:5}),{device:'tablet',browser:'safari',system:'ios'});
  assert.deepEqual(classifyClient({}),{device:'unknown',browser:'unknown',system:'unknown'});
  assert.equal(privacyOptOut({globalPrivacyControl:true}),true);
  assert.equal(privacyOptOut({doNotTrack:'1'}),true);
  assert.equal(privacyOptOut({doNotTrack:'yes'}),true);
  assert.equal(privacyOptOut({},'1'),true);
  assert.equal(privacyOptOut({doNotTrack:'0'}),false);
});
test('referrer classification never returns a raw URL or query',()=>{
  assert.equal(categorizeReferrer('',origin),'direct');
  assert.equal(categorizeReferrer(origin+'/contact?name=private',origin),'internal');
  assert.equal(categorizeReferrer('https://www.google.co.in/search?q=private',origin),'search');
  assert.equal(categorizeReferrer('https://www.linkedin.com/feed/?private',origin),'social');
  assert.equal(categorizeReferrer('https://google.com.evil.invalid/search?q=private',origin),'other');
  assert.equal(categorizeReferrer('file:///private/document',origin),'unknown');
  assert.equal(identifySource('https://www.google.co.in/search?q=private',origin),'google');
  assert.equal(identifySource('https://gemini.google.com/app/private',origin),'gemini');
  assert.equal(identifySource('https://www.chatgpt.com/c/private',origin),'chatgpt');
  assert.equal(identifySource('https://chatgpt.com.evil.invalid/private',origin),'other');
  assert.equal(identifySource('https://private.organization.invalid/foo',origin),'other');
  assert.equal(identifySource(origin+'/tools',origin),'internal');
});
test('landing attribution uses only allowlisted organic-social labels when referrer is absent',()=>{
  const tags='?utm_source=linkedin&utm_medium=organic_social&utm_campaign=private';
  assert.equal(identifyLandingSource('',origin,tags),'tagged_linkedin');
  for(const source of ['linkedin','instagram','pinterest','facebook','reddit','youtube','whatsapp','x']){
    assert.equal(identifyLandingSource('',origin,'?utm_source='+source+'&utm_medium=organic_social'),'tagged_'+source);
  }
  assert.equal(identifyLandingSource('https://www.google.com/search?q=private',origin,tags),'google');
  assert.equal(identifyLandingSource('https://www.linkedin.com/feed',origin,tags),'linkedin');
  assert.equal(identifyLandingSource(origin+'/tools',origin,tags),'internal');
  for(const query of ['?utm_source=private.example&utm_medium=organic_social','?utm_source=linkedin&utm_medium=cpc','?utm_source=google&utm_medium=organic_social','?utm_source=linkedin','?utm_source=linkedin&utm_source=instagram&utm_medium=organic_social','?utm_source=linkedin&utm_medium=organic_social&utm_medium=cpc']){
    assert.equal(identifyLandingSource('',origin,query),'direct');
  }
});
test('pageview endpoint stores a single day/category aggregate row with coarse dimensions',async()=>{
  const {rows,db}=mockDb();
  const r=await pageview({request:request(),env:{ADMIN_DB:db}});
  assert.equal(r.status,204);
  assert.equal(rows.length,1);
  assert.match(rows[0][0],/^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(rows[0].slice(1),['pageview','/image-compressor','mobile','chrome','android','search','IN']);
  await pageview({request:request(undefined,{},'T1'),env:{ADMIN_DB:db}});
  assert.equal(rows[1].at(-1),'unknown');
});
test('pageview enforces origin, MIME, byte cap, strict schema and DNT/GPC',async()=>{
  const {rows,db}=mockDb(); const env={ADMIN_DB:db};
  const check=async(req,status)=>assert.equal((await pageview({request:req,env})).status,status);
  await check(request(undefined,{Origin:'https://evil.example'}),403);
  await check(request(undefined,{'Content-Type':'text/plain'}),415);
  await check(request('x'.repeat(513)),413);
  await check(request('{bad:json}'),400);
  await check(request(JSON.stringify({...payload,query:'private'})),400);
  await check(request(JSON.stringify({...payload,detailConsent:true})),400);
  await check(request(JSON.stringify({...payload,source:'google',detailConsent:'yes'})),400);
  await check(request(JSON.stringify({...payload,source:'private.example',detailConsent:true})),400);
  await check(request(JSON.stringify({...payload,source:'tagged_linkedin',detailConsent:false})),400);
  await check(request(JSON.stringify({...payload,source:'google',detailConsent:true,ip:'192.0.2.9'})),400);
  for(const patch of [{path:'/tools?private=name'},{path:'/admin'},{path:'/portfolio/private'},{device:'raw-UA'},{browser:'Chrome/124'},{system:'private-device'},{referrer:'https://www.google.com/search?q=private'}]) await check(request(JSON.stringify({...payload,...patch})),400);
  await check(request(undefined,{'DNT':'1'}),204);
  await check(request(undefined,{'Sec-GPC':'1'}),204);
  assert.equal(rows.length,0);
  assert.equal((await pageview({request:request(),env:{}})).status,503);
  assert.equal(onRequestGet().status,405);
});
test('conversion Analytics Engine response is preserved; optional mirror records only coarse device',async()=>{
  const {rows,db}=mockDb(); const points=[]; const pending=[];
  const make=(header)=>new Request(origin+'/api/conversion',{method:'POST',headers:{Origin:origin,'Content-Type':'text/plain;charset=UTF-8',...header},body:'tool_download:image-compressor'});
  const env={ADMIN_DB:db,CONVERSIONS:{writeDataPoint(p){points.push(p);}}};
  assert.equal((await conversion({request:make({'X-CS-Device':'tablet'}),env,waitUntil:p=>pending.push(p)})).status,204);
  await Promise.all(pending);
  assert.deepEqual(points[0],{indexes:['tool_download'],blobs:['tool_download','image-compressor'],doubles:[1]});
  assert.deepEqual(rows[0].slice(1),['tool_download','image-compressor','tablet','unknown','unknown','unknown','unknown']);
  assert.equal((await conversion({request:make({'X-CS-Device':'raw user-agent'}),env})).status,204);
  assert.equal(rows[1][3],'unknown');
  assert.equal((await conversion({request:make({'DNT':'1'}),env})).status,204);
  assert.equal(points.length,2);
  assert.equal(rows.length,2);
  assert.equal((await conversion({request:make(),env:{...env,ADMIN_DB:{prepare(){throw new Error('D1 unavailable');}}}})).status,204);
  assert.equal(points.length,3);
});
function browserFixture(){
  const preferenceStore=new Map(); const replacements={localStorage:{getItem:key=>preferenceStore.get(key)??null,setItem:(key,value)=>preferenceStore.set(key,value)},navigator:{userAgent:'Mozilla Android Mobile Chrome/124 Safari/537.36',doNotTrack:'0'},window:new EventTarget(),document:Object.assign(new EventTarget(),{referrer:'https://www.google.com/search?q=private',visibilityState:'visible'}),location:{origin},fetch:(url,init)=>{calls.push({url,init});return Promise.resolve(new Response(null,{status:204}));}};
  const descriptors={};const calls=[];
  for(const [key,value] of Object.entries(replacements)){
    descriptors[key]=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  }
  return {calls,preferenceStore,restore(){for(const [key,descriptor] of Object.entries(descriptors)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}};
}
test('analytics preference upgrade preserves earlier anonymous/off choices and renews detailed choice',()=>{
  const {preferenceStore,restore}=browserFixture();
  try{
    preferenceStore.set('cs-visit-analytics-v1','anonymous');assert.equal(getAnalyticsPreference(),'anonymous');
    preferenceStore.set('cs-visit-analytics-v1','off');assert.equal(getAnalyticsPreference(),'off');
    preferenceStore.set('cs-visit-analytics-v1','detailed');assert.equal(getAnalyticsPreference(),null);
  }finally{restore();}
});
test('tracker waits briefly for a first choice; counts timeout and exit anonymously and never upgrades stored visits',async t=>{
  const {calls,restore}=browserFixture();
  t.mock.timers.enable({apis:['setTimeout']});
  try{
    const track=createPageviewTracker();
    track('/');track('/');
    assert.equal(calls.length,0);
    t.mock.timers.tick(15000);
    assert.equal(calls.length,1);assert.equal(JSON.parse(calls[0].init.body).detailConsent,false);
    track('/tools');track('/contact');
    assert.equal(calls.length,2);assert.equal(JSON.parse(calls[1].init.body).path,'/tools');
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(calls.length,3);assert.equal(JSON.parse(calls[2].init.body).detailConsent,false);
    track('/about');document.visibilityState='hidden';document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(calls.length,4);document.visibilityState='visible';
    track('/services');t.mock.timers.tick(6000);
    assert.equal(calls.length,4);
    setAnalyticsPreference('detailed');
    assert.equal(calls.length,5);assert.equal(JSON.parse(calls[4].init.body).path,'/services');assert.equal(JSON.parse(calls[4].init.body).detailConsent,true);
    assert.equal(JSON.parse(calls[0].init.body).detailConsent,false);
    t.mock.timers.tick(15000);window.dispatchEvent(new Event('pagehide'));track('/services');
    assert.equal(calls.length,5);
    track('/privacy');assert.equal(JSON.parse(calls[5].init.body).detailConsent,true);
  }finally{restore();}
});
test('a pending landing page is discarded on disable and browser opt-out',async t=>{
  const fresh=await import('../src/lib/admin-analytics.ts?fresh-privacy-choice');
  const {calls,restore}=browserFixture();
  t.mock.timers.enable({apis:['setTimeout']});
  try{
    const track=fresh.createPageviewTracker();track('/');
    navigator.doNotTrack='1';t.mock.timers.tick(15000);
    assert.equal(calls.length,0);navigator.doNotTrack='0';
    track('/about');fresh.setAnalyticsPreference('off');
    assert.equal(calls.length,0);t.mock.timers.tick(15000);window.dispatchEvent(new Event('pagehide'));
    assert.equal(calls.length,0);track('/tools');assert.equal(calls.length,0);
  }finally{restore();}
});
test('tracker counts initial and distinct path navigation, sends no sensitive fields, honors opt-out',()=>{
  const {calls,restore}=browserFixture();
  try{
    setAnalyticsPreference('anonymous');
    const track=createPageviewTracker();
    track('/');track('/');track('/tools');track('/tools/');track('/admin');track('/tools');
    assert.equal(calls.length,3);
    assert.equal(calls[0].url,'/api/pageview');
    assert.deepEqual(JSON.parse(calls[0].init.body),{path:'/',device:'mobile',browser:'chrome',system:'android',referrer:'search',source:'google',detailConsent:false});
    assert.equal(JSON.parse(calls[1].init.body).referrer,'internal');
    assert.equal(calls[0].init.credentials,'omit');
    assert.equal(calls[0].init.referrerPolicy,'no-referrer');
    assert(!calls.some(call=>call.init.body.includes('private')));
    globalThis.navigator.doNotTrack='1';
    track('/contact');
    assert.equal(calls.length,3);
    globalThis.navigator.doNotTrack='0';
    setAnalyticsPreference('detailed');assert.equal(getAnalyticsPreference(),'detailed');
    track('/about');assert.equal(JSON.parse(calls[3].init.body).detailConsent,true);
    setAnalyticsPreference('anonymous');track('/services');assert.equal(JSON.parse(calls[4].init.body).detailConsent,false);
    setAnalyticsPreference('off');track('/privacy');assert.equal(calls.length,5);
    setAnalyticsPreference('anonymous');
    globalThis.document.referrer='';
    globalThis.location.search='?utm_source=linkedin&utm_medium=organic_social&utm_campaign=private';
    const tagged=createPageviewTracker();
    tagged('/tools');tagged('/contact');
    assert.equal(JSON.parse(calls[5].init.body).source,'tagged_linkedin');
    assert.equal(JSON.parse(calls[5].init.body).referrer,'direct');
    assert.equal(JSON.parse(calls[6].init.body).source,'internal');
    assert(!calls[5].init.body.includes('private'));
  }finally{restore();}
});

test('built sitemap has exactly the allowlisted analytics paths',()=>{
  const path=new URL('../dist/sitemap.xml',import.meta.url);
  if(!existsSync(path))return; // CI always builds first.
  const urls=[...readFileSync(path,'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert.deepEqual([...new Set(urls)].sort(),[...PAGEVIEW_PATHS].sort());
});
