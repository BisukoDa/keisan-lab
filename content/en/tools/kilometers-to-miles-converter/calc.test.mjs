import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const val = (r, label) => r.items.find((i) => i.label === label).value;

test('1 mile = 1.609344 km exactly (NIST)', () => {
  assert.equal(val(calculate({ mode: 'miToKm', mi: 1, places: '4' }), 'Kilometers'), 1.6093);
  assert.equal(val(calculate({ mode: 'miToKm', mi: 1000, places: '3' }), 'Kilometers'), 1609.344);
});

test('1 km = 0.6214 mi; 10 km = 6.21 mi', () => {
  assert.equal(val(calculate({ mode: 'kmToMi', km: 1, places: '4' }), 'Miles'), 0.6214);
  assert.equal(val(calculate({ mode: 'kmToMi', km: 10, places: '2' }), 'Miles'), 6.21);
});

test('marathon: 42.195 km = 26.2188 mi; 26.2 mi = 42.16 km', () => {
  assert.equal(val(calculate({ mode: 'kmToMi', km: 42.195, places: '4' }), 'Miles'), 26.2188);
  assert.equal(val(calculate({ mode: 'miToKm', mi: 26.2, places: '2' }), 'Kilometers'), 42.16);
});

test('1 mile is 5,280 feet; 1 km is 1,000 m', () => {
  const r = calculate({ mode: 'miToKm', mi: 1, places: '1' });
  assert.equal(val(r, 'Feet'), 5280);
  assert.equal(val(calculate({ mode: 'kmToMi', km: 1, places: '1' }), 'Meters'), 1000);
});

test('zero is allowed and rounding follows places', () => {
  assert.equal(val(calculate({ mode: 'kmToMi', km: 0, places: '2' }), 'Miles'), 0);
  assert.equal(val(calculate({ mode: 'kmToMi', km: 5, places: '0' }), 'Miles'), 3);
});

test('invalid input returns an error, not NaN', () => {
  assert.ok(calculate({ mode: 'kmToMi', km: NaN, places: '2' }).error);
  assert.ok(calculate({ mode: 'kmToMi', km: -1, places: '2' }).error);
  assert.ok(calculate({ mode: 'miToKm', mi: NaN, places: '2' }).error);
  assert.ok(calculate({ mode: 'miToKm', mi: -3, places: '2' }).error);
  assert.ok(calculate({ mode: 'miToKm', mi: 1e12, places: '2' }).error);
});
