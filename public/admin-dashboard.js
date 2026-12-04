/* Private, first-party studio reporting. No credential or visitor data persistence. */
const metricKeys = ['pageviews', 'whatsapp', 'enquiryLinks', 'downloads'];
const breakdownKeys = ['pages', 'tools', 'countries', 'referrers', 'devices', 'browsers', 'systems'];
const categoryLabels = {pages:'Pages',tools:'Tools',countries:'Countries',referrers:'Referrers',devices:'Devices',browsers:'Browsers',systems:'Operating systems'};
const validDays = [1,7,30,90];
const validDevices = ['all','desktop','mobile','tablet','unknown'];
const formatNumber = value => value.toLocaleString('en-IN');
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function readCounts(obj) {
  if(!isObject(obj) || !metricKeys.every(key => isCount(obj[key]))) throw new Error('Invalid aggregate count.');
  return Object.fromEntries(metricKeys.map(key=>[key,obj[key]]));
}
function isDay(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function normalizeStats(data, requestedDays, requestedDevice) {
  if(!isObject(data) || !validDays.includes(data.days) || !validDevices.includes(data.device) || data.days !== requestedDays || data.device !== requestedDevice) throw new Error('Unexpected report filters.');
  if(!Array.isArray(data.daily)) throw new Error('Missing daily data.');
  const daily = data.daily.map(row=>{
    if(!isObject(row) || !isDay(row.day)) throw new Error('Invalid daily row.');
    return {day:row.day,...readCounts(row)};
  }).sort((a,b)=>a.day.localeCompare(b.day));
  if(new Set(daily.map(row=>row.day)).size!==daily.length) throw new Error('Duplicate daily row.');
  const groups = {};
  for(const key of breakdownKeys) {
    if(!Array.isArray(data[key])) throw new Error('Missing breakdown data.');
    groups[key]=data[key].map(row=>{
      if(!isObject(row)||typeof row.label!=='string'||!isCount(row.count)) throw new Error('Invalid breakdown row.');
      return {label:row.label,count:row.count};
    });
  }
  const startedAt = typeof data.startedAt === 'string' && Number.isFinite(Date.parse(data.startedAt)) ? data.startedAt : null;
  return {days:data.days,device:data.device,startedAt,totals:readCounts(data.totals),daily,...groups};
}
export function sortBreakdown(rows, query, mode) {
  const term = query.trim().toLocaleLowerCase();
  return rows.filter(row=>row.label.toLocaleLowerCase().includes(term)).sort((a,b)=>{
    const alphabetical = a.label.localeCompare(b.label,undefined,{sensitivity:'base'});
    if(mode==='label-asc')return alphabetical;
    if(mode==='label-desc')return -alphabetical;
    if(mode==='count-asc')return a.count-b.count||alphabetical;
    return b.count-a.count||alphabetical;
  });
}
function csvCell(value) {
  let text=String(value??'');
  // Spreadsheet formula protection also covers leading whitespace and control chars.
  if(/^[\s\uFEFF]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export function makeCsv(stats) {
  const rows=[['section','label','pageviews','whatsapp_clicks','enquiry_link_clicks','download_events','count','days','device','tracking_start_utc']];
  const row=(section,label,counts,count)=>[section,label,...metricKeys.map(key=>counts?.[key]??''),count??'',stats.days,stats.device,stats.startedAt??''];
  rows.push(row('totals','All recorded events',stats.totals,null));
  for(const day of stats.daily) rows.push(row('daily_utc',day.day,day,null));
  for(const key of breakdownKeys) for(const item of sortBreakdown(stats[key],'','count-desc')) rows.push(row(key,item.label,null,item.count));
  return '\uFEFF'+rows.map(values=>values.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
function init(){
  const $=id=>document.getElementById(id);
  const access=$('access-panel'), dashboard=$('dashboard'), login=$('login-form'), keyInput=$('access-key'), loginButton=$('login-button'), retry=$('retry-access'), logout=$('logout'), refresh=$('refresh'), exportButton=$('export-csv');
  const usernameInput=$('admin-username'), passwordInput=$('admin-password'), passwordFields=$('password-fields'), keyFields=$('key-fields'), resetButton=$('reset-password'), resetHint=$('reset-hint');
  const statusAccess=$('access-status'), statusStats=$('stats-status'), statsContent=$('stats-content');
  const days=$('days'), device=$('device'), breakdown=$('breakdown'), search=$('search'), sort=$('sort');
  let authMode='key';
  let currentStats=null, statsRequest=null, authGeneration=0, authBusy=false, authenticated=false, csvUrl=null, csvTimer=null;
  const text=(el,value)=>{el.textContent=value;};
  function notice(el,message,error=false){text(el,message);el.classList.toggle('error',error);}
  function cancelStats(){if(statsRequest){statsRequest.abort();statsRequest=null;}}
  function revokeCsv(){if(csvTimer!==null)clearTimeout(csvTimer);csvTimer=null;if(csvUrl)URL.revokeObjectURL(csvUrl);csvUrl=null;}
  function clearStats(){
    cancelStats();revokeCsv();currentStats=null;statsContent.hidden=true;exportButton.disabled=true;
    refresh.disabled=false;
    for(const key of metricKeys)text($('total-'+key),'—');
    $('daily-body').replaceChildren();$('breakdown-body').replaceChildren();
    text($('report-period'),'');text($('tracking-start'),'');text($('breakdown-meta'),'');search.value='';
    $('daily-empty').hidden=true;$('breakdown-empty').hidden=true;
  }
  function showAccess(message,{canLogin=false,canRetry=false,signOutPending=false,error=false}={}){
    authenticated=false;clearStats();dashboard.hidden=true;access.hidden=false;
    keyInput.value='';passwordInput.value='';login.hidden=!canLogin;loginButton.disabled=!canLogin;
    const usePassword=authMode==='password';
    keyFields.hidden=usePassword;keyInput.disabled=usePassword;keyInput.required=!usePassword;
    passwordFields.hidden=!usePassword;usernameInput.disabled=!usePassword;passwordInput.disabled=!usePassword;
    usernameInput.required=usePassword;passwordInput.required=usePassword;
    resetButton.hidden=!usePassword;resetButton.disabled=!usePassword||!canLogin;resetHint.hidden=!usePassword;
    retry.hidden=!canRetry;retry.disabled=false;
    logout.hidden=!signOutPending;logout.disabled=false;
    notice(statusAccess,message,error);
  }
  function rowCell(value,header=false){
    const cell=document.createElement(header?'th':'td');if(header)cell.scope='row';
    text(cell,value);return cell;
  }
  function drawBreakdown(){
    if(!authenticated||!currentStats)return;
    const category=breakdown.value;
    if(!breakdownKeys.includes(category))return;
    const all=currentStats[category],visible=sortBreakdown(all,search.value,sort.value);
    const maximum=Math.max(1,...all.map(row=>row.count));
    const fragment=document.createDocumentFragment();
    for(const row of visible){
      const tr=document.createElement('tr');
      const label=row.label || '(empty label)';
      tr.append(rowCell(label,true));
      const meterCell=document.createElement('td'),meter=document.createElement('meter');
      meter.min=0;meter.max=maximum;meter.value=row.count;meter.setAttribute('aria-label',`${label}: ${formatNumber(row.count)} of maximum ${formatNumber(maximum)}`);
      meterCell.append(meter);tr.append(meterCell);
      const count=rowCell(formatNumber(row.count));count.className='numeric';tr.append(count);fragment.append(tr);
    }
    $('breakdown-body').replaceChildren(fragment);
    text($('breakdown-caption'),categoryLabels[category]+' aggregate counts');
    text($('breakdown-meta'),`Showing ${formatNumber(visible.length)} of ${formatNumber(all.length)} returned labels · ${category==='tools'?'Download events':'Pageview events'}. Relative bars use the highest count in this category.`);
    $('breakdown-empty').hidden=visible.length!==0;
  }
  function drawStats(stats){
    for(const key of metricKeys)text($('total-'+key),formatNumber(stats.totals[key]));
    text($('report-period'),`${stats.days===1?'Today (UTC)':`Last ${stats.days} days (UTC)`} · ${stats.device==='all'?'All devices':stats.device} · Updated just now`);
    text($('tracking-start'),stats.startedAt?`Tracking began: ${new Date(stats.startedAt).toISOString().slice(0,10)} UTC`:'Tracking start date was not reported.');
    const fragment=document.createDocumentFragment();
    for(const day of stats.daily){
      const tr=document.createElement('tr');tr.append(rowCell(day.day,true));
      for(const key of metricKeys){const cell=rowCell(formatNumber(day[key]));cell.className='numeric';tr.append(cell);}
      fragment.append(tr);
    }
    $('daily-body').replaceChildren(fragment);$('daily-empty').hidden=stats.daily.length!==0;
    drawBreakdown();statsContent.hidden=false;exportButton.disabled=false;
  }
  async function loadStats(){
    if(!authenticated)return;
    clearStats();
    const chosenDays=Number(days.value),chosenDevice=device.value;
    if(!validDays.includes(chosenDays)||!validDevices.includes(chosenDevice)){
      notice(statusStats,'Select a supported date range and device.',true);return;
    }
    const controller=new AbortController();
    statsRequest=controller;refresh.disabled=true;
    notice(statusStats,'Loading aggregate analytics…');
    try{
      const response=await fetch('/api/admin/stats?'+new URLSearchParams({days:String(chosenDays),device:chosenDevice}),{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'},signal:controller.signal});
      if(!authenticated||statsRequest!==controller)return;
      if(response.status===401){showAccess('Your session expired. Sign in again.',{canLogin:true,error:true});return;}
      if(response.status===503){notice(statusStats,'Analytics setup is pending. Your owner session is active, but the data store is not configured or available. No counts are shown.');return;}
      if(!response.ok)throw new Error('Request failed');
      const payload=await response.json();
      if(!authenticated||statsRequest!==controller)return;
      currentStats=normalizeStats(payload,chosenDays,chosenDevice);drawStats(currentStats);
      notice(statusStats,'');
    }catch(e){
      if(!authenticated||statsRequest!==controller||e?.name==='AbortError')return;
      clearStats();notice(statusStats,'Unable to load verified analytics. No counts are shown. Please refresh or try again later.',true);
    }finally{if(statsRequest===controller){statsRequest=null;refresh.disabled=false;}}
  }
  function showDashboard(){
    authenticated=true;keyInput.value='';passwordInput.value='';access.hidden=true;dashboard.hidden=false;logout.hidden=false;logout.disabled=false;
    const heading=$('dashboard-heading');heading.tabIndex=-1;heading.focus();
    void loadStats();
  }
  async function checkSession(){
    const operation=++authGeneration;authBusy=true;
    showAccess('Checking secure session…');
    try{
      const response=await fetch('/api/admin/auth',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
      if(operation!==authGeneration)return;
      if(response.status===503){showAccess('Owner authentication setup is pending. Try again after access has been configured.',{canRetry:true});return;}
      if(response.status===401){showAccess('Sign in to your private studio workspace.',{canLogin:true});return;}
      if(!response.ok)throw new Error('Session check failed');
      const state=await response.json();
      if(operation!==authGeneration)return;
      if(typeof state?.authenticated!=='boolean'||typeof state?.configured!=='boolean')throw new Error('Invalid session status');
      if(!state.configured){showAccess('Owner authentication setup is pending. Try again after access has been configured.',{canRetry:true});return;}
      authMode=state.mode==='password'?'password':'key';
      if(state.authenticated){showDashboard();return;}
      showAccess('Sign in to your private studio workspace.',{canLogin:true});
    }catch{
      if(operation===authGeneration)showAccess('Unable to check your session securely. Please retry.',{canRetry:true,error:true});
    }finally{if(operation===authGeneration)authBusy=false;}
  }
  login.addEventListener('submit',async e=>{
    e.preventDefault();
    if(authBusy||login.hidden)return;
    const usePassword=authMode==='password';
    const credentials=usePassword?{username:usernameInput.value.trim(),password:passwordInput.value}:{accessKey:keyInput.value.trim()};
    keyInput.value='';passwordInput.value='';
    if(usePassword?(!credentials.username||!credentials.password):!(/^[a-f0-9]{64}$/.test(credentials.accessKey))){
      notice(statusAccess,usePassword?'Enter your username and password.':'Enter your 64-character lowercase hexadecimal owner key.',true);(usePassword?usernameInput:keyInput).focus();return;
    }
    const operation=++authGeneration;authBusy=true;loginButton.disabled=true;resetButton.disabled=true;
    try{
      notice(statusAccess,'Signing in securely…');
      const response=await fetch('/api/admin/auth',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(credentials)});
      if(operation!==authGeneration)return;
      if(response.status===401){showAccess(usePassword?'Incorrect username or password. Please try again.':'Access key not accepted. Please try again.',{canLogin:true,error:true});(usePassword?passwordInput:keyInput).focus();return;}
      if(response.status===503){showAccess('Owner authentication setup is pending.',{canRetry:true});return;}
      if(response.status===429){showAccess('Too many attempts. Wait before trying again.',{canRetry:true,error:true});return;}
      if(!response.ok)throw new Error('Sign-in failed');
      // The owner session is verified with a fresh status request before exposing data.
      await checkSession();
    }catch{
      if(operation===authGeneration)showAccess('Unable to sign in securely. Retry the session check.',{canRetry:true,error:true});
    }finally{if(operation===authGeneration){authBusy=false;if(!login.hidden){loginButton.disabled=false;resetButton.disabled=authMode!=='password';}}}
  });
  resetButton.addEventListener('click',async ()=>{
    if(authBusy||login.hidden||authMode!=='password')return;
    const operation=++authGeneration;authBusy=true;loginButton.disabled=true;resetButton.disabled=true;
    passwordInput.value='';
    try{
      notice(statusAccess,'Requesting a password reset link…');
      const response=await fetch('/api/admin/reset',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/json'},body:'{}'});
      if(operation!==authGeneration)return;
      if(response.status===429){notice(statusAccess,'Please wait before requesting another reset link.',true);return;}
      if(!response.ok){notice(statusAccess,'The reset link could not be sent. Please try again later.',true);return;}
      const result=await response.json();
      if(result?.sent!==true)throw new Error('Unknown recovery status');
      notice(statusAccess,'Reset link sent to the registered owner email. Check your inbox and spam folder.');
    }catch{if(operation===authGeneration)notice(statusAccess,'The reset link could not be sent. Please try again later.',true);}
    finally{if(operation===authGeneration){authBusy=false;loginButton.disabled=false;resetButton.disabled=false;}}
  });
  retry.addEventListener('click',()=>{if(!authBusy)void checkSession();});
  logout.addEventListener('click',async ()=>{
    if(authBusy)return;
    const operation=++authGeneration;authBusy=true;
    showAccess('Signing out securely…',{signOutPending:true});logout.disabled=true;
    try{
      const response=await fetch('/api/admin/auth',{method:'DELETE',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
      if(operation!==authGeneration)return;
      if(!response.ok&&response.status!==401)throw new Error('Sign-out failed');
      showAccess('Signed out. Sign in again to access analytics.',{canLogin:true});
    }catch{
      if(operation===authGeneration)showAccess('Local report cleared, but server sign-out could not be confirmed. Please retry sign-out.',{signOutPending:true,error:true});
    }finally{if(operation===authGeneration){authBusy=false;logout.disabled=false;}}
  });
  $('filters').addEventListener('submit',e=>{e.preventDefault();void loadStats();});
  refresh.addEventListener('click',()=>void loadStats());
  for(const filter of [days,device])filter.addEventListener('change',()=>{
    if(authenticated){clearStats();notice(statusStats,'Apply filters to load the selected report.');}
  });
  breakdown.addEventListener('change',()=>{search.value='';drawBreakdown();});
  search.addEventListener('input',drawBreakdown);sort.addEventListener('change',drawBreakdown);
  exportButton.addEventListener('click',()=>{
    if(!authenticated||!currentStats)return;
    revokeCsv();
    const blob=new Blob([makeCsv(currentStats)],{type:'text/csv;charset=utf-8'});
    csvUrl=URL.createObjectURL(blob);
    const anchor=document.createElement('a');anchor.href=csvUrl;
    anchor.download=`creativeskroll-aggregate-${currentStats.days}d-${currentStats.device}.csv`;
    document.body.append(anchor);anchor.click();anchor.remove();
    csvTimer=setTimeout(revokeCsv,60_000);
  });
  window.addEventListener('pagehide',()=>{authGeneration++;authBusy=false;showAccess('Session will be checked again on return.');});
  window.addEventListener('pageshow',event=>{if(event.persisted)void checkSession();});
  void checkSession();
}
if(typeof document!=='undefined')init();
