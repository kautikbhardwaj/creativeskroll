/* Private studio reports. No sensitive data persisted in the browser or exported. */
const metricKeys = ['pageviews', 'whatsapp', 'enquiryLinks', 'downloads', 'resourceDownloads'];
const breakdownKeys = ['pages', 'tools', 'resources', 'countries', 'referrers', 'devices', 'browsers', 'systems'];
const categoryLabels = {pages:'Pages',tools:'Tools',resources:'Resource download clicks',countries:'Countries',referrers:'Referrers',devices:'Devices',browsers:'Browsers',systems:'Operating systems'};
export function breakdownMetricLabel(category){
  if(category==='resources')return 'Resource download clicks';
  if(category==='tools')return 'Download events';
  return 'Pageview events';
}
const visitKeys=['timestamp','ip','network','city','region','country','device','browser','system','source','page','detailed'];
const visitTime=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'medium'});
const countryNames=new Intl.DisplayNames(['en'],{type:'region'});
const visitSourceLabels={google:'Google',bing:'Bing',chatgpt:'ChatGPT',perplexity:'Perplexity',gemini:'Gemini',copilot:'Copilot',duckduckgo:'DuckDuckGo',yahoo:'Yahoo',instagram:'Instagram',facebook:'Facebook',linkedin:'LinkedIn',pinterest:'Pinterest',youtube:'YouTube',x:'X / Twitter',reddit:'Reddit',whatsapp:'WhatsApp',other_search:'Other search',other_social:'Other social',direct:'Direct',internal:'Internal',other:'Other',unknown:'Unknown',tagged_linkedin:'LinkedIn (tagged)',tagged_instagram:'Instagram (tagged)',tagged_pinterest:'Pinterest (tagged)',tagged_facebook:'Facebook (tagged)',tagged_reddit:'Reddit (tagged)',tagged_youtube:'YouTube (tagged)',tagged_whatsapp:'WhatsApp (tagged)',tagged_x:'X / Twitter (tagged)'};
function visitLabel(row,key){
  if(key==='timestamp')return visitTime.format(new Date(row.timestamp));
  if(key==='detailed')return row.detailed?'Detailed allowed':'Anonymous only';
  if(key==='network'){
    if(!row.detailed)return 'Not shared — anonymous';
    const values=[row.network,row.asn===null?null:`AS${row.asn}`].filter(Boolean);
    return values.length?values.join(' · '):'Unavailable from edge';
  }
  if(['ip','city','region'].includes(key))return row.detailed?(row[key]??'Unavailable from edge'):'Not shared — anonymous';
  if(key==='country'){try{return row.country==='unknown'?'Unknown':countryNames.of(row.country)||row.country;}catch{return row.country;}}
  if(key==='source')return visitSourceLabels[row.source]??'Unknown';
  return row[key];
}
const activityKeys=['day','country','device','browser','system','referrer','page','count'];
const overviewKeys=['total','today','week','countries'];
const validDays = [1,7,30,90];
const validDevices = ['all','desktop','mobile','tablet','unknown'];
const formatNumber = value => value.toLocaleString('en-IN');
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function readCounts(obj) {
  if(!isObject(obj) || !metricKeys.every(key => isCount(obj[key]) || (key==='resourceDownloads' && obj[key]===undefined))) throw new Error('Invalid aggregate count.');
  return Object.fromEntries(metricKeys.map(key=>[key,obj[key]??0]));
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
    const rows=key==='resources' && data[key]===undefined ? [] : data[key];
    if(!Array.isArray(rows)) throw new Error('Missing breakdown data.');
    groups[key]=rows.map(row=>{
      if(!isObject(row)||typeof row.label!=='string'||!isCount(row.count)) throw new Error('Invalid breakdown row.');
      return {label:row.label,count:row.count};
    });
  }
  const startedAt = typeof data.startedAt === 'string' && Number.isFinite(Date.parse(data.startedAt)) ? data.startedAt : null;
  if(!isObject(data.overview)||!overviewKeys.every(key=>isCount(data.overview[key])))throw new Error('Missing overview');
  if(!Array.isArray(data.activity)||data.activity.length>1000||!isCount(data.activityRows)||data.activityRows<data.activity.length)throw new Error('Invalid activity rows');
  const activity=data.activity.map(row=>{
    if(!isObject(row)||!isDay(row.day)||!isCount(row.count)||!activityKeys.slice(1,-1).every(key=>typeof row[key]==='string'&&row[key].length<=200))throw new Error('Invalid activity row');
    return Object.fromEntries(activityKeys.map(key=>[key,row[key]]));
  });
  // Older build responses (e.g. a deployment overlap) can still show aggregate data.
  const rawVisits=data.visits??[];
  const visitRows=data.visitRows??0;
  if(!Array.isArray(rawVisits)||rawVisits.length>500||!isCount(visitRows)||visitRows<rawVisits.length)throw new Error('Invalid visit history');
  const visits=rawVisits.map(row=>{
    if(!isObject(row)||!isCount(row.timestamp)||!Number.isFinite(new Date(row.timestamp).getTime())||typeof row.detailed!=='boolean'||!['page','country','device','browser','system','referrer','source'].every(key=>typeof row[key]==='string'&&row[key].length<=200))throw new Error('Invalid visit row');
    for(const key of ['ip','city','region'])if(row[key]!==null&&(typeof row[key]!=='string'||row[key].length>100||!row.detailed))throw new Error('Unexpected detail field');
    const network=row.network??null,asn=row.asn??null;
    if(network!==null&&(typeof network!=='string'||network.length>100||!row.detailed))throw new Error('Unexpected network field');
    if(asn!==null&&(!isCount(asn)||asn<1||asn>4294967295||!row.detailed))throw new Error('Unexpected ASN field');
    return {...Object.fromEntries([...visitKeys,'referrer'].map(key=>[key,key==='network'?network:row[key]])),asn};
  });
  return {visits,visitRows,days:data.days,device:data.device,startedAt,totals:readCounts(data.totals),daily,...groups,overview:Object.fromEntries(overviewKeys.map(key=>[key,data.overview[key]])),activity,activityRows:data.activityRows};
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
export function sortActivity(rows,query,key='day',direction='desc'){
  if(!activityKeys.includes(key)||!['asc','desc'].includes(direction))throw new Error('Invalid activity sort');
  const term=query.trim().toLocaleLowerCase();
  return rows.filter(row=>activityKeys.some(k=>String(row[k]).toLocaleLowerCase().includes(term))).sort((a,b)=>{
    const order=key==='count'?a.count-b.count:String(a[key]).localeCompare(String(b[key]));
    return (direction==='asc'?order:-order)||b.day.localeCompare(a.day);
  });
}
const visitPrivacyFilters={all:()=>true,ip:row=>row.detailed&&row.ip!==null,detailed:row=>row.detailed,anonymous:row=>!row.detailed,missing:row=>row.detailed&&row.ip===null};
export function summarizeVisitCoverage(rows){
  return {ip:rows.filter(visitPrivacyFilters.ip).length,anonymous:rows.filter(visitPrivacyFilters.anonymous).length,missing:rows.filter(visitPrivacyFilters.missing).length};
}
export function sortVisits(rows,query,key='timestamp',direction='desc',privacy='all'){
  if(!visitKeys.includes(key)||!['asc','desc'].includes(direction))throw new Error('Invalid visit sort');
  if(!Object.hasOwn(visitPrivacyFilters,privacy))throw new Error('Invalid visit privacy filter');
  const term=query.trim().toLocaleLowerCase();
  return rows.filter(row=>visitPrivacyFilters[privacy](row)&&visitKeys.some(k=>String(visitLabel(row,k)).toLocaleLowerCase().includes(term))).sort((a,b)=>{
    const order=key==='timestamp'?a.timestamp-b.timestamp:String(visitLabel(a,key)).localeCompare(String(visitLabel(b,key)));
    return (direction==='asc'?order:-order)||b.timestamp-a.timestamp;
  });
}
function csvCell(value) {
  let text=String(value??'');
  // Spreadsheet formula protection also covers leading whitespace and control chars.
  if(/^[\s\uFEFF]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export function makeCsv(stats) {
  const rows=[['section','label','pageviews','whatsapp_clicks','enquiry_link_clicks','download_events','resource_download_clicks','count','days','device','tracking_start_utc','country','browser','os','referrer','page']];
  const row=(section,label,counts,count)=>[section,label,...metricKeys.map(key=>counts?.[key]??''),count??'',stats.days,stats.device,stats.startedAt??''];
  rows.push(row('totals','Selected recorded events',stats.totals,null));
  for(const key of overviewKeys)rows.push(row('overview_all_devices',key,null,stats.overview[key]));
  rows.push(row('activity_metadata','Available grouped rows (up to 1000 included)',null,stats.activityRows));
  for(const item of stats.activity)rows.push(['activity_utc',item.day,item.count,'','','','','',stats.days,item.device,stats.startedAt??'',item.country,item.browser,item.system,item.referrer,item.page]);
  for(const day of stats.daily) rows.push(row('daily_utc',day.day,day,null));
  for(const key of breakdownKeys) for(const item of sortBreakdown(stats[key],'','count-desc')) rows.push(row(key,item.label,null,item.count));
  return '\uFEFF'+rows.map(values=>Array.from({length:rows[0].length},(_,i)=>csvCell(values[i])).join(',')).join('\r\n')+'\r\n';
}
function init(){
  const $=id=>document.getElementById(id);
  const access=$('access-panel'), dashboard=$('dashboard'), login=$('login-form'), keyInput=$('access-key'), loginButton=$('login-button'), retry=$('retry-access'), logout=$('logout'), refresh=$('refresh'), exportButton=$('export-csv');
  const usernameInput=$('admin-username'), passwordInput=$('admin-password'), passwordFields=$('password-fields'), keyFields=$('key-fields'), resetButton=$('reset-password'), resetHint=$('reset-hint');
  const statusAccess=$('access-status'), statusStats=$('stats-status'), statsContent=$('stats-content');
  const days=$('days'), device=$('device'), breakdown=$('breakdown'), search=$('search'), sort=$('sort');
  const activitySearch=$('activity-search'),activitySortButtons=[...document.querySelectorAll('[data-activity-sort]')],deviceButtons=[...document.querySelectorAll('[data-device]')];
  const visitPrivacy=$('visit-privacy-filter'),visitSortButtons=[...document.querySelectorAll('[data-visit-sort]')];
  let visitSort='timestamp',visitDirection='desc';
  let activitySort='day',activityDirection='desc';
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
    for(const key of overviewKeys)text($('stat-'+key),'—');
    for(const id of ['top-countries-list','top-referrers-list'])text($(id),'—');
    $('visit-tbody').replaceChildren();$('visit-table').hidden=false;$('visit-empty').hidden=true;text($('visit-result-count'),'');text($('visit-coverage'),'');
    $('visitors-tbody').replaceChildren();$('visitors-table').hidden=false;$('empty-state').hidden=true;text($('result-count'),'');
    text($('last-updated'),'');
    $('daily-body').replaceChildren();$('breakdown-body').replaceChildren();
    text($('report-period'),'');text($('tracking-start'),'');text($('breakdown-meta'),'');search.value='';
    $('daily-empty').hidden=true;$('breakdown-empty').hidden=true;
  }
  function showAccess(message,{canLogin=false,canRetry=false,signOutPending=false,error=false}={}){
    authenticated=false;clearStats();activitySearch.value='';visitPrivacy.value='all';dashboard.hidden=true;access.hidden=false;
    keyInput.value='';passwordInput.value='';login.hidden=!canLogin;loginButton.disabled=!canLogin;
    const usePassword=authMode==='password';
    keyFields.hidden=usePassword;keyInput.disabled=usePassword;keyInput.required=!usePassword;
    passwordFields.hidden=!usePassword;usernameInput.disabled=!usePassword;passwordInput.disabled=!usePassword;
    usernameInput.required=usePassword;passwordInput.required=usePassword;
    resetButton.hidden=!usePassword;resetButton.disabled=!usePassword||!canLogin;resetHint.hidden=!usePassword;
    retry.hidden=!canRetry;retry.disabled=false;
    logout.hidden=true;logout.disabled=false;
    document.body.classList.toggle('signout-pending',signOutPending);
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
    text($('breakdown-meta'),`Showing ${formatNumber(visible.length)} of ${formatNumber(all.length)} returned labels · ${breakdownMetricLabel(category)}. Relative bars use the highest count in this category.`);
    $('breakdown-empty').hidden=visible.length!==0;
  }
  function drawTop(id,rows){
    const target=$(id),fragment=document.createDocumentFragment();
    if(!rows.length){text(target,'No recorded activity in this view.');return;}
    const max=Math.max(1,...rows.map(row=>row.count));
    for(const item of rows.slice(0,5)){
      const line=document.createElement('div');line.className='top-item';
      const label=document.createElement('span'),count=document.createElement('span');
      label.className='top-item-label';count.className='top-item-count';
      text(label,item.label||'Unknown');text(count,formatNumber(item.count));line.append(label,count);
      const meter=document.createElement('meter');meter.min=0;meter.max=max;meter.value=item.count;meter.setAttribute('aria-label',item.label+': '+item.count);
      fragment.append(line,meter);
    }
    target.replaceChildren(fragment);
  }
  function drawActivity(){
    if(!authenticated||!currentStats)return;
    const rows=sortActivity(currentStats.activity,activitySearch.value,activitySort,activityDirection);
    const fragment=document.createDocumentFragment();
    for(const item of rows){
      const tr=document.createElement('tr');
      for(const key of activityKeys){const td=rowCell(key==='count'?formatNumber(item.count):item[key]);if(key==='count')td.className='numeric';tr.append(td);}
      fragment.append(tr);
    }
    $('visitors-tbody').replaceChildren(fragment);$('visitors-table').hidden=rows.length===0;$('empty-state').hidden=rows.length!==0;
    text($('result-count'),`${formatNumber(rows.length)} of ${formatNumber(currentStats.activityRows)} grouped rows${currentStats.activityRows>1000?' (latest 1,000 loaded)':''}`);
    for(const button of activitySortButtons){const th=button.closest('th');if(button.dataset.activitySort===activitySort)th.setAttribute('aria-sort',activityDirection==='asc'?'ascending':'descending');else th.removeAttribute('aria-sort');}
  }
  function drawVisits(){
    if(!authenticated||!currentStats)return;
    const rows=sortVisits(currentStats.visits,activitySearch.value,visitSort,visitDirection,visitPrivacy.value);
    const coverage=summarizeVisitCoverage(currentStats.visits);
    text($('visit-coverage'),`Of ${formatNumber(currentStats.visits.length)} loaded recent pageviews: ${formatNumber(coverage.ip)} with recorded IP · ${formatNumber(coverage.anonymous)} anonymous · ${formatNumber(coverage.missing)} allowed details but IP unavailable.`);
    const fragment=document.createDocumentFragment();
    for(const item of rows){
      const tr=document.createElement('tr');
      for(const key of visitKeys){const td=rowCell(visitLabel(item,key));if(key==='ip')td.className='ip-text';tr.append(td);}
      fragment.append(tr);
    }
    $('visit-tbody').replaceChildren(fragment);$('visit-table').hidden=rows.length===0;$('visit-empty').hidden=rows.length!==0;
    text($('visit-result-count'),`${formatNumber(rows.length)} of ${formatNumber(currentStats.visitRows)} recent pageviews${currentStats.visitRows>500?' (latest 500 loaded)':''}`);
    for(const button of visitSortButtons){const th=button.closest('th');if(button.dataset.visitSort===visitSort)th.setAttribute('aria-sort',visitDirection==='asc'?'ascending':'descending');else th.removeAttribute('aria-sort');}
  }
  function syncFilters(){
    for(const button of deviceButtons){const active=button.dataset.device===device.value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
    const today=days.value==='1';$('filter-today').classList.toggle('active',today);$('filter-today').setAttribute('aria-pressed',String(today));
  }
  function drawStats(stats){
    for(const key of metricKeys)text($('total-'+key),formatNumber(stats.totals[key]));
    for(const key of overviewKeys)text($('stat-'+key),formatNumber(stats.overview[key]));
    text($('stat-date'),`${new Date().toISOString().slice(0,10)} UTC`);
    text($('last-updated'),'Updated just now');
    drawTop('top-countries-list',stats.countries);drawTop('top-referrers-list',stats.referrers);
    drawActivity();drawVisits();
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
    authenticated=true;document.body.classList.remove('signout-pending');keyInput.value='';passwordInput.value='';access.hidden=true;dashboard.hidden=false;logout.hidden=false;logout.disabled=false;syncFilters();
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
  async function performLogout(){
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
  }
  logout.addEventListener('click',performLogout);
  $('retry-logout').addEventListener('click',performLogout);
  $('filters').addEventListener('submit',e=>{e.preventDefault();void loadStats();});
  refresh.addEventListener('click',()=>void loadStats());
  for(const filter of [days,device])filter.addEventListener('change',()=>{
    if(authenticated){syncFilters();void loadStats();}
  });
  for(const button of deviceButtons)button.addEventListener('click',()=>{device.value=button.dataset.device;syncFilters();void loadStats();});
  $('filter-today').addEventListener('click',()=>{days.value=days.value==='1'?'30':'1';device.value='all';syncFilters();void loadStats();});
  activitySearch.addEventListener('input',()=>{drawActivity();drawVisits();});
  visitPrivacy.addEventListener('change',drawVisits);
  for(const button of visitSortButtons)button.addEventListener('click',()=>{const key=button.dataset.visitSort;visitDirection=key===visitSort&&visitDirection==='desc'?'asc':'desc';visitSort=key;drawVisits();});
  for(const button of activitySortButtons)button.addEventListener('click',()=>{const key=button.dataset.activitySort;activityDirection=key===activitySort&&activityDirection==='desc'?'asc':'desc';activitySort=key;drawActivity();});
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
