// Only aggregates by UTC day and bounded, coarse categories. No visitor IDs,
// IP addresses, user-agent strings, precise locations, query strings or filenames.
const devices = new Set(['desktop','mobile','tablet','unknown']);
const browsers = new Set(['chrome','safari','firefox','edge','opera','other','unknown']);
const systems = new Set(['windows','macos','android','ios','linux','chromeos','other','unknown']);
const referrers = new Set(['direct','internal','search','social','other','unknown']);
const kinds = new Set(['pageview','whatsapp','enquiry_link','tool_download']);
const schema = [
  `CREATE TABLE IF NOT EXISTS admin_events (
    day TEXT NOT NULL, kind TEXT NOT NULL, category TEXT NOT NULL,
    device TEXT NOT NULL, browser TEXT NOT NULL, system TEXT NOT NULL,
    referrer TEXT NOT NULL, country TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 1 CHECK(count > 0),
    PRIMARY KEY(day,kind,category,device,browser,system,referrer,country)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY NOT NULL, expires_at INTEGER NOT NULL
  ) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS admin_sessions_expiry ON admin_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS admin_attempts (
    bucket INTEGER NOT NULL, client_hash TEXT NOT NULL, count INTEGER NOT NULL,
    PRIMARY KEY(bucket,client_hash)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS admin_reset_attempts (
    bucket INTEGER NOT NULL, client_hash TEXT NOT NULL, count INTEGER NOT NULL,
    PRIMARY KEY(bucket,client_hash)
  ) WITHOUT ROWID`
];
const ready = new WeakMap();
export async function ensureAdminDb(env) {
  const db = env?.ADMIN_DB;
  if (!db || typeof db.prepare !== 'function') throw new Error('admin-database-unavailable');
  let promise = ready.get(db);
  if (!promise) {
    promise = db.batch(schema.map(sql=>db.prepare(sql))).catch(error=>{ready.delete(db);throw error;});
    ready.set(db,promise);
  }
  await promise;
  return db;
}
export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0,10);
function allowed(value,set) { return set.has(value) ? value : 'unknown'; }
function countryCode(value) { return typeof value==='string' && /^[A-Z]{2}$/.test(value) ? value : 'unknown'; }
async function addEvent(env,kind,category,device,browser,system,referrer,country) {
  if (!env?.ADMIN_DB) return false;
  if (!kinds.has(kind) || typeof category !== 'string' || category.length > 100 || !/^[a-z0-9/_-]+$/.test(category)) return false;
  const db = await ensureAdminDb(env);
  await db.prepare(`INSERT INTO admin_events(day,kind,category,device,browser,system,referrer,country,count)
    VALUES(?,?,?,?,?,?,?,?,1) ON CONFLICT(day,kind,category,device,browser,system,referrer,country)
    DO UPDATE SET count=count+1`).bind(utcDay(),kind,category,allowed(device,devices),allowed(browser,browsers),allowed(system,systems),allowed(referrer,referrers),countryCode(country)).run();
  return true;
}
export async function recordPageview(env,{path,device,browser,system,referrer,country}) {
  return addEvent(env,'pageview',path,device,browser,system,referrer,country);
}
export async function recordConversion(env,{event,section,device}) {
  if (!['whatsapp','enquiry_link','tool_download'].includes(event)) return false;
  return addEvent(env,event,section,device,'unknown','unknown','unknown','unknown');
}
const validDays = new Set([1,7,30,90]);
export function statsFilter(url) {
  const p = new URL(url).searchParams;
  const days = Number(p.get('days') || '7');
  const device = p.get('device') || 'all';
  if (!validDays.has(days) || !(device==='all'||devices.has(device))) return null;
  // Reject unknown/repeated filters, rather than accepting arbitrary SQL/dimensions.
  for (const key of p.keys()) if (!['days','device'].includes(key)||p.getAll(key).length!==1) return null;
  return {days,device};
}
function number(n) { return Number.isSafeInteger(Number(n))&&Number(n)>=0?Number(n):0; }
const fields = Object.freeze({pageview:'pageviews',whatsapp:'whatsapp',enquiry_link:'enquiryLinks',tool_download:'downloads'});
const empty = () => ({pageviews:0,whatsapp:0,enquiryLinks:0,downloads:0});
export async function readStats(env,{days,device},now=Date.now()) {
  if(!validDays.has(days)||!(device==='all'||devices.has(device))) throw new Error('invalid-filter');
  const db = await ensureAdminDb(env);
  const start = utcDay(now-(days-1)*86400000);
  const end = utcDay(now);
  const base = 'day >= ? AND day <= ?' + (device==='all'?'':' AND device = ?');
  const args = device==='all'?[start,end]:[start,end,device];
  const q = (sql) => db.prepare(sql).bind(...args);
  const list = (kind,column) => q(`SELECT ${column} AS label,SUM(count) AS count FROM admin_events
      WHERE ${base} AND kind='${kind}' GROUP BY ${column} ORDER BY count DESC,label ASC LIMIT 100`);
  // All SQL fragments and dimensions below are constants, not user inputs.
  const queries = [
    q(`SELECT day,kind,SUM(count) AS count FROM admin_events WHERE ${base} GROUP BY day,kind ORDER BY day`),
    list('pageview','country'), list('pageview','referrer'), list('pageview','category'),
    list('pageview','device'), list('pageview','browser'), list('pageview','system'),
    list('tool_download','category'),
    db.prepare('SELECT MIN(day) AS startedAt FROM admin_events'),
    // Preserve original overview cards; counts are pageviews (not unique people).
    db.prepare(`SELECT COALESCE(SUM(count),0) AS total,
      COALESCE(SUM(CASE WHEN day=? THEN count ELSE 0 END),0) AS today,
      COALESCE(SUM(CASE WHEN day>=? THEN count ELSE 0 END),0) AS week,
      COUNT(DISTINCT CASE WHEN country!='unknown' THEN country END) AS countries
      FROM admin_events WHERE kind='pageview' AND day<=?`).bind(end,utcDay(now-6*86400000),end),
    q(`SELECT day,country,device,browser,system,referrer,category AS page,count
      FROM admin_events WHERE ${base} AND kind='pageview'
      ORDER BY day DESC,count DESC,country,device,browser,system,referrer,category LIMIT 1000`),
    q(`SELECT COUNT(*) AS rows FROM admin_events WHERE ${base} AND kind='pageview'`)
  ];
  const data = await db.batch(queries);
  const result = (i)=>Array.isArray(data[i]?.results)?data[i].results:[];
  const dayMap=new Map();
  for(let i=0;i<days;i++){const day=utcDay(now-(days-1-i)*86400000);dayMap.set(day,{day,...empty()});}
  const totals=empty();
  for(const row of result(0)){
    const key=fields[row.kind]; const record=dayMap.get(row.day);
    if(!key||!record)continue;
    const count=number(row.count);record[key]=count;totals[key]+=count;
  }
  const breakdown = (index)=>result(index).filter(row=>typeof row.label==='string').map(row=>({label:row.label,count:number(row.count)}));
  const startedAt=result(8)[0]?.startedAt;
  const rawOverview=result(9)[0]||{};
  const overview={total:number(rawOverview.total),today:number(rawOverview.today),week:number(rawOverview.week),countries:number(rawOverview.countries)};
  const activity=result(10).map(row=>({day:row.day,country:row.country,device:row.device,browser:row.browser,system:row.system,referrer:row.referrer,page:row.page,count:number(row.count)}));
  const activityRows=number(result(11)[0]?.rows);
  return {overview,activity,activityRows,days,device,startedAt:typeof startedAt==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(startedAt)?startedAt:null,totals,daily:[...dayMap.values()],countries:breakdown(1),referrers:breakdown(2),pages:breakdown(3),devices:breakdown(4),browsers:breakdown(5),systems:breakdown(6),tools:breakdown(7)};
}
