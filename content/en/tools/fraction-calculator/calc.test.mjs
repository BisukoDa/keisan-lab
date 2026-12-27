import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const run = (op, a, b) => calculate({ op, w1: a[0], n1: a[1], d1: a[2], w2: b[0], n2: b[1], d2: b[2] });
const res = (r) => r.items[0].value;

test('Addition with unlike denominators: 3/4 + 2/3 = 17/12 = 1 5/12', () => {
  const r = run('add', [0, 3, 4], [0, 2, 3]);
  assert.equal(res(r), '17/12');
  assert.equal(r.items[1].value, '1 5/12');
  assert.equal(r.items[2].value, '1.416667');
});

test('Addition reduces: 1/6 + 1/3 = 1/2; 1/2 + 1/2 = 1', () => {
  assert.equal(res(run('add', [0, 1, 6], [0, 1, 3])), '1/2');
  assert.equal(res(run('add', [0, 1, 2], [0, 1, 2])), '1');
});

test('Subtraction: 5/6 − 1/4 = 7/12; negative result when second is larger', () => {
  assert.equal(res(run('subtract', [0, 5, 6], [0, 1, 4])), '7/12');
  const neg = run('subtract', [0, 1, 4], [0, 5, 6]);
  assert.equal(res(neg), '-7/12');
  assert.equal(neg.items[1].label, 'As a decimal');
  assert.equal(res(run('subtract', [1, 1, 2], [2, 3, 4])), '-5/4');
  assert.equal(run('subtract', [1, 1, 2], [2, 3, 4]).items[1].value, '-1 1/4');
});

test('Multiplication of mixed numbers: 1 1/2 × 2 2/3 = 4', () => {
  assert.equal(res(run('multiply', [1, 1, 2], [2, 2, 3])), '4');
  assert.equal(res(run('multiply', [0, 2, 3], [0, 3, 4])), '1/2');
});

test('Division: 3/4 ÷ 1/2 = 3/2 = 1 1/2; 2 ÷ 4/5 = 5/2', () => {
  const r = run('divide', [0, 3, 4], [0, 1, 2]);
  assert.equal(res(r), '3/2');
  assert.equal(r.items[1].value, '1 1/2');
  assert.equal(res(run('divide', [2, 0, 1], [0, 4, 5])), '5/2');
});

test('Zero numerator and large values stay exact', () => {
  assert.equal(res(run('add', [0, 0, 5], [0, 0, 7])), '0');
  assert.equal(res(run('multiply', [0, 99999, 99998], [0, 99998, 99999])), '1');
});

test('Invalid inputs return errors, never NaN', () => {
  assert.ok(run('add', [0, 1, 0], [0, 1, 2]).error);
  assert.ok(run('divide', [0, 1, 2], [0, 0, 3]).error);
  assert.ok(run('add', [0, NaN, 2], [0, 1, 2]).error);
  assert.ok(run('add', [0, 1.5, 2], [0, 1, 2]).error);
  assert.ok(run('add', [0, -1, 2], [0, 1, 2]).error);
  assert.ok(run('add', [0, 1, 2], [0, 1, 1000000]).error);
  assert.ok(calculate({ op: 'x', w1: 0, n1: 1, d1: 2, w2: 0, n2: 1, d2: 2 }).error);
});
