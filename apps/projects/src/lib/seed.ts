import { hashPassword } from "@treasury/skeleton/auth";
import { prisma, repo, treasury } from "./db";
import { POT_IDS } from "./rules.config";

let seeding: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  seeding ??= seed().catch((err) => { seeding = null; throw err; });
  return seeding;
}

async function seed(): Promise<void> {
  const existing = await prisma.user.count();
  if (existing > 0) return;

  const users = [
    { id: "u-treasurer", name: "dracula", role: "OWNER", label: "Treasurer" },
    { id: "u-lead", name: "elvira", role: "OWNER", label: "Project lead" },
    { id: "u-dev", name: "frankenstein", role: "MEMBER", label: "Team member" },
    { id: "u-watcher", name: "creeper", role: "VIEWER", label: "Viewer" },
  ] as const;
  for (const u of users) {
    await repo.seedUser({ id: u.id, name: u.name, passwordHash: hashPassword(u.name), role: u.role });
  }

  await repo.seedPot({ id: POT_IDS.equipment, name: "Equipment", order: 1 });
  await repo.seedPot({ id: POT_IDS.venue, name: "Venue", order: 2 });
  await repo.seedPot({ id: POT_IDS.marketing, name: "Marketing", order: 3 });
  await repo.seedPot({ id: POT_IDS.contingency, name: "Contingency", order: 4 });

  // Sponsor donations.
  await treasury.deposit({ actorId: "u-dev", potId: POT_IDS.equipment, amountMinor: 1500_00, from: "Acme Corp (sponsor)", category: "donation", note: "Main sponsor round 1" });
  await treasury.deposit({ actorId: "u-dev", potId: POT_IDS.venue, amountMinor: 1200_00, from: "Acme Corp (sponsor)", category: "donation", note: "Main sponsor round 1" });
  await treasury.deposit({ actorId: "u-dev", potId: POT_IDS.marketing, amountMinor: 500_00, from: "Acme Corp (sponsor)", category: "donation", note: "Main sponsor round 1" });
  await treasury.deposit({ actorId: "u-dev", potId: POT_IDS.contingency, amountMinor: 300_00, from: "Community backers", category: "donation", note: "Open fundraiser" });

  // A completed equipment payout (2 approvals, executed).
  const eq1 = await treasury.requestPayment({
    requestedById: "u-dev",
    potId: POT_IDS.equipment,
    amountMinor: 350_00,
    category: "equipment",
    payee: "Broomstick Supply Co.",
    note: "PA system rental",
  });
  if (eq1.request.status !== "BLOCKED") {
    await treasury.approve(eq1.request.id, "u-treasurer");
    await treasury.approve(eq1.request.id, "u-lead");
    await treasury.execute(eq1.request.id, "u-treasurer");
  }

  // A pending venue booking.
  await treasury.requestPayment({
    requestedById: "u-dev",
    potId: POT_IDS.venue,
    amountMinor: 450_00,
    category: "venue",
    payee: "Old Manor Hall",
    note: "Halloween night booking deposit",
  });

  // A blocked request: wrong payee for venue pot. 👻
  await treasury.requestPayment({
    requestedById: "u-dev",
    potId: POT_IDS.venue,
    amountMinor: 200_00,
    category: "venue",
    payee: "Cursed Barn (not approved)",
    note: "Backup venue — but not on approved list",
  });
}
