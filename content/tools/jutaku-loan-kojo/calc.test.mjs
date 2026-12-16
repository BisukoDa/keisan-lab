import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, balances, types } from './calc.js';

const base = { type: 'new-zeh', child: 'no', amount: 40_000_000, rate: 1, years: 35, year: 2026, month: 4, tax: 5_000_000, taxable: 4_000_000 };

// 定義式（残高 = P(1+i)^k − 返済額×((1+i)^k−1)/i）による独立した検算。月ごとの円未満切り捨てがあるので数十円の差は許容する。
test('年末残高が定義式による残高とほぼ一致する', () => {
  const P = 40_000_000;
  const i = 0.01 / 12;
  const n = 420;
  const pm = (P * i * (1 + i) ** n) / ((1 + i) ** n - 1);
  const B = (k) => P * (1 + i) ** k - (pm * ((1 + i) ** k - 1)) / i;
  const b = balances({ amount: P, rate: 1, years: 35, year: 2026, month: 4, count: 13 });
  assert.ok(Math.abs(b[0] - B(8)) < 100);
  assert.ok(Math.abs(b[12] - B(8 + 144)) < 100);
});

test('残高が借入限度額を超える年は、限度額×0.7%（ZEH水準 3,500万円 → 245,000円）になる', () => {
  const r = calculate(base);
  assert.equal(r.table.rows[0][3], 245_000);
  assert.equal(r.table.rows[0][2], 35_000_000);
  assert.equal(r.items[2].value, 13);
});

test('子育て世帯等は上乗せ後の限度額（ZEH水準 4,500万円 → 315,000円）が使われる', () => {
  const r = calculate({ ...base, child: 'yes', amount: 50_000_000 });
  assert.equal(r.table.rows[0][2], 45_000_000);
  assert.equal(r.table.rows[0][3], 315_000);
});

test('残高が限度額より小さい年は、残高×0.7% を円未満切り捨て', () => {
  const r = calculate({ ...base, amount: 10_000_000, years: 20 });
  const [, bal, target, full] = r.table.rows[0];
  assert.equal(target, bal);
  assert.equal(full, Math.floor(bal * 0.007));
});

test('所得税が足りない分は住民税から引かれ、上限は課税総所得金額等の5%と97,500円の小さい方', () => {
  const r = calculate({ ...base, tax: 150_000, taxable: 4_000_000 });
  assert.deepEqual(r.table.rows[0].slice(3), [245_000, 150_000, 95_000, 245_000]);
  const r2 = calculate({ ...base, tax: 0, taxable: 1_000_000 });
  assert.equal(r2.items[5].value, 50_000);
  assert.equal(r2.table.rows[0][6], 50_000);
  const r3 = calculate({ ...base, tax: 0, taxable: 9_999_999 });
  assert.equal(r3.items[5].value, 97_500);
});

test('その他の住宅は控除期間10年・限度額2,000万円', () => {
  const r = calculate({ ...base, type: 'new-other', child: 'yes' });
  assert.equal(r.table.rows.length, 10);
  assert.equal(r.items[3].value, 20_000_000);
});

test('返済期間が控除期間より短い（10〜12年）と、完済後の年は残高0・控除0', () => {
  const r = calculate({ ...base, amount: 5_000_000, years: 10, month: 12 });
  assert.equal(r.table.rows.length, 13);
  assert.equal(r.table.rows[10][1], 0); // 12月入居・翌月から120回 → 11年目の年末で完済
  assert.equal(r.table.rows[12][6], 0);
  const r12 = calculate({ ...base, amount: 5_000_000, years: 12, month: 1 });
  assert.equal(r12.table.rows[12][1], 0);
  assert.ok(r12.table.rows[11][1] > 0);
});

test('返済期間（償還期間）が10年未満なら対象外としてエラー、10年ちょうどは計算する', () => {
  for (const y of [1, 5, 9]) {
    const r = calculate({ ...base, years: y });
    assert.ok(r.error && r.error.includes('10年以上'));
  }
  assert.ok(!calculate({ ...base, years: 10 }).error);
});

test('買取再販の省エネ基準適合住宅は令和10年以降も 2,000万円（子育て世帯等 3,000万円）・13年', () => {
  for (const year of [2026, 2028, 2030]) {
    const r = calculate({ ...base, type: 'resale-kijun', child: 'yes', amount: 40_000_000, year });
    assert.equal(r.items[3].value, 30_000_000);
    assert.equal(r.table.rows.length, 13);
    assert.equal(r.table.rows[0][3], 210_000);
    assert.ok(!r.notes[0].includes('経過措置'));
  }
  const r = calculate({ ...base, type: 'resale-kijun', child: 'no', year: 2029 });
  assert.equal(r.items[3].value, 20_000_000);
  assert.equal(r.items[2].value, 13);
});

test('所得税が少ないと住民税の上限に当たる（課税総所得150万円・所得税75,000円 → 住民税75,000円まで）', () => {
  const r = calculate({ ...base, tax: 75_000, taxable: 1_500_000 });
  assert.equal(r.items[5].value, 75_000);
  assert.deepEqual(r.table.rows[0].slice(3), [245_000, 75_000, 75_000, 150_000]);
});

test('金利0%でも計算できる', () => {
  const b = balances({ amount: 12_000_000, rate: 0, years: 10, month: 12, count: 3 });
  assert.deepEqual(b, [12_000_000, 10_800_000, 9_600_000]);
});

test('新築の省エネ基準適合住宅は令和10年（2028年）以降は経過措置（2,000万円・10年・上乗せなし）', () => {
  const k = { ...base, type: 'new-kijun', child: 'yes', amount: 30_000_000 };
  const a = calculate({ ...k, year: 2027 });
  assert.equal(a.items[3].value, 30_000_000);
  assert.equal(a.table.rows.length, 13);
  const b = calculate({ ...k, year: 2028 });
  assert.equal(b.items[3].value, 20_000_000);
  assert.equal(b.table.rows.length, 10);
  assert.equal(b.table.rows[0][3], 140_000);
  assert.ok(b.notes[0].includes('令和10年（2028年）6月30日'));
  // 他の区分は入居年で変わらない
  assert.equal(calculate({ ...base, year: 2030 }).table.rows.length, 13);
});

test('入居年が範囲外ならエラー', () => {
  assert.ok(calculate({ ...base, year: 2025 }).error);
  assert.ok(calculate({ ...base, year: 2031 }).error);
});

test('異常値はエラーを返す（NaN・負数・0・不正な月・不明な種類）', () => {
  assert.ok(calculate({ ...base, amount: NaN }).error);
  assert.ok(calculate({ ...base, amount: 0 }).error);
  assert.ok(calculate({ ...base, tax: -1 }).error);
  assert.ok(calculate({ ...base, month: 13 }).error);
  assert.ok(calculate({ ...base, years: 0 }).error);
  assert.ok(calculate({ ...base, type: 'x' }).error);
  assert.equal(Object.keys(types).length, 8);
});
