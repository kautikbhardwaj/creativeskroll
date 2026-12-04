import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {authStatus,login,signOut,sessionValid,checkKey} from '../functions/_shared/admin-auth.js';
import {recordPageview,recordConversion,readStats,statsFilter} from '../functions/_shared/admin-data.js';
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
    await recordConversion(f.env,{event:'whatsapp',section:'contact',device:'desktop'});
    assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM admin_events WHERE kind=\'pageview\'').get().n,2);
    const all=await readStats(f.env,{days:7,device:'all'});
    assert.deepEqual(all.totals,{pageviews:3,whatsapp:1,enquiryLinks:1,downloads:1});
    assert.equal(all.daily.length,7);assert.equal(all.daily.at(-1).pageviews,3);
    assert.deepEqual(all.countries,[{label:'IN',count:2},{label:'US',count:1}]);
    assert.deepEqual(all.tools,[{label:'image-compressor',count:1}]);
    const mobile=await readStats(f.env,{days:1,device:'mobile'});
    assert.deepEqual(mobile.totals,{pageviews:1,whatsapp:0,enquiryLinks:0,downloads:1});
    assert.deepEqual(mobile.pages,[{label:'/image-compressor',count:1}]);
    const older=await readStats(f.env,{days:7,device:'all'},Date.now()-86400000);
    assert.equal(older.totals.pageviews,0);
    const columns=f.sql.prepare('PRAGMA table_info(admin_events)').all().map(r=>r.name);
    assert.deepEqual(columns,['day','kind','category','device','browser','system','referrer','country','count']);
  }finally{f.close();}
});
