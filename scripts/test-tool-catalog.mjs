import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tools, toolCategories, findTools } from '../src/data/tool-catalog.ts';

const site = 'https://www.creativeskroll.com';
const paths = (query, category) => findTools(query, category).map(tool => tool.href);

test('all 30 catalog entries are unique and assigned valid categories', () => {
  assert.equal(tools.length, 30);
  assert.equal(new Set(tools.map(tool => tool.href)).size, tools.length);
  for (const tool of tools) assert.ok(toolCategories.includes(tool.category));
  assert.equal(findTools('').length, tools.length);
});
test('file formats, dimensions, target size and spelling variations are searchable', () => {
  assert.ok(paths('JPEG to PNG').includes('/image-format-converter'));
  assert.ok(paths('1080 × 1920').includes('/reel-size-maker'));
  assert.ok(paths('1080x1920').includes('/reel-size-maker'));
  assert.ok(paths('compress photo 50 KB').includes('/image-compressor'));
  assert.ok(paths('compress photo 50kb').includes('/image-compressor'));
  assert.ok(paths('color contrast').includes('/color-contrast-checker'));
  assert.ok(paths('colour contrast').includes('/color-contrast-checker'));
  assert.ok(paths('convert jpg to PDF').includes('/image-to-pdf'));
});
test('brand planning tools are linked and filters work without unrelated results', () => {
  assert.deepEqual(paths('design brief'), ['/tools#design-brief']);
  assert.deepEqual(paths('', 'Brand planning'), ['/tools#brand-audit', '/tools#design-brief']);
  assert.deepEqual(paths('watermark', 'Brand planning'), []);
  assert.deepEqual(paths('nonexistent-tool-query'), []);
});
function jsonLd(path) {
  const html = readFileSync(new URL('../dist' + path + '.html', import.meta.url), 'utf8');
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap(match => JSON.parse(match[1]));
  return { html, schemas };
}
test('built directory links every tool and exposes a complete structured ItemList', () => {
  const { html, schemas } = jsonLd('/tools');
  const itemList = schemas.find(schema => schema['@type'] === 'ItemList');
  assert.ok(itemList, 'Missing structured tool catalog');
  assert.equal(itemList.numberOfItems, tools.length);
  assert.deepEqual(itemList.itemListElement.map(item => item.url), tools.map(tool => site + tool.href));
  for (const tool of tools) {
    assert.ok(html.includes('href="' + tool.href + '"'), 'Tool missing in directory: ' + tool.href);
    const fragment = tool.href.split('#')[1];
    if (fragment) assert.ok(html.includes('id="' + fragment + '"'), 'Broken section fragment: ' + tool.href);
  }
});
test('every standalone tool has accurate free WebApplication and breadcrumb data', () => {
  for (const tool of tools.filter(entry => !entry.href.includes('#'))) {
    const { schemas } = jsonLd(tool.href);
    const app = schemas.find(schema => schema['@type'] === 'WebApplication');
    const crumbs = schemas.find(schema => schema['@type'] === 'BreadcrumbList');
    assert.ok(app, 'Missing WebApplication: ' + tool.href);
    assert.equal(app.isAccessibleForFree, true);
    assert.equal(app.offers.price, 0);
    assert.equal(app.url, site + tool.href);
    assert.equal(app.name, tool.title);
    assert.ok(crumbs, 'Missing breadcrumbs: ' + tool.href);
    assert.deepEqual(crumbs.itemListElement.map(item => item.item), [site + '/', site + '/tools', site + tool.href]);
  }
});

import { gatePrerenderedControls } from './prerender-controls.mjs';

test('prerendered controls cannot accept data before React replaces the shell', () => {
  const example = '<main><h1>Tool</h1><a href="/tools">Keep link</a><input type="file" aria-label="A disabled > word"/><button disabled="">Already disabled</button><select name="format"><option>PNG</option></select><textarea name="brief"></textarea><button type="button">Create</button></main>';
  const output = gatePrerenderedControls(example);
  assert.match(output, /<input disabled="" type="file"/);
  assert.match(output, /<select disabled="" name="format"/);
  assert.match(output, /<textarea disabled="" name="brief"/);
  assert.match(output, /<button disabled="" type="button"/);
  assert.match(output, /<button disabled="">Already disabled/);
  assert.ok(!output.includes('disabled="" disabled=""'));
  assert.ok(output.includes('<a href="/tools">Keep link</a>'));
  assert.equal((output.match(/data-prerender-controls/g) || []).length, 1);
  const navOnly = gatePrerenderedControls('<h1>About</h1><button>Menu</button><a href="/contact">Contact</a>');
  assert.ok(navOnly.includes('<button disabled="">'));
  assert.ok(!navOnly.includes('data-prerender-controls'));
});
test('all prerendered tools and contact controls are gated while links remain crawlable', () => {
  for (const path of [...new Set(tools.map(tool => tool.href.split('#')[0])), '/contact']) {
    const { html } = jsonLd(path);
    assert.ok(html.includes('data-prerender-controls'), 'Missing initial readiness notice for '+path);
    const tags = [...html.matchAll(/<(?:button|input|select|textarea)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)].map(match=>match[0]);
    assert.ok(tags.length>0, 'No controls in '+path);
    for(const tag of tags) {
      assert.match(tag.replace(/"[^"]*"|'[^']*'/g,'""'), /\sdisabled(?=[\s=/>])/, 'Ungated control in '+path+': '+tag);
    }
    assert.ok(html.includes('href="/tools"'), 'Lost tools link: '+path);
  }
});
