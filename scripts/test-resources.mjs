import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const files=['brand-brief.pdf','brand-brief.md','brand-launch-checklist.pdf','brand-launch-checklist.md','social-content-planner.csv'];
test('resource hub is statically rendered, indexable and linked from homepage and tools',()=>{
  const html=read('dist/resources.html');
  const sitemap=read('dist/sitemap.xml');
  assert.match(sitemap,/<loc>https:\/\/www\.creativeskroll\.com\/resources<\/loc>/);
  assert.match(html,/<link[^>]*rel="canonical"[^>]*href="https:\/\/www\.creativeskroll\.com\/resources"/);
  assert.match(html,/"@type":"CollectionPage"/);
  assert.match(html,/"@type":"BreadcrumbList"/);
  assert.match(html,/Brand brief worksheet/);
  assert.match(html,/Brand launch checklist/);
  assert.match(html,/Four-week social media content planner/);
  for(const route of ['index','tools','international-graphic-design'])assert.match(read('dist/'+route+'.html'),/href="\/resources"/);
  assert.match(html,/href="\/contact"/);
  assert.doesNotMatch(sitemap,/\/resources\/downloads\//);
});
test('five resource downloads exist, are linked and excluded from independent search indexing',()=>{
  const html=read('dist/resources.html');
  for(const file of files){
    const path='resources/downloads/'+file;
    const href='/'+path;
    const anchor=[...html.matchAll(/<a\b[^>]*>/g)].find(x=>x[0].includes('href="'+href+'"'));
    assert.ok(anchor,'Missing link '+file);
    assert.match(anchor[0],/\bdownload(?:=""|\s|>)/);
    const source=readFileSync(new URL('../public/'+path,import.meta.url));
    const output=readFileSync(new URL('../dist/'+path,import.meta.url));
    assert.ok(source.length>100);
    assert.deepEqual(output,source);
    if(file.endsWith('.pdf'))assert.equal(output.toString('ascii',0,5),'%PDF-');
  }
  assert.match(read('dist/_headers'),/\/resources\/downloads\/\*\n\s+X-Robots-Tag: noindex/);
  assert.ok(JSON.parse(read('vercel.json')).headers.some(x=>x.source==='/resources/downloads/(.*)'&&x.headers.some(h=>h.key==='X-Robots-Tag'&&h.value==='noindex')));
});
