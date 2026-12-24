import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';
import { renderResults } from '../../../static/render.js';

test('比例式：3:5=12:x → x=20', () => {
  assert.equal(calculate({ mode: 'solve', a: 3, b: 5, c: 12 }).items[0].value, 20);
});

test('比例式：2:3=5:x → x=7.5、A=0 はエラー', () => {
  assert.equal(calculate({ mode: 'solve', a: 2, b: 3, c: 5 }).items[0].value, 7.5);
  assert.ok(calculate({ mode: 'solve', a: 0, b: 3, c: 5 }).error);
});

test('比を簡単にする：12:18 → 2：3、0.5:1.25 → 2：5、0:4 → 0：1', () => {
  assert.equal(calculate({ mode: 'simplify', a: 12, b: 18 }).items[0].value, '2：3');
  assert.equal(calculate({ mode: 'simplify', a: 0.5, b: 1.25 }).items[0].value, '2：5');
  assert.equal(calculate({ mode: 'simplify', a: 0, b: 4 }).items[0].value, '0：1');
});

test('按分：10000 を 3:2 で分けると 6000 と 4000、3つ目つきは 1:2:2 で 2000/4000/4000', () => {
  const r = calculate({ mode: 'split', a: 3, b: 2, c3: 0, total: 10000 });
  assert.equal(r.items[0].value, 6000);
  assert.equal(r.items[1].value, 4000);
  const r3 = calculate({ mode: 'split', a: 1, b: 2, c3: 2, total: 10000 });
  assert.deepEqual(r3.items.slice(0, 3).map((i) => i.value), [2000, 4000, 4000]);
});

test('按分：割り切れない 100 を 1:2 で分けると 33.33 と 66.67', () => {
  const r = calculate({ mode: 'split', a: 1, b: 2, c3: 0, total: 100 });
  assert.equal(r.items[0].value, 33.33);
  assert.equal(r.items[1].value, 66.67);
});

test('異常値：空欄・負数・合計0', () => {
  assert.ok(calculate({ mode: 'solve', a: NaN, b: 1, c: 1 }).error);
  assert.ok(calculate({ mode: 'simplify', a: -1, b: 2 }).error);
  assert.ok(calculate({ mode: 'simplify', a: 0, b: 0 }).error);
  assert.ok(calculate({ mode: 'split', a: 0, b: 0, c3: 0, total: 100 }).error);
  assert.ok(calculate({ mode: 'split', a: 1, b: 1, c3: 0, total: -5 }).error);
});

test('比の値は A ÷ B：3:5 で 0.6', () => {
  const r = calculate({ mode: 'solve', a: 3, b: 5, c: 12 });
  assert.equal(r.items[1].value, 0.6);
  assert.equal(calculate({ mode: 'solve', a: 3, b: 0, c: 12 }).items.length, 1);
});

test('極端な値：NaN・誤答・0表示にならない', () => {
  assert.ok(calculate({ mode: 'simplify', a: 1e-10, b: 2e-10 }).error);
  assert.ok(calculate({ mode: 'simplify', a: 1e-10, b: 1 }).error);
  assert.ok(calculate({ mode: 'simplify', a: 1e22, b: 4 }).error);
  const r = calculate({ mode: 'solve', a: 50000, b: 1, c: 1 }).items[0];
  assert.equal(r.value, 0.00002);
  assert.ok(r.digits >= 5);
  assert.equal(calculate({ mode: 'solve', a: 4, b: 7, c: 10 }).items[0].digits, 1);
  assert.ok(calculate({ mode: 'solve', a: 1e-300, b: 1e300, c: 1e300 }).error);
});

const simplify = (a, b) => calculate({ mode: 'simplify', a, b });

test('簡単な比：桁の多い小数を丸めて誤答しない（再発防止）', () => {
  const cases = [
    [10000000.01, 1, '1000000001：100'],
    [100000000.1, 3, '1000000001：30'],
    [2000000000.5, 1, '4000000001：2'],
    [5000000000.5, 0.5, '10000000001：1'],
    [0.1, 0.3, '1：3'],
    [1.1, 2.2, '1：2'],
    [0.000003, 0.000009, '1：3'],
  ];
  for (const [a, b, expected] of cases) assert.equal(simplify(a, b).items[0].value, expected);
  // 123456789123456：1000000 は 2^6 = 64 で割り切れる
  assert.equal(simplify(123456789.123456, 1).items[0].value, '1929012330054：15625');
});

