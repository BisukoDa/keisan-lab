// 住宅ローン控除（住宅借入金等特別控除）の控除額シミュレーション（令和8〜12年入居）
// 控除額 = 年末ローン残高（借入限度額が上限）× 0.7%。端数は年ごとに円未満切り捨て。
// 国土交通省「住宅ローン減税」新築・既存住宅の各ページに基づく。

export const RATE = 0.007;
export const PREF_CAP = 97500; // 住民税から控除できる上限（円）

// 区分ごとの借入限度額（円）・控除期間（年）。childLimit は子育て世帯・若者夫婦世帯の上乗せ後。
export const types = {
  'new-long': { label: '新築・買取再販：長期優良住宅・低炭素住宅', limit: 45_000_000, childLimit: 50_000_000, years: 13 },
  'new-zeh': { label: '新築・買取再販：ZEH水準省エネ住宅', limit: 35_000_000, childLimit: 45_000_000, years: 13 },
  'new-kijun': { label: '新築：省エネ基準適合住宅（令和10年以降は経過措置）', limit: 20_000_000, childLimit: 30_000_000, years: 13 },
  'resale-kijun': { label: '買取再販：省エネ基準適合住宅', limit: 20_000_000, childLimit: 30_000_000, years: 13 },
  'new-other': { label: '新築：その他の住宅（2023年末までに建築確認）', limit: 20_000_000, childLimit: 20_000_000, years: 10 },
  'old-long': { label: '既存（中古）：長期優良・低炭素・ZEH水準', limit: 35_000_000, childLimit: 45_000_000, years: 13 },
  'old-kijun': { label: '既存（中古）：省エネ基準適合住宅', limit: 20_000_000, childLimit: 30_000_000, years: 13 },
  'old-other': { label: '既存（中古）・買取再販：その他の住宅', limit: 20_000_000, childLimit: 20_000_000, years: 10 },
};

export const inputs = [
  { id: 'type', label: '住宅の種類', type: 'select', default: 'new-zeh', options: Object.entries(types).map(([value, t]) => ({ value, label: t.label })), help: '買取再販は、不動産会社が中古住宅を買い取って一定のリフォームをしてから売る住宅です。省エネ性能は売主や建築会社の証明書で確認します。' },
  {
    id: 'child',
    label: '子育て世帯・若者夫婦世帯',
    type: 'select',
    default: 'no',
    options: [
      { value: 'no', label: '該当しない' },
      { value: 'yes', label: '該当する（19歳未満の子がいる、または夫婦のどちらかが40歳未満）' },
    ],
  },
  { id: 'amount', label: '借入金額', type: 'number', unit: '円', default: 40000000, min: 1, step: 100000 },
  { id: 'rate', label: '金利（年率）', type: 'number', unit: '%', default: 1, min: 0, max: 20, step: 0.01 },
  { id: 'years', label: '返済期間', type: 'number', unit: '年', default: 35, min: 10, max: 50, step: 1 },
  { id: 'year', label: '入居した年', type: 'number', unit: '年', default: 2026, min: 2026, max: 2030, step: 1, help: '西暦で入力します（令和8年＝2026年）。2028年（令和10年）以降は、新築の省エネ基準適合住宅の扱いが変わります。' },
  { id: 'month', label: '入居した月', type: 'number', unit: '月', default: 4, min: 1, max: 12, step: 1, help: '入居した年の年末時点で何回返済済みかの計算に使います。返済は入居の翌月から始まると仮定します。' },
  { id: 'tax', label: '所得税額（控除前）の年額', type: 'number', unit: '円', default: 202500, min: 0, step: 100, help: '住宅ローン控除を受ける前の1年分の所得税額を入れてください。源泉徴収票の金額は復興特別所得税を含み、2年目以降は控除後の額なので目安にとどまります。' },
  { id: 'taxable', label: '課税総所得金額等', type: 'number', unit: '円', default: 3000000, min: 0, step: 1000, help: '住民税から引く上限（この金額の5%、最高97,500円）の計算に使います。源泉徴収票・確定申告書の「課税される所得金額」が目安です。' },
];

const floorYen = (v) => Math.floor(v + 1e-6);

// 年末ローン残高（元利均等返済・円未満切り捨て）。paid 回返済した時点の残高を年ごとに返す。
export function balances({ amount, rate, years, month, count }) {
  const i = rate / 100 / 12;
  const n = years * 12;
  const exact = i === 0 ? amount / n : (amount * i * (1 + i) ** n) / ((1 + i) ** n - 1);
  const pay = floorYen(exact);
  const first = 12 - month; // 1年目の年末までの返済回数（入居の翌月から返済）
  const out = [];
  let bal = amount;
  let k = 0;
  for (let y = 1; y <= count; y++) {
    const target = Math.min(n, first + 12 * (y - 1));
    for (; k < target; k++) {
      const interest = floorYen(bal * i);
      const principal = k === n - 1 ? bal : Math.min(bal, pay - interest);
      bal -= principal;
    }
    out.push(bal);
  }
  return out;
}

