import { formatMoney, periodKey, snapshotKey } from "../domain";
import type { MinorUnits } from "../domain";
import type {
  ApprovalInfo,
  PaymentRequestInput,
  Rule,
  RuleEvaluation,
  Violation,
} from "./types";

/** Spent-per-pot-per-period, keyed "<potId>:<periodKey>" -> minor units. */
export type SpendingSnapshot = Record<string, MinorUnits>;

function appliesTo(rule: Rule, potId: string): boolean {
  return rule.potIds === undefined || rule.potIds.includes(potId);
}

function dayName(day: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day] ?? "?";
}

type CheckOutcome = { violation: Violation | null; requiredApprovals?: number };

/** Check a single rule against a payment. Returns null when the rule passes. */
function checkRule(
  rule: Rule,
  payment: PaymentRequestInput,
  snapshot: SpendingSnapshot,
): CheckOutcome {
  if (!appliesTo(rule, payment.potId)) return { violation: null };

  const fail = (message: string): CheckOutcome => ({
    violation: { ruleId: rule.id, kind: rule.kind, message },
  });

  switch (rule.kind) {
    case "spending-cap": {
      if (payment.amountMinor > rule.maxAmount) {
        return fail(
          `Single-payment cap for this pot is ${formatMoney(rule.maxAmount)}; requested ${formatMoney(payment.amountMinor)}.`,
        );
      }
      return { violation: null };
    }
    case "period-limit": {
      const key = snapshotKey(payment.potId, rule.granularity, periodKey(payment.occurredAt, rule.granularity));
      const spent = snapshot[key] ?? 0;
      const projected = spent + payment.amountMinor;
      if (projected > rule.limit) {
        return fail(
          `Period limit for this pot is ${formatMoney(rule.limit)} (${rule.granularity}); ` +
            `${formatMoney(spent)} already spent, request is ${formatMoney(payment.amountMinor)} ` +
            `(would reach ${formatMoney(projected)}).`,
        );
      }
      return { violation: null };
    }
    case "allowed-categories": {
      if (!rule.categories.includes(payment.category)) {
        return fail(
          `Category "${payment.category}" is not allowed for this pot. Allowed: ${rule.categories.join(", ")}.`,
        );
      }
      return { violation: null };
    }
    case "allowed-payees": {
      if (!rule.payees.includes(payment.payee)) {
        return fail(
          `Payee "${payment.payee}" is not allowed for this pot. Allowed: ${rule.payees.join(", ")}.`,
        );
      }
      return { violation: null };
    }
    case "approval-threshold": {
      // Thresholds do not block; they raise the approval bar.
      if (payment.amountMinor > rule.aboveAmount) {
        return { violation: null, requiredApprovals: rule.minApprovals };
      }
      return { violation: null };
    }
    case "time-lock": {
      const t = payment.occurredAt;
      if (rule.notBefore !== undefined && t < new Date(rule.notBefore)) {
        return fail(`Locked until ${new Date(rule.notBefore).toLocaleString()}; it is too early to spend.`);
      }
      if (rule.notAfter !== undefined && t > new Date(rule.notAfter)) {
        return fail(`Locked after ${new Date(rule.notAfter).toLocaleString()}; the spending window has closed.`);
      }
      if (rule.daysOfWeek !== undefined && rule.daysOfWeek.length > 0 && !rule.daysOfWeek.includes(t.getDay())) {
        return fail(
          `Spending from this pot is only allowed on ${rule.daysOfWeek.map(dayName).join(", ")}.`,
        );
      }
      if (rule.hours !== undefined) {
        const [start, end] = rule.hours;
        const h = t.getHours();
        const inWindow = start <= end ? h >= start && h < end : h >= start || h < end;
        if (!inWindow) {
          return fail(`Spending from this pot is only allowed between ${String(start).padStart(2, "0")}:00 and ${String(end).padStart(2, "0")}:00.`);
        }
      }
      return { violation: null };
    }
  }
}

/**
 * Evaluate a payment against every rule. Pure: no I/O.
 * The caller supplies the spending snapshot, the pot balance, and current approvals.
 */
export function evaluateRules(
  payment: PaymentRequestInput,
  snapshot: SpendingSnapshot,
  potBalance: MinorUnits,
  rules: readonly Rule[],
  approvals: readonly ApprovalInfo[] = [],
): RuleEvaluation {
  const violations: Violation[] = [];
  let requiredApprovals = 0;

  for (const rule of rules) {
    const outcome = checkRule(rule, payment, snapshot);
    if (outcome.violation !== null) violations.push(outcome.violation);
    if (outcome.requiredApprovals !== undefined) {
      requiredApprovals = Math.max(requiredApprovals, outcome.requiredApprovals);
    }
  }

  // Insufficient funds is a hard invariant, independent of configured rules.
  if (payment.amountMinor > potBalance) {
    violations.push({
      ruleId: "system:insufficient-funds",
      kind: "insufficient-funds",
      message: `Pot balance is ${formatMoney(potBalance)}; requested ${formatMoney(payment.amountMinor)}.`,
    });
  }

  const distinctApprovals = new Set(approvals.map((a) => a.approverId)).size;
  const approvalsSatisfied = distinctApprovals >= requiredApprovals;
  if (!approvalsSatisfied) {
    violations.push({
      ruleId: "system:approvals-missing",
      kind: "approvals-missing",
      message: `This payment requires ${requiredApprovals} approval${requiredApprovals === 1 ? "" : "s"}; currently ${distinctApprovals} recorded.`,
    });
  }

  const hardViolations = violations.filter((v) => v.kind !== "approvals-missing");
  return {
    /** True when no rule blocks the payment, ignoring the approval count. */
    blocked: hardViolations.length > 0,
    allowed: hardViolations.length === 0 && approvalsSatisfied,
    violations,
    requiredApprovals,
    approvalsSatisfied,
  };
}
