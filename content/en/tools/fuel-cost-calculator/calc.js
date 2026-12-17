// Gas cost calculator: gallons used = miles / mpg, cost = gallons x price per gallon.
// Metric mode: liters used = km x (L/100 km) / 100, cost = liters x price per liter.
// Money is rounded to the nearest cent for each figure separately.

export const inputs = [
  { id: 'units', label: 'Units', type: 'select', default: 'us', options: [
    { value: 'us', label: 'Miles, mpg, price per gallon' },
    { value: 'metric', label: 'Kilometers, L/100 km, price per liter' },
  ] },
  { id: 'distance', label: 'Trip distance (one way)', type: 'number', default: 250, min: 0.1, step: 1, help: 'Miles in U.S. units, kilometers in metric units.' },
  { id: 'trip', label: 'Trip type', type: 'select', default: 'one', options: [
    { value: 'one', label: 'One way' },
    { value: 'round', label: 'Round trip (distance counted twice)' },
  ] },
  { id: 'mpg', label: 'Fuel economy', type: 'number', unit: ' mpg', default: 28, min: 0.1, step: 0.1, showIf: { units: 'us' }, help: 'Combined miles per gallon. Find your car on fueleconomy.gov.' },
  { id: 'lper100', label: 'Fuel consumption', type: 'number', unit: ' L/100 km', default: 8.4, min: 0.1, step: 0.1, showIf: { units: 'metric' }, help: 'Liters used per 100 kilometers.' },
  { id: 'price', label: 'Price per gallon', type: 'number', prefix: '$', default: 3.39, min: 0, step: 0.01, showIf: { units: 'us' }, help: 'The U.S. average for regular gas was about $3.39 in mid-December 2026 (EIA).' },
  { id: 'priceL', label: 'Price per liter', type: 'number', prefix: '$', default: 1.2, min: 0, step: 0.01, showIf: { units: 'metric' } },
  { id: 'people', label: 'People sharing the cost', type: 'number', default: 1, min: 1, max: 20, step: 1 },
];

const MAX_DISTANCE = 1e6;

export function calculate({ units, distance, trip, mpg, lper100, price, priceL, people }) {
  const metric = units === 'metric';
  const eff = metric ? lper100 : mpg;
  const unitPrice = metric ? priceL : price;
  if (![distance, eff, unitPrice, people].every(Number.isFinite)) return { error: 'Please enter a number in each field.' };
  if (distance <= 0) return { error: 'The trip distance must be greater than 0.' };
  if (distance > MAX_DISTANCE) return { error: 'The distance is too large. Please enter 1,000,000 or less.' };
  if (eff <= 0) return { error: metric ? 'Fuel consumption must be greater than 0 L/100 km.' : 'Fuel economy must be greater than 0 mpg.' };
  if (eff > 1000) return { error: 'The fuel economy or consumption value is too large. Please check it.' };
  if (unitPrice < 0) return { error: 'The fuel price cannot be negative.' };
  if (unitPrice > 1000) return { error: 'The fuel price is too large. Enter the price for one gallon or one liter.' };
  if (!Number.isInteger(people) || people < 1 || people > 20) return { error: 'The number of people must be a whole number from 1 to 20.' };

  const dist = trip === 'round' ? distance * 2 : distance;
  const fuel = metric ? (dist * eff) / 100 : dist / eff; // liters or gallons
  const cents = (v) => Math.round(v * 100) / 100;
  const total = cents(fuel * unitPrice);
  const perDistPrecise = Math.round(unitPrice * (metric ? eff / 100 : 1 / eff) * 1000) / 1000;
  const fuelRounded = Math.round(fuel * 100) / 100;

  const items = [
    { label: 'Total fuel cost', value: total, digits: 2, prefix: '$', primary: true },
  ];
  if (people > 1) items.push({ label: 'Cost per person', value: cents(fuel * unitPrice / people), digits: 2, prefix: '$' });
  items.push(
    { label: 'Fuel needed', value: fuelRounded, digits: 2, unit: metric ? (fuelRounded === 1 ? ' liter' : ' liters') : (fuelRounded === 1 ? ' gallon' : ' gallons') },
    { label: metric ? 'Cost per kilometer' : 'Cost per mile', value: perDistPrecise, digits: 3, prefix: '$' },
    { label: 'Distance counted', value: Math.round(dist * 100) / 100, digits: 1, unit: metric ? ' km' : (dist === 1 ? ' mile' : ' miles') },
  );

  const notes = [
    metric
      ? 'Liters used = distance x (L/100 km) / 100. Cost = liters x price per liter.'
      : 'Gallons used = miles / mpg. Cost = gallons x price per gallon (U.S. gallons).',
    'Each dollar figure is rounded to the nearest cent on its own, so the per-person amounts times the number of people can differ from the total by a few cents.',
    'Real fuel use depends on speed, traffic, weather, cargo and how you drive. Highway driving at high speed, cold weather and heavy loads usually raise the cost.',
  ];
  if (unitPrice === 0) notes.push('A price of 0 gives a cost of $0.00. Enter the price shown at the pump for a real estimate.');
  return { items, notes };
}
