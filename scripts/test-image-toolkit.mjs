import test from 'node:test';
import assert from 'node:assert/strict';
import { fitRect, boundedDimensions, encodeBmp, EXPIRY_MS } from '../src/lib/image-toolkit.ts';

test('square image fits complete wide source and aligns centrally', () => {
  assert.deepEqual(fitRect(1600, 800, 1080, 1080, 'contain'), { x: 0, y: 270, width: 1080, height: 540 });
});
test('vertical reel cover crops landscape centrally', () => {
  assert.deepEqual(fitRect(1920, 1080, 1080, 1920, 'cover'), {
    x: (1080 - 1920 * (1920 / 1080)) / 2, y: 0, width: 1920 * (1920 / 1080), height: 1920,
  });
});
test('stretch mode fills exact dimensions', () => {
  assert.deepEqual(fitRect(100, 100, 50, 120, 'stretch'), { x: 0, y: 0, width: 50, height: 120 });
});
test('bounded resize preserves proportions and limits upscaling', () => {
  assert.deepEqual(boundedDimensions(4000, 2000, 1200, 1200), { width: 1200, height: 600 });
  assert.deepEqual(boundedDimensions(300, 200, 1200, 1200), { width: 300, height: 200 });
  assert.deepEqual(boundedDimensions(300, 200, 1200, 1200, true), { width: 1200, height: 800 });
  assert.deepEqual(boundedDimensions(30, 3000, 1, 100), { width: 1, height: 100 });
});
test('BMP encoder creates correct header and padded bottom-up BGR rows', async () => {
  const blob = encodeBmp(Uint8ClampedArray.from([255, 0, 0, 255, 0, 0, 255, 255]), 1, 2);
  assert.equal(blob.type, 'image/bmp');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const header = new DataView(bytes.buffer);
  assert.equal(header.getUint16(0, true), 0x4d42);
  assert.equal(header.getUint32(2, true), 62);
  assert.equal(header.getUint32(10, true), 54);
  assert.equal(header.getInt32(18, true), 1);
  assert.equal(header.getInt32(22, true), 2);
  assert.equal(header.getUint16(28, true), 24);
  assert.deepEqual([...bytes.slice(54)], [255, 0, 0, 0, 0, 0, 255, 0]);
});
test('cleanup deadline is exactly ten minutes', () => {
  assert.equal(EXPIRY_MS, 600_000);
});
