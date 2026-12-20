// 時間計算：時刻の足し算・引き算 ／ 2つの時刻の差 ／ 時間と分⇔10進数の換算
export const inputs = [
  {
    id: 'mode',
    label: '計算する内容',
    type: 'select',
    default: 'add',
    options: [
      { value: 'add', label: '時刻に時間を足す・引く' },
      { value: 'diff', label: '2つの時刻の差（経過時間）を求める' },
      { value: 'toDecimal', label: '「○時間○分」を10進数の時間にする' },
      { value: 'fromDecimal', label: '10進数の時間を「○時間○分」にする' },
    ],
  },
  { id: 'startH', label: '開始（基準）の時', type: 'number', unit: '時', default: 9, min: 0, max: 23, step: 1, showIf: { mode: ['add', 'diff'] } },
  { id: 'startM', label: '開始（基準）の分', type: 'number', unit: '分', default: 30, min: 0, max: 59, step: 1, showIf: { mode: ['add', 'diff'] } },
  {
    id: 'op',
    label: '足す／引く',
    type: 'select',
    default: 'plus',
    showIf: { mode: 'add' },
    options: [
      { value: 'plus', label: '足す（○時間○分後）' },
      { value: 'minus', label: '引く（○時間○分前）' },
    ],
  },
  { id: 'endH', label: '終了の時', type: 'number', unit: '時', default: 18, min: 0, max: 23, step: 1, showIf: { mode: 'diff' } },
  { id: 'endM', label: '終了の分', type: 'number', unit: '分', default: 15, min: 0, max: 59, step: 1, showIf: { mode: 'diff' } },
  { id: 'brk', label: '休憩時間', type: 'number', unit: '分', default: 60, min: 0, step: 1, showIf: { mode: 'diff' }, help: '経過時間から差し引く分数です。なければ0のままにします。終了が開始より前（または同じ）の場合は、翌日の時刻として計算します。' },
  { id: 'h', label: '時間', type: 'number', unit: '時間', default: 1, min: 0, step: 1, showIf: { mode: ['add', 'toDecimal'] } },
  { id: 'm', label: '分', type: 'number', unit: '分', default: 45, min: 0, step: 1, showIf: { mode: ['add', 'toDecimal'] } },
  { id: 'dec', label: '10進数の時間', type: 'number', unit: '時間', default: 7.75, min: 0, step: 0.01, showIf: { mode: 'fromDecimal' }, help: '例：7.75時間なら7時間45分です。' },
];

const pad = (n) => String(n).padStart(2, '0');
const isInt = (n) => Number.isInteger(n);
const hm = (min) => `${Math.floor(min / 60)}時間${min % 60}分`;
const clock = (min) => `${Math.floor(min / 60)}:${pad(min % 60)}`;
const MAX = 96000; // 計算上限（分）

function readClock(h, m, name) {
  if (!isInt(h) || h < 0 || h > 23) return `${name}の「時」は0〜23の整数で入力してください。`;
  if (!isInt(m) || m < 0 || m > 59) return `${name}の「分」は0〜59の整数で入力してください。`;
  return null;
}

export function calculate(v) {
  const { mode } = v;

  if (mode === 'add') {
    const e = readClock(v.startH, v.startM, '開始時刻');
    if (e) return { error: e };
    if (!isInt(v.h) || v.h < 0 || !isInt(v.m) || v.m < 0) return { error: '時間と分は0以上の整数で入力してください。' };
    const delta = v.h * 60 + v.m;
    if (delta > MAX) return { error: '時間が大きすぎます。1,600時間以内で入力してください。' };
    const start = v.startH * 60 + v.startM;
    const total = start + (v.op === 'minus' ? -delta : delta);
    const days = Math.floor(total / 1440);
    const t = total - days * 1440;
    const dayText = days === 0 ? '同じ日' : days > 0 ? `${days}日後` : `${-days}日前`;
    return {
      items: [
        { label: '計算結果の時刻', value: clock(t), primary: true },
        { label: '日付のずれ', value: dayText },
        { label: '足し引きした時間', value: `${hm(delta)}（${delta}分）` },
      ],
      notes: ['24時間表記です。24:00（深夜0時）は翌日の0:00として表示します。'],
    };
  }

  if (mode === 'diff') {
    const e1 = readClock(v.startH, v.startM, '開始時刻');
    if (e1) return { error: e1 };
    const e2 = readClock(v.endH, v.endM, '終了時刻');
    if (e2) return { error: e2 };
    if (!isInt(v.brk) || v.brk < 0) return { error: '休憩時間は0以上の整数（分）で入力してください。' };
    const s = v.startH * 60 + v.startM;
    let en = v.endH * 60 + v.endM;
    const overnight = en <= s;
    if (overnight) en += 1440;
    const elapsed = en - s;
    if (v.brk > elapsed) return { error: '休憩時間が経過時間より長くなっています。' };
    const net = elapsed - v.brk;
    return {
      items: [
        { label: '実働時間（休憩を引いたあと）', value: hm(net), primary: true },
        { label: '10進数の時間', value: Math.round((net / 60) * 100) / 100, digits: 2, unit: '時間' },
        { label: '休憩を引く前の経過時間', value: hm(elapsed) },
        { label: '合計の分数', value: net, unit: '分' },
      ],
      notes: [
        overnight ? '終了時刻が開始時刻以前のため、終了を翌日の時刻として計算しました。' : '終了時刻は開始と同じ日として計算しました。',
        '10進数の時間は小数第3位を四捨五入しています。',
      ],
    };
  }

  if (mode === 'toDecimal') {
    if (!isInt(v.h) || v.h < 0 || !isInt(v.m) || v.m < 0) return { error: '時間と分は0以上の整数で入力してください。' };
    const total = v.h * 60 + v.m;
    if (total > MAX) return { error: '時間が大きすぎます。1,600時間以内で入力してください。' };
    return {
      items: [
        { label: '10進数の時間', value: Math.round((total / 60) * 100) / 100, digits: 2, unit: '時間', primary: true },
        { label: '合計の分数', value: total, unit: '分' },
        { label: '「○時間○分」の表記', value: hm(total) },
      ],
      notes: ['小数第3位を四捨五入しています。10分は約0.17時間、20分は約0.33時間のように割り切れない場合があります。'],
    };
  }

  if (mode === 'fromDecimal') {
    if (!Number.isFinite(v.dec) || v.dec < 0) return { error: '10進数の時間は0以上の数で入力してください。' };
    if (v.dec > 1600) return { error: '時間が大きすぎます。1,600時間以内で入力してください。' };
    const total = Math.round(v.dec * 60);
    return {
      items: [
        { label: '時間と分', value: hm(total), primary: true },
        { label: '合計の分数', value: total, unit: '分' },
      ],
      notes: ['分は四捨五入して整数にしています。'],
    };
  }

  return { error: '計算する内容を選んでください。' };
}
