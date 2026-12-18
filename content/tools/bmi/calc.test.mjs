import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, classify } from './calc.js';

const val = (r, label) => r.items.find((i) => i.label === label).value;

test('身長165cm・体重60kg → BMI 22.04、標準体重 59.9kg、普通体重', () => {
  const r = calculate({ height: 165, weight: 60 });
  // 60 ÷ 1.65^2 = 22.0386...
  assert.ok(Math.abs(val(r, 'BMI') - 60 / (1.65 * 1.65)) < 1e-6);
  assert.equal(val(r, 'BMI').toFixed(1), '22.0');
  assert.equal(val(r, '標準体重（BMI 22）').toFixed(1), '59.9');
  assert.equal(val(r, '日本肥満学会の判定'), '普通体重');
});

test('身長170cm → 標準体重は 1.7^2 × 22 = 63.58kg。身長160cm の普通体重の範囲は 47.4〜64.0kg', () => {
  const r = calculate({ height: 170, weight: 70 });
  assert.ok(Math.abs(val(r, '標準体重（BMI 22）') - 63.58) < 1e-9);
  const r2 = calculate({ height: 160, weight: 70 });
  // 18.5 × 2.56 = 47.36、25 × 2.56 = 64
  assert.equal(val(r2, '普通体重の範囲（BMI 18.5以上25未満）'), '47.4 kg 以上〜64.0 kg 未満');
});

test('判定の境界値（18.5・25・30・35・40）', () => {
  assert.equal(classify(18.49), '低体重（やせ）');
  assert.equal(classify(18.5), '普通体重');
  assert.equal(classify(24.99), '普通体重');
  assert.equal(classify(25), '肥満（1度）');
  assert.equal(classify(30), '肥満（2度）');
  assert.equal(classify(35), '肥満（3度）');
  assert.equal(classify(40), '肥満（4度）');
});

test('身長100cm・体重25kg は BMI 25.0 ちょうどで肥満（1度）', () => {
  const r = calculate({ height: 100, weight: 25 });
  assert.equal(val(r, 'BMI'), 25);
  assert.equal(val(r, '日本肥満学会の判定'), '肥満（1度）');
});

test('異常値（NaN・0・負数・範囲外）はエラーを返す', () => {
  assert.ok(calculate({ height: NaN, weight: 60 }).error);
  assert.ok(calculate({ height: 165, weight: NaN }).error);
  assert.ok(calculate({ height: 0, weight: 60 }).error);
  assert.ok(calculate({ height: 165, weight: -5 }).error);
  assert.ok(calculate({ height: 300, weight: 60 }).error);
  assert.ok(calculate({ height: 165, weight: 0 }).error);
});

test('BMI がちょうど境界になる入力でも判定がずれない（浮動小数点誤差の回避）', () => {
  const j = (h, w) => val(calculate({ height: h, weight: w }), '日本肥満学会の判定');
  assert.equal(j(160, 64), '肥満（1度）');
  assert.equal(j(160, 76.8), '肥満（2度）');
  assert.equal(j(160, 89.6), '肥満（3度）');
  assert.equal(j(160, 102.4), '肥満（4度）');
  assert.equal(j(180, 129.6), '肥満（4度）');
  assert.equal(j(220, 121), '肥満（1度）');
  assert.equal(j(160, 47.36), '普通体重');
});
