// Kilometers to miles and back. 1 international mile = 1.609344 km exactly (NIST SP 811; 1 yard = 0.9144 m, 1 mile = 1,760 yards).
// Results are rounded only at the end, to the decimal places chosen.

export const inputs = [
  {
    id: 'mode',
    label: 'Convert',
    type: 'select',
    default: 'kmToMi',
    options: [
      { value: 'kmToMi', label: 'Kilometers to miles' },
      { value: 'miToKm', label: 'Miles to kilometers' },
    ],
  },
  { id: 'km', label: 'Kilometers', type: 'number', default: 10, min: 0, step: 0.1, showIf: { mode: 'kmToMi' } },
  { id: 'mi', label: 'Miles', type: 'number', default: 26.2, min: 0, step: 0.1, showIf: { mode: 'miToKm' } },
  {
    id: 'places',
    label: 'Decimal places',
    type: 'select',
    default: '2',
    options: [
      { value: '0', label: '0' },
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' },
    ],
  },
];

const KM_PER_MILE = 1.609344;
const round = (v, p) => Math.round(Number((v * 10 ** p).toPrecision(14))) / 10 ** p;
const miUnit = (v) => (v === 1 ? ' mile' : ' miles');
const kmUnit = (v) => (v === 1 ? ' kilometer' : ' kilometers');

export function calculate({ mode, km, mi, places }) {
  const p = Number(places);
  if (![0, 1, 2, 3, 4].includes(p)) return { error: 'Please choose 0 to 4 decimal places.' };
  const notes = [
    'One international mile is defined as exactly 1.609344 kilometers (1,609.344 meters), so the conversion factor is exact.',
    'Results are rounded to the decimal places you chose, only at the very end.',
    'The same factor converts speed: km/h to mph works exactly like kilometers to miles.',
  ];
  if (mode === 'kmToMi') {
    if (!Number.isFinite(km)) return { error: 'Please enter a distance in kilometers.' };
    if (km < 0) return { error: 'Distance cannot be negative.' };
    if (km > 1e9) return { error: 'That distance is too large. Please check the number.' };
    const m = km / KM_PER_MILE;
    return {
      items: [
        { label: 'Miles', value: round(m, p), digits: p, unit: miUnit(round(m, p)), primary: true },
        { label: 'Feet', value: round(m * 5280, Math.min(p, 1)), digits: Math.min(p, 1), unit: ' ft' },
        { label: 'Meters', value: round(km * 1000, Math.min(p, 1)), digits: Math.min(p, 1), unit: ' m' },
      ],
      notes,
    };
  }
  if (!Number.isFinite(mi)) return { error: 'Please enter a distance in miles.' };
  if (mi < 0) return { error: 'Distance cannot be negative.' };
  if (mi > 1e9) return { error: 'That distance is too large. Please check the number.' };
  const k = mi * KM_PER_MILE;
  return {
    items: [
      { label: 'Kilometers', value: round(k, p), digits: p, unit: kmUnit(round(k, p)), primary: true },
      { label: 'Meters', value: round(k * 1000, Math.min(p, 1)), digits: Math.min(p, 1), unit: ' m' },
      { label: 'Feet', value: round(mi * 5280, Math.min(p, 1)), digits: Math.min(p, 1), unit: ' ft' },
    ],
    notes,
  };
}
