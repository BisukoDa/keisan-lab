// 燃費・ガソリン代計算
// 費用モード：必要な燃料(L) = 走行距離 ÷ 燃費、ガソリン代 = 必要な燃料 × 単価
// 燃費モード：燃費(km/L) = 走行距離 ÷ 給油量、ガソリン代 = 給油量 × 単価
// 金額は計算の途中では丸めず、表示のときに1円未満を四捨五入する。

export const inputs = [
  {
    id: 'mode', label: '知りたいことは？', type: 'select', default: 'cost',
    options: [
      { value: 'cost', label: '走行距離と燃費から、ガソリン代を求める' },
      { value: 'efficiency', label: '走行距離と給油量から、燃費を求める' },
    ],
  },
  { id: 'distance', label: '走行距離', type: 'number', unit: 'km', default: 300, min: 0.1, step: 10, help: '往復ならその合計の距離です。' },
  { id: 'efficiency', label: '燃費', type: 'number', unit: 'km/L', default: 15, min: 0.1, step: 0.5, showIf: { mode: 'cost' }, help: '1リットルで走れる距離です。カタログ値より実際の燃費のほうが低いことが多いです。' },
  { id: 'liters', label: '給油量', type: 'number', unit: 'L', default: 20, min: 0.1, step: 0.5, showIf: { mode: 'efficiency' }, help: '満タン給油を2回続けたときの、2回目の給油量と、その間の走行距離を入れます。' },
  { id: 'price', label: 'ガソリンの単価', type: 'number', unit: '円/L', default: 170, min: 0, step: 1, help: 'レギュラー・ハイオク・軽油など、使う燃料の1リットルあたりの価格です。' },
];

export function calculate({ mode, distance, efficiency, liters, price }) {
  if (!['cost', 'efficiency'].includes(mode)) return { error: '知りたいことを選んでください。' };
  if (!Number.isFinite(distance)) return { error: '走行距離を数値で入力してください。' };
  if (distance <= 0) return { error: '走行距離は 0 より大きい値で入力してください。' };
  if (distance > 1e6) return { error: '走行距離は 100万 km 以下で入力してください。' };
  if (!Number.isFinite(price)) return { error: 'ガソリンの単価を数値で入力してください。' };
  if (price < 0) return { error: 'ガソリンの単価は 0 以上で入力してください。' };
  if (price > 10000) return { error: 'ガソリンの単価は 1リットルあたり 10,000 円以下で入力してください。' };

  let eff;
  let fuel;
  if (mode === 'cost') {
    if (!Number.isFinite(efficiency)) return { error: '燃費を数値で入力してください。' };
    if (efficiency <= 0) return { error: '燃費は 0 より大きい値で入力してください。' };
    if (efficiency > 1000) return { error: '燃費は 1,000 km/L 以下で入力してください。' };
    eff = efficiency;
    fuel = distance / efficiency;
  } else {
    if (!Number.isFinite(liters)) return { error: '給油量を数値で入力してください。' };
    if (liters <= 0) return { error: '給油量は 0 より大きい値で入力してください。' };
    if (liters > 1e5) return { error: '給油量は 10万 L 以下で入力してください。' };
    fuel = liters;
    eff = distance / liters;
  }
  const cost = fuel * price;

  const items = mode === 'cost'
    ? [
      { label: 'ガソリン代', value: Math.round(cost), unit: '円', primary: true },
      { label: '必要な燃料', value: fuel, digits: 2, unit: 'L' },
      { label: '1kmあたりの費用', value: price / eff, digits: 1, unit: '円' },
      { label: '100kmあたりの費用', value: Math.round((price / eff) * 100), unit: '円' },
    ]
    : [
      { label: '燃費', value: eff, digits: 2, unit: 'km/L', primary: true },
      { label: '100kmあたりの燃料', value: (fuel / distance) * 100, digits: 2, unit: 'L' },
      { label: 'ガソリン代', value: Math.round(cost), unit: '円' },
      { label: '1kmあたりの費用', value: price / eff, digits: 1, unit: '円' },
    ];

  const rows = [-20, -10, 0, 10, 20]
    .map((d) => price + d)
    .filter((p) => p >= 0)
    .map((p) => [`${p.toLocaleString('ja-JP')} 円/L`, `${Math.round(fuel * p).toLocaleString('ja-JP')} 円`]);

  return {
    items,
    table: { caption: '単価が変わったときのガソリン代（同じ距離・燃料の場合）', collapsible: true, headers: ['ガソリンの単価', 'ガソリン代'], rows },
    notes: [
      'ガソリン代は「燃料の量 × 単価」で求め、1円未満は四捨五入して表示しています。',
      '実際の燃費は、道路の混み具合・エアコンの使用・荷物の重さ・運転の仕方などで変わります。',
      '高速道路料金・駐車場代・保険・税金などは含めていません。',
    ],
  };
}
