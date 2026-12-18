// BMI・標準体重の計算
// BMI = 体重(kg) ÷ 身長(m)^2、標準体重(kg) = 身長(m)^2 × 22（厚生労働省 e-ヘルスネット／日本肥満学会の判定基準）
// 表示は小数第1位（BMI・体重）。判定は丸める前の BMI で行う。

export const inputs = [
  { id: 'height', label: '身長', type: 'number', unit: 'cm', default: 165, min: 100, max: 250, step: 0.1, help: '靴を脱いで測った身長を入れます。' },
  { id: 'weight', label: '体重', type: 'number', unit: 'kg', default: 60, min: 20, max: 300, step: 0.1 },
];

export function classify(bmi) {
  if (bmi < 18.5) return '低体重（やせ）';
  if (bmi < 25) return '普通体重';
  if (bmi < 30) return '肥満（1度）';
  if (bmi < 35) return '肥満（2度）';
  if (bmi < 40) return '肥満（3度）';
  return '肥満（4度）';
}

export function calculate({ height, weight }) {
  if (!Number.isFinite(height) || !Number.isFinite(weight)) return { error: '身長と体重を数値で入力してください。' };
  if (height < 100 || height > 250) return { error: '身長は 100〜250 cm の範囲で入力してください。' };
  if (weight < 20 || weight > 300) return { error: '体重は 20〜300 kg の範囲で入力してください。' };
  const m2 = (height * height) / 10000;
  // cm のまま2乗して浮動小数点の誤差を避け、微小な誤差を丸めてから判定する
  const bmi = Math.round(((weight * 10000) / (height * height)) * 1e6) / 1e6;
  const std = m2 * 22;
  const diff = weight - std;
  return {
    items: [
      { label: 'BMI', value: bmi, digits: 1, primary: true },
      { label: '日本肥満学会の判定', value: classify(bmi) },
      { label: '標準体重（BMI 22）', value: std, digits: 1, unit: 'kg' },
      { label: diff >= 0 ? '標準体重より多い分' : '標準体重より少ない分', value: Math.abs(diff), digits: 1, unit: 'kg' },
      { label: '普通体重の範囲（BMI 18.5以上25未満）', value: `${(18.5 * m2).toFixed(1)} kg 以上〜${(25 * m2).toFixed(1)} kg 未満` },
    ],
    notes: [
      'BMI は「体重(kg) ÷ 身長(m)の2乗」、標準体重は「身長(m)の2乗 × 22」で求めています。',
      '判定は日本肥満学会の成人向け基準です。BMI だけで健康状態や病気の有無は決まりません。気になるときは医師や保健師に相談してください。',
      '筋肉量の多い人・高齢者・妊娠中の人・18歳未満では、この基準があてはまらないことがあります。',
    ],
  };
}
