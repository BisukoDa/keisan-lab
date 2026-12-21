import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

test('12.7% APR compounded quarterly is about 13.3% APY', () => {
  const r = calculate({ mode: 'toApy', rate: 12.7, freq: '4', deposit: 0 });
  assert.ok(Math.abs(r.items[0].value - 13.317) < 0.01);
});

test('Monthly 12% APR matches (1 + 0.01)^12 - 1', () => {
  const r = calculate({ mode: 'toApy', rate: 12, freq: '12', deposit: 0 });
  assert.ok(Math.abs(r.items[0].value - (Math.pow(1.01, 12) - 1) * 100) < 0.001);
});

test('Annual compounding: APY equals APR', () => {
  const r = calculate({ mode: 'toApy', rate: 5, freq: '1', deposit: 1000 });
  assert.equal(r.items[0].value, 5);
  assert.equal(r.items[2].value, 0);
  assert.equal(r.items[3].value, 50);
  assert.equal(r.items[4].value, 1050);
});

test('Continuous compounding uses e^r - 1', () => {
  const r = calculate({ mode: 'toApy', rate: 5, freq: 'cont', deposit: 0 });
  assert.ok(Math.abs(r.items[0].value - (Math.exp(0.05) - 1) * 100) < 0.001);
});

test('APR from APY round-trips', () => {
  const a = calculate({ mode: 'toApy', rate: 4.5, freq: '365', deposit: 0 });
  const b = calculate({ mode: 'toApr', rate: a.items[0].value, freq: '365', deposit: 0 });
  assert.ok(Math.abs(b.items[0].value - 4.5) < 0.001);
});

test('Zero rate gives zero', () => {
  const r = calculate({ mode: 'toApy', rate: 0, freq: '12', deposit: 500 });
  assert.equal(r.items[0].value, 0);
  assert.equal(r.items[3].value, 0);
});

test('Invalid input returns errors', () => {
  assert.ok(calculate({ mode: 'toApy', rate: NaN, freq: '12' }).error);
  assert.ok(calculate({ mode: 'toApy', rate: -1, freq: '12' }).error);
  assert.ok(calculate({ mode: 'toApy', rate: 101, freq: '12' }).error);
  assert.ok(calculate({ mode: 'toApy', rate: 5, freq: 'x' }).error);
  assert.ok(calculate({ mode: 'toApy', rate: 5, freq: '12', deposit: -5 }).error);
});
