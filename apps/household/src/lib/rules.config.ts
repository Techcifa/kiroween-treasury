import type { Rule } from "@treasury/skeleton/rules";

/**
 * Haunted House Fund — household money rules.
 * Everything app-specific lives here; the skeleton stays generic.
 */
export const POT_IDS = {
  rent: "pot-rent",
  food: "pot-food",
  school: "pot-school",
  savings: "pot-savings",
} as const;

export const POTS: { id: string; name: string; order: number }[] = [
  { id: POT_IDS.rent, name: "Rent", order: 1 },
  { id: POT_IDS.food, name: "Food", order: 2 },
  { id: POT_IDS.school, name: "School Fees", order: 3 },
  { id: POT_IDS.savings, name: "Savings", order: 4 },
];

/** Categories offered in the request form, per pot (mirrors the whitelists below). */
export const CATEGORIES: Record<string, string[]> = {
  [POT_IDS.food]: ["groceries", "takeout"],
  [POT_IDS.school]: ["fees", "supplies"],
  [POT_IDS.rent]: ["rent"],
  [POT_IDS.savings]: ["transfer"],
};

/** Payees commonly used, per pot. */
export const PAYEES: Record<string, string[]> = {
  [POT_IDS.food]: ["SpookyMart", "Boo Bakery", "Ghostly Grocers"],
  [POT_IDS.school]: ["Eerie Elementary", "Cauldron Crafts"],
  [POT_IDS.rent]: ["Addams Landlord"],
  [POT_IDS.savings]: ["Addams Bank"],
};

export const HOUSEHOLD_RULES: readonly Rule[] = [
  // Monthly limits per pot.
  {
    id: "limit-food-monthly",
    kind: "period-limit",
    potIds: [POT_IDS.food],
    granularity: "monthly",
    limit: 600_00,
    description: "Food pot: $600/month",
  },
  {
    id: "limit-school-monthly",
    kind: "period-limit",
    potIds: [POT_IDS.school],
    granularity: "monthly",
    limit: 300_00,
    description: "School pot: $300/month",
  },
  {
    id: "limit-rent-monthly",
    kind: "period-limit",
    potIds: [POT_IDS.rent],
    granularity: "monthly",
    limit: 850_00,
    description: "Rent pot: $850/month",
  },
  // Single-payment caps.
  {
    id: "cap-food",
    kind: "spending-cap",
    potIds: [POT_IDS.food],
    maxAmount: 120_00,
    description: "Max $120 per food purchase",
  },
  {
    id: "cap-school",
    kind: "spending-cap",
    potIds: [POT_IDS.school],
    maxAmount: 200_00,
    description: "Max $200 per school payment",
  },
  // Category whitelists.
  {
    id: "cats-food",
    kind: "allowed-categories",
    potIds: [POT_IDS.food],
    categories: ["groceries", "takeout"],
  },
  {
    id: "cats-school",
    kind: "allowed-categories",
    potIds: [POT_IDS.school],
    categories: ["fees", "supplies"],
  },
  // Payee whitelists.
  {
    id: "payees-rent",
    kind: "allowed-payees",
    potIds: [POT_IDS.rent],
    payees: ["Addams Landlord"],
    description: "Rent only goes to the landlord",
  },
  // Big spends need two parents' approvals.
  {
    id: "big-spend-two-parents",
    kind: "approval-threshold",
    aboveAmount: 50_00,
    minApprovals: 2,
    description: "Spends above $50 need 2 approvals",
  },
  // No weekend spending from the food and school pots.
  {
    id: "no-weekends-kids",
    kind: "time-lock",
    potIds: [POT_IDS.food, POT_IDS.school],
    daysOfWeek: [1, 2, 3, 4, 5],
    description: "Weekday spending only from food & school pots",
  },
];

export const CONFIG = {
  name: "Haunted House Fund",
  currency: "USD",
  approverRoles: ["OWNER"] as const,
  depositorRoles: ["OWNER", "MEMBER"] as const,
  rules: HOUSEHOLD_RULES,
};
