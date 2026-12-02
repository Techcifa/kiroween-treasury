import type { Rule } from "@treasury/skeleton/rules";

const cats = {
  equipment: ["equipment", "tools"],
  venue: ["venue", "permits"],
  marketing: ["ads", "print"],
  contingency: ["emergency"],
} as const;

/**
 * Crypt Keeper — community project funds.
 * Pots are budget lines; every payout must match one (enforced by the
 * category whitelists below) and be approved.
 */
export const POT_IDS = {
  equipment: "pot-equipment",
  venue: "pot-venue",
  marketing: "pot-marketing",
  contingency: "pot-contingency",
} as const;

export const POTS: { id: string; name: string; order: number }[] = [
  { id: POT_IDS.equipment, name: "Equipment", order: 1 },
  { id: POT_IDS.venue, name: "Venue", order: 2 },
  { id: POT_IDS.marketing, name: "Marketing", order: 3 },
  { id: POT_IDS.contingency, name: "Contingency", order: 4 },
];

/** Budget-line categories per pot (the payout form offers these). */
export const CATEGORIES: Record<string, string[]> = {
  [POT_IDS.equipment]: [...cats.equipment],
  [POT_IDS.venue]: [...cats.venue],
  [POT_IDS.marketing]: [...cats.marketing],
  [POT_IDS.contingency]: [...cats.contingency],
};

/** Known vendors per pot. */
export const PAYEES: Record<string, string[]> = {
  [POT_IDS.equipment]: ["Broomstick Supply Co.", "Wolfsbane Audio"],
  [POT_IDS.venue]: ["Old Manor Hall", "Town Crypt Rentals"],
  [POT_IDS.marketing]: ["Midnight Printer", "Hex Social Media"],
  [POT_IDS.contingency]: ["Emergency Supplies Inc."],
};

export const PROJECT_RULES: readonly Rule[] = [
  // Every payout must match a budget line for its pot.
  {
    id: "line-equipment",
    kind: "allowed-categories",
    potIds: [POT_IDS.equipment],
    categories: [...cats.equipment],
    description: "Equipment budget line: equipment, tools",
  },
  {
    id: "line-venue",
    kind: "allowed-categories",
    potIds: [POT_IDS.venue],
    categories: [...cats.venue],
    description: "Venue budget line: venue, permits",
  },
  {
    id: "line-marketing",
    kind: "allowed-categories",
    potIds: [POT_IDS.marketing],
    categories: [...cats.marketing],
    description: "Marketing budget line: ads, print",
  },
  {
    id: "line-contingency",
    kind: "allowed-categories",
    potIds: [POT_IDS.contingency],
    categories: [...cats.contingency],
    description: "Contingency budget line: emergency only",
  },
  // Venue must be rented from approved venues.
  {
    id: "venues-only",
    kind: "allowed-payees",
    potIds: [POT_IDS.venue],
    payees: ["Old Manor Hall", "Town Crypt Rentals"],
    description: "Venue costs only go to approved venues",
  },
  // No single payout above $500.
  {
    id: "payout-cap",
    kind: "spending-cap",
    maxAmount: 500_00,
    description: "Max $500 per single payout",
  },
  // Budget-line totals for the whole project (all-time).
  {
    id: "budget-equipment",
    kind: "period-limit",
    potIds: [POT_IDS.equipment],
    granularity: "all-time",
    limit: 2000_00,
    description: "Equipment: $2,000 total",
  },
  {
    id: "budget-venue",
    kind: "period-limit",
    potIds: [POT_IDS.venue],
    granularity: "all-time",
    limit: 1500_00,
    description: "Venue: $1,500 total",
  },
  {
    id: "budget-marketing",
    kind: "period-limit",
    potIds: [POT_IDS.marketing],
    granularity: "all-time",
    limit: 600_00,
    description: "Marketing: $600 total",
  },
  // Big payouts need treasurer + lead.
  {
    id: "big-payout-two-approvers",
    kind: "approval-threshold",
    aboveAmount: 100_00,
    minApprovals: 2,
    description: "Payouts above $100 need 2 approvals",
  },
  // Marketing only on weekdays.
  {
    id: "marketing-weekdays",
    kind: "time-lock",
    potIds: [POT_IDS.marketing],
    daysOfWeek: [1, 2, 3, 4, 5],
    description: "Marketing payouts on weekdays only",
  },
];

export const CONFIG = {
  name: "Crypt Keeper",
  currency: "USD",
  approverRoles: ["OWNER"] as const,
  depositorRoles: ["OWNER", "MEMBER"] as const,
  rules: PROJECT_RULES,
};
