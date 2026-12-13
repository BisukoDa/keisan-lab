// Home affordability calculator (28/36 rule of thumb). All money math is done in whole cents.

export const inputs = [
  { id: 'income', label: 'Gross annual income (before taxes)', type: 'number', prefix: '$', default: 90000, min: 0, step: 1000, help: 'Total pay before taxes. Add a co-borrower\'s income if you apply together.' },
  { id: 'debts', label: 'Other monthly debt payments', type: 'number', prefix: '$', default: 400, min: 0, step: 25, help: 'Car loans, student loans, credit card minimums. Do not include rent or groceries.' },
  { id: 'down', label: 'Down payment you have', type: 'number', prefix: '$', default: 40000, min: 0, step: 1000 },
  { id: 'rate', label: 'Interest rate (annual)', type: 'number', unit: '%', default: 6.5, min: 0, max: 20, step: 0.01 },
  {
    id: 'term', label: 'Loan term', type: 'select', default: '30',
    options: [{ value: '30', label: '30 years' }, { value: '20', label: '20 years' }, { value: '15', label: '15 years' }],
  },
  { id: 'taxRate', label: 'Property tax (per year)', type: 'number', unit: '% of price', default: 1.1, min: 0, max: 5, step: 0.05, help: 'Example only. Rates differ by county, so check your local tax office.' },
  { id: 'insurance', label: 'Homeowners insurance (per year)', type: 'number', prefix: '$', default: 1500, min: 0, step: 100, help: 'Example only. Ask an insurer for a quote.' },
  { id: 'hoa', label: 'HOA dues (per month)', type: 'number', prefix: '$', default: 0, min: 0, step: 10 },
  { id: 'frontPct', label: 'Housing limit (share of gross monthly income)', type: 'number', unit: '%', default: 28, min: 1, max: 60, step: 1 },
  { id: 'backPct', label: 'Total debt limit (share of gross monthly income)', type: 'number', unit: '%', default: 36, min: 1, max: 70, step: 1 },
];

const toCents = (d) => Math.round(d * 100);

export function calculate({ income, debts, down, rate, term, taxRate, insurance, hoa, frontPct, backPct }) {
  const years = Number(term);
  if (term === '' || term == null || ![15, 20, 30].includes(years)) return { error: 'Please choose a loan term of 15, 20 or 30 years.' };
  if (![income, debts, down, rate, taxRate, insurance, hoa, frontPct, backPct].every(Number.isFinite) || !Number.isFinite(years)) {
    return { error: 'Please enter a number in each field.' };
  }
  if (income <= 0) return { error: 'Gross annual income must be greater than $0.' };
  if (income > 1e8 || debts > 1e7 || down > 1e9 || insurance > 1e7 || hoa > 1e7) return { error: 'An amount is too large. Please check the numbers.' };
  if (debts < 0 || down < 0 || insurance < 0 || hoa < 0) return { error: 'Amounts cannot be negative.' };
  if (rate < 0 || rate > 20) return { error: 'Interest rate must be between 0% and 20%.' };
  if (taxRate < 0 || taxRate > 5) return { error: 'Property tax rate must be between 0% and 5%.' };
  if (frontPct < 1 || frontPct > 60 || backPct < 1 || backPct > 70) return { error: 'Check the limits: housing 1–60%, total debt 1–70%.' };

  const monthlyIncomeC = Math.round(toCents(income) / 12);
  const debtsC = toCents(debts);
  const byFrontC = Math.round((monthlyIncomeC * frontPct) / 100);
  const byBackC = Math.round((monthlyIncomeC * backPct) / 100) - debtsC;
  const budgetC = Math.min(byFrontC, byBackC);
  if (budgetC <= 0) {
    return { error: 'Your other debts already use up the total debt limit, so there is no room left for a housing payment. Lower the debts or raise the limit to see a result.' };
  }
  const fixedC = Math.round(toCents(insurance) / 12) + toCents(hoa);
  const availC = budgetC - fixedC; // left for principal, interest and property tax
  if (availC <= 0) {
    return { error: 'Insurance and HOA dues alone use up your housing budget. Lower them or raise the limits.' };
  }

  const n = years * 12;
  const i = rate / 100 / 12;
  const factor = i === 0 ? 1 / n : (i * (1 + i) ** n) / ((1 + i) ** n - 1); // payment per $1 borrowed
  const t = taxRate / 100 / 12; // property tax per $1 of price, per month
  const downC = toCents(down);

  let priceC = Math.floor((availC + downC * factor) / (factor + t));
  let capped = false;
  if (priceC <= downC) {
    // The budget is too small to need a loan: the price is limited by tax alone.
    capped = true;
    priceC = t > 0 ? Math.floor(availC / t) : downC;
  }
  const loanC = Math.max(0, priceC - downC);
  const piC = Math.round(loanC * factor);
  const taxC = Math.round(priceC * t);
  const totalC = piC + taxC + fixedC;
  const binding = byFrontC <= byBackC ? `your ${frontPct}% housing limit` : `your ${backPct}% total debt limit`;
  const pctDown = priceC > 0 ? Math.min(100, Math.round((downC / priceC) * 1000) / 10) : 0;

  const items = [
    { label: 'Estimated home price you could afford', value: priceC / 100, prefix: '$', digits: 0, primary: true },
    { label: 'Loan amount', value: loanC / 100, prefix: '$', digits: 0 },
    { label: 'Monthly housing budget', value: budgetC / 100, prefix: '$', digits: 2 },
    { label: 'Principal and interest (per month)', value: piC / 100, prefix: '$', digits: 2 },
    { label: 'Property tax (per month)', value: taxC / 100, prefix: '$', digits: 2 },
    { label: 'Insurance and HOA (per month)', value: fixedC / 100, prefix: '$', digits: 2 },
    { label: 'Total monthly housing payment', value: totalC / 100, prefix: '$', digits: 2 },
    { label: 'Down payment as a share of price', value: pctDown, digits: 1, unit: '%' },
  ];
  const notes = [
    `The budget is set by ${binding}: the smaller of (monthly income × ${frontPct}%) and (monthly income × ${backPct}% − other debts).`,
    'Property tax is estimated as a percent of the price; insurance and HOA are fixed amounts you enter. PMI (private mortgage insurance), closing costs and upkeep are not included, so a down payment under 20% lowers what you can really afford.',
    'Amounts are rounded to the cent. This is a planning estimate, not a loan offer, approval or financial advice. Lenders set their own limits.',
  ];
  if (capped) notes.push('Your down payment is larger than the price this monthly budget can support, so no loan is needed. The price shown is the most whose property tax, insurance and HOA dues fit your budget; only part of your down payment would be used.');
  return { items, notes };
}
