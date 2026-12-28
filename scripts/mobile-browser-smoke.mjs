// Local-only real-browser regression gate. Chrome + ChromeDriver are preinstalled
// on GitHub's Ubuntu runner; no runtime package or external test service required.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const origin = 'http://127.0.0.1:4173';
const driver = 'http://127.0.0.1:9515';
const tmp = await mkdtemp(join(tmpdir(), 'skrollkit-mobile-'));
const downloads = join(tmp, 'downloads');
await mkdir(downloads);
const children = [];
let session;

function start(command, args) {
  const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'inherit'] });
  children.push(child);
  child.on('error', error => console.error(command + ': ' + error.message));
  return child;
}

async function waitFor(label, check, timeout = 15000) {
  const end = Date.now() + timeout;
  let lastError;
  while (Date.now() < end) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error('Timed out: ' + label, { cause: lastError });
}

async function request(method, path, body) {
  const response = await fetch(driver + path, {
    method, signal: AbortSignal.timeout(20000),
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json();
  if (!response.ok || data.value?.error) throw new Error(path + ': ' + (data.value?.message || response.status));
  return data.value;
}
const command = (method, path, body) => request(method, '/session/' + session + path, body);
const execute = (script, args = []) => command('POST', '/execute/sync', { script, args });
const elementKey = 'element-6066-11e4-a52e-4f735466cecf';
async function element(selector) {
  return waitFor(selector, async () => (await command('POST', '/element', { using: 'css selector', value: selector }))[elementKey]);
}
async function click(selector) {
  await command('POST', '/element/' + await element(selector) + '/click', {});
}
async function fill(selector, value) {
  await command('POST', '/element/' + await element(selector) + '/value', { text: value });
}
async function navigate(path) {
  await command('POST', '/url', { url: origin + path });
  await waitFor('React controls ready', () => execute("return !!document.querySelector('main') && !document.querySelector('[data-prerender-controls]') && !!document.querySelector('button[aria-controls=mobile-navigation]:not(:disabled)')"));
  // Verify the emulated mobile screen, rather than assuming remote layout.
  assert.equal(await execute('return matchMedia("(max-width: 480px)").matches && navigator.maxTouchPoints > 0'), true);
  assert.ok(await execute("return document.documentElement.scrollWidth <= innerWidth + 2"), 'horizontal overflow at ' + path);
}
async function tapMenu() {
  // W3C touch pointer action, not a programmatic click or CSS screenshot.
  const rect = await execute("const r=document.querySelector('button[aria-controls=mobile-navigation]').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}");
  await command('POST', '/actions', { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [
    { type: 'pointerMove', duration: 0, origin: 'viewport', ...rect },
    { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 },
  ] }] });
  await waitFor('mobile menu open', () => execute("return document.querySelector('button[aria-controls=mobile-navigation]').getAttribute('aria-expanded')==='true' && !!document.querySelector('#mobile-navigation')"));
}

