import { formatMoney, periodKey, snapshotKey } from "../domain";
import type { MinorUnits, PeriodGranularity } from "../domain";
import { evaluateRules } from "../rules";
import type { Rule, RuleEvaluation, SpendingSnapshot } from "../rules";
import { roleAtLeast } from "../auth/roles";
import type {
  ApprovalRecord,
  LedgerEntryRecord,
  PotRecord,
  RequestRecord,
  Role,
  TreasuryRepository,
  UserRecord,
} from "./repository";

/** App-provided configuration. Keeps every app-specific word OUT of the skeleton. */
export interface TreasuryConfig {
  currency?: string;
  rules: readonly Rule[];
  /** Roles allowed to approve requests. Default: OWNER only. */
  approverRoles?: Role[];
  /** Roles allowed to deposit (record inflows). Default: OWNER and MEMBER. */
  depositorRoles?: Role[];
}

export interface PotView {
  id: string;
  name: string;
  order: number;
  balance: MinorUnits;
  /** Spent within the period of the displayed limit (monthly when unlimited). */
  spent: MinorUnits;
  /** The pot's tightest applicable period limit, if any. */
  limit: MinorUnits | null;
  /** The granularity of the displayed limit (null when unlimited). */
  limitGranularity: "daily" | "weekly" | "monthly" | "all-time" | null;
}

export interface RequestView {
  request: RequestRecord;
  requesterName: string;
  potName: string;
  approvals: ApprovalRecord[];
  evaluation: RuleEvaluation["violations"];
  requiredApprovals: number;
  approvalsCount: number;
  readyToExecute: boolean;
}

const GRANULARITY_PRIORITY: PeriodGranularity[] = ["daily", "weekly", "monthly", "all-time"];

/** Finest applicable period limit for a pot, so caps of any granularity show. */
function periodLimitFor(
  potId: string,
  rules: readonly Rule[],
): { limit: MinorUnits; granularity: PeriodGranularity } | null {
  for (const granularity of GRANULARITY_PRIORITY) {
    const limits = rules
      .filter(
        (r): r is Extract<Rule, { kind: "period-limit" }> =>
          r.kind === "period-limit" && r.granularity === granularity,
      )
      .filter((r) => r.potIds === undefined || r.potIds.includes(potId))
      .map((r) => r.limit);
    if (limits.length > 0) {
      return { limit: Math.min(...limits), granularity };
    }
  }
  return null;
}

/**
 * The treasury. Every method that moves money goes through the rules engine.
 * There is NO public method that mutates a balance without evaluation.
 */
export class Treasury {
  constructor(
    private readonly repo: TreasuryRepository,
    private readonly config: TreasuryConfig,
  ) {}

  get rules(): readonly Rule[] {
    return this.config.rules;
  }

  // ------------------------------------------------------------------ views

  async potViews(asOf = new Date()): Promise<PotView[]> {
    const pots = await this.repo.listPots();
    return Promise.all(
      pots.map(async (pot): Promise<PotView> => {
        const limit = periodLimitFor(pot.id, this.config.rules);
        const displayGranularity: PeriodGranularity =
          limit === null ? "monthly" : limit.granularity;
        const spent = await this.repo.spentInPeriod(pot.id, asOf, displayGranularity);
        const balance = await this.repo.potBalance(pot.id);
        return {
          id: pot.id,
          name: pot.name,
          order: pot.order,
          balance,
          spent,
          limit: limit?.limit ?? null,
          limitGranularity: limit?.granularity ?? null,
        };
      }),
    );
  }

  async potView(potId: string, asOf = new Date()): Promise<PotView | null> {
    const all = await this.potViews(asOf);
    return all.find((p) => p.id === potId) ?? null;
  }

  async auditTrail(limit = 100): Promise<LedgerEntryRecord[]> {
    return this.repo.listEntries(limit);
  }

  async auditTrailForPot(potId: string, limit = 100): Promise<LedgerEntryRecord[]> {
    return this.repo.listEntriesForPot(potId, limit);
  }

  async requestViews(status?: RequestRecord["status"]): Promise<RequestView[]> {
    const requests = await this.repo.listRequests(status);
    const pots = new Map((await this.repo.listPots()).map((p) => [p.id, p.name]));
    const users = new Map((await this.repo.listUsers()).map((u) => [u.id, u.name]));
    return Promise.all(
      requests.map(async (request): Promise<RequestView> => {
        const [approvals, evaluation] = await Promise.all([
          this.repo.listApprovals(request.id),
          this.repo.getEvaluation(request.id),
        ]);
        const requiredApprovals = evaluation?.requiredApprovals ?? 0;
        const approvalsCount = new Set(approvals.filter((a) => a.decision === "APPROVE").map((a) => a.approverId)).size;
        return {
          request,
          requesterName: users.get(request.requestedById) ?? "unknown",
          potName: pots.get(request.potId) ?? "unknown",
          approvals,
          evaluation: evaluation?.violations ?? [],
          requiredApprovals,
          approvalsCount,
          readyToExecute:
            (request.status === "PENDING" || request.status === "APPROVED") &&
            approvalsCount >= requiredApprovals,
        };
      }),
    );
  }

