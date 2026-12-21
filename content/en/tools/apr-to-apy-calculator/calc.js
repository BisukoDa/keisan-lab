// APR to APY calculator.
// APY = (1 + APR/m)^m - 1 for m compounding periods a year; continuous: APY = e^APR - 1.
// Reverse: APR = m x ((1 + APY)^(1/m) - 1); continuous: APR = ln(1 + APY).

const FREQS = [
  { value: '365', label: 'Daily (365 times a year)', m: 365 },
  { value: '12', label: 'Monthly (12 times a year)', m: 12 },
  { value: '4', label: 'Quarterly (4 times a year)', m: 4 },
  { value: '2', label: 'Semiannually (2 times a year)', m: 2 },
  { value: '1', label: 'Annually (once a year)', m: 1 },
  { value: 'cont', label: 'Continuously', m: Infinity },
];

export const inputs = [
  {
    id: 'mode',
    label: 'What do you want to find?',
    type: 'select',
    default: 'toApy',
    options: [
      { value: 'toApy', label: 'APY from APR' },
      { value: 'toApr', label: 'APR from APY' },
    ],
  },
  { id: 'rate', label: 'Rate you know', type: 'number', unit: '%', default: 4.5, min: 0, max: 100, step: 0.01, help: 'The APR if you chose "APY from APR", or the APY if you chose "APR from APY".' },
  { id: 'freq', label: 'Compounding', type: 'select', default: '365', options: FREQS.map(({ value, label }) => ({ value, label })), help: 'How often interest is added to the balance. Check your account terms; daily and monthly are common.' },
  { id: 'deposit', label: 'Deposit (optional)', type: 'number', prefix: '$', default: 10000, min: 0, step: 100, help: 'Used to show the interest after one year. Enter 0 to skip.' },
];

const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

export function calculate({ mode = 'toApy', rate, freq = '365', deposit } = {}) {
  const f = FREQS.find((x) => x.value === String(freq));
  if (!f) return { error: 'Please choose how often interest is compounded.' };
  if (mode !== 'toApy' && mode !== 'toApr') return { error: 'Please choose what you want to find.' };
  if (!Number.isFinite(rate)) return { error: 'Please enter a rate.' };
  if (rate < 0 || rate > 100) return { error: 'The rate must be between 0% and 100%.' };
  const dep = Number.isFinite(deposit) ? deposit : 0;
  if (dep < 0) return { error: 'The deposit cannot be negative.' };
  if (dep > 1e10) return { error: 'Please enter a deposit up to 10,000,000,000.' };

  const r = rate / 100;
  const m = f.m;
  let apr;
  let apy;
  if (mode === 'toApy') {
    apr = r;
    apy = m === Infinity ? Math.expm1(r) : Math.expm1(m * Math.log1p(r / m));
  } else {
    apy = r;
    apr = m === Infinity ? Math.log1p(r) : m * Math.expm1(Math.log1p(r) / m);
  }
  const pct = (v) => ({ value: Math.round(v * 1e6) / 1e4, digits: 4, unit: '%' });
  const diff = apy - apr;
  const items = [];
  if (mode === 'toApy') {
    items.push({ label: 'APY', ...pct(apy), primary: true });
    items.push({ label: 'APR (your input)', ...pct(apr) });
  } else {
    items.push({ label: 'APR', ...pct(apr), primary: true });
    items.push({ label: 'APY (your input)', ...pct(apy) });
  }
  items.push({ label: 'Extra yearly yield from compounding', ...pct(diff) });
  if (dep > 0) {
    items.push({ label: 'Interest after 1 year on your deposit', value: round2(dep * apy), digits: 2, prefix: '$' });
    items.push({ label: 'Balance after 1 year', value: round2(dep * (1 + apy)), digits: 2, prefix: '$' });
  }

  const rows = FREQS.map((x) => {
    const a = x.m === Infinity ? Math.expm1(apr) : Math.expm1(x.m * Math.log1p(apr / x.m));
    return [x.label, { value: Math.round(a * 1e6) / 1e4, digits: 4, unit: '%' }];
  });

  const notes = [
    'APY is the yield over one year with compounding. It assumes the rate stays the same and you leave the interest in the account.',
    'In APR-from-APY mode, the table uses the APR shown above. The table shows the APY the same APR would give under each compounding schedule.',
    'Banks follow Regulation DD for the APY they advertise, so your bank\'s figure can differ slightly from this estimate.',
  ];
  return {
    items,
    table: { caption: 'Same APR, different compounding', collapsible: true, headers: ['Compounding', 'APY'], rows },
    notes,
  };
}
