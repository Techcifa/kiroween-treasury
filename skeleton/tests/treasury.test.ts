import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryTreasuryRepository } from "../src/services/in-memory-repo";
import { Treasury } from "../src/services/treasury";
import type { Rule } from "../src/rules/types";

const RULES: Rule[] = [
  { id: "food-cap", kind: "spending-cap", potIds: ["food"], maxAmount: 6000 },
  { id: "food-monthly", kind: "period-limit", potIds: ["food"], granularity: "monthly", limit: 15000 },
  { id: "misc-all-time", kind: "period-limit", potIds: ["misc"], granularity: "all-time", limit: 100000 },
  { id: "food-cats", kind: "allowed-categories", potIds: ["food"], categories: ["groceries", "takeout"] },
  { id: "big-spend", kind: "approval-threshold", aboveAmount: 1500, minApprovals: 2 },
];

function setup(): Treasury {
  const repo = new InMemoryTreasuryRepository();
  repo.seedUser({ id: "u-owner", name: "Owner", role: "OWNER", passwordHash: "x" });
  repo.seedUser({ id: "u-parent2", name: "SecondOwner", role: "OWNER", passwordHash: "x" });
  repo.seedUser({ id: "u-kid", name: "Kid", role: "MEMBER", passwordHash: "x" });
  repo.seedUser({ id: "u-ghost", name: "Viewer", role: "VIEWER", passwordHash: "x" });
  repo.seedPot({ id: "food", name: "Food", order: 1 });
  repo.seedPot({ id: "misc", name: "Misc", order: 2 });
  return new Treasury(repo, { rules: RULES });
}

function treasuryOf(t: Treasury): InMemoryTreasuryRepository {
  // The Treasury only exposes views; tests also need the repo, so we keep it here.
  return (t as unknown as { repo: InMemoryTreasuryRepository }).repo;
}

async function fundedTreasury(): Promise<{ treasury: Treasury; repo: InMemoryTreasuryRepository }> {
  const treasury = setup();
  const repo = treasuryOf(treasury);
  await treasury.deposit({
    actorId: "u-owner",
    potId: "food",
    amountMinor: 50000,
    from: "paycheck",
    category: "funding",
  });
  return { treasury, repo };
}

describe("deposit", () => {
  it("records an inflow and increases the pot balance", async () => {
    const { treasury } = await fundedTreasury();
    const view = await treasury.potView("food");
    expect(view?.balance).toBe(50000);
  });

  it("is denied for viewers", async () => {
    const treasury = setup();
    await expect(
      treasury.deposit({ actorId: "u-ghost", potId: "food", amountMinor: 100, from: "x", category: "funding" }),
    ).rejects.toThrow("permission");
  });
});

describe("requestPayment", () => {
  it("creates a PENDING request when rules pass and records the approval bar", async () => {
    const { treasury } = await fundedTreasury();
    const { request, evaluation } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });
    expect(request.status).toBe("PENDING");
    expect(evaluation.blocked).toBe(false);
    expect(evaluation.requiredApprovals).toBe(2); // above $15 threshold
  });

  it("BLOCKS a request that breaks a category rule and stores the reason", async () => {
    const { treasury } = await fundedTreasury();
    const { request, evaluation } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "fireworks",
      payee: "SpookyMart",
    });
    expect(request.status).toBe("BLOCKED");
    expect(evaluation.blocked).toBe(true);
    const views = await treasury.requestViews();
    const blocked = views.find((v) => v.request.id === request.id);
    expect(blocked?.evaluation.length).toBeGreaterThan(0);
    expect(blocked?.evaluation[0]?.message).toContain("fireworks");
  });

  it("is denied for viewers", async () => {
    const { treasury } = await fundedTreasury();
    await expect(
      treasury.requestPayment({ requestedById: "u-ghost", potId: "food", amountMinor: 500, category: "groceries", payee: "SpookyMart" }),
    ).rejects.toThrow("Viewers");
  });
});

