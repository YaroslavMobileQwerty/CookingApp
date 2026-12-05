import type { Quantity, Unit } from './types';

const METRIC_PAIRS: readonly { small: Unit; large: Unit }[] = [
  { small: 'g', large: 'kg' },
  { small: 'ml', large: 'l' },
];

const RATIO = 1000;

// Writes a metric amount in the unit a cook would say: 1500 g → 1.5 kg, 0.25 l → 250 ml.
// Other units are returned unchanged.
export const normalizeMetric = (quantity: Quantity): Quantity => {
  const { amount, unit } = quantity;
  if (amount === null) return quantity;

  for (const { small, large } of METRIC_PAIRS) {
    if (unit === small && amount >= RATIO) return { amount: amount / RATIO, unit: large };
    if (unit === large && amount < 1) return { amount: amount * RATIO, unit: small };
  }
  return quantity;
};
