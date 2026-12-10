import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const val = (r, label) => r.items.find((i) => i.label === label).value;

test('300km・15km/L・170円/L → 20L・3,400円', () => {
  const r = calculate({ mode: 'cost', distance: 300, efficiency: 15, price: 170 });
  assert.equal(val(r, '必要な燃料'), 20);
  assert.equal(val(r, 'ガソリン代'), 3400);
  assert.equal(val(r, '100kmあたりの費用'), Math.round((170 / 15) * 100));
});

test('給油量から燃費：満タン法 400km・25L → 16km/L', () => {
  const r = calculate({ mode: 'efficiency', distance: 400, liters: 25, price: 160 });
  assert.equal(val(r, '燃費'), 16);
  assert.equal(val(r, 'ガソリン代'), 4000);
  assert.ok(Math.abs(val(r, '100kmあたりの燃料') - 6.25) < 1e-9);
});

test('往復で結果が一致する（費用→燃料→燃費）', () => {
  const a = calculate({ mode: 'cost', distance: 123.4, efficiency: 12.3, price: 155 });
  const b = calculate({ mode: 'efficiency', distance: 123.4, liters: val(a, '必要な燃料'), price: 155 });
  assert.ok(Math.abs(val(b, '燃費') - 12.3) < 1e-9);
});

test('単価0円は費用0円、単価の表は負の単価を含まない', () => {
  const r = calculate({ mode: 'cost', distance: 100, efficiency: 10, price: 0 });
  assert.equal(val(r, 'ガソリン代'), 0);
  assert.ok(r.table.rows.every((row) => !row[0].startsWith('-')));
  assert.equal(r.table.rows.length, 3);
});

test('端数は四捨五入：100km・14km/L・171円 → 1,221円', () => {
  const r = calculate({ mode: 'cost', distance: 100, efficiency: 14, price: 171 });
  assert.equal(val(r, 'ガソリン代'), 1221);
});

test('不正な入力はエラーを返す', () => {
  const ok = { mode: 'cost', distance: 100, efficiency: 10, price: 170 };
  assert.ok(calculate({ ...ok, distance: NaN }).error);
  assert.ok(calculate({ ...ok, distance: 0 }).error);
  assert.ok(calculate({ ...ok, distance: -5 }).error);
  assert.ok(calculate({ ...ok, efficiency: 0 }).error);
  assert.ok(calculate({ ...ok, efficiency: NaN }).error);
  assert.ok(calculate({ ...ok, price: -1 }).error);
  assert.ok(calculate({ ...ok, price: NaN }).error);
  assert.ok(calculate({ ...ok, mode: 'efficiency', liters: 0 }).error);
  assert.ok(calculate({ ...ok, mode: 'efficiency', liters: NaN }).error);
  assert.ok(calculate({ ...ok, mode: 'x' }).error);
});
