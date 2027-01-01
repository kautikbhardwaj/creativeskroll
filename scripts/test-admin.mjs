import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {authStatus,login,signOut,sessionValid,checkKey} from '../functions/_shared/admin-auth.js';
import {ensureAdminDb,recordPageview,recordConversion,readStats,statsFilter,VISIT_RETENTION_MS,validVisitIp,validVisitAsn} from '../functions/_shared/admin-data.js';
import {normalizeStats,sortActivity,sortVisits,makeCsv,breakdownMetricLabel,summarizeVisitCoverage} from '../public/admin-dashboard.js';
import {onRequestPost as pageviewEndpoint} from '../functions/api/pageview.js';
import {onRequest as statsEndpoint} from '../functions/api/admin/stats.js';
// Exercise the actual SQLite DDL, upsert, prepared statements, reporting and
// session lifecycle. All identities and keys below are synthetic test fixtures.
const origin='https://www.creativeskroll.com';
const key='a'.repeat(64), wrong='b'.repeat(64);
function setup(){
  const sql=new DatabaseSync(':memory:');
  function prepare(query,params=[]){
    return {
      bind(...args){return prepare(query,args);},
      async run(){return sql.prepare(query).run(...params);},
      async first(){return sql.prepare(query).get(...params)||null;},
      async all(){return {results:sql.prepare(query).all(...params)};},
    };
  }
  const db={prepare,async batch(statements){
    sql.exec('BEGIN');
    try{
      const results=[];
      for(const stmt of statements)results.push(await stmt.all());
      sql.exec('COMMIT');return results;
    }catch(err){sql.exec('ROLLBACK');throw err;}
  }};
  return {env:{ADMIN_DB:db,ADMIN_ACCESS_KEY:key},sql,close:()=>sql.close()};
}
test('existing visit databases gain detailed network columns safely',async()=>{
  const f=setup();
  try{
    f.sql.exec(`CREATE TABLE admin_visit_events (
      id INTEGER PRIMARY KEY, occurred_at INTEGER NOT NULL, page TEXT NOT NULL, country TEXT NOT NULL,
      region TEXT, city TEXT, ip TEXT, device TEXT NOT NULL, browser TEXT NOT NULL, system TEXT NOT NULL,
      referrer TEXT NOT NULL, source TEXT NOT NULL, detailed INTEGER NOT NULL CHECK(detailed IN (0,1)),
      CHECK(detailed=1 OR (region IS NULL AND city IS NULL AND ip IS NULL))
    )`);
    await ensureAdminDb(f.env);
    const columns=new Set(f.sql.prepare('PRAGMA table_info(admin_visit_events)').all().map(row=>row.name));
    assert(columns.has('asn'));assert(columns.has('network'));
    await ensureAdminDb(f.env);
  }finally{f.close();}
});
function request(method='GET',path='/api/admin/auth',{candidate,cookie,originHeader=origin,ip='192.0.2.12',body}={}){
  const headers={'Origin':originHeader,'CF-Connecting-IP':ip};
  if(cookie)headers.Cookie=cookie;
  if(candidate!==undefined||body!==undefined){headers['Content-Type']='application/json';return new Request(origin+path,{method,headers,body:body??JSON.stringify({accessKey:candidate})});}
  return new Request(origin+path,{method,headers});
}
test('missing configuration fails closed; protected stats read rejects unauthenticated and invalid filters',async()=>{
  const f=setup();
  try{
    assert.equal((await authStatus(request(),{})).status,503);
    assert.equal((await statsEndpoint({request:request('GET','/api/admin/stats'),env:{}})).status,503);
    const denied=await statsEndpoint({request:request('GET','/api/admin/stats'),env:f.env});
    assert.equal(denied.status,401);assert.match(denied.headers.get('Cache-Control'),/no-store/);
    assert.equal(statsFilter(origin+'/api/admin/stats?days=1&device=mobile').days,1);
    for(const query of ['days=2','days=999','device=iphone','device=all&device=mobile','sql=DROP','days=0'])assert.equal(statsFilter(origin+'/api/admin/stats?'+query),null);
  }finally{f.close();}
});
test('only valid same-origin login sets an expiring secure server-side session; logout revokes it',async()=>{
  const f=setup();
  try{
    assert.equal(await checkKey(key,key),true);assert.equal(await checkKey(key,wrong),false);
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:key,originHeader:'https://evil.example'}),f.env)).status,403);
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:wrong}),f.env)).status,401);
    const signed=await login(request('POST','/api/admin/auth',{candidate:key}),f.env);
    assert.equal(signed.status,200);
    const raw=signed.headers.get('set-cookie');
    assert.match(raw,/HttpOnly; Secure; SameSite=Strict/);
    assert.match(raw,/Path=\/; Max-Age=28800/);
    const cookie=raw.split(';')[0],token=cookie.split('=')[1];
    assert.match(token,/^[a-f0-9]{64}$/);assert.notEqual(token,key);
    const dbRow=f.sql.prepare('SELECT token_hash,expires_at FROM admin_sessions').get();
    assert.notEqual(dbRow.token_hash,token);assert.notEqual(dbRow.token_hash,key);
    const status=await authStatus(request('GET','/api/admin/auth',{cookie}),f.env);
    assert.deepEqual(await status.json(),{configured:true,authenticated:true});
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie}),{...f.env,ADMIN_ACCESS_KEY:wrong}),false);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie}),f.env,Date.now()+9*3600000),false);
    assert.equal((await statsEndpoint({request:request('GET','/api/admin/stats?days=7&device=all',{cookie}),env:f.env})).status,200);
    assert.equal((await statsEndpoint({request:request('GET','/api/admin/stats?days=0',{cookie}),env:f.env})).status,400);
    assert.equal((await signOut(request('DELETE','/api/admin/auth',{cookie,originHeader:'https://evil.example'}),f.env)).status,403);
    const loggedOut=await signOut(request('DELETE','/api/admin/auth',{cookie}),f.env);
    assert.equal(loggedOut.status,200);assert.match(loggedOut.headers.get('set-cookie'),/Max-Age=0/);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie}),f.env),false);
  }finally{f.close();}
});
test('login attempts are bounded and rate-limited without storing raw source IP',async()=>{
  const f=setup();
  try{
    const time=Date.now();
    assert.equal((await login(request('POST','/api/admin/auth',{body:JSON.stringify({accessKey:'x'.repeat(1000)})}),f.env,time)).status,401);
    for(let i=1;i<8;i++)assert.equal((await login(request('POST','/api/admin/auth',{candidate:wrong}),f.env,time)).status,401);
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:key}),f.env,time)).status,429);
    const row=f.sql.prepare('SELECT client_hash,count FROM admin_attempts').get();
    assert.match(row.client_hash,/^[a-f0-9]{64}$/);assert.equal(row.count,9);
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:key}),f.env,time+16*60*1000)).status,200);
  }finally{f.close();}
});
test('real database aggregates report counts and device/date filters, not individual visitors',async()=>{
  const f=setup();
  try{
    const fields={path:'/tools',device:'desktop',browser:'chrome',system:'windows',referrer:'search',country:'IN'};
    await recordPageview(f.env,fields);await recordPageview(f.env,fields);
    await recordPageview(f.env,{...fields,path:'/image-compressor',device:'mobile',browser:'safari',system:'ios',referrer:'direct',country:'US'});
    await recordConversion(f.env,{event:'tool_download',section:'image-compressor',device:'mobile'});
    await recordConversion(f.env,{event:'enquiry_link',section:'tools',device:'desktop'});
    await recordConversion(f.env,{event:'resource_download',section:'brand-brief',device:'desktop'});
    await recordConversion(f.env,{event:'whatsapp',section:'contact',device:'desktop'});
    assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM admin_events WHERE kind=\'pageview\'').get().n,2);
    const all=await readStats(f.env,{days:7,device:'all'});
    assert.deepEqual(all.totals,{pageviews:3,whatsapp:1,enquiryLinks:1,downloads:1,resourceDownloads:1});
    assert.equal(all.daily.length,7);assert.equal(all.daily.at(-1).pageviews,3);
    assert.deepEqual(all.countries,[{label:'IN',count:2},{label:'US',count:1}]);
    assert.deepEqual(all.tools,[{label:'image-compressor',count:1}]);
    assert.deepEqual(all.resources,[{label:'brand-brief',count:1}]);
    assert.equal(all.daily.at(-1).resourceDownloads,1);
    assert.deepEqual(all.overview,{total:3,today:3,week:3,countries:2});
    assert.equal(all.activityRows,2);assert.equal(all.activity.length,2);
    assert.equal(all.activity.reduce((sum,row)=>sum+row.count,0),3);
    assert.deepEqual(Object.keys(all.activity[0]),['day','country','device','browser','system','referrer','page','count']);
    const normalized=normalizeStats(all,7,'all');
    assert.equal(sortActivity(normalized.activity,'safari','count','desc').length,1);
    assert.equal(sortActivity(normalized.activity,'','count','desc')[0].count,2);
    assert.equal(sortActivity(normalized.activity,'','count','asc')[0].count,1);
    assert.match(makeCsv(normalized),/activity_utc/);
    assert.match(makeCsv(normalized),/overview_all_devices/);
    assert.match(makeCsv(normalized),/image-compressor/);
    assert.match(makeCsv(normalized),/resource_download_clicks/);
    assert.match(makeCsv(normalized),/brand-brief/);
    assert.throws(()=>normalizeStats({...all,totals:{...all.totals,resourceDownloads:-1}},7,'all'));
    assert.throws(()=>normalizeStats({...all,overview:null},7,'all'));
    assert.throws(()=>normalizeStats({...all,activity:[{...all.activity[0],day:'not a date'}]},7,'all'));
    const mobile=await readStats(f.env,{days:1,device:'mobile'});
    assert.deepEqual(mobile.totals,{pageviews:1,whatsapp:0,enquiryLinks:0,downloads:1,resourceDownloads:0});
    assert.deepEqual(mobile.pages,[{label:'/image-compressor',count:1}]);
    assert.equal(mobile.activity.length,1);assert.equal(mobile.activity[0].device,'mobile');
    assert.deepEqual(mobile.overview,all.overview);
    // All-time overview is not incorrectly limited to the selected report.
    f.sql.prepare("INSERT INTO admin_events(day,kind,category,device,browser,system,referrer,country,count) VALUES(?,?,?,?,?,?,?,?,?)").run('2020-01-01','pageview','/','desktop','chrome','windows','direct','unknown',4);
    const extended=await readStats(f.env,{days:7,device:'all'});
    assert.deepEqual(extended.overview,{total:7,today:3,week:3,countries:2});
    assert.equal(extended.totals.pageviews,3);
    const older=await readStats(f.env,{days:7,device:'all'},Date.now()-86400000);
    assert.equal(older.totals.pageviews,0);
    const columns=f.sql.prepare('PRAGMA table_info(admin_events)').all().map(r=>r.name);
    assert.deepEqual(columns,['day','kind','category','device','browser','system','referrer','country','count']);
  }finally{f.close();}
});

