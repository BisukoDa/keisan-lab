// 高額療養費の自己負担限度額の目安（令和8年8月〜令和9年7月診療分の額）
// 厚生労働省「高額療養費制度の見直しについて（令和8年8月診療分から）」の
// 「患者負担割合及び高額療養費自己負担限度額（令和8年8月～令和9年7月）」の表による。
// 月の限度額 = 定額 + (医療費 - 基準額) × 1%（医療費は10割の総額。1円未満は切り捨て）。
// 実際の自己負担額 = 窓口負担割合で計算した額と限度額の低いほう。
// 多数回該当 = 直近12か月で限度額に達した月が3回以上あるとき、4回目以降は多数回の額。
// 年間上限 = 8月〜翌年7月の自己負担の合計の上限。

// base: 定額 / thr: 1%の基準額（null は定額のみ）/ multi: 多数回該当の額（null は無し）/ annual: 年間上限
// out: 70歳以上の外来特例（外来のみ・個人ごとの月額）/ outAnnual: 外来の年間上限
const TIERS = {
  u70: {
    a: { name: '年収約1,160万円〜（標準報酬月額83万円以上）', base: 270300, thr: 901000, multi: 140100, annual: 1680000 },
    b: { name: '年収約770万〜約1,160万円（標準報酬月額53〜79万円）', base: 179100, thr: 597000, multi: 93000, annual: 1110000 },
    c: { name: '年収約370万〜約770万円（標準報酬月額28〜50万円）', base: 85800, thr: 286000, multi: 44400, annual: 530000 },
    d: { name: '年収約370万円まで（標準報酬月額26万円以下）', base: 61500, thr: null, multi: 44400, annual: 530000 },
    e: { name: '住民税非課税', base: 36900, thr: null, multi: 24600, annual: 290000 },
  },
  o70: {
    a: { name: '現役並みⅢ（年収約1,160万円〜）', base: 270300, thr: 901000, multi: 140100, annual: 1680000 },
    b: { name: '現役並みⅡ（年収約770万〜約1,160万円）', base: 179100, thr: 597000, multi: 93000, annual: 1110000 },
    c: { name: '現役並みⅠ（年収約370万〜約770万円）', base: 85800, thr: 286000, multi: 44400, annual: 530000 },
    d: { name: '一般（年収約370万円まで）', base: 61500, thr: null, multi: 44400, annual: 530000, out: 22000, outAnnual: 216000 },
    f: { name: '住民税非課税（低所得者Ⅱ）', base: 25700, thr: null, multi: 24600, annual: 290000, out: 11000, outAnnual: 96000 },
    g: { name: '住民税非課税で所得が一定以下（低所得者Ⅰ）', base: 15700, thr: null, multi: null, annual: 180000, out: 8000, outAnnual: null },
  },
};

export function monthlyLimit(tier, cost) {
  if (tier.thr === null) return tier.base;
  return tier.base + Math.floor(Math.max(0, cost - tier.thr) / 100);
}

export const inputs = [
  {
    id: 'age', label: '年齢の区分', type: 'select', default: 'u70',
    options: [
      { value: 'u70', label: '70歳未満' },
      { value: 'o70', label: '70歳以上' },
    ],
  },
  {
    id: 'tierU', label: '所得の区分（70歳未満）', type: 'select', default: 'c', showIf: { age: 'u70' },
    options: Object.entries(TIERS.u70).map(([value, t]) => ({ value, label: t.name })),
    help: '会社の健康保険の方は標準報酬月額、国民健康保険の方は所得で決まります。年収は目安です。保険証や保険者の案内で確認してください。',
  },
  {
    id: 'tierO', label: '所得の区分（70歳以上）', type: 'select', default: 'd', showIf: { age: 'o70' },
    options: Object.entries(TIERS.o70).map(([value, t]) => ({ value, label: t.name })),
    help: '70歳以上は、課税所得などで区分が決まります。高齢受給者証や後期高齢者医療の保険証、保険者の案内で確認してください。',
  },
  {
    id: 'scope', label: '医療の範囲（70歳以上のみ）', type: 'select', default: 'all', showIf: { age: 'o70' },
    options: [
      { value: 'all', label: '入院・外来すべて（個人の合計）' },
      { value: 'out', label: '外来だけ（外来特例を使う）' },
    ],
    help: '70歳以上の一般・住民税非課税の方は、外来だけなら月の上限がさらに低くなる「外来特例」があります。現役並みの方には外来特例はありません。',
  },
  { id: 'cost', label: '1か月の医療費の総額（10割）', type: 'number', unit: '円', default: 1000000, min: 1, step: 10000, help: '窓口で払う額ではなく、保険がきく診療の総額（領収書の「点数」×10円）です。差額ベッド代・食事代・保険のきかない費用は含めません。' },
  {
    id: 'ratio', label: '窓口で払う割合', type: 'select', default: '3',
    options: [
      { value: '3', label: '3割' },
      { value: '2', label: '2割' },
      { value: '1', label: '1割' },
    ],
    help: '70歳未満は3割（義務教育就学前は2割）。70歳以上の一般・住民税非課税の方は、1割か2割を選んでください（現役並みは3割）。',
  },
  { id: 'months', label: '同じ額の医療費がかかる月数', type: 'number', unit: 'か月', default: 6, min: 1, max: 12, step: 1, help: '毎月同じ医療費がかかるとして、8月〜翌年7月の1年のうち何か月分を計算するかを入れます。' },
];