test('簡単な比：桁あふれと小数第7位はエラー', () => {
  assert.match(simplify(9007199254.740991, 1).error, /桁数が大きすぎます/);
  assert.match(simplify(1e12, 0.000001).error, /桁数が大きすぎます/);
  assert.match(simplify(0.0000001, 1).error, /小数は第6位まで/);
});

test('按分：巨大な数で Infinity・NaN にならない（再発防止）', () => {
  const split = (a, b, total, c3 = 0) => calculate({ mode: 'split', a, b, c3, total });
  assert.match(split(1, 1, 1e307).error, /数値が大きすぎます/);
  assert.match(split(1e308, 1e308, 100).error, /数値が大きすぎます/);
  assert.match(split(1, 1, 100, 1e308).error, /数値が大きすぎます/);
  assert.match(split(1, 1, Infinity).error, /数値が大きすぎます/);
  assert.equal(split(1, 1, 1e12).items[0].value, 5e11);
  assert.equal(split(1, 2, 1e12).items[0].value, 333333333333.33);
});

test('按分：四捨五入の境目と小さい比の合計', () => {
  const r = calculate({ mode: 'split', a: 1, b: 1, c3: NaN, total: 2.01 });
  assert.equal(r.items[0].value, 1.01); // 1.005 → 1.01（2進小数の誤差で 1.00 にならない）
  const small = calculate({ mode: 'split', a: 0.001, b: 0.002, c3: 0, total: 30 });
  assert.deepEqual([small.items[2].value, small.items[2].digits], [0.003, 3]);
});

test('比例式：0 でない入力の答えが 0 や Infinity にならない（再発防止）', () => {
  const solve = (a, b, c) => calculate({ mode: 'solve', a, b, c });
  assert.ok(solve(1e300, 1e-300, 1e-300).error);
  assert.match(solve(1, 1e-300, 1).error, /数値が小さすぎます/);
  assert.match(solve(1e12, 1e-9, 1e-9).error, /表示できません/);
  assert.match(solve(1e-9, 1e12, 1e12).error, /表示できません/);
  assert.equal(solve(3, 5, 0).items[0].value, 0);
  // x は求められるが比の値だけ範囲外：x は出し、比の値は注記で省く
  const r = solve(1, 1e12, 1);
  assert.equal(r.items[0].value, 1e12);
  assert.equal(r.items.length, 1);
  assert.match(r.notes.at(-1), /比の値/);
});

test('比例式：負の数はエラー、桁の多い答えを丸めすぎない', () => {
  for (const [a, b, c] of [[-3, 5, 12], [3, -5, 12], [3, 5, -12]]) {
    assert.match(calculate({ mode: 'solve', a, b, c }).error, /負の数/);
  }
  const r = calculate({ mode: 'solve', a: 1, b: 1, c: 123456789.1234 }).items[0];
  assert.deepEqual([r.value, r.digits], [123456789.1234, 4]);
  assert.match(calculate({ mode: 'solve', a: 0.0000001, b: 1, c: 1 }).items[0].label, /^0\.0000001：1/);
});

test('どの組み合わせでも、画面に NaN・Infinity・「—」が出ない', () => {
  const vs = [NaN, -1, 0, 1e-300, 1e-9, 0.1, 1 / 3, 7, 123456789.123456, 1e12, 1e15, 1e308, Infinity];
  for (const mode of ['solve', 'simplify', 'split']) {
    for (const a of vs) for (const b of vs) for (const v of vs) {
      const html = renderResults(calculate({ mode, a, b, c: v, c3: 0, total: v }));
      assert.doesNotMatch(html, /NaN|Infinity|∞|—|undefined/, `${mode} ${a} ${b} ${v}`);
    }
  }
});
