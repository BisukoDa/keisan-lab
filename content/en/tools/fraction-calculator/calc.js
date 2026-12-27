// Fraction calculator: add, subtract, multiply and divide fractions and mixed numbers.
// Uses BigInt so that large numerators and denominators never lose precision.

export const inputs = [
  {
    id: 'op',
    label: 'Operation',
    type: 'select',
    default: 'add',
    options: [
      { value: 'add', label: 'Add (+)' },
      { value: 'subtract', label: 'Subtract (−)' },
      { value: 'multiply', label: 'Multiply (×)' },
      { value: 'divide', label: 'Divide (÷)' },
    ],
  },
  { id: 'w1', label: 'First fraction: whole number', type: 'number', default: 0, min: 0, step: 1, help: 'Leave at 0 if there is no whole part, as in 3/4.' },
  { id: 'n1', label: 'First fraction: numerator (top)', type: 'number', default: 3, min: 0, step: 1 },
  { id: 'd1', label: 'First fraction: denominator (bottom)', type: 'number', default: 4, min: 1, step: 1 },
  { id: 'w2', label: 'Second fraction: whole number', type: 'number', default: 0, min: 0, step: 1 },
  { id: 'n2', label: 'Second fraction: numerator (top)', type: 'number', default: 2, min: 0, step: 1 },
  { id: 'd2', label: 'Second fraction: denominator (bottom)', type: 'number', default: 3, min: 1, step: 1 },
];

const MAX = 99999;

const gcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
const abs = (a) => (a < 0n ? -a : a);

// Reduce n/d to lowest terms with a positive denominator.
function reduce(n, d) {
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return [n / g, d / g];
}

function mixed(n, d) {
  const whole = abs(n) / d;
  const rest = abs(n) % d;
  const sign = n < 0n ? '-' : '';
  if (rest === 0n) return `${sign}${whole}`;
  if (whole === 0n) return `${sign}${rest}/${d}`;
  return `${sign}${whole} ${rest}/${d}`;
}

function decimal(n, d) {
  const x = Number(n) / Number(d);
  return Number(x.toPrecision(12)).toLocaleString('en-US', { maximumFractionDigits: 6 });
}

export function calculate({ op, w1, n1, d1, w2, n2, d2 }) {
  const all = [w1, n1, d1, w2, n2, d2];
  if (!all.every(Number.isFinite)) return { error: 'Please enter a number in each field.' };
  if (!all.every(Number.isInteger)) return { error: 'Use whole numbers only. Enter decimals as fractions, for example 0.5 as 1/2.' };
  if (all.some((v) => v < 0)) return { error: 'Enter zero or a positive number in each field. Use Subtract to get negative results.' };
  if (all.some((v) => v > MAX)) return { error: `Please use numbers no larger than ${MAX.toLocaleString('en-US')}.` };
  if (d1 === 0 || d2 === 0) return { error: 'A denominator cannot be zero.' };

  const D1 = BigInt(d1), D2 = BigInt(d2);
  const N1 = BigInt(w1) * D1 + BigInt(n1);
  const N2 = BigInt(w2) * D2 + BigInt(n2);

  let n, d;
  if (op === 'add') { n = N1 * D2 + N2 * D1; d = D1 * D2; }
  else if (op === 'subtract') { n = N1 * D2 - N2 * D1; d = D1 * D2; }
  else if (op === 'multiply') { n = N1 * N2; d = D1 * D2; }
  else if (op === 'divide') {
    if (N2 === 0n) return { error: 'You cannot divide by zero. The second fraction must be greater than zero.' };
    n = N1 * D2; d = D1 * N2;
  } else return { error: 'Please choose an operation.' };

  const [rn, rd] = reduce(n, d);
  const items = [{ label: 'Result (simplest form)', value: rd === 1n ? `${rn}` : `${rn}/${rd}`, primary: true }];
  if (rd !== 1n && abs(rn) > rd) items.push({ label: 'As a mixed number', value: mixed(rn, rd) });
  items.push({ label: 'As a decimal', value: decimal(rn, rd) });
  const [un, ud] = n === 0n ? [0n, d] : [n, d];
  if (n !== 0n && `${un}/${ud}` !== `${rn}/${rd}`) {
    items.push({ label: 'Before simplifying', value: `${un}/${ud}` });
    items.push({ label: 'Divided top and bottom by', value: `${gcd(n, d) || 1n}` });
  }

  const notes = ['A mixed number such as 1 1/2 is first turned into an improper fraction (3/2) before the calculation.'];
  if (op === 'divide') notes.push('Dividing by a fraction is the same as multiplying by its reciprocal (the fraction flipped upside down).');
  if (rn < 0n) notes.push('The result is negative because the second value is larger than the first.');
  return { items, notes };
}
