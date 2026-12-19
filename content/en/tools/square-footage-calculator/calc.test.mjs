import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const val = (r, label) => r.items.find((i) => i.label === label).value;

test('12 ft x 10 ft = 120 sq ft = 11.15 sq m = 13.33 sq yd', () => {
  const r = calculate({ unit: 'ft', l1: 12, w1: 10, waste: 0 });
  assert.equal(val(r, 'Total area'), 120);
  assert.equal(val(r, 'Square meters'), 11.15); // 120 x 0.09290304 = 11.1484
  assert.equal(val(r, 'Square yards'), 13.33);
});

test('meters: 4 m x 5 m = 20 sq m = 215.28 sq ft', () => {
  const r = calculate({ unit: 'm', l1: 4, w1: 5 });
  assert.equal(val(r, 'Square meters'), 20);
  assert.equal(val(r, 'Total area'), 215.28); // 20 / 0.09290304 = 215.2782
});

test('inches: 144 in x 120 in = 120 sq ft', () => {
  assert.equal(val(calculate({ unit: 'in', l1: 144, w1: 120 }), 'Total area'), 120);
});

test('several rooms are added; waste is applied to the total', () => {
  const r = calculate({ unit: 'ft', l1: 12, w1: 10, l2: 8, w2: 5, l3: NaN, w3: NaN, waste: 10 });
  assert.equal(val(r, 'Total area'), 160);
  assert.equal(val(r, 'Area with waste added'), 176);
  assert.equal(r.table.rows.length, 2);
});

test('zero size is allowed', () => {
  assert.equal(val(calculate({ unit: 'ft', l1: 0, w1: 10 }), 'Total area'), 0);
});

test('invalid input returns an error, not NaN', () => {
  assert.ok(calculate({ unit: 'ft', l1: NaN, w1: NaN }).error);
  assert.ok(calculate({ unit: 'ft', l1: 5, w1: NaN }).error);
  assert.ok(calculate({ unit: 'ft', l1: -5, w1: 3 }).error);
  assert.ok(calculate({ unit: 'ft', l1: 5, w1: 3, l2: 4, w2: NaN }).error);
  assert.ok(calculate({ unit: 'ft', l1: 5, w1: 3, waste: -1 }).error);
  assert.ok(calculate({ unit: 'ft', l1: 5, w1: 3, waste: 150 }).error);
  assert.ok(calculate({ unit: 'yd', l1: 5, w1: 3 }).error);
});
