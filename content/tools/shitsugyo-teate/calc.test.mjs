import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, dailyBenefit, benefitDays, inputs } from './calc.js';

const run = (o) => calculate({ age: 35, monthly: 300000, reason: 'self', years: 5, extra: 0, ...o });
const val = (r, label) => r.items.find((i) => i.label.startsWith(label)).value;

test('公的資料の例：29歳・賃金日額17,000円 → 上限14,900円が適用され基本手当日額7,450円', () => {
  assert.deepEqual(dailyBenefit(17000, 'u29'), { wage: 14900, daily: 7450 });
});

test('公表の境界値：賃金日額の下限・5,480円・13,490円（30〜44歳）', () => {
  assert.equal(dailyBenefit(3203, 'u44').daily, 2562);
  assert.equal(dailyBenefit(1000, 'u44').daily, 2562);
  assert.equal(dailyBenefit(5480, 'u44').daily, 4384);
  assert.equal(dailyBenefit(13490, 'u44').daily, 6745);
  assert.equal(dailyBenefit(16540, 'u44').daily, 8270);
  assert.equal(dailyBenefit(99999, 'u44').daily, 8270);
});

test('公表の境界値：45〜59歳の上限と60〜64歳の算式', () => {
  assert.equal(dailyBenefit(18220, 'u59').daily, 9110);
  assert.equal(dailyBenefit(12120, 'u64').daily, 5454);
  assert.equal(dailyBenefit(17400, 'u64').daily, 7830);
  assert.equal(dailyBenefit(50000, 'u64').daily, 7830);
});

test('月収30万円・35歳・自己都合・5年 → 賃金日額10,000円、日額6,307円、90日で567,630円', () => {
  const r = run({});
  assert.equal(val(r, '賃金日額'), 10000);
  assert.equal(val(r, '基本手当日額'), 6307);
  assert.equal(val(r, '所定給付日数'), 90);
  assert.equal(val(r, '受給総額'), 567630);
});

test('所定給付日数：自己都合は期間のみ、会社都合は年齢と期間（公表の表）', () => {
  assert.equal(benefitDays('self', '35-44', 11), 0);
  assert.equal(benefitDays('self', '35-44', 12), 90);
  assert.equal(benefitDays('self', '35-44', 119), 90);
  assert.equal(benefitDays('self', '35-44', 120), 120);
  assert.equal(benefitDays('self', '35-44', 240), 150);
  assert.equal(benefitDays('company', '45-59', 240), 330);
  assert.equal(benefitDays('company', '30-34', 60), 180);
  assert.equal(benefitDays('company', '35-44', 8), 90);
});

test('会社都合は6か月以上で受給可、自己都合は12か月未満でエラー', () => {
  assert.equal(val(run({ reason: 'company', years: 0, extra: 6 }), '所定給付日数'), 90);
  assert.ok(run({ years: 0, extra: 11 }).error);
  assert.ok(run({ reason: 'company', years: 0, extra: 5 }).error);
});

test('異常値：空欄・0・負数・65歳以上はエラーで、NaN を出さない', () => {
  assert.ok(run({ monthly: NaN }).error);
  assert.ok(run({ monthly: 0 }).error);
  assert.ok(run({ monthly: -5 }).error);
  assert.ok(run({ age: 65 }).error);
  assert.ok(run({ age: NaN }).error);
  assert.ok(run({ years: -1 }).error);
  assert.ok(run({ extra: 12 }).error);
  assert.ok(run({ reason: 'x' }).error);
});

test('月収が高い場合は上限、低い場合は下限が適用される', () => {
  assert.equal(val(run({ monthly: 1000000 }), '基本手当日額'), 8270);
  assert.equal(val(run({ monthly: 50000 }), '基本手当日額'), 2562);
});

test('雇止め（特定理由離職者の範囲1）は会社都合の区分で案内し、日数は特定受給資格者と同じ（ハローワーク補足1：2027年3月31日離職まで）', () => {
  const reason = inputs.find((i) => i.id === 'reason');
  const company = reason.options.find((o) => o.value === 'company').label;
  const self = reason.options.find((o) => o.value === 'self').label;
  assert.match(company, /雇止め/);
  assert.match(self, /更新を希望しなかった/);
  assert.match(reason.help, /2027年3月31日/);
  // 35歳・加入5年の雇止め → 特定受給資格者と同じ180日、加入8か月でも90日
  assert.equal(val(run({ reason: 'company' }), '所定給付日数'), 180);
  assert.equal(val(run({ reason: 'company', years: 0, extra: 8 }), '所定給付日数'), 90);
});

test('年齢と加入期間のあり得ない組み合わせ（年齢−加入年数<15）はエラー、年齢エラーは範囲を示す', () => {
  assert.ok(run({ age: 18, years: 4 }).error);
  assert.ok(!run({ age: 18, years: 3 }).error);
  assert.ok(run({ age: 30, years: 20 }).error);
  assert.match(run({ age: 14 }).error, /15〜64歳/);
  assert.match(run({ age: 35.5 }).error, /15〜64歳/);
});

test('賃金日額は月収からの値と、上限・下限適用後の値を両方表示する', () => {
  const hi = run({ monthly: 1000000 });
  assert.equal(val(hi, '賃金日額（月収から計算）'), 33333);
  assert.equal(val(hi, '計算に使う賃金日額'), 16540);
  const lo = run({ monthly: 50000 });
  assert.equal(val(lo, '計算に使う賃金日額'), 3203);
  assert.equal(val(run({}), '計算に使う賃金日額'), 10000);
});