  async users(): Promise<UserRecord[]> {
    return this.repo.listUsers();
  }

  // ------------------------------------------------------------- inflows

  /**
   * Record an inflow. Inflows bypass category whitelists but are still
   * ledger entries; only executePayment creates OUT entries.
   */
  async deposit(input: {
    actorId: string;
    potId: string;
    amountMinor: MinorUnits;
    /** Who the money came from. */
    from: string;
    category: string;
    note?: string;
  }): Promise<LedgerEntryRecord> {
    const actor = await this.requireUser(input.actorId);
    const depositorRoles = this.config.depositorRoles ?? ["OWNER", "MEMBER"];
    if (!depositorRoles.some((r) => roleAtLeast(actor.role, r))) {
      throw new Error("You do not have permission to record inflows.");
    }
    if (input.amountMinor <= 0) throw new Error("Inflow amount must be positive.");
    return this.repo.appendEntry({
      potId: input.potId,
      direction: "IN",
      amountMinor: input.amountMinor,
      category: input.category,
      payee: input.from,
      note: input.note ?? "",
      actorId: input.actorId,
      approvalId: null,
    });
  }

  // ------------------------------------------------------- approval flow

  /** Build the spending snapshot covering every granularity used by rules. */
  private async buildSnapshot(asOf: Date, potId: string): Promise<SpendingSnapshot> {
    const granularities = new Set<PeriodGranularity>(
      this.config.rules
        .filter((r): r is Extract<Rule, { kind: "period-limit" }> => r.kind === "period-limit")
        .map((r) => r.granularity),
    );
    const snapshot: SpendingSnapshot = {};
    for (const granularity of granularities) {
      const key = periodKey(asOf, granularity);
      const spent = await this.repo.spentInPeriod(potId, asOf, granularity);
      snapshot[snapshotKey(potId, granularity, key)] = spent;
    }
    return snapshot;
  }

  /** The single evaluation entry point. Both request and execute call this. */
  async evaluate(
    potId: string,
    amountMinor: MinorUnits,
    category: string,
    payee: string,
    asOf: Date,
    approvals: ReadonlyArray<{ approverId: string }> = [],
  ): Promise<RuleEvaluation> {
    const balance = await this.repo.potBalance(potId);
    const snapshot = await this.buildSnapshot(asOf, potId);
    return evaluateRules(
      { potId, amountMinor, category, payee, occurredAt: asOf },
      snapshot,
      balance,
      this.config.rules,
      approvals,
    );
  }

  /**
   * Step 1: request a payment. Rules are evaluated immediately; a
   * hard-blocked request is stored with status BLOCKED so the UI can
   * show exactly why (with the ghost).
   */
  async requestPayment(input: {
    requestedById: string;
    potId: string;
    amountMinor: MinorUnits;
    category: string;
    payee: string;
    note?: string;
  }): Promise<{ request: RequestRecord; evaluation: RuleEvaluation }> {
    const user = await this.requireUser(input.requestedById);
    if (input.amountMinor <= 0) throw new Error("Amount must be positive.");
    if (!roleAtLeast(user.role, "MEMBER")) {
      throw new Error("Viewers cannot request payments.");
    }
    const evaluation = await this.evaluate(
      input.potId,
      input.amountMinor,
      input.category,
      input.payee,
      new Date(),
    );
    const request = await this.repo.createRequest({
      potId: input.potId,
      amountMinor: input.amountMinor,
      category: input.category,
      payee: input.payee,
      note: input.note ?? "",
      requestedById: input.requestedById,
    });
    await this.repo.saveEvaluation(request.id, {
      requestId: request.id,
      violations: evaluation.violations.filter((v) => v.kind !== "approvals-missing"),
      requiredApprovals: evaluation.requiredApprovals,
    });
    if (evaluation.blocked) {
      await this.repo.updateRequestStatus(request.id, "BLOCKED");
      request.status = "BLOCKED";
    } else if (evaluation.requiredApprovals === 0) {
      // No approvals required: the request is immediately executable.
      await this.repo.updateRequestStatus(request.id, "APPROVED");
      request.status = "APPROVED";
    }
    return { request, evaluation };
  }

  private async requireApprover(approverId: string, request: RequestRecord): Promise<UserRecord> {
    const approver = await this.requireUser(approverId);
    const approverRoles = this.config.approverRoles ?? ["OWNER"];
    if (!approverRoles.some((r) => roleAtLeast(approver.role, r))) {
      throw new Error("You do not have permission to approve requests.");
    }
    if (request.requestedById === approverId) {
      throw new Error("You cannot approve your own request.");
    }
    return approver;
  }

