import { describe, expect, it } from "vitest";
import { evaluateRules } from "../src/rules/engine";
import type { Rule } from "../src/rules/types";
import { periodKey, snapshotKey } from "../src/domain";

const now = new Date("2026-10-24T12:00:00"); // a Saturday
const payment = {
  potId: "food",
  amountMinor: 2000,
  category: "groceries",
  payee: "SpookyMart",
  occurredAt: now,
};

function snapshot(spent: number): Record<string, number> {
  return { [snapshotKey("food", "monthly", periodKey(now, "monthly"))]: spent };
}

const BALANCE = 50000; // plenty

describe("spending-cap rule", () => {
  const rule: Rule = { id: "cap-1", kind: "spending-cap", potIds: ["food"], maxAmount: 2500 };

  it("allows a payment under the cap", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });

  it("blocks a payment over the cap with a readable reason", () => {
    const result = evaluateRules({ ...payment, amountMinor: 3000 }, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("cap");
    expect(result.violations[0]?.message).toContain("$30.00");
  });

  it("ignores the rule for a different pot", () => {
    const result = evaluateRules({ ...payment, potId: "rent" }, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });
});

describe("period-limit rule", () => {
  const rule: Rule = { id: "lim-1", kind: "period-limit", potIds: ["food"], granularity: "monthly", limit: 30000 };

  it("allows a payment that stays inside the monthly limit", () => {
    const result = evaluateRules(payment, snapshot(25000), BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });

  it("blocks a payment that would exceed the limit, reporting projected total", () => {
    const result = evaluateRules(payment, snapshot(29500), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    const message = result.violations[0]?.message ?? "";
    expect(message).toContain("monthly");
    expect(message).toContain("$295.00");
    expect(message).toContain("would reach $315.00");
  });

  it("does not count spending from a different period", () => {
    const other: Record<string, number> = { [snapshotKey("food", "monthly", "2026-09")]: 29999 };
    const result = evaluateRules(payment, other, BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });
});

describe("allowed-categories rule", () => {
  const rule: Rule = { id: "cat-1", kind: "allowed-categories", potIds: ["food"], categories: ["groceries", "snacks"] };

  it("allows a whitelisted category", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });

  it("blocks a non-whitelisted category and lists the allowed ones", () => {
    const result = evaluateRules({ ...payment, category: "fireworks" }, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("fireworks");
    expect(result.violations[0]?.message).toContain("groceries");
  });
});

describe("allowed-payees rule", () => {
  const rule: Rule = { id: "pay-1", kind: "allowed-payees", potIds: ["food"], payees: ["SpookyMart", "Boo Bakery"] };

  it("allows a whitelisted payee", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(false);
  });

  it("blocks an unknown payee", () => {
    const result = evaluateRules({ ...payment, payee: "Eerie Express" }, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("Eerie Express");
  });
});

describe("approval-threshold rule", () => {
  const rule: Rule = { id: "appr-1", kind: "approval-threshold", potIds: ["food"], aboveAmount: 1500, minApprovals: 2 };

  it("raises the required approval count above the threshold", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.requiredApprovals).toBe(2);
    expect(result.approvalsSatisfied).toBe(false);
    expect(result.allowed).toBe(false);
    expect(result.blocked).toBe(false); // approvals are missing, not a hard block
  });

  it("is satisfied with the required approvals", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule], [
      { approverId: "u1" },
      { approverId: "u2" },
    ]);
    expect(result.approvalsSatisfied).toBe(true);
    expect(result.allowed).toBe(true);
  });

  it("counts distinct approvers only", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule], [
      { approverId: "u1" },
      { approverId: "u1" },
    ]);
    expect(result.approvalsSatisfied).toBe(false);
  });

  it("does not raise the bar below the threshold", () => {
    const result = evaluateRules({ ...payment, amountMinor: 1000 }, snapshot(0), BALANCE, [rule]);
    expect(result.requiredApprovals).toBe(0);
    expect(result.allowed).toBe(true);
  });
});

describe("time-lock rule", () => {
  it("blocks weekend spending when only weekdays are allowed", () => {
    const rule: Rule = { id: "tl-1", kind: "time-lock", potIds: ["food"], daysOfWeek: [1, 2, 3, 4, 5] };
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("Monday");
  });

  it("allows weekday spending under the same rule", () => {
    const rule: Rule = { id: "tl-1", kind: "time-lock", potIds: ["food"], daysOfWeek: [1, 2, 3, 4, 5] };
    const result = evaluateRules(
      { ...payment, occurredAt: new Date("2026-10-21T12:00:00") }, // Wednesday
      snapshot(0),
      BALANCE,
      [rule],
    );
    expect(result.blocked).toBe(false);
  });

  it("blocks spending before notBefore", () => {
    const rule: Rule = { id: "tl-2", kind: "time-lock", potIds: ["food"], notBefore: "2026-11-01T00:00:00Z" };
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("too early");
  });

  it("blocks spending after notAfter", () => {
    const rule: Rule = { id: "tl-3", kind: "time-lock", potIds: ["food"], notAfter: "2026-10-01T00:00:00Z" };
    const result = evaluateRules(payment, snapshot(0), BALANCE, [rule]);
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("window has closed");
  });

  it("blocks spending outside allowed hours", () => {
    const rule: Rule = { id: "tl-4", kind: "time-lock", potIds: ["food"], hours: [9, 17] };
    const result = evaluateRules(
      { ...payment, occurredAt: new Date("2026-10-23T20:00:00") }, // Friday 8pm
      snapshot(0),
      BALANCE,
      [rule],
    );
    expect(result.blocked).toBe(true);
    expect(result.violations[0]?.message).toContain("09:00");
  });
});

describe("insufficient funds invariant", () => {
  it("blocks a payment larger than the pot balance regardless of rules", () => {
    const result = evaluateRules(payment, snapshot(0), 1500, []);
    expect(result.blocked).toBe(true);
    expect(result.violations.some((v) => v.kind === "insufficient-funds")).toBe(true);
    expect(result.violations[0]?.message).toContain("$15.00");
  });
});

describe("rule aggregation", () => {
  it("collects violations from every failing rule", () => {
    const rules: Rule[] = [
      { id: "cap-1", kind: "spending-cap", potIds: ["food"], maxAmount: 1000 },
      { id: "cat-1", kind: "allowed-categories", potIds: ["food"], categories: ["snacks"] },
      { id: "tl-1", kind: "time-lock", potIds: ["food"], daysOfWeek: [1, 2, 3, 4, 5] },
    ];
    const result = evaluateRules(payment, snapshot(0), BALANCE, rules);
    expect(result.blocked).toBe(true);
    expect(result.violations).toHaveLength(3);
    expect(result.violations.map((v) => v.ruleId)).toEqual(["cap-1", "cat-1", "tl-1"]);
  });

  it("no rules and enough balance allows", () => {
    const result = evaluateRules(payment, snapshot(0), BALANCE, []);
    expect(result.allowed).toBe(true);
  });
});
