// 勤務時間計算：出勤・退勤・休憩から実働時間、法定8時間超、深夜（22〜5時）の内訳
export const inputs = [
  { id: 'startH', label: '出勤の時', type: 'number', unit: '時', default: 9, min: 0, max: 23, step: 1 },
  { id: 'startM', label: '出勤の分', type: 'number', unit: '分', default: 0, min: 0, max: 59, step: 1 },
  { id: 'endH', label: '退勤の時', type: 'number', unit: '時', default: 19, min: 0, max: 23, step: 1, help: '退勤が出勤より前（または同じ）の時刻なら、翌日の退勤として計算します。' },
  { id: 'endM', label: '退勤の分', type: 'number', unit: '分', default: 30, min: 0, max: 59, step: 1 },
  { id: 'brk', label: '休憩時間（合計）', type: 'number', unit: '分', default: 60, min: 0, step: 1, help: '昼休みなど、働かなかった時間の合計です。' },
  { id: 'nightBrk', label: 'うち、22時〜翌5時にとった休憩', type: 'number', unit: '分', default: 0, min: 0, step: 1, help: '夜勤などで、深夜の時間帯に休憩した分があれば入力します。なければ0のままにします。' },
];

const isInt = (n) => Number.isInteger(n);
const hm = (min) => `${Math.floor(min / 60)}時間${min % 60}分`;
// 深夜の時間帯（0:00〜5:00、22:00〜29:00、46:00〜53:00 を、出勤日の0時からの分で表す）
const NIGHT = [[0, 300], [1320, 1740], [2760, 3180]];

export function calculate(v) {
  if (!isInt(v.startH) || v.startH < 0 || v.startH > 23 || !isInt(v.startM) || v.startM < 0 || v.startM > 59) {
    return { error: '出勤時刻は、時を0〜23、分を0〜59の整数で入力してください。' };
  }
  if (!isInt(v.endH) || v.endH < 0 || v.endH > 23 || !isInt(v.endM) || v.endM < 0 || v.endM > 59) {
    return { error: '退勤時刻は、時を0〜23、分を0〜59の整数で入力してください。' };
  }
  if (!isInt(v.brk) || v.brk < 0) return { error: '休憩時間は0以上の整数（分）で入力してください。' };
  const nb = Number.isNaN(v.nightBrk) ? 0 : v.nightBrk;
  if (!isInt(nb) || nb < 0) return { error: '深夜にとった休憩は0以上の整数（分）で入力してください。' };

  const s = v.startH * 60 + v.startM;
  let e = v.endH * 60 + v.endM;
  const overnight = e <= s;
  if (overnight) e += 1440;
  const elapsed = e - s;
  if (v.brk > elapsed) return { error: '休憩時間が、出勤から退勤までの時間より長くなっています。' };
  if (nb > v.brk) return { error: '深夜にとった休憩が、休憩時間の合計より長くなっています。' };

  const nightSpan = NIGHT.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(e, b) - Math.max(s, a)), 0);
  if (nb > nightSpan) return { error: '深夜にとった休憩が、深夜の時間帯に勤務場所にいた時間より長くなっています。' };

  const net = elapsed - v.brk;
  const night = nightSpan - nb;
  const over = Math.max(0, net - 480);
  const need = net > 480 ? 60 : net > 360 ? 45 : 0;

  const notes = [
    overnight ? '退勤時刻が出勤時刻以前のため、翌日の退勤として計算しました。' : '退勤は出勤と同じ日として計算しました。',
    '法定労働時間（1日8時間）を超えた分は、1日だけを見た目安です。週40時間のルールや、会社が決めた所定労働時間は反映していません。',
    '深夜は午後10時〜翌午前5時です。休憩は、深夜にとったと入力した分だけを深夜から差し引いています。',
  ];
  if (v.brk < need) notes.push(`労働基準法では、労働時間が${net > 480 ? '8時間' : '6時間'}を超える場合、休憩は少なくとも${need}分必要です。入力した休憩はそれより短くなっています。`);

  return {
    items: [
      { label: '実働時間（休憩を引いたあと）', value: hm(net), primary: true },
      { label: '10進数の時間', value: Math.round((net / 60) * 100) / 100, digits: 2, unit: '時間' },
      { label: '出勤から退勤までの時間', value: hm(elapsed) },
      { label: '1日8時間を超えた時間', value: hm(over) },
      { label: 'うち深夜（22時〜翌5時）の勤務時間', value: hm(night) },
      { label: '労働基準法で必要な最低限の休憩', value: need === 0 ? '不要（6時間以下）' : `${need}分以上` },
    ],
    notes,
  };
}
