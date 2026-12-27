/**
 * Baseline weak-PIN check for the 4-digit PINs used to sign in. Rejects
 * all-same-digit PINs and strictly sequential runs (ascending or
 * descending). Anything that isn't a 4-digit numeric string is also
 * treated as weak, so this fails closed on malformed input.
 *
 * This is a starting rule, not an exhaustive blocklist — it can be
 * extended later (e.g. a list of common PINs) if wanted.
 */
export function isWeakPin(pin: string): boolean {
  if (!/^\d{4}$/.test(pin)) return true;

  const digits = pin.split('').map(Number);

  const allSameDigit = digits.every((d) => d === digits[0]);
  if (allSameDigit) return true;

  const ascending = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
  const descending = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);

  return ascending || descending;
}
