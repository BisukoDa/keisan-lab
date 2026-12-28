// 単位価格の比較：2つの商品を「100gあたり」などの同じ基準にそろえて比べる

const UNITS = {
  g: { base: 100, name: 'g', label: '100gあたり' },
  ml: { base: 100, name: 'ml', label: '100mlあたり' },
  piece: { base: 1, name: '個（枚・本）', label: '1個あたり' },
  meter: { base: 10, name: 'm', label: '10mあたり' },
};

export const inputs = [
  {
    id: 'unit',
    label: '量の単位',
    type: 'select',
    default: 'g',
    options: [
      { value: 'g', label: 'グラム（g）→ 100gあたり' },
      { value: 'ml', label: 'ミリリットル（ml）→ 100mlあたり' },
      { value: 'piece', label: '個・枚・本 → 1個あたり' },
      { value: 'meter', label: 'メートル（m）→ 10mあたり' },
    ],
    help: '2つの商品で同じ単位にそろえてください（kg は g、L は ml に直して入力）。',
  },
  { id: 'priceA', label: '商品A の価格', type: 'number', unit: '円', default: 198, min: 0, step: 1 },
  { id: 'amountA', label: '商品A の内容量（1パックあたり）', type: 'number', default: 300, min: 0, step: 1 },
  { id: 'countA', label: '商品A のパック数', type: 'number', default: 1, min: 1, step: 1, help: '整数で入力します。3個パックなら 3、ばら売りなら 1。価格がパック全体の値段のとき入力します。' },
  { id: 'priceB', label: '商品B の価格', type: 'number', unit: '円', default: 358, min: 0, step: 1 },
  { id: 'amountB', label: '商品B の内容量（1パックあたり）', type: 'number', default: 600, min: 0, step: 1 },
  { id: 'countB', label: '商品B のパック数', type: 'number', default: 1, min: 1, step: 1 },
];

const r2 = (v) => Math.round(v * 100) / 100;
const clean = (v) => Number(v.toPrecision(12));

export function calculate({ unit, priceA, amountA, countA, priceB, amountB, countB }) {
  const u = Object.hasOwn(UNITS, unit) ? UNITS[unit] : null;
  if (!u) return { error: '量の単位を選んでください。' };
  const vals = [priceA, amountA, countA, priceB, amountB, countB];
  if (!vals.every(Number.isFinite)) return { error: 'すべての欄に数値を入力してください。' };
  if (priceA < 0 || priceB < 0) return { error: '価格は 0 円以上で入力してください。' };
  if (amountA <= 0 || amountB <= 0) return { error: '内容量は 0 より大きい数を入力してください。' };
  if (countA <= 0 || countB <= 0) return { error: 'パック数は 0 より大きい数を入力してください。' };

  if (priceA > 1e12 || priceB > 1e12) return { error: '価格は 1兆円以下で入力してください。' };
  if (amountA < 1e-6 || amountB < 1e-6 || amountA > 1e9 || amountB > 1e9) return { error: '内容量は 0.000001 以上 10億 以下で入力してください。' };
  if (countA > 1e6 || countB > 1e6) return { error: 'パック数は 100万 以下で入力してください。' };

  const totalA = amountA * countA;
  const totalB = amountB * countB;
  const upA = (priceA / totalA) * u.base;
  const upB = (priceB / totalB) * u.base;
  const a = r2(upA);
  const b = r2(upB);

  let verdict = '同じ単価';
  const extra = [];
  if (clean(upA) !== clean(upB) && r2(upA) === r2(upB)) verdict = 'ほぼ同じ単価';
  else if (clean(upA) !== clean(upB)) {
    const cheaper = upA < upB ? 'A' : 'B';
    const hi = Math.max(upA, upB);
    const lo = Math.min(upA, upB);
    verdict = `商品${cheaper}`;
    extra.push( { label: `単価の差（${u.label}）`, value: r2(hi - lo), digits: 2, unit: '円' });
    const pct = ((hi - lo) / hi) * 100;
    extra.push({ label: '高いほうより安い割合', value: Math.round(pct * 10) / 10, digits: 1, unit: '%' });
  }

  const items = [
    { label: '割安なのは', value: verdict, primary: true },
    { label: `商品A の ${u.label}`, value: a, digits: 2, unit: '円' },
    { label: `商品B の ${u.label}`, value: b, digits: 2, unit: '円' },
  ];
  items.push(...extra);

  return {
    items,
    notes: [
      '単価は「価格 ÷ 総量 × 基準量」で求め、表示は小数第2位までに四捨五入しています。',
      '公的な単位価格表示の基準は有効数字3けたで計算するため、店頭の表示と数十銭〜数円ずれることがあります。',
      '安い単価でも、使い切れずに余らせると結果的に割高になります。保存方法や使う量も考えて選んでください。',
    ],
  };
}
