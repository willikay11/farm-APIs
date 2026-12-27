/**
 * Kilos are represented as integer tenths of a kilo (16.5kg -> 165) and
 * money as integer whole shillings, per the project's "no floats for
 * money or kilos" rule.
 */
export interface CalculatePluckingPayInput {
  /** Kilos picked, in tenths of a kg. */
  kgTenths: number;
  /** The free kilos (the owner's share) before pay starts, in tenths of a kg. */
  freeKgTenths: number;
  /** KES paid per whole kg above the free amount. */
  ratePerKg: number;
}

/**
 * Pay for one day's picking: nothing for the free kilos, then ratePerKg
 * for every kg above that, rounded to the nearest whole shilling.
 */
export function calculatePluckingPay({
  kgTenths,
  freeKgTenths,
  ratePerKg,
}: CalculatePluckingPayInput): number {
  const excessKgTenths = kgTenths - freeKgTenths;

  if (excessKgTenths <= 0) return 0;

  return Math.round((excessKgTenths * ratePerKg) / 10);
}
