import {adminJson,isConfigured,sessionValid} from '../../_shared/admin-auth.js';
import {readStats,statsFilter} from '../../_shared/admin-data.js';
export async function onRequest({request,env}) {
  if(request.method!=='GET')return adminJson({error:'Method not allowed'},405,{'Allow':'GET'});
  if(!isConfigured(env))return adminJson({error:'Admin service is not configured'},503);
  try{
    if(!await sessionValid(request,env))return adminJson({error:'Sign in required'},401);
    const filter=statsFilter(request.url);
    if(!filter)return adminJson({error:'Invalid report filter'},400);
    return adminJson(await readStats(env,filter));
  }catch{return adminJson({error:'Analytics data unavailable'},503);}
}
