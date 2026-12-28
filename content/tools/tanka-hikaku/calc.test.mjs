import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { unit: 'g', priceA: 198, amountA: 300, countA: 1, priceB: 358, amountB: 600, countB: 1 };
const val = (r, i) => r.items[i].value;

test('定義式：198円/300g=66円、358円/600g=59.67円（100gあたり）、Bが割安', () => {
  const r = calculate(base);
  assert.equal(val(r, 0), '商品B');
  assert.equal(val(r, 1), 66);
  assert.equal(val(r, 2), 59.67);
  assert.equal(val(r, 3), 6.33);
  assert.equal(val(r, 4), 9.6);
});

test('パック数：3個パック（1個100ml）298円は100mlあたり99.33円', () => {
  const r = calculate({ ...base, unit: 'ml', priceA: 298, amountA: 100, countA: 3, priceB: 100, amountB: 100, countB: 1 });
  assert.equal(val(r, 1), 99.33);
  assert.equal(val(r, 2), 100);
  assert.equal(val(r, 0), '商品A');
});

test('個あたり：12個入り480円は1個40円、同単価なら「同じ単価」', () => {
  const r = calculate({ unit: 'piece', priceA: 480, amountA: 12, countA: 1, priceB: 40, amountB: 1, countB: 1 });
  assert.equal(val(r, 1), 40);
  assert.equal(val(r, 0), '同じ単価');
  assert.equal(r.items.length, 3);
});

test('価格0円は許可（単価0円）、内容量0・負数・空欄はエラー', () => {
  assert.equal(val(calculate({ ...base, priceA: 0 }), 1), 0);
  assert.ok(calculate({ ...base, amountA: 0 }).error);
  assert.ok(calculate({ ...base, countB: -1 }).error);
  assert.ok(calculate({ ...base, priceA: -5 }).error);
  assert.ok(calculate({ ...base, priceB: NaN }).error);
  assert.ok(calculate({ ...base, unit: 'x' }).error);
});

test('浮動小数点：0.1+0.2 のような端数でも同単価を同じと判定する', () => {
  const r = calculate({ unit: 'g', priceA: 30, amountA: 100, countA: 3, priceB: 10, amountB: 100, countB: 1 });
  assert.equal(val(r, 0), '同じ単価');
});

test('極端な値は具体的なエラーになり、非有限値を返さない', () => {
  assert.ok(calculate({ ...base, priceA: 1e308 }).error);
  assert.ok(calculate({ ...base, amountA: 1e-320 }).error);
  assert.ok(calculate({ ...base, countA: 1e9 }).error);
  assert.ok(calculate({ ...base, unit: 'toString' }).error);
});

test('表示上同じ単価（66.00円どうし）は「ほぼ同じ単価」', () => {
  const r = calculate({ ...base, priceB: 198.01, amountB: 300 });
  assert.equal(val(r, 0), 'ほぼ同じ単価');
});
