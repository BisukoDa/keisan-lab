// Unit price calculator: compare two packages by price per ounce, pound, fluid ounce, 100 g, 100 mL or each.
// Prices are held in integer cents. Unit prices are rounded the way NIST Handbook 130 describes for shelf labels:
// to the nearest cent at $1.00 or more, and to the tenth of a cent below $1.00. The winner is decided before rounding.

const UNITS = {
  oz: { base: 1, label: 'per ounce (oz)', short: 'oz' },
  lb: { base: 1, label: 'per pound (lb)', short: 'lb' },
  floz: { base: 1, label: 'per fluid ounce (fl oz)', short: 'fl oz' },
  g100: { base: 100, label: 'per 100 grams (g)', short: '100 g' },
  ml100: { base: 100, label: 'per 100 milliliters (mL)', short: '100 mL' },
  each: { base: 1, label: 'each (count, sheets, bags)', short: 'each' },
};

export const inputs = [
  {
    id: 'unit',
    label: 'Compare prices',
    type: 'select',
    default: 'oz',
    options: Object.entries(UNITS).map(([value, u]) => ({ value, label: u.label })),
    help: 'Enter both sizes in this same unit (for per 100 g or per 100 mL, enter sizes in grams or milliliters). Convert first if one package uses a different unit (for example, 1 lb = 16 oz).',
  },
  { id: 'priceA', label: 'Package A: price', type: 'number', prefix: '$', default: 3.49, min: 0, step: 0.01 },
  { id: 'sizeA', label: 'Package A: size of one package', type: 'number', default: 12, min: 0, step: 0.01 },
  { id: 'countA', label: 'Package A: number of packages', type: 'number', default: 1, min: 1, step: 1, help: 'Use 1 unless the price covers a multipack, such as a 6-pack of 12 oz cans (size 12, number 6).' },
  { id: 'priceB', label: 'Package B: price', type: 'number', prefix: '$', default: 5.99, min: 0, step: 0.01 },
  { id: 'sizeB', label: 'Package B: size of one package', type: 'number', default: 24, min: 0, step: 0.01 },
  { id: 'countB', label: 'Package B: number of packages', type: 'number', default: 1, min: 1, step: 1 },
];

// Round a dollar unit price: nearest cent at $1 or more, tenth of a cent below $1.
const rnd = (v, k) => Math.round(Number((v * k).toPrecision(12))) / k;
const shelf = (v) => (v >= 1 ? { value: rnd(v, 100), digits: 2 } : { value: rnd(v, 1000), digits: 3 });

export function calculate({ unit, priceA, sizeA, countA, priceB, sizeB, countB }) {
  if (!Object.hasOwn(UNITS, unit)) return { error: 'Please choose a unit.' };
  const u = UNITS[unit];
  if (![priceA, sizeA, countA, priceB, sizeB, countB].every(Number.isFinite)) return { error: 'Please enter a number in every field.' };
  if (priceA < 0 || priceB < 0) return { error: 'Prices cannot be negative.' };
  if (sizeA <= 0 || sizeB <= 0) return { error: 'Each package size must be greater than zero.' };
  if (countA < 1 || countB < 1 || !Number.isInteger(countA) || !Number.isInteger(countB)) return { error: 'The number of packages must be a whole number, 1 or more.' };
  if (priceA > 1e6 || priceB > 1e6) return { error: 'Please enter prices of $1,000,000 or less.' };
  if (sizeA > 1e9 || sizeB > 1e9 || sizeA < 1e-6 || sizeB < 1e-6 || countA > 1e6 || countB > 1e6) return { error: 'Please enter a size between 0.000001 and 1,000,000,000, and up to 1,000,000 packages.' };

  const cA = Math.round(priceA * 100);
  const cB = Math.round(priceB * 100);
  const upA = (cA / 100 / (sizeA * countA)) * u.base;
  const upB = (cB / 100 / (sizeB * countB)) * u.base;
  const a = shelf(upA);
  const b = shelf(upB);
  const same = Number(upA.toPrecision(12)) === Number(upB.toPrecision(12));

  const items = [];
  let verdict;
  if (same) {
    verdict = { label: 'Better value', value: 'Same unit price', primary: true };
  } else {
    const aWins = upA < upB;
    const hi = aWins ? upB : upA;
    const lo = aWins ? upA : upB;
    const pct = Number((((hi - lo) / hi) * 100).toFixed(1));
    verdict = { label: 'Better value', value: (aWins ? 'Package A' : 'Package B'), primary: true };
    items.push(verdict);
    if (pct > 0) items.push({ label: 'Cheaper by', value: pct, digits: 1, unit: '% per unit' });
  }
  if (same) items.push(verdict);
  items.push({ label: `Package A, price ${u.label.startsWith('each') ? 'each' : 'per ' + u.short}`, value: a.value, prefix: '$', digits: a.digits });
  items.push({ label: `Package B, price ${u.label.startsWith('each') ? 'each' : 'per ' + u.short}`, value: b.value, prefix: '$', digits: b.digits });

  const notes = [
    'The better value is decided with the exact unit prices, before rounding. Shown unit prices are rounded to the nearest cent at $1.00 or more and to the tenth of a cent below $1.00.',
    'Prices are rounded to the nearest cent before calculating. Unit price compares cost only. Quality, brand, expiry dates, storage space and how much you will actually use also matter.',
  ];
  if (!same && a.value === b.value && a.digits === b.digits) notes.push('The two rounded unit prices look equal, but package ' + (upA < upB ? 'A' : 'B') + ' is slightly cheaper before rounding.');
  return { items, notes };
}