export function calculate({ type, child, amount, rate, years, year, month, tax, taxable }) {
  if (![amount, rate, years, year, month, tax, taxable].every(Number.isFinite)) return { error: 'すべての項目に数値を入力してください。' };
  let t = types[type];
  if (!t) return { error: '住宅の種類を選んでください。' };
  if (child !== 'no' && child !== 'yes') return { error: '世帯の区分を選んでください。' };
  if (!Number.isInteger(amount) || amount < 1 || amount > 1e10) return { error: '借入金額は 1 円以上の整数（100 億円まで）で入力してください。' };
  if (rate < 0 || rate > 20) return { error: '金利は 0〜20% の範囲で入力してください。' };
  if (!Number.isInteger(years) || years < 10 || years > 50) return { error: '住宅ローン控除は返済期間が10年以上のローンが対象です。10〜50 の整数（年）で入力してください。' };
  if (!Number.isInteger(year) || year < 2026 || year > 2030) return { error: '入居した年は 2026〜2030（令和8〜12年）の整数で入力してください。' };
  if (!Number.isInteger(month) || month < 1 || month > 12) return { error: '入居した月は 1〜12 の整数で入力してください。' };
  if (tax < 0 || taxable < 0) return { error: '所得税額と課税総所得金額等は 0 円以上で入力してください。' };

  // 新築の省エネ基準適合住宅は令和10年（2028年）以降の入居では原則対象外。経過措置（令和9年末までに建築確認、または令和10年6月30日までに建築）に当たる場合は 2,000万円・10年。
  // 買取再販の省エネ基準適合住宅（resale-kijun）はこの制限の対象外で、入居年にかかわらず 2,000万円（子育て世帯等 3,000万円）・13年。
  const transition = type === 'new-kijun' && year >= 2028;
  if (transition) t = { ...t, limit: 20_000_000, childLimit: 20_000_000, years: 10 };
  const limit = child === 'yes' ? t.childLimit : t.limit;
  const bals = balances({ amount, rate, years, month, count: t.years });
  const prefCap = Math.min(PREF_CAP, floorYen(Math.floor(taxable / 1000) * 1000 * 0.05)); // 5%（1,000円未満切り捨て後）
  let totalFull = 0;
  let totalReal = 0;
  const rows = bals.map((b, idx) => {
    const base = Math.min(b, limit);
    const full = floorYen(base * RATE); // 税額が十分あるときの控除額
    const fromTax = Math.min(full, tax);
    const fromPref = Math.min(full - fromTax, prefCap);
    const real = fromTax + fromPref;
    totalFull += full;
    totalReal += real;
    return [`${idx + 1}年目`, b, base, full, fromTax, fromPref, real];
  });

  return {
    items: [
      { label: '控除額の合計（入力した税額で受けられる額）', value: totalReal, unit: '円', primary: true },
      { label: '控除額の合計（税額が十分あるとした場合）', value: totalFull, unit: '円' },
      { label: '控除期間', value: t.years, unit: '年' },
      { label: '借入限度額', value: limit, unit: '円' },
      { label: '1年目の控除額（入力した税額）', value: rows[0][6], unit: '円' },
      { label: '住民税から引ける上限額（年）', value: prefCap, unit: '円' },
    ],
    table: {
      caption: '年ごとの控除額の目安（円）',
      collapsible: false,
      headers: ['年', '年末残高', '控除の対象額', '控除額（税額が十分なとき）', '所得税から', '住民税から', '控除額（入力した税額のとき）'],
      rows,
    },
    notes: [
      ...(transition ? ['新築の省エネ基準適合住宅は、令和10年（2028年）以降の入居では原則として対象外です。令和9年（2027年）末までに建築確認を受けた住宅、または令和10年（2028年）6月30日までに建築された住宅（経過措置）に限り、借入限度額2,000万円・控除期間10年として計算しています（子育て世帯等の上乗せは入れていません）。'] : []),
      '令和8〜12年に入居した場合の制度（控除率0.7%）で計算しています。年末残高は元利均等返済・円未満切り捨ての目安で、ボーナス返済や繰り上げ返済は含みません。',
      '控除額は年ごとに円未満を切り捨てています。住民税の上限は、課税総所得金額等（1,000円未満切り捨て）の5%と97,500円のうち小さい額です。',
      '住民税の実際の控除額は、その年の住民税の所得割額にも左右されます。この計算では考慮していません。',
      '控除を受けるには、合計所得金額（原則2,000万円以下）、床面積（原則50㎡以上。合計所得金額1,000万円以下なら40㎡以上も可、ただし子育て世帯等の上乗せとは選べません）、返済期間（償還期間）が10年以上であること、住宅の引渡し（または工事の完了）から6か月以内に入居し、その年の年末まで住み続けていることなどの要件があります。令和10年以降の入居では、土砂災害特別警戒区域などの災害レッドゾーンに建てた新築住宅（建替えを除く）は対象外です。2年目以降の所得税額は毎年変わるため、毎年同じ額として計算しています。',
    ],
  };
}
