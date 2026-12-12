// 失業保険（雇用保険の基本手当）の日額・受給総額の目安（令和8年8月1日〜の額）
// 厚生労働省・ハローワーク「雇用保険の基本手当日額が変更になります（令和8年8月1日から）」の表と算式にもとづく。
// 賃金日額 = 離職前6か月の毎月決まって支払われた賃金の合計 ÷ 180（月収が毎月同じなら 月収 × 6 ÷ 180）。
// 基本手当日額は賃金日額の約50〜80%（60〜64歳は45〜80%）。1円未満は切り捨て。
// 所定給付日数はハローワーク「基本手当の所定給付日数」の表（一般の離職者／特定受給資格者）による。
// 同ページ補足1：特定理由離職者の範囲1（期間の定めのある労働契約が更新を希望したのに更新されず離職＝雇止め）は、
// 離職日が2009年3月31日〜2027年3月31日なら所定給付日数が特定受給資格者と同様。特定理由離職者は加入6か月以上で受給資格。
// そのため雇止めは company（会社都合）の区分で計算する。

const WAGE_MIN = 3203;
const BORDER_1 = 5480;
const BORDER_2 = 13490;
const BORDER_2_60 = 12120;
// 年齢区分ごとの賃金日額の上限
const WAGE_MAX = { u29: 14900, u44: 16540, u59: 18220, u64: 17400 };

const floor = (x) => Math.floor(Math.round(x * 1e6) / 1e6);

function band(age) {
  if (age <= 29) return 'u29';
  if (age <= 44) return 'u44';
  if (age <= 59) return 'u59';
  return 'u64';
}

// 賃金日額 → 基本手当日額
export function dailyBenefit(w, ageBand) {
  const wage = Math.min(Math.max(w, WAGE_MIN), WAGE_MAX[ageBand]);
  let y;
  if (ageBand === 'u64') {
    if (wage < BORDER_1) y = 0.8 * wage;
    else if (wage <= BORDER_2_60) {
      y = Math.min(0.8 * wage - 0.35 * ((wage - BORDER_1) / 6640) * wage, 0.05 * wage + 4848);
    } else y = 0.45 * wage;
  } else if (wage < BORDER_1) y = 0.8 * wage;
  else if (wage <= BORDER_2) y = 0.8 * wage - 0.3 * ((wage - BORDER_1) / 8010) * wage;
  else y = 0.5 * wage;
  return { wage, daily: floor(y) };
}

// 所定給付日数（被保険者であった期間は月数で受け取る）
const COMPANY_DAYS = {
  // 1〜5年／5〜10年／10〜20年／20年以上（1年未満は全年齢 90日）
  under30: [90, 120, 180, 0],
  '30-34': [120, 180, 210, 240],
  '35-44': [150, 180, 240, 270],
  '45-59': [180, 240, 270, 330],
  '60-64': [150, 180, 210, 240],
};

export function benefitDays(reason, ageKey, totalMonths) {
  if (reason === 'self') {
    if (totalMonths < 12) return 0;
    if (totalMonths < 120) return 90;
    if (totalMonths < 240) return 120;
    return 150;
  }
  if (totalMonths < 6) return 0;
  if (totalMonths < 12) return 90;
  const col = totalMonths < 60 ? 0 : totalMonths < 120 ? 1 : totalMonths < 240 ? 2 : 3;
  return COMPANY_DAYS[ageKey][col];
}

export const inputs = [
  { id: 'age', label: '離職したときの年齢', type: 'number', unit: '歳', default: 35, min: 15, max: 64, step: 1, help: '退職した日の年齢です。65歳以上の方は別の制度（高年齢求職者給付金）になるため、このツールでは計算できません。' },
  { id: 'monthly', label: '退職前6か月の月収（平均）', type: 'number', unit: '円', default: 300000, min: 1, step: 10000, help: '税金や保険料が引かれる前の額面。毎月決まって支払われる賃金（基本給・各種手当・残業代など）の月平均です。ボーナスは含めません。' },
  {
    id: 'reason', label: '退職の理由', type: 'select', default: 'self',
    options: [
      { value: 'self', label: '自己都合・定年・契約期間満了（更新を希望しなかった場合など）（一般の離職者）' },
      { value: 'company', label: '会社都合（倒産・解雇・雇止めなど。特定受給資格者と一部の特定理由離職者）' },
    ],
    help: '契約社員などで、契約の更新を希望したのに更新されなかった場合（雇止め）は、離職日が2027年3月31日までなら会社都合と同じ日数になるため「会社都合」を選んでください。どの区分になるかは、ハローワークが離職票などをもとに判断します。',
  },
  { id: 'years', label: '雇用保険に入っていた期間（年）', type: 'number', unit: '年', default: 5, min: 0, max: 50, step: 1, help: '同じ会社での勤続年数ではなく、雇用保険の被保険者であった期間です。' },
  { id: 'extra', label: '上の年に加える月数', type: 'number', unit: 'か月', default: 0, min: 0, max: 11, step: 1 },
];

