import { formatMoney, type MinorUnits } from "../domain";

export function Money({ amount, currency = "USD" }: { amount: MinorUnits; currency?: string }) {
  return <span className="tabular-nums">{formatMoney(amount, currency)}</span>;
}
