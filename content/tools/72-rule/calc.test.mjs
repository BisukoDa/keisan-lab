import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, exactYears, requiredRate } from './calc.js';
import { renderResults } from '../../../static/render.js';

const base = { mode: 'years', rate: 5, years: NaN, principal: 1000000 };

test('年5%：正確な値は ln2/ln1.05 ≒ 14.21 年、72の法則は 14.4 年（知るぽると掲載の「14年」と一致）', () => {
  const r = calculate(base);
  assert.ok(Math.abs(r.items[0].value - 14.2067) < 0.001);
  assert.equal(r.items[1].value, 14.4);
  assert.equal(Math.round(r.items[1].value), 14);
});

test('知るぽると掲載の表：72÷利回りを四捨五入すると 1%→72、2%→36、3%→24、7%→10、10%→7 年', () => {
  for (const [rate, y] of [[1, 72], [2, 36], [3, 24], [7, 10], [10, 7]]) {
    assert.equal(Math.round(calculate({ ...base, rate }).items[1].value), y);
  }
});

test('定義式の検算：正確な年数だけ複利で増やすとちょうど2倍になる', () => {
  for (const rate of [0.5, 3, 12, 40]) {
    assert.ok(Math.abs((1 + rate / 100) ** exactYears(rate) - 2) < 1e-9);
  }
});

test('逆算：10年で2倍にするには年およそ 7.177% が必要で、その利回りで10年増やすと2倍になる', () => {
  const r = calculate({ mode: 'rate', rate: NaN, years: 10, principal: 1000000 });
  assert.ok(Math.abs(r.items[0].value - 7.1773) < 0.001);
  assert.ok(Math.abs((1 + requiredRate(10) / 100) ** 10 - 2) < 1e-12);
});

test('利回りが低いと72の法則は正確な値より長め（1%で約 2.3 年のずれ）、高いと短め（50%）', () => {
  assert.ok(calculate({ ...base, rate: 1 }).items[2].value > 2);
  assert.ok(calculate({ ...base, rate: 50 }).items[2].value < 0);
});

test('元本の2倍の金額が出る', () => {
  assert.equal(calculate({ ...base, principal: 3000000 }).items.at(-1).value, 6000000);
});

test('異常値：0・負数・NaN・範囲外はエラー（例外を投げない）', () => {
  for (const rate of [0, -1, NaN, 101]) assert.ok(calculate({ ...base, rate }).error);
  for (const years of [0, -5, NaN, 201]) assert.ok(calculate({ mode: 'rate', rate: NaN, years, principal: 1 }).error);
  assert.ok(calculate({ ...base, principal: NaN }).error);
  assert.ok(calculate({ ...base, principal: 0 }).error);
  assert.ok(calculate({ ...base, mode: 'x' }).error);
});

test('年利の下限：0.01% 未満（0.001・1e-17）はエラー、0.01% は有限の年数（約 6,931.8 年）', () => {
  assert.ok(calculate({ ...base, rate: 0.001 }).error);
  assert.ok(calculate({ ...base, rate: 1e-17 }).error);
  const r = calculate({ ...base, rate: 0.01 });
  assert.ok(Number.isFinite(r.items[0].value));
  assert.ok(Math.abs(r.items[0].value - 6931.82) < 0.01);
});

test('目安の表：正確な値を小数2桁で保持し、画面にも2桁で表示する（整数に丸めない）', () => {
  const r = calculate(base);
  const exact = Object.fromEntries(r.table.rows.map(([rate, , cell]) => [rate, cell]));
  assert.deepEqual(exact['1%'], { value: 69.66, digits: 2 });
  assert.deepEqual(exact['10%'], { value: 7.27, digits: 2 });

  const html = renderResults(r);
  const expected = [
    ['1%', '72.00', '69.66'], ['2%', '36.00', '35.00'], ['3%', '24.00', '23.45'],
    ['5%', '14.40', '14.21'], ['7%', '10.29', '10.24'], ['10%', '7.20', '7.27'],
  ];
  for (const row of expected) {
    assert.ok(html.includes(`<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`), row.join(' / '));
  }
});
