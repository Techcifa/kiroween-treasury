import type { Rule, RuleKind } from "./types";

/**
 * Registry of known rule kinds. When adding a new rule kind:
 * 1. add it to `RuleKind` and the `Rule` union in `types.ts`
 * 2. add a case in `engine.ts#checkRule`
 * 3. add it here
 * 4. add unit tests
 * 5. update the Rules Engine table in the root README (a hook reminds you)
 */
export const RULE_KINDS: ReadonlyMap<RuleKind, string> = new Map<RuleKind, string>([
  ["spending-cap", "Caps a single outflow per pot"],
  ["period-limit", "Caps total spent per pot per period (daily/weekly/monthly/all-time)"],
  ["allowed-categories", "Whitelists categories per pot"],
  ["allowed-payees", "Whitelists payees per pot"],
  ["approval-threshold", "Outflows above an amount require N approvals"],
  ["time-lock", "Restricts outflows to a time window (dates, weekdays, hours)"],
]);

export function ruleKinds(): RuleKind[] {
  return [...RULE_KINDS.keys()];
}

/** Group rules by kind, useful for admin views. */
export function rulesByKind(rules: readonly Rule[]): Map<RuleKind, Rule[]> {
  const map = new Map<RuleKind, Rule[]>();
  for (const rule of rules) {
    const list = map.get(rule.kind) ?? [];
    list.push(rule);
    map.set(rule.kind, list);
  }
  return map;
}
