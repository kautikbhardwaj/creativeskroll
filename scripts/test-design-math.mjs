import {test} from 'node:test';
import assert from 'node:assert/strict';
import {relativeLuminance, contrastRatio, imageHeight} from '../src/lib/design-math.ts';
test('contrast extremes and symmetry', () => {
  assert.equal(relativeLuminance('#000000'), 0);
  assert.equal(relativeLuminance('#FFFFFF'), 1);
  assert.equal(contrastRatio('#000000','#ffffff'),21);
  assert.equal(contrastRatio('#ffffff','#000000'),21);
  assert.equal(contrastRatio('#123456','#123456'),1);
});
test('contrast threshold is not rounded up', () => {
  assert.ok(contrastRatio('#777777','#ffffff') < 4.5);
  assert.ok(contrastRatio('#767676','#ffffff') >= 4.5);
  assert.throws(()=>relativeLuminance('#abc'));
});
test('dimensions are rounded and validated', () => {
  assert.equal(imageHeight(1080,4,5),1350);
  assert.equal(imageHeight(1080,9,16),1920);
  assert.equal(imageHeight(1920,16,9),1080);
  assert.equal(imageHeight(1000,3,2),667);
  assert.equal(imageHeight(1,16,9),1);
  assert.throws(()=>imageHeight(0,1,1));
});