export function calculate({ age, monthly, reason, years, extra }) {
  if (![age, monthly, years, extra].every(Number.isFinite)) return { error: '年齢・月収・加入期間を数値で入力してください。' };
  if (!Number.isInteger(age) || age < 15 || age > 120) return { error: '年齢は15〜64歳の整数で入力してください。' };
  if (age >= 65) return { error: '65歳以上で離職した方は、基本手当ではなく「高年齢求職者給付金」（一時金）の対象です。このツールでは計算できません。ハローワークで確認してください。' };
  if (monthly <= 0) return { error: '月収は 0 より大きい値で入力してください。' };
  if (monthly > 1e7) return { error: '月収は 1,000万円以下で入力してください。' };
  if (!['self', 'company'].includes(reason)) return { error: '退職の理由を選んでください。' };
  if (!Number.isInteger(years) || years < 0 || years > 60 || !Number.isInteger(extra) || extra < 0 || extra > 11) {
    return { error: '加入期間は、年（0以上の整数）と月数（0〜11の整数）で入力してください。' };
  }
  if (age - years < 15) return { error: `${age}歳で雇用保険に${years}年入っていたことになり、年齢と加入期間の組み合わせがあり得ません。加入期間を確認してください。` };
  const totalMonths = years * 12 + extra;
  const need = reason === 'self' ? 12 : 6;
  if (totalMonths < need) {
    return { error: reason === 'self'
      ? '一般の離職者（自己都合など）の場合、離職前2年間に雇用保険の加入期間が通算12か月以上ないと、基本手当は原則受け取れません。雇止めなどの特定理由離職者は離職前1年間に6か月以上で受け取れるため、「会社都合」を選んで計算してください。' 
      : '会社都合・雇止めなどの場合でも、離職前1年間に雇用保険の加入期間が通算6か月以上必要です。' };
  }

  const ab = band(age);
  const wageRaw = floor((monthly * 6) / 180);
  const { wage, daily } = dailyBenefit(wageRaw, ab);
  const capped = wageRaw > WAGE_MAX[ab] ? '上限' : wageRaw < WAGE_MIN ? '下限' : null;
  const dayKey = ab === 'u29' ? 'under30' : ab === 'u44' ? (age <= 34 ? '30-34' : '35-44') : ab === 'u59' ? '45-59' : '60-64';
  const days = benefitDays(reason, dayKey, totalMonths);
  const total = daily * days;

  const items = [
    { label: '基本手当日額（1日あたり）', value: daily, unit: '円', primary: true },
    { label: '所定給付日数', value: days, unit: '日' },
    { label: '受給総額の上限の目安', value: total, unit: '円' },
    { label: '28日分（4週間に1回の認定ごと）の目安', value: daily * 28, unit: '円' },
    { label: '賃金日額（月収から計算）', value: wageRaw, unit: '円' },
    { label: '計算に使う賃金日額（上限・下限適用後）', value: wage, unit: '円' },
  ];

  const notes = [
    '令和8年8月1日から改定された額（賃金日額の下限3,203円、年齢別の上限）で計算しています。上限・下限は毎年8月1日に変わります。',
    '賃金日額は「月収 × 6 ÷ 180」、基本手当日額は公表の算式で求め、1円未満を切り捨てています。実際の賃金日額は、離職前6か月に支払われた賃金の総額で決まります。',
    '受給総額は、所定給付日数のすべてを受け取った場合の上限の目安です。待期（7日間）の間は支給されません。また、正当な理由のない自己都合退職などでは給付制限がかかる場合があり、その間も支給されません。給付制限の有無や期間は離職の理由や時期で変わるため、ハローワークで確認してください。受給期間は原則、離職の翌日から1年間です。',
  ];
  if (capped) notes.push(`月収から求めた賃金日額が${capped === '上限' ? '上限を超える' : '下限を下回る'}ため、${capped}額（${wage.toLocaleString('ja-JP')}円）で計算しています。`);
  if (days === 0) notes.push('この条件では所定給付日数の表に該当がありません。ハローワークで確認してください。');
  notes.push('就職困難者（障害のある方など）は給付日数が異なるため、このツールの対象外です。');

  return { items, notes };
}
