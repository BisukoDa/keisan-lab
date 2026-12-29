import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { unit: 'oz', priceA: 3.49, sizeA: 12, countA: 1, priceB: 5.99, sizeB: 24, countB: 1 };
const find = (r, s) => r.items.find((i) => i.label.startsWith(s));

test('$3.49/12 oz = $0.291/oz vs $5.99/24 oz = $0.250/oz; B is better', () => {
  const r = calculate(base);
  assert.equal(find(r, 'Better value').value, 'Package B');
  assert.equal(find(r, 'Package A').value, 0.291);
  assert.equal(find(r, 'Package A').digits, 3);
  assert.equal(find(r, 'Package B').value, 0.25);
  assert.equal(find(r, 'Cheaper by').value, 14.2);
});

test('multipack: 6 cans of 12 oz at $4.98 is 6.9 cents per oz', () => {
  const r = calculate({ ...base, priceA: 4.98, sizeA: 12, countA: 6 });
  assert.equal(find(r, 'Package A').value, 0.069);
});

test('unit price of $1 or more rounds to the cent; per 100 g uses the 100 base', () => {
  const r = calculate({ ...base, unit: 'g100', priceA: 2.5, sizeA: 100, priceB: 7, sizeB: 250 });
  assert.equal(find(r, 'Package A').value, 2.5);
  assert.equal(find(r, 'Package A').digits, 2);
  assert.equal(find(r, 'Package B').value, 2.8);
  assert.equal(find(r, 'Better value').value, 'Package A');
});

test('equal unit prices report a tie', () => {
  const r = calculate({ ...base, priceA: 2, sizeA: 10, priceB: 4, sizeB: 20 });
  assert.equal(find(r, 'Better value').value, 'Same unit price');
  assert.equal(find(r, 'Cheaper by'), undefined);
});

test('free item (price 0) is allowed and wins', () => {
  assert.equal(find(calculate({ ...base, priceA: 0 }), 'Better value').value, 'Package A');
});

test('invalid input returns an error, never NaN', () => {
  assert.ok(calculate({ ...base, priceA: NaN }).error);
  assert.ok(calculate({ ...base, sizeB: 0 }).error);
  assert.ok(calculate({ ...base, sizeB: -3 }).error);
  assert.ok(calculate({ ...base, priceB: -1 }).error);
  assert.ok(calculate({ ...base, countA: 0 }).error);
  assert.ok(calculate({ ...base, countA: 1.5 }).error);
  assert.ok(calculate({ ...base, unit: 'zzz' }).error);
  assert.ok(calculate({ ...base, sizeA: NaN }).error);
});

test('rounding at the boundary is half up: 0.15/12 -> 0.013, 0.21/20 -> 0.011, 2.01/2 -> 1.01, 9.996/10 -> 1.00', () => {
  const r = (priceA, sizeA) => find(calculate({ ...base, priceA, sizeA }), 'Package A');
  assert.equal(r(0.15, 12).value, 0.013);
  assert.equal(r(0.21, 20).value, 0.011);
  assert.equal(r(2.01, 2).value, 1.01);
  assert.equal(r(2.01, 2).digits, 2);
  assert.equal(r(9.99, 10).value, 0.999);
});