  /** Step 2a: approve. Marks the request APPROVED once the bar is met. */
  async approve(requestId: string, approverId: string): Promise<RequestRecord> {
    const request = await this.getRequestForMutation(requestId);
    if (request.status === "BLOCKED") throw new Error("This request is blocked by the rules.");
    if (request.status === "REJECTED" || request.status === "EXECUTED") {
      throw new Error(`Request already ${request.status.toLowerCase()}.`);
    }
    await this.requireApprover(approverId, request);
    const existing = await this.repo.listApprovals(requestId);
    const hasReject = existing.some((a) => a.decision === "REJECT");
    if (hasReject) throw new Error("This request was already rejected.");
    if (existing.some((a) => a.decision === "APPROVE" && a.approverId === approverId)) {
      throw new Error("You already approved this request.");
    }
    await this.repo.addApproval(requestId, approverId, "APPROVE");

    // Update status: APPROVED as soon as the approval bar is met.
    const evaluation = await this.repo.getEvaluation(requestId);
    const required = evaluation?.requiredApprovals ?? 0;
    const approves = (await this.repo.listApprovals(requestId)).filter((a) => a.decision === "APPROVE");
    const distinct = new Set(approves.map((a) => a.approverId)).size;
    if (request.status === "PENDING" && distinct >= required) {
      await this.repo.updateRequestStatus(requestId, "APPROVED");
    }
    return (await this.repo.getRequest(requestId))!;
  }

  /** Step 2b: reject. Rejecting never moves money. */
  async reject(requestId: string, approverId: string): Promise<RequestRecord> {
    const request = await this.getRequestForMutation(requestId);
    if (request.status === "EXECUTED") throw new Error("Request already executed.");
    if (request.status === "REJECTED") throw new Error("Request already rejected.");
    await this.requireApprover(approverId, request);
    await this.repo.addApproval(requestId, approverId, "REJECT");
    await this.repo.updateRequestStatus(requestId, "REJECTED");
    const updated = (await this.repo.getRequest(requestId))!;
    return updated;
  }

  /**
   * Step 3: execute. THE ONLY place an OUT ledger entry is created.
   * Rules are re-evaluated at execution time (source of truth), and
   * approvals must be satisfied. Any failure means no money moves.
   */
  async execute(requestId: string, actorId: string): Promise<LedgerEntryRecord> {
    const request = await this.getRequestForMutation(requestId);
    const actor = await this.requireUser(actorId);
    // Executing moves money: only configured approver roles may do it.
    const approverRoles = this.config.approverRoles ?? ["OWNER"];
    if (!approverRoles.some((r) => roleAtLeast(actor.role, r))) {
      throw new Error("You do not have permission to execute payments.");
    }
    if (request.status === "EXECUTED") throw new Error("Request already executed.");
    if (request.status === "REJECTED") throw new Error("Request was rejected.");
    if (request.status === "BLOCKED") throw new Error("Request is blocked by the rules.");
    if (request.requestedById === actorId) {
      throw new Error("The requester cannot execute their own request.");
    }

    const approvals = (await this.repo.listApprovals(requestId)).filter(
      (a) => a.decision === "APPROVE",
    );
    const evaluation = await this.evaluate(
      request.potId,
      request.amountMinor,
      request.category,
      request.payee,
      new Date(),
      approvals,
    );

    if (evaluation.blocked) {
      await this.repo.updateRequestStatus(requestId, "BLOCKED");
      const reason = evaluation.violations.map((v) => v.message).join(" ");
      throw new Error(`Blocked by rules: ${reason}`);
    }
    if (!evaluation.approvalsSatisfied) {
      throw new Error(
        `Needs ${evaluation.requiredApprovals} approvals; only ${new Set(approvals.map((a) => a.approverId)).size} recorded.`,
      );
    }

    const entry = await this.repo.appendEntry({
      potId: request.potId,
      direction: "OUT",
      amountMinor: request.amountMinor,
      category: request.category,
      payee: request.payee,
      note: request.note,
      actorId,
      approvalId: request.id,
    });
    await this.repo.markExecuted(requestId, entry.id);
    return entry;
  }

  // ------------------------------------------------------------- helpers

  private async requireUser(userId: string): Promise<UserRecord & { id: string }> {
    const user = await this.repo.getUserById(userId);
    if (user === null) throw new Error(`Unknown user: ${userId}`);
    return user;
  }

  private async getRequestForMutation(requestId: string): Promise<RequestRecord> {
    const request = await this.repo.getRequest(requestId);
    if (request === null) throw new Error(`Unknown request: ${requestId}`);
    return request;
  }
}

export { formatMoney };
