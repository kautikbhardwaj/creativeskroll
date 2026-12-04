import test from 'node:test';
import assert from 'node:assert/strict';
import { rasterKind, conversionSuffix } from '../src/lib/bulk-image-formats.ts';

test('byte signatures distinguish supported raster inputs', () => {
  const samples = [
    ['jpg',[255,216,255,224]],
    ['png',[137,80,78,71,13,10,26,10]],
    ['webp',Buffer.from('RIFF1234WEBP')],
    ['gif',Buffer.from('GIF89a')],
    ['gif',Buffer.from('GIF87a')],
    ['bmp',Buffer.from('BM1234')],
    ['avif',Buffer.concat([Buffer.from([0,0,0,16]),Buffer.from('ftypavif0000')])],
    ['avif',Buffer.concat([Buffer.from([0,0,0,20]),Buffer.from('ftypmif10000avis')])],
  ];
  for (const [expected,bytes] of samples) assert.equal(rasterKind(Uint8Array.from(bytes)),expected);
});
test('SVG, truncated signatures and unrelated ISO media are rejected', () => {
  for(const raw of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">'),Buffer.from('RIFF1234WAVE'),Buffer.from('GIF90a'),Buffer.from([255,216]),Buffer.from([137,80,78]),Buffer.concat([Buffer.from([0,0,0,16]),Buffer.from('ftypmp420000')]),Buffer.concat([Buffer.from([0,0,0,16]),Buffer.from('ftypmif10000avif')]),Buffer.alloc(0)])
    assert.equal(rasterKind(Uint8Array.from(raw)),null);
});
test('batch output suffixes uniquely identify source order', () => {
  assert.equal(conversionSuffix(0),'converted-01');
  assert.equal(conversionSuffix(9),'converted-10');
  assert.equal(new Set(Array.from({length:10},(_,i)=>conversionSuffix(i))).size,10);
});
