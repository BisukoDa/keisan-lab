// 72の法則：お金が2倍になる年数（簡便式と正確な値の比較）
// 前提：年1回の複利で、利回りは毎年一定。税金・手数料・インフレは考えない。
// 正確な年数 = ln2 / ln(1 + r)。簡便式 = 72 ÷ 利回り(%)。必要利回り = 2^(1/年数) − 1。

export const inputs = [
  {
    id: 'mode', label: '調べたいこと', type: 'select', default: 'years',
    options: [
      { value: 'years', label: '利回りから、2倍になる年数を知りたい' },
      { value: 'rate', label: '年数から、必要な利回りを知りたい' },
    ],
  },
  { id: 'rate', label: '年利（複利）', type: 'number', unit: '%', default: 5, min: 0.01, max: 100, step: 0.1, help: '毎年同じ率で増えると仮定します。5%なら 5 と入れます。', showIf: { mode: 'years' } },
  { id: 'years', label: '2倍にしたい年数', type: 'number', unit: '年', default: 10, min: 0.1, max: 200, step: 1, help: '10年で2倍にしたいなら 10。', showIf: { mode: 'rate' } },
  { id: 'principal', label: '元本（金額の目安を出す場合）', type: 'number', unit: '円', default: 1000000, min: 1, max: 100000000000, step: 100000, help: '2倍になった金額の表示に使います。' },
];

const round2 = (x) => Math.round(x * 100) / 100;

export function exactYears(ratePercent) {
  return Math.log(2) / Math.log1p(ratePercent / 100);
}

export function requiredRate(years) {
  return (2 ** (1 / years) - 1) * 100;
}

export function calculate({ mode, rate, years, principal }) {
  if (!['years', 'rate'].includes(mode)) return { error: '調べたいことを選んでください。' };
  if (!Number.isFinite(principal) || principal < 1 || principal > 1e11) return { error: '元本は 1 円〜1,000 億円の範囲で入力してください。' };

  let r;
  let exact;
  if (mode === 'years') {
    if (!Number.isFinite(rate)) return { error: '年利を数値で入力してください。' };
    if (rate < 0.01 || rate > 100) return { error: '年利は 0.01〜100% の範囲で入力してください。' };
    r = rate;
    exact = exactYears(r);
  } else {
    if (!Number.isFinite(years)) return { error: '年数を数値で入力してください。' };
    if (years < 0.1 || years > 200) return { error: '年数は 0.1〜200 の範囲で入力してください。' };
    exact = years;
    r = requiredRate(years);
  }

  const rule72 = 72 / r;
  const diff = rule72 - exact;
  const items = mode === 'years'
    ? [
        { label: '2倍になるまでの年数（正確な値）', value: exact, digits: 2, unit: '年', primary: true },
        { label: '72の法則での年数（72 ÷ 利回り）', value: rule72, digits: 2, unit: '年' },
      ]
    : [
        { label: '必要な年利（正確な値）', value: r, digits: 3, unit: '%', primary: true },
        { label: '72の法則での利回り（72 ÷ 年数）', value: 72 / exact, digits: 3, unit: '%' },
      ];
  if (mode === 'years') items.push({ label: '72の法則とのずれ（72の法則 − 正確な値）', value: diff, digits: 2, unit: '年' });
  items.push({ label: '元本が2倍になった金額', value: principal * 2, unit: '円' });

  const rows = [];
  const checkRates = [1, 2, 3, 5, 7, 10];
  for (const x of checkRates) rows.push([`${x}%`, { value: round2(72 / x), digits: 2 }, { value: round2(exactYears(x)), digits: 2 }]);

  return {
    items,
    table: { caption: '利回り別の目安（年数）', collapsible: true, headers: ['年利', '72の法則（年）', '正確な値（年）'], rows },
    notes: [
      '年1回の複利で、利回りが毎年同じと仮定した計算です。実際の運用成績は毎年変わり、元本割れすることもあります。',
      '税金・手数料・インフレは考えていません。',
      '72の法則は暗算用の目安で、利回りが 8% 前後のとき最もよく合い、そこから離れるほどずれが大きくなります。',
    ],
  };
}
