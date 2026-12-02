/**
 * Money is ALWAYS an integer count of minor units (cents).
 * Never use floats for money anywhere in this codebase.
 */
export type MinorUnits = number;

/** Convert a display amount (e.g. 20.50) to minor units. */
export function toMinor(major: number): MinorUnits {
  if (!Number.isFinite(major)) {
    throw new Error(`Invalid amount: ${String(major)}`);
  }
  const minor = Math.round(major * 100);
  if (!Number.isSafeInteger(minor)) {
    throw new Error(`Amount out of range: ${String(major)}`);
  }
  return minor;
}

/** Convert minor units to a display number (e.g. 2050 -> 20.5). */
export function toMajor(minor: MinorUnits): number {
  return minor / 100;
}

/** Format minor units as a localized currency string. */
export function formatMoney(minor: MinorUnits, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(minor / 100);
}

/** Sum minor-unit amounts. */
export function sumMoney(amounts: readonly MinorUnits[]): MinorUnits {
  return amounts.reduce((a, b) => a + b, 0);
}

/** Non-negative check for amounts. */
export function isPositiveAmount(minor: MinorUnits): boolean {
  return Number.isSafeInteger(minor) && minor > 0;
}
