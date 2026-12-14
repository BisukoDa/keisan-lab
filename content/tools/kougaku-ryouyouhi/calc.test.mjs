import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, monthlyLimit, inputs } from './calc.js';

const run = (o) => calculate({ age: 'u70', tierU: 'c', tierO: 'd', scope: 'all', cost: 1000000, ratio: '3', months: 1, ...o });
const val = (r, label) => r.items.find((i) => i.label.startsWith(label)).value;

test('厚労省の表の式による検算：年収約370万〜770万円・医療費100万円 → 85,800＋(1,000,000−286,000)×1% = 92,940円', () => {
  const r = run({});
  assert.equal(val(r, '1か月の自己負担額'), 92940);
  assert.equal(val(r, '高額療養費として戻る額'), 300000 - 92940);
});

test('限度額の式：各区分の基準額ちょうどでは定額のみ、基準額を超えると1%を加える', () => {
  assert.equal(monthlyLimit({ base: 85800, thr: 286000 }, 286000), 85800);
  assert.equal(monthlyLimit({ base: 85800, thr: 286000 }, 100000), 85800);
  assert.equal(monthlyLimit({ base: 270300, thr: 901000 }, 1901000), 280300);
  assert.equal(monthlyLimit({ base: 179100, thr: 597000 }, 1597000), 189100);
});

test('医療費が小さく窓口負担が限度額に届かないときは、窓口負担がそのまま自己負担（戻りなし）', () => {
  const r = run({ cost: 200000 });
  assert.equal(val(r, '1か月の自己負担額'), 60000);
  assert.equal(val(r, '高額療養費として戻る額'), 0);
});

test('多数回該当：毎月100万円を6か月 → 92,940×3 + 44,400×3 = 412,020円', () => {
  assert.equal(val(run({ months: 6 }), '6か月の自己負担の合計'), 92940 * 3 + 44400 * 3);
});

test('年間上限：毎月100万円を12か月でも合計は53万円で止まる', () => {
  assert.equal(val(run({ months: 12 }), '12か月の自己負担の合計'), 530000);
});

test('年収約1,160万円〜：医療費300万円 → 270,300＋(3,000,000−901,000)×1% = 291,290円、年間上限168万円', () => {
  const r = run({ tierU: 'a', cost: 3000000, months: 12 });
  assert.equal(val(r, '1か月の自己負担額'), 291290);
  assert.equal(val(r, '12か月の自己負担の合計'), 1680000);
});

test('70歳以上・一般・外来特例：月22,000円、年間上限216,000円（12か月）', () => {
  const r = run({ age: 'o70', scope: 'out', cost: 200000, ratio: '2', months: 12 });
  assert.equal(val(r, '1か月の自己負担額'), 22000);
  assert.equal(val(r, '12か月の自己負担の合計'), 216000);
});

test('70歳以上・現役並みに外来特例はない（すべての限度額で計算）', () => {
  const r = run({ age: 'o70', tierO: 'c', scope: 'out' });
  assert.equal(val(r, '1か月の自己負担額'), 92940);
});

test('低所得者Ⅰ：月15,700円、多数回該当なし、年間上限18万円', () => {
  const r = run({ age: 'o70', tierO: 'g', cost: 300000, ratio: '1', months: 12 });
  assert.equal(val(r, '1か月の自己負担額'), 15700);
  assert.equal(val(r, '12か月の自己負担の合計'), 180000);
  assert.equal(r.items.some((i) => i.label.startsWith('多数回')), false);
});

test('異常値：空欄・0・負数・月数の範囲外はエラーを返し、例外を投げない', () => {
  for (const o of [{ cost: NaN }, { cost: 0 }, { cost: -1 }, { months: 0 }, { months: 13 }, { months: NaN }, { ratio: '4' }, { tierU: 'z' }, { cost: 2e8 }]) {
    const r = run(o);
    assert.ok(r.error, JSON.stringify(o));
  }
});

test('入力定義：select の既定値が選択肢に含まれる', () => {
  for (const i of inputs.filter((x) => x.type === 'select')) {
    assert.ok(i.options.some((op) => op.value === i.default), i.id);
  }
});

test('低所得者Ⅰ・外来：月8,000円、合計96,000円、年間上限額は全体の180,000円を表示', () => {
  const r = run({ age: 'o70', tierO: 'g', scope: 'out', cost: 300000, ratio: '1', months: 12 });
  assert.equal(val(r, '1か月の自己負担額'), 8000);
  assert.equal(val(r, '12か月の自己負担の合計'), 96000);
  assert.equal(val(r, '年間上限額'), 180000);
});
