import { ensureAdminDb } from './admin-data.js';
import { passwordIdentity, checkOwnerPassword, sendOwnerReset } from './admin-identity.js';
const encoder=new TextEncoder();
const KEY_FORMAT=/^[a-f0-9]{64}$/;
const COOKIE='__Host-cs_admin';
const SESSION_SECONDS=8*60*60;
const PASSWORD_SESSION_SECONDS=60*60;
const RESET_WINDOW=60*60;
const ATTEMPT_WINDOW=15*60;
const ATTEMPTS=8;
export function isConfigured(env) {return !!env?.ADMIN_DB && typeof env.ADMIN_ACCESS_KEY==='string' && KEY_FORMAT.test(env.ADMIN_ACCESS_KEY) && (!env.ADMIN_AUTH_MODE||env.ADMIN_AUTH_MODE==='key'||!!passwordIdentity(env));}
export function adminJson(data,status=200,headers={}) {
  return Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer',...headers}});
}
export function sameOrigin(request) {return request.headers.get('Origin')===new URL(request.url).origin;}
function keyHex(bytes) {return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
async function importKey(secret) {
  return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function checkKey(secret,candidate) {
  if(!KEY_FORMAT.test(candidate))return false;
  const message=encoder.encode('creative-skroll/admin/key-check/v1');
  const signature=await crypto.subtle.sign('HMAC',await importKey(secret),message);
  return crypto.subtle.verify('HMAC',await importKey(candidate),signature,message);
}
async function keyedHash(secret,purpose,value) {
  return keyHex(await crypto.subtle.sign('HMAC',await importKey(secret),encoder.encode(purpose+'\n'+value)));
}
function sessionPurpose(env){const identity=passwordIdentity(env);return identity?'session:password:'+identity.uid:'session';}
function cookieToken(request) {
  const value=request.headers.get('Cookie')||'';
  if(value.length>8192)return null;
  const matches=value.split(';').map(v=>v.trim()).filter(v=>v.startsWith(COOKIE+'='));
  if(matches.length!==1)return null;
  const token=matches[0].slice(COOKIE.length+1);
  return KEY_FORMAT.test(token)?token:null;
}
function cookie(value,age) { return COOKIE+'='+value+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Strict'; }
export async function sessionValid(request,env,now=Date.now()) {
  if(!isConfigured(env))return false;
  const token=cookieToken(request);
  if(!token)return false;
  const db=await ensureAdminDb(env);
  const digest=await keyedHash(env.ADMIN_ACCESS_KEY,sessionPurpose(env),token);
  return !!await db.prepare('SELECT 1 AS valid FROM admin_sessions WHERE token_hash=? AND expires_at>?').bind(digest,Math.floor(now/1000)).first();
}
async function attemptAllowed(request,env,now) {
  const db=await ensureAdminDb(env);
  const bucket=Math.floor(now/1000/ATTEMPT_WINDOW);
  // A short-lived keyed rate-limit bucket, never a stored source IP or analytics ID.
  const ip=(request.headers.get('CF-Connecting-IP')||'unknown').slice(0,64);
  const clientHash=await keyedHash(env.ADMIN_ACCESS_KEY,'login-rate:'+bucket,ip);
  await db.prepare('DELETE FROM admin_attempts WHERE bucket < ?').bind(bucket-1).run();
  const result=await db.prepare(`INSERT INTO admin_attempts(bucket,client_hash,count) VALUES(?,?,1)
    ON CONFLICT(bucket,client_hash) DO UPDATE SET count=count+1 RETURNING count`).bind(bucket,clientHash).first();
  if(!result||Number(result.count)>ATTEMPTS)return false;
  if(passwordIdentity(env)){
    const global=await db.prepare(`INSERT INTO admin_attempts(bucket,client_hash,count) VALUES(?, 'password-global', 1)
      ON CONFLICT(bucket,client_hash) DO UPDATE SET count=count+1 RETURNING count`).bind(bucket).first();
    return !!global&&Number(global.count)<=40;
  }
  return true;
}
async function boundedJson(request,max=160) {
  if((request.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase()!=='application/json'||!request.body)return null;
  const reader=request.body.getReader();let bytes=new Uint8Array(0);
  try {
    for(;;){
      const {done,value}=await reader.read();if(done)break;
      if(bytes.length+value.length>max){await reader.cancel();return null;}
      const next=new Uint8Array(bytes.length+value.length);next.set(bytes);next.set(value,bytes.length);bytes=next;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch{return null;}
}
export async function authStatus(request,env) {
  if(!isConfigured(env))return adminJson({configured:false,authenticated:false},503);
  try{return adminJson({configured:true,authenticated:await sessionValid(request,env),...(passwordIdentity(env)?{mode:'password'}:{})});}
  catch{return adminJson({configured:false,authenticated:false},503);}
}
export async function login(request,env,now=Date.now(),fetcher=fetch) {
  if(!sameOrigin(request))return adminJson({error:'Request not allowed'},403);
  if(!isConfigured(env))return adminJson({configured:false,authenticated:false},503);
  try{
    if(!await attemptAllowed(request,env,now))return adminJson({error:'Too many attempts. Wait 15 minutes.'},429,{'Retry-After':String(ATTEMPT_WINDOW)});
    const identity=passwordIdentity(env);
    const input=await boundedJson(request,identity?8192:160);
    const authorized=identity
      ? !!input&&Object.keys(input).length===2&&await checkOwnerPassword(identity,input.username,input.password,fetcher)
      : !!input&&typeof input.accessKey==='string'&&Object.keys(input).length===1&&await checkKey(env.ADMIN_ACCESS_KEY,input.accessKey);
    if(!authorized)return adminJson({error:identity?'Incorrect username or password':'Invalid access key'},401);
    // Password mode disables the legacy key as a login credential. It is retained
    // exclusively for signing sessions and rate-limit hashes.
    const lifetime=identity?PASSWORD_SESSION_SECONDS:SESSION_SECONDS;
    const time=Math.floor(now/1000); const token=keyHex(crypto.getRandomValues(new Uint8Array(32)));
    const db=await ensureAdminDb(env);
    const digest=await keyedHash(env.ADMIN_ACCESS_KEY,sessionPurpose(env),token);
    await db.batch([
      db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').bind(time),
      db.prepare('INSERT INTO admin_sessions(token_hash,expires_at) VALUES(?,?)').bind(digest,time+lifetime)
    ]);
    return adminJson({configured:true,authenticated:true},200,{'Set-Cookie':cookie(token,lifetime)});
  }catch{return adminJson({error:'Admin service unavailable'},503);}
}
export async function signOut(request,env) {
  if(!sameOrigin(request))return adminJson({error:'Request not allowed'},403);
  try{
    const token=cookieToken(request);
    if(isConfigured(env)&&token){const db=await ensureAdminDb(env);await db.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(await keyedHash(env.ADMIN_ACCESS_KEY,sessionPurpose(env),token)).run();}
    return adminJson({configured:isConfigured(env),authenticated:false},200,{'Set-Cookie':cookie('',0)});
  }catch{return adminJson({error:'Admin service unavailable'},503,{'Set-Cookie':cookie('',0)});}
}

// Fixed-recipient recovery. A global limit prevents distributed reset spam and
// an IP-keyed limit prevents repeated requests from a single client. No raw IPs.
export async function resetPassword(request,env,now=Date.now(),fetcher=fetch){
  if(!sameOrigin(request))return adminJson({error:'Request not allowed'},403);
  const identity=passwordIdentity(env);
  if(!isConfigured(env)||!identity)return adminJson({error:'Password recovery is not configured'},503);
  const input=await boundedJson(request,32);
  if(!input||Array.isArray(input)||typeof input!=='object'||Object.keys(input).length!==0)return adminJson({error:'Invalid request'},400);
  try{
    const db=await ensureAdminDb(env),bucket=Math.floor(now/1000/RESET_WINDOW);
    const ip=(request.headers.get('CF-Connecting-IP')||'unknown').slice(0,64);
    const client=await keyedHash(env.ADMIN_ACCESS_KEY,'reset-rate:'+bucket,ip);
    await db.prepare('DELETE FROM admin_reset_attempts WHERE bucket < ?').bind(bucket-1).run();
    // A limit of three requests per hourly bucket across all clients. Each
    // client can send at most one. No arbitrary email recipient is accepted.
    const claim=await db.prepare(`INSERT INTO admin_reset_attempts(bucket,client_hash,count) VALUES(?,?,1)
      ON CONFLICT(bucket,client_hash) DO UPDATE SET count=count+1 RETURNING count`).bind(bucket,client).first();
    if(!claim||Number(claim.count)>1)return adminJson({error:'Please wait before requesting another reset'},429,{'Retry-After':String(RESET_WINDOW)});
    const global=await db.prepare(`INSERT INTO admin_reset_attempts(bucket,client_hash,count) VALUES(?, 'global', 1)
      ON CONFLICT(bucket,client_hash) DO UPDATE SET count=count+1 RETURNING count`).bind(bucket).first();
    if(!global||Number(global.count)>3)return adminJson({error:'Please wait before requesting another reset'},429,{'Retry-After':String(RESET_WINDOW)});
    if(!await sendOwnerReset(identity,fetcher))return adminJson({error:'Unable to send a reset link. Please try again later.'},503);
    return adminJson({sent:true});
  }catch{return adminJson({error:'Unable to send a reset link. Please try again later.'},503);}
}
