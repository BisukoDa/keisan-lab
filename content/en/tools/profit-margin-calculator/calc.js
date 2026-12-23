// Profit margin and markup calculator: margin and markup from cost and price, or the price needed for a target margin or markup.
// Money math is done in integer cents; percents are held in thousandths of a percent.
// Prices are rounded to the nearest cent, with half a cent rounded up.

export const inputs = [
  {
    id: 'mode',
    label: 'What do you want to calculate?',
    type: 'select',
    default: 'prices',
    options: [
      { value: 'prices', label: 'Margin and markup (cost and selling price → percents)' },
      { value: 'margin', label: 'Selling price for a target margin (cost and margin → price)' },
      { value: 'markup', label: 'Selling price for a target markup (cost and markup → price)' },
    ],
  },
  { id: 'cost', label: 'Cost per item', type: 'number', prefix: '$', default: 60, min: 0, step: 0.01, help: 'What it costs you to buy or make one item.' },
  { id: 'price', label: 'Selling price', type: 'number', prefix: '$', default: 100, min: 0, step: 0.01, showIf: { mode: 'prices' } },
  { id: 'margin', label: 'Target profit margin', type: 'number', unit: '%', default: 40, min: 0, max: 99.999, step: 0.001, help: 'Profit as a share of the selling price.', showIf: { mode: 'margin' } },
  { id: 'markup', label: 'Target markup', type: 'number', unit: '%', default: 50, min: 0, step: 0.001, help: 'Profit as a share of your cost.', showIf: { mode: 'markup' } },
];

const toCents = (v) => Math.round(v * 100);
const SCALE = 100000n;
const divRound = (num, den) => Number((num * 2n + den) / (den * 2n));
const pct = (num, den) => Number(((num / den) * 100).toFixed(2));

export function calculate({ mode, cost, price, margin, markup }) {
  const bad = (v) => !Number.isFinite(v);
  if (mode !== 'prices' && mode !== 'margin' && mode !== 'markup') return { error: 'Please choose what you want to calculate.' };
  if (bad(cost)) return { error: 'Please enter the cost per item.' };
  if (cost <= 0) return { error: 'The cost must be greater than zero.' };
  if (cost > 1e7) return { error: 'The cost is too large. Please keep it at $10,000,000 or less.' };
  const c = toCents(cost);
  if (c === 0) return { error: 'The cost must be at least $0.01.' };

  let p;
  if (mode === 'prices') {
    if (bad(price)) return { error: 'Please enter the selling price.' };
    if (price <= 0) return { error: 'The selling price must be greater than zero.' };
    if (price > 1e7) return { error: 'The price is too large. Please keep it at $10,000,000 or less.' };
    p = toCents(price);
    if (p === 0) return { error: 'The selling price must be at least $0.01.' };
  } else if (mode === 'margin') {
    if (bad(margin)) return { error: 'Please enter the target margin.' };
    const mt = Math.round(margin * 1000);
    if (margin < 0 || mt >= 100000) return { error: 'The margin must be at least 0% and no more than 99.999%. A 100% margin would need an infinite price.' };
    p = divRound(BigInt(c) * SCALE, SCALE - BigInt(mt));
  } else {
    if (bad(markup)) return { error: 'Please enter the target markup.' };
    if (markup < 0) return { error: 'The markup cannot be negative.' };
    if (markup > 1e5) return { error: 'Please enter a markup of 100,000% or less.' };
    p = divRound(BigInt(c) * (SCALE + BigInt(Math.round(markup * 1000))), SCALE);
  }
  if (p > 1e9) return { error: 'The resulting price is too large. Please use smaller numbers.' };

  const profit = p - c;
  const m = pct(profit, p);
  const mk = pct(profit, c);
  const notes = [
    'Margin is profit divided by the selling price. Markup is profit divided by cost. When there is a profit, the same profit gives a smaller margin than markup.',
    'Percents are shown to two decimal places. Prices are in whole cents, rounded half up. Taxes, shipping and other business expenses are not included.',
  ];
  if (profit < 0) notes.push('The selling price is below cost, so this sale loses money. Margin and markup are negative.');
  const money = (v, primary) => ({ label: v.label, value: v.cents / 100, prefix: '$', digits: 2, ...(primary ? { primary: true } : {}) });
  const items = [];
  if (mode === 'prices') {
    items.push({ label: 'Profit margin', value: m, digits: 2, unit: '%', primary: true });
    items.push({ label: 'Markup', value: mk, digits: 2, unit: '%' });
    items.push(money({ label: 'Profit per item', cents: profit }));
  } else {
    items.push(money({ label: 'Selling price', cents: p }, true));
    items.push(money({ label: 'Profit per item', cents: profit }));
    items.push(mode === 'margin' ? { label: 'Markup', value: mk, digits: 2, unit: '%' } : { label: 'Profit margin', value: m, digits: 2, unit: '%' });
  }
  return { items, notes };
}
