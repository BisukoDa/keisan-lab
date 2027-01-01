// Rule of 72 calculator: years to double (shortcut vs. exact) and the rate needed to double.
// Assumes interest compounds once a year at a constant rate. Exact years = ln(2) / ln(1 + r).
// Required rate = 2^(1/years) - 1. The shortcut is 72 / rate (%).

const CURRENCIES = [
  { value: 'USD', label: 'US dollar ($)', symbol: '$' },
  { value: 'EUR', label: 'Euro (€)', symbol: '€' },
  { value: 'GBP', label: 'British pound (£)', symbol: '£' },
  { value: 'CAD', label: 'Canadian dollar (C$)', symbol: 'C$' },
  { value: 'AUD', label: 'Australian dollar (A$)', symbol: 'A$' },
];

export const inputs = [
  {
    id: 'mode', label: 'What do you want to find?', type: 'select', default: 'years',
    options: [
      { value: 'years', label: 'Years to double, from a rate of return' },
      { value: 'rate', label: 'Rate needed, from a number of years' },
    ],
  },
  { id: 'rate', label: 'Annual rate of return', type: 'number', unit: '%', default: 6, min: 0.01, max: 100, step: 0.1, help: 'Assumed to be the same every year. Enter 6 for 6%.', showIf: { mode: 'years' } },
  { id: 'years', label: 'Years you want to double in', type: 'number', unit: ' years', default: 10, min: 0.1, max: 200, step: 1, showIf: { mode: 'rate' } },
  { id: 'currency', label: 'Currency symbol', type: 'select', default: 'USD', options: CURRENCIES.map(({ value, label }) => ({ value, label })), help: 'Only changes the symbol shown. No conversion is done.' },
  { id: 'principal', label: 'Starting amount', type: 'number', default: 10000, min: 1, max: 1e10, step: 100, help: 'Used only to show what the doubled amount would be.' },
];

const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

export function exactYears(ratePercent) {
  return Math.log(2) / Math.log1p(ratePercent / 100);
}

export function requiredRate(years) {
  return (2 ** (1 / years) - 1) * 100;
}

const yrs = (n) => (n === 1 ? ' year' : ' years');

export function calculate({ mode, rate, years, currency = 'USD', principal } = {}) {
  const cur = CURRENCIES.find((c) => c.value === currency);
  if (!cur) return { error: 'Please choose a currency.' };
  if (!['years', 'rate'].includes(mode)) return { error: 'Please choose what you want to find.' };
  if (!Number.isFinite(principal) || principal < 1 || principal > 1e10) return { error: 'Please enter a starting amount between 1 and 10,000,000,000.' };

  let r;
  let exact;
  if (mode === 'years') {
    if (!Number.isFinite(rate)) return { error: 'Please enter the annual rate of return as a number.' };
    if (rate < 0.01 || rate > 100) return { error: 'The rate must be between 0.01% and 100%.' };
    r = rate;
    exact = exactYears(r);
  } else {
    if (!Number.isFinite(years)) return { error: 'Please enter the number of years as a number.' };
    if (years < 0.1 || years > 200) return { error: 'The number of years must be between 0.1 and 200.' };
    exact = years;
    r = requiredRate(years);
  }
  const shortcut = 72 / r;
  const prefix = cur.symbol;
  const doubled = { label: 'Starting amount doubled', value: round2(principal * 2), digits: 2, prefix };

  const items = mode === 'years'
    ? [
        { label: 'Years to double (exact)', value: round2(exact), digits: 2, unit: yrs(round2(exact)), primary: true },
        { label: 'Years to double (Rule of 72: 72 ÷ rate)', value: round2(shortcut), digits: 2, unit: yrs(round2(shortcut)) },
        { label: 'Difference (rule minus exact)', value: round2(shortcut - exact), digits: 2, unit: yrs(Math.abs(round2(shortcut - exact))) },
        doubled,
      ]
    : [
        { label: 'Annual rate needed (exact)', value: r, digits: 3, unit: '%', primary: true },
        { label: 'Rate from the Rule of 72 (72 ÷ years)', value: 72 / exact, digits: 3, unit: '%' },
        doubled,
      ];

  const rows = [1, 2, 3, 4, 6, 8, 10, 12].map((x) => [`${x}%`, { value: round2(72 / x), digits: 2 }, { value: round2(exactYears(x)), digits: 2 }]);

  return {
    items,
    table: { caption: 'Rule of 72 vs. exact doubling time', collapsible: true, headers: ['Annual rate', 'Rule of 72 (years)', 'Exact (years)'], rows },
    notes: [
      'Assumes interest compounds once a year at the same rate every year. Real returns change from year to year, are not guaranteed, and can be negative.',
      'Taxes, fees and inflation are not included. Results are rounded only for display.',
      'The Rule of 72 is a mental-math shortcut. It is closest at moderate rates (around 6% to 10%) and drifts away from the exact answer at very low or very high rates.',
    ],
  };
}
