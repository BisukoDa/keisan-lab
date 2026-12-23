import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const get = (r, label) => r.items.find((i) => i.label === label);

test('cost $60, price $100: margin 40%, markup 66.67%, profit $40', () => {
  const r = calculate({ mode: 'prices', cost: 60, price: 100 });
  assert.equal(get(r, 'Profit margin').value, 40);
  assert.equal(get(r, 'Profit margin').primary, true);
  assert.equal(get(r, 'Markup').value, 66.67);
  assert.equal(get(r, 'Profit per item').value, 40);
});

test('target margin 40% on $60 cost: price $100 (60 / 0.6)', () => {
  const r = calculate({ mode: 'margin', cost: 60, margin: 40 });
  assert.equal(get(r, 'Selling price').value, 100);
  assert.equal(get(r, 'Markup').value, 66.67);
});

test('target markup 50% on $60 cost: price $90, margin 33.33%', () => {
  const r = calculate({ mode: 'markup', cost: 60, markup: 50 });
  assert.equal(get(r, 'Selling price').value, 90);
  assert.equal(get(r, 'Profit margin').value, 33.33);
});

test('rounding: $10 cost at 33% margin is 14.925373 -> $14.93', () => {
  assert.equal(get(calculate({ mode: 'margin', cost: 10, margin: 33 }), 'Selling price').value, 14.93);
});

test('boundaries: 0% margin and 0% markup sell at cost; selling below cost is negative', () => {
  assert.equal(get(calculate({ mode: 'margin', cost: 25, margin: 0 }), 'Selling price').value, 25);
  assert.equal(get(calculate({ mode: 'markup', cost: 25, markup: 0 }), 'Profit margin').value, 0);
  const r = calculate({ mode: 'prices', cost: 100, price: 80 });
  assert.equal(get(r, 'Profit margin').value, -25);
  assert.equal(get(r, 'Markup').value, -20);
  assert.equal(r.notes.length, 3);
});

test('invalid input returns an error, never NaN', () => {
  for (const v of [
    { mode: 'prices', cost: NaN, price: 10 },
    { mode: 'prices', cost: 0, price: 10 },
    { mode: 'prices', cost: -5, price: 10 },
    { mode: 'prices', cost: 5, price: NaN },
    { mode: 'prices', cost: 5, price: 0 },
    { mode: 'margin', cost: 5, margin: 100 },
    { mode: 'margin', cost: 5, margin: 99.9999 },
    { mode: 'margin', cost: 5, margin: 99.99996 },
    { mode: 'margin', cost: 5, margin: NaN },
    { mode: 'markup', cost: 5, markup: -1 },
    { mode: 'markup', cost: 5, markup: NaN },
    { mode: 'nope', cost: 5 },
  ]) assert.equal(typeof calculate(v).error, 'string');
});

test('true half cent rounds up: $0.01 cost with 50% markup is 1.5 cents -> $0.02', () => {
  assert.equal(get(calculate({ mode: 'markup', cost: 0.01, markup: 50 }), 'Selling price').value, 0.02);
});
