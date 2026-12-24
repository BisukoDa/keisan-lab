// 比の計算：比例式 a:b=c:x、比を簡単にする、比で分ける（按分）

export const inputs = [
  {
    id: 'mode',
    label: '計算する内容',
    type: 'select',
    default: 'solve',
    options: [
      { value: 'solve', label: '比例式 A：B ＝ C：x の x を求める' },
      { value: 'simplify', label: '比 A：B を最も簡単な整数の比にする' },
      { value: 'split', label: '合計を比 A：B：C で分ける（按分）' },
    ],
  },
  { id: 'a', label: 'A', type: 'number', default: 3, min: 0, showIf: { mode: ['solve', 'simplify', 'split'] } },
  { id: 'b', label: 'B', type: 'number', default: 5, min: 0, showIf: { mode: ['solve', 'simplify', 'split'] } },
  { id: 'c', label: 'C', type: 'number', default: 12, min: 0, showIf: { mode: 'solve' } },
  { id: 'c3', label: 'C（3つ目の比。使わないときは 0）', type: 'number', default: 0, min: 0, showIf: { mode: 'split' } },
  { id: 'total', label: '分けたい合計', type: 'number', default: 10000, min: 0, showIf: { mode: 'split' } },
];

// 誤差を出さないため、入力された10進数をそのまま整数（BigInt）の分数にして計算し、最後に1回だけ丸める。
const MAX = 1e12; // 入力と答えの上限（1兆）
const MIN = 1e-9; // 0 以外の入力と答えの下限
const TOO_BIG = { error: '数値が大きすぎます。もう少し小さい数を入力してください。' };
const TOO_SMALL = { error: '数値が小さすぎます。0 以外の数は 0.000000001 以上で入力してください。' };
const OUT_OF_RANGE = { error: '答えが大きすぎるか小さすぎるため、表示できません。入力する数を見直してください。' };

const fmt = (v) => v.toLocaleString('ja-JP', { maximumFractionDigits: 20 });
const gcd = (x, y) => (y === 0n ? x : gcd(y, x % y));

// 0.25 → { n: 25n, k: 2 }（v = n ÷ 10^k）。1e-7 のような指数表記にも対応
function toDecimal(v) {
  const [mantissa, exp = '0'] = String(v).split('e');
  const [int, frac = ''] = mantissa.split('.');
  const k = frac.length - Number(exp);
  const n = BigInt(int + frac);
  return k >= 0 ? { n, k } : { n: n * 10n ** BigInt(-k), k: 0 };
}
const decimals = (v) => toDecimal(v).k;

// すべての数に同じ 10^k を掛けて、誤差なしで整数にそろえる
function toIntegers(values) {
  const ds = values.map(toDecimal);
  const k = Math.max(...ds.map((d) => d.k));
  return { k, ints: ds.map((d) => d.n * 10n ** BigInt(k - d.k)) };
}

// 分数 n / d（0 以上）を小数 digits 桁に四捨五入する
const roundFraction = (n, d, digits) => Number((2n * n * 10n ** BigInt(digits) + d) / (2n * d)) / 10 ** digits;

// 表示用：0.001 以上は小数4桁まで、それより小さい値は有効数字3桁（0 に見えないように）。範囲外は null
function disp(n, d) {
  if (n === 0n) return { value: 0, digits: 0 };
  const approx = Number(n) / Number(d);
  if (approx > MAX || approx < MIN) return null;
  const value = approx >= 0.001 ? roundFraction(n, d, 4) : Number(approx.toPrecision(3));
  return { value, digits: decimals(value) };
}

// 入力の共通チェック（空欄 → 負数 → 大きすぎ → 小さすぎ）
function checkInputs(values) {
  if (values.some(Number.isNaN)) return { error: '数値を入力してください。' };
  if (values.some((v) => v < 0)) return { error: '負の数は使えません。0 以上の数を入力してください。' };
  if (values.some((v) => v > MAX)) return TOO_BIG;
  if (values.some((v) => v !== 0 && v < MIN)) return TOO_SMALL;
  return null;
}

export function calculate({ mode, a, b, c, c3, total }) {
  if (mode === 'solve') {
    const invalid = checkInputs([a, b, c]);
    if (invalid) return invalid;
    if (a === 0) return { error: 'A に 0 は使えません（0 で割れないため）。' };
    const { k, ints: [ia, ib, ic] } = toIntegers([a, b, c]);
    const x = disp(ib * ic, ia * 10n ** BigInt(k));
    if (!x) return OUT_OF_RANGE;
    const ratio = b === 0 ? null : disp(ia, ib);
    const notes = ['内項の積と外項の積が等しい（A × x ＝ B × C）という性質を使っています。', '小数が割り切れないときは、小数第4位までに四捨五入して表示しています（0.001 未満の小さな値は有効数字3桁）。'];
    if (b !== 0 && !ratio) notes.push('比の値（A ÷ B）は、大きすぎるか小さすぎるため表示していません。');
    return {
      items: [
        { label: `${fmt(a)}：${fmt(b)} ＝ ${fmt(c)}：x の x`, ...x, primary: true },
        ...(ratio ? [{ label: '比の値（A ÷ B）', ...ratio }] : []),
      ],
      notes,
    };
  }

  if (mode === 'simplify') {
    const invalid = checkInputs([a, b]);
    if (invalid) return invalid;
    if (a === 0 && b === 0) return { error: 'A と B の両方が 0 の比は作れません。' };
    const { k, ints } = toIntegers([a, b]);
    if (ints.some((v) => v >= 10n ** 15n)) return { error: '桁数が大きすぎます。もう少し桁数の少ない数を入力してください。' };
    if (k > 6) return { error: '小数は第6位までで入力してください。' };
    const g = gcd(ints[0], ints[1]);
    return {
      items: [
        { label: `${fmt(a)}：${fmt(b)} を簡単にすると`, value: `${ints[0] / g}：${ints[1] / g}`, primary: true },
        { label: k > 0 ? '最大公約数（整数に直したあと）' : '最大公約数', value: Number(g) },
      ],
      notes: ['小数を含む比は、10 や 100 などを掛けて整数にしてから、最大公約数で割っています。'],
    };
  }

  if (mode === 'split') {
    const third = Number.isNaN(c3) || c3 === undefined ? 0 : c3; // 3つ目は空欄なら使わない
    const invalid = checkInputs([a, b, third, total]);
    if (invalid) return invalid;
    const parts = third > 0 ? [a, b, third] : [a, b];
    const { k, ints: [iTotal, ...iParts] } = toIntegers([total, ...parts]);
    const sum = iParts.reduce((s, v) => s + v, 0n);
    if (sum === 0n) return { error: '比の合計が 0 です。0 より大きい数を入れてください。' };
    const scale = 10n ** BigInt(k);
    const names = ['A', 'B', 'C'];
    const items = iParts.map((v, i) => {
      const value = roundFraction(iTotal * v, sum * scale, 2);
      return { label: `${names[i]} の取り分（比 ${fmt(parts[i])}）`, value, digits: Number.isInteger(value) ? 0 : 2, primary: i === 0 };
    });
    const ratioSum = Number(sum) / Number(scale);
    items.push({ label: '比の合計', value: ratioSum, digits: decimals(ratioSum) });
    return { items, notes: ['割り切れない分は小数第3位を四捨五入して表示しています。四捨五入のため、取り分の合計が元の数と少しずれることがあります。お金を分けるときは、端数をどう扱うか先に決めておくと安心です。'] };
  }

  return { error: '計算する内容を選んでください。' };
}