describe("approve / execute flow", () => {
  it("executes only after the required approvals and moves money once", async () => {
    const { treasury, repo } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });

    // One approval is not enough.
    await treasury.approve(request.id, "u-owner");
    await expect(treasury.execute(request.id, "u-owner")).rejects.toThrow("approvals");

    // Second approval flips the request to APPROVED.
    const approved = await treasury.approve(request.id, "u-parent2");
    expect(approved.status).toBe("APPROVED");
    const entry = await treasury.execute(request.id, "u-owner");
    expect(entry.direction).toBe("OUT");
    expect(entry.approvalId).toBe(request.id);

    const view = await treasury.potView("food");
    expect(view?.balance).toBe(48000);
    expect(view?.spent).toBe(2000);

    // Append-only: exactly one OUT entry for this request, execution is one-shot.
    const executed = (await repo.listEntries()).filter((e) => e.approvalId === request.id);
    expect(executed).toHaveLength(1);
    await expect(treasury.execute(request.id, "u-owner")).rejects.toThrow("already executed");
  });

  it("refuses to let a member or viewer execute", async () => {
    const { treasury } = await fundedTreasury();
    // Use food pot (funded) for this test.
    const { request } = await treasury.requestPayment({
      requestedById: "u-owner",
      potId: "food",
      amountMinor: 100,
      category: "groceries",
      payee: "SpookyMart",
    });
    // No threshold → auto-approved; a member should be blocked at execute.
    await expect(treasury.execute(request.id, "u-kid")).rejects.toThrow("permission");
    await expect(treasury.execute(request.id, "u-ghost")).rejects.toThrow("permission");
    const entry = await treasury.execute(request.id, "u-parent2");
    expect(entry.direction).toBe("OUT");
  });

  it("marks small spends APPROVED with no approvals required", async () => {
    const { treasury } = await fundedTreasury();
    // $1 grocery buy from food pot — no threshold rule applies.
    const { request, evaluation } = await treasury.requestPayment({
      requestedById: "u-owner",
      potId: "food",
      amountMinor: 100,
      category: "groceries",
      payee: "SpookyMart",
    });
    expect(evaluation.requiredApprovals).toBe(0);
    expect(request.status).toBe("APPROVED");
    const views = await treasury.requestViews();
    const view = views.find((v) => v.request.id === request.id);
    expect(view?.requiredApprovals).toBe(0);
    expect(view?.readyToExecute).toBe(true);
  });

  it("prevents the requester from approving their own request", async () => {
    const { treasury } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-owner",
      potId: "food",
      amountMinor: 1000,
      category: "takeout",
      payee: "SpookyMart",
    });
    await expect(treasury.approve(request.id, "u-owner")).rejects.toThrow("own request");
  });

  it("prevents double-approval by the same approver", async () => {
    const { treasury } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });
    await treasury.approve(request.id, "u-owner");
    await expect(treasury.approve(request.id, "u-owner")).rejects.toThrow("already approved");
  });

  it("rejecting a request moves no money", async () => {
    const { treasury } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });
    await treasury.reject(request.id, "u-owner");
    const view = await treasury.potView("food");
    expect(view?.balance).toBe(50000);
    const views = await treasury.requestViews();
    expect(views.find((v) => v.request.id === request.id)?.request.status).toBe("REJECTED");
    await expect(treasury.execute(request.id, "u-owner")).rejects.toThrow("rejected");
  });

  it("blocks a request that would exceed the monthly limit (spent tracked across payments)", async () => {
    const { treasury } = await fundedTreasury();
    // Cap is $60 per payment; monthly limit is $150. Two $60 runs fit,
    // the third would reach $180 and must be blocked at request time.
    const payments: string[] = [];
    for (let i = 0; i < 2; i++) {
      const { request } = await treasury.requestPayment({
        requestedById: "u-kid",
        potId: "food",
        amountMinor: 6000,
        category: "groceries",
        payee: "SpookyMart",
      });
      await treasury.approve(request.id, "u-owner");
      await treasury.approve(request.id, "u-parent2");
      await treasury.execute(request.id, "u-owner");
      payments.push(request.id);
    }
    const { request: r3 } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 6000,
      category: "groceries",
      payee: "SpookyMart",
    });
    expect(r3.status).toBe("BLOCKED");
    const blocked = (await treasury.requestViews()).find((v) => v.request.id === r3.id);
    expect(blocked?.evaluation.some((v) => v.kind === "period-limit")).toBe(true);
    const view = await treasury.potView("food");
    expect(view?.spent).toBe(12000);
    expect(view?.balance).toBe(38000);
  });

  it("refuses to execute when the pot cannot cover the payment (rules re-checked at execution)", async () => {
    const { treasury } = await fundedTreasury();
    // Fund the uncapped "misc" pot with $65, request two $60 spends up
    // front (both fine against $65), then execute one; the second must
    // fail the re-evaluation because only $5 remains.
    await treasury.deposit({
      actorId: "u-owner",
      potId: "misc",
      amountMinor: 6500,
      from: "allowance",
      category: "funding",
    });
    const { request: r1 } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "misc",
      amountMinor: 6000,
      category: "misc",
      payee: "SpookyMart",
    });
    const { request: r2 } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "misc",
      amountMinor: 6000,
      category: "misc",
      payee: "SpookyMart",
    });
    for (const request of [r1, r2]) {
      await treasury.approve(request.id, "u-owner");
      await treasury.approve(request.id, "u-parent2");
    }
    await treasury.execute(r1.id, "u-owner");
    await expect(treasury.execute(r2.id, "u-owner")).rejects.toThrow("Blocked by rules");
    const view = await treasury.potView("misc");
    expect(view?.balance).toBe(500);
    expect(view?.spent).toBe(6000);
  });
});

describe("dashboard views", () => {
  it("exposes balance, spent and limit per pot", async () => {
    const { treasury } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });
    await treasury.approve(request.id, "u-owner");
    await treasury.approve(request.id, "u-parent2");
    await treasury.execute(request.id, "u-owner");
    const view = await treasury.potView("food");
    expect(view?.limit).toBe(15000);
    expect(view?.limitGranularity).toBe("monthly");
    expect(view?.spent).toBe(2000);
    expect(view?.balance).toBe(48000);
  });

  it("shows all-time limits for pots without a monthly one", async () => {
    const { treasury } = await fundedTreasury();
    const view = await treasury.potView("misc");
    expect(view?.limit).toBe(100000);
    expect(view?.limitGranularity).toBe("all-time");
  });

  it("audit trail lists entries newest first", async () => {
    const { treasury } = await fundedTreasury();
    const { request } = await treasury.requestPayment({
      requestedById: "u-kid",
      potId: "food",
      amountMinor: 2000,
      category: "takeout",
      payee: "SpookyMart",
    });
    await treasury.approve(request.id, "u-owner");
    await treasury.approve(request.id, "u-parent2");
    await treasury.execute(request.id, "u-owner");
    const trail = await treasury.auditTrail(10);
    expect(trail.length).toBe(2);
    expect(trail[0]?.direction).toBe("OUT");
    expect(trail[1]?.direction).toBe("IN");
  });
});
