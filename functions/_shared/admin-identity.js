// The owner account is pinned to a provider UID and email. No public signup,
// passwords, Google tokens or provider responses are stored in the application.
const providerUrl='https://identitytoolkit.googleapis.com/v1/accounts:';
export function passwordIdentity(env) {
  if(env?.ADMIN_AUTH_MODE!=='password')return null;
  const apiKey=env?.ADMIN_FIREBASE_API_KEY;
  const uid=env?.ADMIN_FIREBASE_OWNER_UID;
  const email=env?.ADMIN_OWNER_EMAIL;
  const username=env?.ADMIN_OWNER_USERNAME;
  if(typeof apiKey!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(apiKey)||
     typeof uid!=='string'||uid.length<1||uid.length>128||
     typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
     typeof username!=='string'||!/^[a-zA-Z0-9_.-]{1,64}$/.test(username))return null;
  return {apiKey,uid,email:email.toLowerCase(),username:username.toLowerCase()};
}
export function ownerMatches(identity,username){
  if(typeof username!=='string'||username.length>254)return false;
  const normalized=username.trim().toLowerCase();
  return normalized===identity.username||normalized===identity.email;
}
async function identityRequest(identity,action,body,fetcher){
  const response=await fetcher(providerUrl+action+'?key='+encodeURIComponent(identity.apiKey),{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body),
    // Manual mode works on older Pages compatibility dates; never follow redirects
    // carrying the password or API key. Every non-2xx response is rejected.
    redirect:'manual',signal:AbortSignal.timeout(12000),
  });
  // Auth errors are kept generic and provider tokens/error contents never leave the backend.
  if(!response.ok){
    if(response.status===400||response.status===401||response.status===403)return null;
    throw new Error('identity-provider-unavailable');
  }
  return response.json();
}
export async function checkOwnerPassword(identity,username,password,fetcher=fetch){
  if(!ownerMatches(identity,username)||typeof password!=='string'||password.length<1||password.length>1024)return false;
  const result=await identityRequest(identity,'signInWithPassword',{email:identity.email,password,returnSecureToken:true},fetcher);
  return !!result&&result.localId===identity.uid&&typeof result.email==='string'&&result.email.toLowerCase()===identity.email&&typeof result.idToken==='string'&&result.idToken.length>0;
}
export async function sendOwnerReset(identity,fetcher=fetch){
  const result=await identityRequest(identity,'sendOobCode',{requestType:'PASSWORD_RESET',email:identity.email},fetcher);
  return !!result&&typeof result.email==='string'&&result.email.toLowerCase()===identity.email;
}