const yen = (n) => n.toLocaleString('ja-JP');

export function calculate({ age, tierU, tierO, scope, cost, ratio, months }) {
  if (!['u70', 'o70'].includes(age)) return { error: '年齢の区分を選んでください。' };
  if (!Number.isFinite(cost) || cost <= 0) return { error: '医療費の総額は 0 より大きい金額で入力してください。' };
  if (cost > 1e8) return { error: '医療費の総額は1億円以下で入力してください。' };
  if (!['1', '2', '3'].includes(String(ratio))) return { error: '窓口で払う割合を選んでください。' };
  if (!Number.isInteger(months) || months < 1 || months > 12) return { error: '月数は1〜12の整数で入力してください。' };
  const key = age === 'u70' ? tierU : tierO;
  const tier = TIERS[age][key];
  if (!tier) return { error: '所得の区分を選んでください。' };

  const outpatient = age === 'o70' && scope === 'out' && tier.out !== undefined;
  const copay = Math.floor((cost * Number(ratio)) / 10);
  const normal = outpatient ? tier.out : monthlyLimit(tier, cost);
  const multi = outpatient ? null : tier.multi;
  const annualCap = outpatient ? (tier.outAnnual ?? tier.annual) : tier.annual;

  let hits = 0;
  let sumBefore = 0;
  let sumAfter = 0;
  let firstPay = 0;
  for (let m = 1; m <= months; m++) {
    const lim = multi !== null && hits >= 3 ? Math.min(multi, normal) : normal;
    const pay = Math.min(copay, lim);
    if (m === 1) firstPay = pay;
    if (copay > normal) hits++;
    sumBefore += pay;
    sumAfter += Math.min(pay, Math.max(0, annualCap - sumAfter));
  }
  const capped = sumAfter < sumBefore;

  const items = [
    { label: '1か月の自己負担額（1か月目）', value: firstPay, unit: '円', primary: true },
    { label: '窓口で払う3割等の額（限度額を使わない場合）', value: copay, unit: '円' },
    { label: '1か月の自己負担限度額', value: normal, unit: '円' },
    { label: '高額療養費として戻る額（1か月目）', value: copay - firstPay, unit: '円' },
  ];
  if (multi !== null && months >= 4) items.push({ label: '多数回該当（4回目以降）の限度額', value: Math.min(multi, normal), unit: '円' });
  items.push({ label: `${months}か月の自己負担の合計（年間上限を反映）`, value: sumAfter, unit: '円' });
  items.push({ label: '年間上限額', value: annualCap, unit: '円' });

  const notes = [
    `令和8年8月〜令和9年7月診療分の額で計算しています。区分：${tier.name}。令和9年8月からは所得区分が細かくなり、限度額が変わります。`,
    '限度額の1％部分は「（医療費−基準額）×1％」とし、1円未満は切り捨てています。実際の額は、医療費の10円未満の扱いなどにより保険者の計算と数円ちがう場合があります。',
    '月の自己負担が限度額を超えた月を「該当」とみなし、直近12か月で3回該当したあとの月から多数回該当の額を使っています。計算は、8月から数えて入力した月数ぶん同じ医療費がかかり、直前の12か月に該当した月がなかったと仮定しています。',
    '同じ世帯で複数の人や医療機関の自己負担を合わせる「世帯合算」、差額ベッド代・食事代・保険がきかない費用、限度額適用認定証の使い方は、このツールでは扱いません。',
    '年間上限は、8月〜翌年7月の自己負担の合計に対する上限です。標準報酬月額15万円以下などの方は年間上限が41万円になる特例もあります（このツールは表の基本の額で計算します）。',
  ];
  if (capped) notes.push('年間上限に達したため、合計がその額で止まります。上限を超えた分は、保険者から払い戻しを受けられます。');
  if (outpatient) notes.push('外来特例では、外来だけの月額上限（個人ごと）と外来の年間上限で計算しています。入院がある月や世帯の合算は別の計算になります。');
  if (outpatient && tier.outAnnual === null) notes.push('この区分には外来だけの年間上限はなく、月8,000円の上限だけです。年間上限額には、全体の年間上限を表示しています。');
  if (age === 'o70' && scope === 'out' && tier.out === undefined) notes.push('現役並みの区分には外来特例がないため、入院・外来すべての限度額で計算しました。');

  return { items, notes };
}
