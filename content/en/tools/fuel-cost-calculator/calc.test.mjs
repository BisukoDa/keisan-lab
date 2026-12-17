import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { units: 'us', distance: 250, trip: 'one', mpg: 28, lper100: 8.4, price: 3.39, priceL: 1.2, people: 1 };
const run = (o = {}) => calculate({ ...base, ...o });
const get = (r, label) => r.items.find((i) => i.label === label);

test('definition: 500 miles at 25 mpg is 20 gallons, $70.00 at $3.50, split 4 ways is $17.50', () => {
  const r = run({ distance: 500, mpg: 25, price: 3.5, people: 4 });
  assert.equal(get(r, 'Fuel needed').value, 20);
  assert.equal(get(r, 'Total fuel cost').value, 70);
  assert.equal(get(r, 'Total fuel cost').primary, true);
  assert.equal(get(r, 'Cost per person').value, 17.5);
  assert.equal(get(r, 'Cost per mile').value, 0.14);
});

test('default trip: 250 miles at 28 mpg and $3.39 costs $30.27', () => {
  const r = run();
  assert.equal(get(r, 'Fuel needed').value, 8.93);
  assert.equal(get(r, 'Total fuel cost').value, 30.27);
  assert.equal(get(r, 'Cost per person'), undefined);
});

test('round trip counts the distance twice', () => {
  const r = run({ trip: 'round' });
  assert.equal(get(r, 'Distance counted').value, 500);
  assert.equal(get(r, 'Total fuel cost').value, 60.54);
});

test('metric: 100 km at 8 L/100 km is 8 liters, $12.00 at $1.50 per liter', () => {
  const r = run({ units: 'metric', distance: 100, lper100: 8, priceL: 1.5 });
  assert.equal(get(r, 'Fuel needed').value, 8);
  assert.equal(get(r, 'Total fuel cost').value, 12);
  assert.equal(get(r, 'Cost per kilometer').value, 0.12);
});

test('metric round trip: 400 km each way at 6.5 L/100 km is 52 liters', () => {
  const r = run({ units: 'metric', distance: 400, lper100: 6.5, priceL: 1.3, trip: 'round' });
  assert.equal(get(r, 'Fuel needed').value, 52);
  assert.equal(get(r, 'Total fuel cost').value, 67.6);
});

test('a free price gives $0.00 and a note', () => {
  const r = run({ price: 0 });
  assert.equal(get(r, 'Total fuel cost').value, 0);
  assert.ok(r.notes.some((n) => /price of 0/.test(n)));
});

test('invalid input returns an error, never NaN', () => {
  for (const o of [{ distance: NaN }, { distance: 0 }, { distance: -5 }, { mpg: 0 }, { mpg: NaN }, { price: -1 }, { price: NaN }, { people: 0 }, { people: 2.5 }, { distance: 1e9 }]) {
    const r = run(o);
    assert.ok(r.error, JSON.stringify(o));
    assert.equal(r.items, undefined);
  }
  assert.ok(run({ units: 'metric', lper100: 0 }).error);
});
