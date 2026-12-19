// Square footage of rectangular rooms. 1 foot = 0.3048 m exactly (NIST SP 811), so 1 sq ft = 0.09290304 sq m exactly.
// Areas are computed unrounded; only the displayed results are rounded (to 2 decimals).

export const inputs = [
  {
    id: 'unit',
    label: 'Measurements are in',
    type: 'select',
    default: 'ft',
    options: [
      { value: 'ft', label: 'Feet' },
      { value: 'in', label: 'Inches' },
      { value: 'm', label: 'Meters' },
    ],
  },
  { id: 'l1', label: 'Room 1 length', type: 'number', default: 12, min: 0, step: 0.1, help: 'Use the unit chosen above. For 10 ft 6 in, enter 10.5 (feet) or 126 (inches).' },
  { id: 'w1', label: 'Room 1 width', type: 'number', default: 10, min: 0, step: 0.1 },
  { id: 'l2', label: 'Room 2 length (optional)', type: 'number', default: '', min: 0, step: 0.1 },
  { id: 'w2', label: 'Room 2 width (optional)', type: 'number', default: '', min: 0, step: 0.1 },
  { id: 'l3', label: 'Room 3 length (optional)', type: 'number', default: '', min: 0, step: 0.1 },
  { id: 'w3', label: 'Room 3 width (optional)', type: 'number', default: '', min: 0, step: 0.1 },
  {
    id: 'waste',
    label: 'Extra material for waste',
    type: 'number',
    unit: '%',
    default: 0,
    min: 0,
    step: 1,
    help: 'Flooring and tile buyers often add some extra for cuts. Leave at 0 if you only want the area.',
  },
];

const FT_PER = { ft: 1, in: 1 / 12, m: 1 / 0.3048 };
const SQM_PER_SQFT = 0.09290304;
const round = (v, p) => Math.round(Number((v * 10 ** p).toPrecision(14))) / 10 ** p;

export function calculate({ unit, l1, w1, l2, w2, l3, w3, waste }) {
  const f = FT_PER[unit];
  if (!f) return { error: 'Please choose feet, inches or meters.' };
  const wasteP = Number.isFinite(waste) ? waste : 0;
  if (wasteP < 0 || wasteP > 100) return { error: 'Waste must be between 0% and 100%.' };
  const pairs = [[l1, w1], [l2, w2], [l3, w3]];
  let total = 0;
  const rows = [];
  for (let i = 0; i < pairs.length; i++) {
    const [l, w] = pairs[i];
    const hasL = Number.isFinite(l);
    const hasW = Number.isFinite(w);
    if (!hasL && !hasW) {
      if (i === 0) return { error: 'Please enter the length and width of Room 1.' };
      continue;
    }
    if (hasL !== hasW) return { error: `Room ${i + 1} needs both a length and a width.` };
    if (l < 0 || w < 0) return { error: 'Lengths and widths cannot be negative.' };
    if (l > 1e6 || w > 1e6) return { error: 'That size is too large. Please check the numbers.' };
    const sqft = l * f * (w * f);
    total += sqft;
    rows.push([`Room ${i + 1}`, round(sqft, 2), round(sqft * SQM_PER_SQFT, 2)]);
  }
  const withWaste = total * (1 + wasteP / 100);
  const items = [
    { label: 'Total area', value: round(total, 2), digits: 2, unit: ' sq ft', primary: true },
    { label: 'Square meters', value: round(total * SQM_PER_SQFT, 2), digits: 2, unit: ' sq m' },
    { label: 'Square yards', value: round(total / 9, 2), digits: 2, unit: ' sq yd' },
  ];
  if (wasteP > 0) items.push({ label: 'Area with waste added', value: round(withWaste, 2), digits: 2, unit: ' sq ft' });
  const result = {
    items,
    notes: [
      'Area of a rectangle is length times width. 1 foot is exactly 0.3048 meters, so 1 square foot is exactly 0.09290304 square meters.',
      'Results are rounded to 2 decimal places only at the end. Irregular rooms should be split into rectangles and added up.',
    ],
  };
  if (rows.length > 1) {
    result.table = { caption: 'Area by room', headers: ['Room', 'Square feet', 'Square meters'], rows };
  }
  return result;
}
