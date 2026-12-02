import { hashPassword } from "@treasury/skeleton/auth";
import { prisma, repo, treasury } from "./db";
import { POT_IDS } from "./rules.config";

/**
 * Lazy seed. Runs once when the DB is empty so a judge can go from
 * `npm run db` to a fully-populated demo in one `npm run dev`.
 * All seeded money movements go THROUGH the treasury (no SQL shortcuts),
 * so the demo data itself proves the flow works.
 */
let seeding: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  seeding ??= seed().catch((err) => {
    seeding = null;
    throw err;
  });
  return seeding;
}

async function seed(): Promise<void> {
  const existing = await prisma.user.count();
  if (existing > 0) return;

  // Users: password = username (demo only, obviously).
  const users = [
    { id: "u-morticia", name: "morticia", role: "OWNER", label: "Morticia (parent, owner)" },
    { id: "u-gomez", name: "gomez", role: "OWNER", label: "Gomez (parent, owner)" },
    { id: "u-grandma", name: "grandma", role: "OWNER", label: "Grandma (owner)" },
    { id: "u-wednesday", name: "wednesday", role: "MEMBER", label: "Wednesday (kid, member)" },
    { id: "u-pugsley", name: "pugsley", role: "MEMBER", label: "Pugsley (kid, member)" },
    { id: "u-lurch", name: "lurch", role: "VIEWER", label: "Lurch (viewer)" },
  ] as const;
  for (const u of users) {
    await repo.seedUser({ id: u.id, name: u.name, passwordHash: hashPassword(u.name), role: u.role });
  }

  await repo.seedPot({ id: POT_IDS.rent, name: "Rent", order: 1 });
  await repo.seedPot({ id: POT_IDS.food, name: "Food", order: 2 });
  await repo.seedPot({ id: POT_IDS.school, name: "School Fees", order: 3 });
  await repo.seedPot({ id: POT_IDS.savings, name: "Savings", order: 4 });

  // Opening funding.
  await treasury.deposit({ actorId: "u-morticia", potId: POT_IDS.rent, amountMinor: 850_00, from: "Paycheck", category: "funding", note: "October funding" });
  await treasury.deposit({ actorId: "u-morticia", potId: POT_IDS.food, amountMinor: 600_00, from: "Paycheck", category: "funding", note: "October funding" });
  await treasury.deposit({ actorId: "u-gomez", potId: POT_IDS.school, amountMinor: 300_00, from: "Paycheck", category: "funding", note: "October funding" });
  await treasury.deposit({ actorId: "u-gomez", potId: POT_IDS.savings, amountMinor: 400_00, from: "Paycheck", category: "funding", note: "October funding" });

  // A completed rent payment (2 approvals, executed).
  const rent = await treasury.requestPayment({
    requestedById: "u-morticia",
    potId: POT_IDS.rent,
    amountMinor: 800_00,
    category: "rent",
    payee: "Addams Landlord",
    note: "October rent",
  });
  if (rent.request.status !== "BLOCKED") {
    await treasury.approve(rent.request.id, "u-gomez");
    await treasury.approve(rent.request.id, "u-grandma");
    await treasury.execute(rent.request.id, "u-gomez");
  }

  // A pending savings transfer awaiting two approvals.
  await treasury.requestPayment({
    requestedById: "u-wednesday",
    potId: POT_IDS.savings,
    amountMinor: 80_00,
    category: "transfer",
    payee: "Driftwood Fund",
    note: "Piranhas need a bigger tank",
  });

  // A blocked request: fireworks are not a food category. 👻
  await treasury.requestPayment({
    requestedById: "u-pugsley",
    potId: POT_IDS.food,
    amountMinor: 30_00,
    category: "fireworks",
    payee: "SpookyMart",
    note: "For the seance, promise",
  });
}
