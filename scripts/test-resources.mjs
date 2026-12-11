import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const files=['brand-brief.pdf','brand-brief.md','brand-launch-checklist.pdf','brand-launch-checklist.md','social-content-planner.csv'];
test('homepage avoids unverified response and project-start promises',()=>{
  const html=read('dist/index.html');
  assert.doesNotMatch(html,/Within a few hours|Typical project start within 1[–-]2 weeks/i);
  assert.match(html,/Project timing/i);
});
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

test('motion quote guide offers an early scoped enquiry and free template, without requiring a purchase',()=>{
  const html=read('dist/blog/motion-graphics-cost-india-2026.html');
  const start=html.indexOf('aria-label="Motion graphics project enquiry"');
  assert.ok(start>0);
  const end=html.indexOf('</aside>',start);
  const section=html.slice(start,end);
  assert.match(section,/href="\/contact\?service=motion-graphics"/);
  assert.match(section,/href="\/resources"/);
  assert.ok(start<html.indexOf('Start with the type of video'));
  assert.match(section,/project-specific quote/);
});

test('homepage and about use compact responsive portrait with original fallback; service-card text remains legible',()=>{
  const home=read('dist/index.html');
  const about=read('dist/about.html');
  for(const html of [home,about]){
    const portrait=[...html.matchAll(/<img\b[^>]*>/g)].map(x=>x[0]).find(x=>x.includes('src="/assets/sanchita.webp"'));
    assert.ok(portrait);
    assert.match(portrait,/\/assets\/previews\/sanchita-400\.webp 400w/);
    assert.match(portrait,/\/assets\/previews\/sanchita-768\.webp 768w/);
    assert.match(portrait,/\/assets\/sanchita\.webp 1086w/);
    assert.match(portrait,/sizes="/);
  }
  const original=readFileSync(new URL('../public/assets/sanchita.webp',import.meta.url));
  const compact=readFileSync(new URL('../dist/assets/previews/sanchita-400.webp',import.meta.url));
  assert.ok(compact.length<original.length/2);
  assert.doesNotMatch(home,/font-serif text-6xl text-primary\/40/);
  assert.match(home,/Discuss a project on WhatsApp/);
});
