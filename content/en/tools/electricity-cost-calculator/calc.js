// Electricity cost calculator: watts x hours / 1000 = kWh, then kWh x rate.
// Costs are rounded to the nearest cent for each period separately.

export const inputs = [
  { id: 'watts', label: 'Power of the device', type: 'number', unit: ' watts', default: 1500, min: 1, step: 1, help: 'Look for the wattage on the label or in the manual.' },
  { id: 'quantity', label: 'Number of devices', type: 'number', default: 1, min: 1, max: 1000, step: 1 },
  { id: 'hours', label: 'Hours of use per day', type: 'number', unit: ' hours', default: 3, min: 0, max: 24, step: 0.25 },
  { id: 'days', label: 'Days of use per year', type: 'number', unit: ' days', default: 365, min: 1, max: 366, step: 1, help: 'Use 365 for every day. A window fan used 120 days a year would be 120.' },
  { id: 'rate', label: 'Electricity price', type: 'number', unit: ' cents per kWh', default: 18.17, min: 0, step: 0.01, help: 'Find it on your bill. The U.S. average for homes was 18.17 cents in September 2026 (EIA).' },
];

const MAX_WATTS = 1e7;

export function calculate({ watts, quantity, hours, days, rate }) {
  if (![watts, quantity, hours, days, rate].every(Number.isFinite)) return { error: 'Please enter a number in each field.' };
  if (watts <= 0) return { error: 'The power must be greater than 0 watts.' };
  if (watts > MAX_WATTS) return { error: 'The power is too large. Please enter 10,000,000 watts or less.' };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) return { error: 'The number of devices must be a whole number from 1 to 1,000.' };
  if (hours < 0 || hours > 24) return { error: 'Hours of use per day must be between 0 and 24.' };
  if (!Number.isInteger(days) || days < 1 || days > 366) return { error: 'Days of use per year must be a whole number from 1 to 366.' };
  if (rate < 0) return { error: 'The electricity price cannot be negative.' };
  if (rate > 10000) return { error: 'The price is too large. Enter it in cents per kWh, for example 18.17.' };

  const kwhDay = (watts * quantity * hours) / 1000;
  const kwhYear = kwhDay * days;
  const kwhMonth = kwhYear / 12;
  const cents = (kwh) => Math.round(kwh * rate) / 100; // dollars, nearest cent
  const money = (kwh) => ({ value: cents(kwh), digits: 2, prefix: '$' });
  const kwh = (v) => ({ value: Math.round(v * 1000) / 1000, digits: 2, unit: ' kWh' });

  const items = [
    { label: 'Cost per year', ...money(kwhYear), primary: true },
    { label: 'Cost per month (average)', ...money(kwhMonth) },
    { label: 'Cost per day of use', ...money(kwhDay) },
    { label: 'Cost per hour of use', ...money((watts * quantity) / 1000) },
    { label: 'Energy per day of use', ...kwh(kwhDay) },
    { label: 'Energy per year', ...kwh(kwhYear) },
  ];

  const notes = [
    'Energy (kWh) = watts x number of devices x hours / 1,000. Cost = kWh x price per kWh. The monthly figure is the yearly cost divided by 12.',
    'Each cost is rounded to the nearest cent on its own, so the monthly figure times 12 can differ from the yearly figure by a few cents.',
  ];
  if (hours === 0) notes.push('With 0 hours of use, the device uses no energy in this estimate. Devices that stay plugged in can still draw standby power.');
  if (rate === 0) notes.push('A price of 0 gives a cost of $0.00. Enter the price from your bill for a real estimate.');
  notes.push('Devices with motors or heaters, such as refrigerators and air conditioners, cycle on and off. Their label wattage is the maximum, so the real cost is usually lower.');
  notes.push('Your bill may add fixed fees, taxes, and tiered or time-of-use prices that this estimate does not include.');
  return { items, notes };
}