const fakeIdentity={ADMIN_AUTH_MODE:'password',ADMIN_FIREBASE_API_KEY:'synthetic_key_for_testing_only',ADMIN_FIREBASE_OWNER_UID:'owner-fixture',ADMIN_OWNER_EMAIL:'owner@example.invalid',ADMIN_OWNER_USERNAME:'owner'};
const password='synthetic-test-password';
const passwordRequest=(username='owner',pass=password,opts={})=>request('POST','/api/admin/auth',{...opts,body:JSON.stringify({username,password:pass})});
const resetRequest=(opts={})=>request('POST','/api/admin/reset',{...opts,body:opts.body??'{}'});
function identityProvider(options={}){
  const calls=[];
  const fetcher=async (url,config)=>{
    const body=JSON.parse(config.body);
    const action=new URL(url).pathname;
    calls.push({action,body});
    assert.equal(config.method,'POST');assert.equal(config.redirect,'manual');
    assert.match(url,/^https:\/\/identitytoolkit\.googleapis\.com\/v1\/accounts:/);
    if(action.endsWith('signInWithPassword')){
      if(body.password!==password)return Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400});
      return Response.json({localId:options.uid??fakeIdentity.ADMIN_FIREBASE_OWNER_UID,email:options.email??fakeIdentity.ADMIN_OWNER_EMAIL,idToken:'synthetic-provider-token',refreshToken:'not-retained'});
    }
    if(action.endsWith('sendOobCode')){
      return options.resetFails?Response.json({error:{message:'USER_NOT_FOUND'}},{status:400}):Response.json({email:fakeIdentity.ADMIN_OWNER_EMAIL});
    }
    throw new Error('unexpected provider action');
  };
  return {fetcher,calls};
}
test('password mode accepts only the pinned owner; rejects old access key and invalidates old sessions',async()=>{
  const f=setup(),provider=identityProvider(),now=Date.now();
  const env={...f.env,...fakeIdentity};
  try{
    const old=await login(request('POST','/api/admin/auth',{candidate:key}),f.env,now);
    const oldCookie=old.headers.get('set-cookie').split(';')[0];
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:oldCookie}),env,now),false);
    assert.equal((await authStatus(request(),{...env,ADMIN_FIREBASE_OWNER_UID:''})).status,503);
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:key}),{...env,ADMIN_FIREBASE_OWNER_UID:''},now,provider.fetcher)).status,503);
    assert.deepEqual(await (await authStatus(request(),env)).json(),{configured:true,authenticated:false,mode:'password'});
    assert.equal((await login(request('POST','/api/admin/auth',{candidate:key}),env,now,provider.fetcher)).status,401);
    assert.equal((await login(passwordRequest('other'),env,now,provider.fetcher)).status,401);
    assert.equal(provider.calls.length,0);
    assert.equal((await login(passwordRequest('owner','wrong'),env,now,provider.fetcher)).status,401);
    assert.equal((await login(passwordRequest(),env,now,identityProvider({uid:'not-owner'}).fetcher)).status,401);
    assert.equal((await login(passwordRequest(),env,now,identityProvider({email:'other@example.invalid'}).fetcher)).status,401);
    const result=await login(passwordRequest('OWNER@EXAMPLE.INVALID'),env,now,provider.fetcher);
    assert.equal(result.status,200);
    assert.match(result.headers.get('set-cookie'),/Max-Age=3600; HttpOnly; Secure; SameSite=Strict/);
    const session=result.headers.get('set-cookie').split(';')[0];
    const response=await result.json();assert.deepEqual(response,{configured:true,authenticated:true});
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:session}),env,now),true);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:session}),env,now+3601000),false);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:session}),{...env,ADMIN_FIREBASE_OWNER_UID:'different'},now),false);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:session}),f.env,now),false);
    assert.equal((await signOut(request('DELETE','/api/admin/auth',{cookie:session}),env)).status,200);
    assert.equal(await sessionValid(request('GET','/api/admin/auth',{cookie:session}),env,now),false);
  }finally{f.close();}
});
test('recovery is fail-closed until configured, fixed-recipient, honest on errors and rate-limited globally and per client',async()=>{
  const f=setup(),provider=identityProvider(),env={...f.env,...fakeIdentity};
  const {resetPassword}=await import('../functions/_shared/admin-auth.js');
  const now=Date.now();
  try{
    assert.equal((await resetPassword(resetRequest(),f.env,now,provider.fetcher)).status,503);
    assert.equal((await resetPassword(resetRequest({originHeader:'https://evil.example'}),env,now,provider.fetcher)).status,403);
    assert.equal((await resetPassword(resetRequest({body:JSON.stringify({email:'attacker@example.invalid'})}),env,now,provider.fetcher)).status,400);
    assert.equal(provider.calls.length,0);
    assert.deepEqual(await (await resetPassword(resetRequest(),env,now,provider.fetcher)).json(),{sent:true});
    assert.equal((await resetPassword(resetRequest(),env,now,provider.fetcher)).status,429);
    assert.equal((await resetPassword(resetRequest({ip:'192.0.2.22'}),env,now,provider.fetcher)).status,200);
    assert.equal((await resetPassword(resetRequest({ip:'192.0.2.23'}),env,now,provider.fetcher)).status,200);
    assert.equal((await resetPassword(resetRequest({ip:'192.0.2.24'}),env,now,provider.fetcher)).status,429);
    assert.equal(provider.calls.length,3);
    assert.ok(provider.calls.every(c=>c.body.email===fakeIdentity.ADMIN_OWNER_EMAIL&&c.body.requestType==='PASSWORD_RESET'));
    assert.equal((await resetPassword(resetRequest(),env,now+3601000,identityProvider({resetFails:true}).fetcher)).status,503);
    assert.ok(f.sql.prepare('SELECT client_hash FROM admin_reset_attempts').all().every(x=>x.client_hash==='global'||/^[0-9a-f]{64}$/.test(x.client_hash)));
  }finally{f.close();}
});

