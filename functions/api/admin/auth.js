import {adminJson,authStatus,login,signOut} from '../../_shared/admin-auth.js';
export function onRequest({request,env}) {
  if(request.method==='GET')return authStatus(request,env);
  if(request.method==='POST')return login(request,env);
  if(request.method==='DELETE')return signOut(request,env);
  return adminJson({error:'Method not allowed'},405,{'Allow':'GET, POST, DELETE'});
}
