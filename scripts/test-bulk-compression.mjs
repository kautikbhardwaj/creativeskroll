import test from 'node:test';
import assert from 'node:assert/strict';
import { compressWithTarget } from '../src/lib/bulk-compression.ts';

function encoder(sizeFn) {
  let w=0,h=0;
  const prepared=[],attempted=[];
  return { prepared,attempted,prepare(width,height){w=width;h=height;prepared.push([w,h]);},async encode(q){attempted.push([w,h,q]);return new Blob([new Uint8Array(Math.max(1,Math.round(sizeFn(w,h,q))))]);} };
}

test('no target encodes once at chosen dimensions and maximum quality',async()=>{
  const e=encoder((w,h,q)=>w*h*q);
  const out=await compressWithTarget({width:100,height:80,quality:.8,targetBytes:0,lossless:false,...e});
  assert.equal(out.blob.size,6400);assert.deepEqual(e.prepared,[[100,80]]);assert.equal(e.attempted.length,1);
  assert.equal(out.quality,.8);
});
test('lossy target searches quality without downscaling where possible',async()=>{
  const e=encoder((w,h,q)=>w*h*q);
  const out=await compressWithTarget({width:100,height:100,quality:.8,targetBytes:5000,lossless:false,...e});
  assert.equal(out.width,100);assert.equal(out.height,100);
  assert(out.blob.size<=5000&&out.blob.size>=4700);
  assert(out.quality<=.8&&out.quality>.45);assert.equal(e.prepared.length,1);
});
test('lossless encoding skips quality search and reduces dimensions',async()=>{
  const e=encoder((w,h)=>w*h);
  const out=await compressWithTarget({width:100,height:80,quality:.8,targetBytes:1000,lossless:true,...e});
  assert(out.blob.size<=1000);assert(out.width<100&&out.height<80);
  assert.equal(e.prepared.length,e.attempted.length);
  assert(e.prepared.every(([w,h],i)=>!i||w<=e.prepared[i-1][0]&&h<=e.prepared[i-1][1]));
});
test('unreachable target returns actual smallest attempted candidate with matching dimensions',async()=>{
  const e=encoder((w,h,q)=>w===1&&h===1?1500:100+w+h+q*100);
  const out=await compressWithTarget({width:20,height:20,quality:.8,targetBytes:1,lossless:false,...e});
  const sizes=e.attempted.map(([w,h,q])=>Math.round(w===1&&h===1?1500:100+w+h+q*100));
  assert.equal(out.blob.size,Math.min(...sizes));
  assert.equal(out.blob.size,Math.round(100+out.width+out.height+out.quality*100));
  assert(e.prepared.length<=8);
});
test('cancellation aborts after the first outstanding encoder completes',async()=>{
  let active=true,attempts=0;
  await assert.rejects(compressWithTarget({width:10,height:10,quality:.8,targetBytes:1,lossless:false,active:()=>active,prepare(){},async encode(){attempts++;active=false;return new Blob(['x']);}}),/cancelled/);
  assert.equal(attempts,1);
});