test('provider redirects fail closed and never forward credentials',async()=>{
  const f=setup(),env={...f.env,...fakeIdentity},now=Date.now();
  let calls=0;
  const redirectProvider=async(url,config)=>{
    calls++;
    assert.equal(config.redirect,'manual');
    assert.equal(new URL(url).hostname,'identitytoolkit.googleapis.com');
    return new Response(null,{status:307,headers:{Location:'https://example.invalid/'}});
  };
  try{
    const result=await login(passwordRequest(),env,now,redirectProvider);
    assert.equal(result.status,503);
    assert.equal(result.headers.get('set-cookie'),null);
    const {resetPassword}=await import('../functions/_shared/admin-auth.js');
    assert.equal((await resetPassword(resetRequest(),env,now,redirectProvider)).status,503);
    assert.equal(calls,2);
  }finally{f.close();}
});

test('recent event log is chronological, consent-gated, owner-only and kept apart from aggregates',async()=>{
  const f=setup(),now=Date.now();
  try{
    const common={path:'/tools',device:'desktop',browser:'chrome',system:'windows',referrer:'search',country:'IN'};
    await recordPageview(f.env,common); // old event, aggregate only
    const req=(consent,headers={},extra={})=>{
      const r=new Request(origin+'/api/pageview',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.42','X-Forwarded-For':'198.51.100.77',...headers},body:JSON.stringify({path:'/image-compressor',device:'mobile',browser:'safari',system:'ios',referrer:'search',source:'google',detailConsent:consent,...extra})});
      Object.defineProperty(r,'cf',{value:{country:'IN',city:'Fixture City',region:'Fixture Region',latitude:'12.345',longitude:'67.890',asn:12345,asOrganization:'Fixture Network'}});
      return r;
    };
    assert.equal((await pageviewEndpoint({request:req(false),env:f.env})).status,204);
    assert.equal((await pageviewEndpoint({request:req(true),env:f.env})).status,204);
    assert.equal((await pageviewEndpoint({request:req(true,{'Sec-GPC':'1'}),env:f.env})).status,204);
    assert.equal((await pageviewEndpoint({request:req(true,{}, {ip:'198.51.100.77'}),env:f.env})).status,400);
    const current=await readStats(f.env,{days:30,device:'all'});
    assert.equal(current.totals.pageviews,3);
    assert.equal(current.visitRows,2);
    assert.equal(current.visits.length,2);
    const full=current.visits.find(row=>row.detailed),anonymous=current.visits.find(row=>!row.detailed);
    assert.equal(full.ip,'192.0.2.42');
    assert.equal(full.city,'Fixture City');assert.equal(full.region,'Fixture Region');
    assert.equal(full.asn,12345);assert.equal(full.network,'Fixture Network');
    assert.equal(full.country,'IN');assert.equal(full.source,'google');assert.equal(full.page,'/image-compressor');
    assert.ok(full.timestamp>=now&&full.timestamp<=Date.now());
    assert.equal(anonymous.ip,null);assert.equal(anonymous.city,null);assert.equal(anonymous.region,null);assert.equal(anonymous.asn,null);assert.equal(anonymous.network,null);
    const {visits}=normalizeStats(current,30,'all');
    assert.equal(sortVisits(visits,'fixture City').length,1);
    assert.equal(sortVisits(visits,'Fixture Network').length,1);
    assert.equal(sortVisits(visits,'AS12345').length,1);
    assert.equal(sortVisits(visits,'192.0.2.42').length,1);
    assert.equal(sortVisits(visits,'India').length,2);
    assert.equal(sortVisits(visits,'','timestamp','desc','detailed').length,1);
    assert.equal(sortVisits(visits,'','timestamp','desc','ip').length,1);
    assert.equal(sortVisits(visits,'','timestamp','desc','anonymous').length,1);
    assert.equal(sortVisits(visits,'','timestamp','desc','missing').length,0);
    const mixed=[...visits,{...full,ip:null,city:null,region:null}];
    assert.deepEqual(summarizeVisitCoverage(mixed),{ip:1,anonymous:1,missing:1});
    assert.equal(sortVisits(mixed,'','timestamp','desc','missing').length,1);
    assert.throws(()=>sortVisits(mixed,'','timestamp','desc','invalid'));
    assert.ok(!makeCsv(normalizeStats(current,30,'all')).includes('192.0.2.42'));
    assert.ok(!JSON.stringify(current).includes('198.51.100.77'));
    assert.ok(!JSON.stringify(current).includes('12.345'));
    assert.equal((await statsEndpoint({request:request('GET','/api/admin/stats?days=30&device=all'),env:f.env})).status,401);
    const signed=await login(request('POST','/api/admin/auth',{candidate:key}),f.env);
    const report=await statsEndpoint({request:request('GET','/api/admin/stats?days=30&device=mobile',{cookie:signed.headers.get('set-cookie').split(';')[0]}),env:f.env});
    assert.equal(report.status,200);assert.match(report.headers.get('Cache-Control'),/no-store/);
    const reportData=await report.json();assert.equal(reportData.visits.length,2);
    assert.equal(reportData.totals.pageviews,2);
    // Old entries are expired from detailed report and purged from active D1;
    // anonymous long-term aggregate counts are retained.
    f.sql.prepare('UPDATE admin_visit_events SET occurred_at=? WHERE detailed=1').run(now-VISIT_RETENTION_MS-1);
    const after=await readStats(f.env,{days:90,device:'all'},Date.now());
    assert.equal(after.visitRows,1);assert.equal(after.totals.pageviews,3);
    assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM admin_visit_events WHERE detailed=1').get().n,0);
    assert.equal(validVisitIp('2001:db8::1'),'2001:db8::1');
    for(const invalid of ['999.2.4.5','192.0.2.42, 198.51.100.7','::garbage','x.com','012.0.0.1','1.2.3.4/8'])assert.equal(validVisitIp(invalid),null);
    assert.equal(validVisitAsn(12345),12345);
    for(const invalid of [0,-1,1.2,4294967296,'12345',null])assert.equal(validVisitAsn(invalid),null);
    assert.throws(()=>normalizeStats({...current,visits:[{...anonymous,ip:'192.0.2.42'}]},30,'all'));
    assert.throws(()=>normalizeStats({...current,visits:[{...anonymous,network:'Fixture Network',asn:12345}]},30,'all'));
  }finally{f.close();}
});

test('tagged social landing is accepted as a bounded source without changing raw referrer or privacy',async()=>{
  const f=setup();
  try{
    const body={path:'/youtube-thumbnail-resizer',device:'mobile',browser:'safari',system:'ios',referrer:'direct',source:'tagged_linkedin',detailConsent:false};
    const req=new Request(origin+'/api/pageview',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await pageviewEndpoint({request:req,env:f.env})).status,204);
    const stats=await readStats(f.env,{days:7,device:'all'});
    assert.equal(stats.totals.pageviews,1);
    assert.deepEqual(stats.referrers,[{label:'direct',count:1}]);
    assert.equal(stats.visits[0].source,'tagged_linkedin');
    assert.equal(stats.visits[0].referrer,'direct');
    assert.equal(stats.visits[0].ip,null);
    assert.equal(sortVisits(normalizeStats(stats,7,'all').visits,'LinkedIn (tagged)').length,1);
    assert(!makeCsv(normalizeStats(stats,7,'all')).includes('tagged_linkedin'));
  }finally{f.close();}
});

test('report categories identify resource clicks separately from pageviews and tool downloads',()=>{
  assert.equal(breakdownMetricLabel('resources'),'Resource download clicks');
  assert.equal(breakdownMetricLabel('tools'),'Download events');
  for(const category of ['pages','countries','referrers','devices','browsers','systems'])assert.equal(breakdownMetricLabel(category),'Pageview events');
});
