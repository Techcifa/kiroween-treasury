import type { MinorUnits, PeriodGranularity } from "../domain";

export type RuleKind =
  | "spending-cap"
  | "period-limit"
  | "allowed-categories"
  | "allowed-payees"
  | "approval-threshold"
  | "time-lock";

export interface RuleBase {
  id: string;
  /** Human-readable explanation shown in the audit trail and UI. */
  description?: string;
  /** Restrict the rule to specific pots; omitted = all pots. */
  potIds?: string[];
}

/** Max amount for a single outflow. */
export interface SpendingCapRule extends RuleBase {
  kind: "spending-cap";
  maxAmount: MinorUnits;
}

/** Max total outflow per pot per period. */
export interface PeriodLimitRule extends RuleBase {
  kind: "period-limit";
  granularity: PeriodGranularity;
  limit: MinorUnits;
}

/** Whitelist of allowed categories. */
export interface AllowedCategoriesRule extends RuleBase {
  kind: "allowed-categories";
  categories: string[];
}

/** Whitelist of allowed payees. */
export interface AllowedPayeesRule extends RuleBase {
  kind: "allowed-payees";
  payees: string[];
}

/** Outflows above `aboveAmount` require `minApprovals` approvals. */
export interface ApprovalThresholdRule extends RuleBase {
  kind: "approval-threshold";
  aboveAmount: MinorUnits;
  minApprovals: number;
}

/** Outflows only allowed inside a time window. */
export interface TimeLockRule extends RuleBase {
  kind: "time-lock";
  notBefore?: string; // ISO date-time
  notAfter?: string; // ISO date-time
  /** 0=Sunday ... 6=Saturday. Empty = any day. */
  daysOfWeek?: number[];
  /** [startHour, endHour) in 24h local time. Empty = any hour. */
  hours?: [number, number];
}

export type Rule =
  | SpendingCapRule
  | PeriodLimitRule
  | AllowedCategoriesRule
  | AllowedPayeesRule
  | ApprovalThresholdRule
  | TimeLockRule;

export interface PaymentRequestInput {
  potId: string;
  amountMinor: MinorUnits;
  category: string;
  payee: string;
  occurredAt: Date;
}

export interface ApprovalInfo {
  approverId: string;
}

export interface Violation {
  ruleId: string;
  kind: RuleKind | "insufficient-funds" | "approvals-missing";
  message: string;
}

export interface RuleEvaluation {
  /** True when no rule blocks the payment (ignoring approval count). */
  blocked: boolean;
  /** True when no rule blocks AND approvals are satisfied. */
  allowed: boolean;
  violations: Violation[];
  /** Approvals required before execution (0 when no threshold applies). */
  requiredApprovals: number;
  approvalsSatisfied: boolean;
}
