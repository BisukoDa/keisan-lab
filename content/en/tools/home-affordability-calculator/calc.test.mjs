import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { income: 90000, debts: 400, down: 40000, rate: 6.5, term: '30', taxRate: 1.1, insurance: 1500, hoa: 0, frontPct: 28, backPct: 36 };
const run = (o = {}) => calculate({ ...base, ...o });
const item = (r, label) => r.items.find((i) => i.label.startsWith(label));

test('default case: 28% of $7,500 is the $2,100 budget and the parts add up to it', () => {
  const r = run();
  assert.equal(item(r, 'Monthly housing budget').value, 2100);
  assert.equal(item(r, 'Estimated home price').value, 307823.74);
  assert.ok(Math.abs(item(r, 'Total monthly').value - 2100) < 0.05);
});

test('principal and interest match the standard amortization formula', () => {
  const r = run();
  const loan = item(r, 'Loan amount').value;
  const i = 0.065 / 12;
  const pmt = (loan * i) / (1 - (1 + i) ** -360);
  assert.ok(Math.abs(item(r, 'Principal and interest').value - pmt) < 0.02);
});

test('the 36% total debt limit binds when other debts are large', () => {
  const r = run({ debts: 2000 }); // 2,700 - 2,000 = 700 < 2,100
  assert.equal(item(r, 'Monthly housing budget').value, 700);
  assert.ok(r.notes[0].includes('36% total debt limit'));
});

test('a bigger down payment raises the price by about that amount', () => {
  const a = item(run({ down: 40000 }), 'Estimated home price').value;
  const b = item(run({ down: 60000 }), 'Estimated home price').value;
  assert.ok(b - a > 15000 && b - a < 20000);
});

test('0% interest works', () => {
  const r = run({ rate: 0 });
  assert.equal(item(r, 'Estimated home price').value, 564661.65);
});

test('a tiny budget with a large down payment is capped by property tax', () => {
  const r = run({ income: 36000, debts: 0, down: 2000000 });
  assert.equal(item(r, 'Loan amount').value, 0);
  assert.ok(r.notes.some((n) => n.includes('no loan is needed')));
  assert.ok(item(r, 'Down payment as a share').value <= 100);
});

test('invalid input returns an error instead of NaN', () => {
  assert.ok(run({ income: NaN }).error);
  assert.ok(run({ income: 0 }).error);
  assert.ok(run({ debts: -5 }).error);
  assert.ok(run({ rate: 25 }).error);
  assert.ok(run({ debts: 3000 }).error); // debts use the whole limit
  assert.ok(run({ insurance: 40000 }).error);
});

test('a loan term other than 15, 20 or 30 years is rejected (no Infinity or NaN)', () => {
  for (const term of ['', '0', '7', undefined, 'abc', '-30']) {
    const r = run({ term });
    assert.equal(r.error, 'Please choose a loan term of 15, 20 or 30 years.', `term=${term}`);
    assert.equal(r.items, undefined);
  }
  for (const term of ['15', '20', '30', 15]) {
    const r = run({ term });
    assert.ok(!r.error);
    assert.ok(r.items.every((i) => Number.isFinite(i.value)));
  }
});
