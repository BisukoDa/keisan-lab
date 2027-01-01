import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, exactYears, requiredRate } from './calc.js';

const base = { mode: 'years', rate: 6, years: 10, currency: 'USD', principal: 10000 };
const near = (a, b, tol = 0.006) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('6%: rule gives 12 years and exact is about 11.90 (ln2 / ln1.06)', () => {
  const r = calculate(base);
  assert.equal(r.items[0].value, 11.9);
  assert.equal(r.items[1].value, 12);
  assert.equal(r.items[2].value, 0.1);
  assert.equal(r.items[3].value, 20000);
});

test('9% example: 72 / 9 = 8 years; exact is about 8.04', () => {
  const r = calculate({ ...base, rate: 9 });
  assert.equal(r.items[1].value, 8);
  near(r.items[0].value, 8.04);
});

test('doubling exactly: (1 + r)^t = 2 for the exact years', () => {
  for (const x of [0.5, 3, 8, 20, 100]) near(Math.pow(1 + x / 100, exactYears(x)), 2, 1e-9);
});

test('rate mode: 10 years needs about 7.177% (2^(1/10) - 1)', () => {
  const r = calculate({ ...base, mode: 'rate', years: 10 });
  near(r.items[0].value, 7.177, 0.001);
  near(r.items[1].value, 7.2, 1e-9);
  near(requiredRate(1), 100, 1e-9);
});

test('boundaries 0.01% and 100% are accepted; 0 and 101 are rejected', () => {
  assert.equal(calculate({ ...base, rate: 100 }).items[0].value, 1);
  assert.ok(!calculate({ ...base, rate: 0.01 }).error);
  assert.ok(calculate({ ...base, rate: 0 }).error);
  assert.ok(calculate({ ...base, rate: 101 }).error);
});

test('invalid input returns an error, never NaN', () => {
  assert.ok(calculate({ ...base, rate: NaN }).error);
  assert.ok(calculate({ ...base, rate: -5 }).error);
  assert.ok(calculate({ ...base, mode: 'rate', years: NaN }).error);
  assert.ok(calculate({ ...base, mode: 'rate', years: 0 }).error);
  assert.ok(calculate({ ...base, principal: NaN }).error);
  assert.ok(calculate({ ...base, principal: 0 }).error);
  assert.ok(calculate({ ...base, mode: 'x' }).error);
  assert.ok(calculate({ ...base, currency: 'XXX' }).error);
});

test('currency only changes the symbol', () => {
  const r = calculate({ ...base, currency: 'GBP' });
  assert.equal(r.items[3].prefix, '£');
  assert.equal(r.items[3].value, 20000);
});

test('table has 8 rows and matches the function', () => {
  const r = calculate(base);
  assert.equal(r.table.rows.length, 8);
  assert.equal(r.table.rows[3][1].value, 18);
});
