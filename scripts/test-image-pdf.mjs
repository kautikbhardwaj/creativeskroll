import test from 'node:test';
import assert from 'node:assert/strict';
import { buildImagePdf, pageGeometry, PDF_MAX_JPEG_BYTES, PDF_MAX_PAGES } from '../src/lib/image-pdf.ts';

const options = { paper:'a4', orientation:'auto', margin:36 };

test('image-sized pages use a fixed 96 PPI and add margins', () => {
  assert.deepEqual(pageGeometry(800,600,{paper:'image',orientation:'portrait',margin:18}),
    { pageWidth:636,pageHeight:486,x:18,y:18,width:600,height:450 });
});

test('A4, Letter, orientation and fit all preserve aspect ratio within margins', () => {
  for (const paper of ['a4','letter']) for (const orientation of ['auto','portrait','landscape']) {
    for (const [width,height] of [[100,100],[200,600],[600,200],[4096,1],[1,4096]]) {
      const g = pageGeometry(width,height,{paper,orientation,margin:36});
      assert(g.x >= 36-1e-8 && g.y >= 36-1e-8);
      assert(g.x+g.width <= g.pageWidth-36+1e-8 && g.y+g.height <= g.pageHeight-36+1e-8);
      assert(Math.abs(g.width/g.height-width/height) < 1e-6);
      if (orientation==='portrait') assert(g.pageWidth<g.pageHeight);
      if (orientation==='landscape') assert(g.pageWidth>g.pageHeight);
      if (orientation==='auto' && width>height) assert(g.pageWidth>g.pageHeight);
    }
  }
});

test('PDF binary stream lengths and all xref offsets are exact', async () => {
  // Synthetic binary marker data for testing byte boundaries; actual JPEG
  // rendering is verified separately with Poppler and valid generated images.
  const jpeg = new Blob([Uint8Array.from([255,216,255,226,0,10,13,128,255,217])],{type:'image/jpeg'});
  const doc = buildImagePdf([{jpeg,width:800,height:600},{jpeg,width:600,height:800}], options);
  assert.equal(doc.type,'application/pdf');
  const bytes = Buffer.from(await doc.arrayBuffer());
  const text = bytes.toString('latin1');
  assert(text.startsWith('%PDF-1.4\n'));
  assert(text.includes('/Count 2 /Kids [3 0 R 6 0 R]'));
  const xref = Number(text.match(/startxref\n(\d+)\n%%EOF/)[1]);
  assert.equal(text.slice(xref,xref+4),'xref');
  const lines=text.slice(xref).split('\n');
  assert.equal(lines[1],'0 9');
  for(let id=1; id<9;id++) {
    const off=Number(lines[id+2].slice(0,10));
    assert.equal(text.slice(off,off+String(id).length+6),id+' 0 obj');
  }
  for(const match of text.matchAll(/\/Length (\d+) >>\nstream\n/g)) {
    const start=match.index+match[0].length;
    const end=start+Number(match[1]);
    if(text.slice(end,end+1)==='\n') assert.equal(text.slice(end+1,end+10),'endstream');
    else assert.equal(text.slice(end,end+9),'endstream');
  }
});

test('unsafe page counts, image dimensions, margins, MIME and size are rejected', () => {
  const jpeg = new Blob(['x'],{type:'image/jpeg'});
  const page={jpeg,width:100,height:100};
  assert.throws(()=>buildImagePdf([],options));
  assert.throws(()=>buildImagePdf(Array(PDF_MAX_PAGES+1).fill(page),options));
  assert.throws(()=>buildImagePdf([{jpeg:new Blob(['x'],{type:'image/png'}),width:1,height:1}],options));
  assert.throws(()=>buildImagePdf([{...page,width:4097}],options));
  assert.throws(()=>buildImagePdf([page],{...options,margin:100}));
  // Reuse a 7 MiB blob ten times; this checks limit without allocating 70 MiB.
  const large = new Blob([new Uint8Array(7*1024*1024)],{type:'image/jpeg'});
  assert(PDF_MAX_JPEG_BYTES<large.size*10);
  assert.throws(()=>buildImagePdf(Array(10).fill({...page,jpeg:large}),options));
});