try {
  start(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort']);
  start(process.env.CHROMEDRIVER || (process.env.CHROMEWEBDRIVER ? join(process.env.CHROMEWEBDRIVER, 'chromedriver') : 'chromedriver'), ['--port=9515', '--allowed-ips=127.0.0.1']);
  await waitFor('local site', async () => (await fetch(origin, { signal: AbortSignal.timeout(1000) })).ok);
  await waitFor('ChromeDriver', async () => (await request('GET', '/status')).ready);
  const result = await request('POST', '/session', { capabilities: { alwaysMatch: {
    browserName: 'chrome',
    pageLoadStrategy: 'eager',
    'goog:chromeOptions': {
      args: ['--headless=new', '--disable-dev-shm-usage', '--no-first-run', '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'],
      mobileEmulation: {
        deviceMetrics: { width: 390, height: 844, pixelRatio: 3, touch: true, mobile: true },
        clientHints: { platform: 'Android', mobile: true },
      },
      prefs: { 'download.default_directory': downloads, 'download.prompt_for_download': false, 'download.directory_upgrade': true, 'plugins.always_open_pdf_externally': true },
    },
  } } });
  session = result.sessionId;
  assert.ok(session, 'Chrome session started');
  await command('POST', '/timeouts', { implicit: 0, pageLoad: 20000, script: 10000 });

  await navigate('/');
  // Disable first-party analytics through the real consent UI, so no test
  // events are mixed with customer metrics. Network is local only regardless.
  const disableSelector = 'aside[aria-label="Website analytics preferences"] button';
  await waitFor('analytics choice', () => execute("return [...document.querySelectorAll(arguments[0])].some(b=>b.textContent.trim()==='Disable analytics')", [disableSelector]));
  const buttons = await command('POST', '/elements', { using: 'css selector', value: disableSelector });
  for (const button of buttons) {
    const id = button[elementKey];
    if ((await command('GET', '/element/' + id + '/text')).trim() === 'Disable analytics') {
      await command('POST', '/element/' + id + '/click', {});
      break;
    }
  }
  await waitFor('analytics choice dismissed', () => execute("return !document.querySelector('aside[aria-label=\"Website analytics preferences\"]')"));
  assert.ok(await execute('return document.documentElement.scrollWidth <= innerWidth + 2'), 'homepage horizontal overflow');
  await tapMenu();
  await click('#mobile-navigation a[href="/tools"]');
  await waitFor('tools navigation', () => execute("return location.pathname==='/tools' && !!document.querySelector('#tool-search:not(:disabled)')"));
  assert.ok(await execute('return document.documentElement.scrollWidth <= innerWidth + 2'), 'tools horizontal overflow');
  await fill('#tool-search', 'thumbnail');
  await waitFor('thumbnail search result', () => execute("return [...document.querySelectorAll('p[role=status]')].some(p=>p.textContent.includes('1 of 30 tools'))"));
  await click('main a[href="/youtube-thumbnail-resizer"]');
  await waitFor('file input ready', () => execute("return location.pathname==='/youtube-thumbnail-resizer' && !!document.querySelector('input[type=file]:not(:disabled)')"));
  assert.ok(await execute('return document.documentElement.scrollWidth <= innerWidth + 2'), 'thumbnail tool horizontal overflow');

  const fixture = join(tmp, 'synthetic.png');
  await writeFile(fixture, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAVElEQVR4nO3PQQ3AIADAQEARQjCD/89E8Lgs6Slo5z53/NnSAa8a0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQPm3dAU2Dz6b9AAAAAElFTkSuQmCC', 'base64'));
  await fill('input[type=file]', fixture);
  await waitFor('source selected', () => execute("return !!document.querySelector('[aria-label=\"Selected files\"]')"));
  await click('section[aria-labelledby=image-editor-heading] button[type=button]:not(:disabled)');
  await waitFor('1280x720 result', () => execute("return !!document.querySelector('img[alt=\"Processed preview, 1280 × 720 pixels\"]') && !!document.querySelector('main a[download]')"));
  const name = await execute("return document.querySelector('main a[download]').download");
  assert.match(name, /^synthetic-.*\.jpg$/);
  await click('main a[download]');
  const jpeg = await waitFor('completed JPEG download', async () => {
    const names = await readdir(downloads);
    if (!names.includes(name) || names.some(n => n.endsWith('.crdownload'))) return false;
    return readFile(join(downloads, name));
  });
  assert.equal(jpeg.readUInt16BE(0), 0xffd8);
  assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9);
  await waitFor('source cleared', () => execute("return document.querySelector('input[type=file]').files.length===0 && !document.querySelector('[aria-label=\"Selected files\"]')"));
  console.log('PASS: touch menu, tool search, local image processing and actual JPEG download');

  await navigate('/resources');
  const pdf = 'brand-brief.pdf';
  await click('a[download][href="/resources/downloads/' + pdf + '"]');
  const actual = await waitFor('resource PDF download', async () => {
    const names = await readdir(downloads);
    if (!names.includes(pdf) || names.some(n => n.endsWith('.crdownload'))) return false;
    return readFile(join(downloads, pdf));
  });
  assert.deepEqual(actual, await readFile(resolve('dist/resources/downloads', pdf)));
  console.log('PASS: mobile resource download matches static file bytes');

  await navigate('/contact?service=motion-graphics&scope=international');
  assert.equal(await execute("return document.querySelector('select[name=Service]').value"), 'Motion graphics / video');
  assert.ok(await execute("return !!document.querySelector('input[name=Country]')"));
  await fill('input[name=Name]', 'Synthetic QA');
  await fill('input[name=Country]', 'United Kingdom');
  await fill('textarea[name=Brief]', 'Synthetic test only — never send.');
  await click('button[type=submit]');
  await waitFor('local preview', () => execute("return document.querySelector('form pre')?.textContent.includes('Synthetic QA') && document.querySelector('form pre')?.textContent.includes('Country: United Kingdom')"));
  assert.ok(await execute("return !!document.querySelector('form a[href*=text]')"));
  console.log('PASS: mobile international enquiry prefill and local preview; no message sent');
} finally {
  if (session) await command('DELETE', '').catch(() => {});
  for (const child of children) child.kill('SIGTERM');
  await rm(tmp, { recursive: true, force: true });
}
