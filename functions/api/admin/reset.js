import {adminJson,resetPassword} from '../../_shared/admin-auth.js';
export function onRequest({request,env}){
  if(request.method!=='POST')return adminJson({error:'Method not allowed'},405,{'Allow':'POST'});
  return resetPassword(request,env);
}
