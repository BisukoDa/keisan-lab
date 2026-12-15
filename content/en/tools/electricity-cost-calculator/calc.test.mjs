import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { watts: 1500, quantity: 1, hours: 3, days: 365, rate: 18.17 };
const run = (o = {}) => calculate({ ...base, ...o });
const get = (r, label) => r.items.find((i) => i.label === label);

test('Extension-guide example: 200 W fan, 4 h a day, 120 days is 96 kWh, about $8.16 at 8.5 cents', () => {
  const r = run({ watts: 200, hours: 4, days: 120, rate: 8.5 });
  assert.equal(get(r, 'Energy per year').value, 96);
  assert.equal(get(r, 'Cost per year').value, 8.16);
  assert.equal(get(r, 'Cost per year').primary, true);
  assert.equal(get(r, 'Cost per year').prefix, '$');
});

test('1,500 W for 3 h a day, all year, at 18.17 cents', () => {
  const r = run();
  assert.equal(get(r, 'Energy per day of use').value, 4.5);
  assert.equal(get(r, 'Energy per year').value, 1642.5);
  assert.equal(get(r, 'Cost per year').value, 298.44);
  assert.equal(get(r, 'Cost per month (average)').value, 24.87);
  assert.equal(get(r, 'Cost per day of use').value, 0.82);
});

test('multiple devices scale the energy: ten 60 W bulbs, 5 h a day', () => {
  const r = run({ watts: 60, quantity: 10, hours: 5 });
  assert.equal(get(r, 'Energy per day of use').value, 3);
  assert.equal(get(r, 'Energy per year').value, 1095);
});

test('boundaries: 24 hours a day and 0 hours a day', () => {
  assert.equal(get(run({ watts: 1000, hours: 24, rate: 10 }), 'Energy per day of use').value, 24);
  const zero = run({ hours: 0 });
  assert.equal(get(zero, 'Cost per year').value, 0);
  assert.ok(zero.notes.some((n) => /standby/.test(n)));
});

test('zero price gives $0.00 with a note', () => {
  const r = run({ rate: 0 });
  assert.equal(get(r, 'Cost per year').value, 0);
  assert.ok(r.notes.some((n) => /price of 0/.test(n)));
});

test('invalid input returns an error, never NaN', () => {
  for (const o of [{ watts: NaN }, { watts: 0 }, { watts: -5 }, { hours: 25 }, { hours: -1 }, { hours: NaN }, { days: 0 }, { days: 1.5 }, { quantity: 0 }, { quantity: 2.5 }, { rate: -1 }, { rate: NaN }, { rate: 1e6 }]) {
    const r = run(o);
    assert.equal(typeof r.error, 'string', JSON.stringify(o));
    assert.equal(r.items, undefined);
  }
});
