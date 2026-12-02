import { periodKey } from "../domain";
import type { MinorUnits, PeriodGranularity } from "../domain";
import type {
  ApprovalDecision,
  ApprovalRecord,
  LedgerEntryRecord,
  NewLedgerEntry,
  PotRecord,
  RequestRecord,
  RequestStatus,
  TreasuryRepository,
  UserRecord,
  RequestEvaluationRecord,
} from "./repository";

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter.toString(36)}`;
}

function seqOf(id: string): number {
  const n = parseInt(id.split("-")[1] ?? "0", 36);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Pure in-memory repository. Used by unit tests and seed tooling.
 * Not for production use.
 */
export class InMemoryTreasuryRepository implements TreasuryRepository {
  private readonly users: (UserRecord & { passwordHash: string })[] = [];
  private readonly pots: PotRecord[] = [];
  private readonly entries: LedgerEntryRecord[] = [];
  private readonly requests: RequestRecord[] = [];
  private readonly approvals: ApprovalRecord[] = [];
  private readonly evaluations = new Map<string, RequestEvaluationRecord>();

  // --- seed helpers (not part of the interface) ---

  seedUser(user: UserRecord & { passwordHash: string }): void {
    this.users.push({ ...user });
  }

  seedPot(pot: PotRecord): void {
    this.pots.push({ ...pot });
  }

  // --- interface ---

  async listPots(): Promise<PotRecord[]> {
    return [...this.pots].sort((a, b) => a.order - b.order);
  }

  async getUserById(id: string): Promise<(UserRecord & { passwordHash: string }) | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async getUserByName(name: string): Promise<(UserRecord & { passwordHash: string }) | null> {
    return this.users.find((u) => u.name === name) ?? null;
  }

  async listUsers(): Promise<UserRecord[]> {
    return this.users.map(({ passwordHash: _ignored, ...rest }) => rest);
  }

  async appendEntry(entry: NewLedgerEntry): Promise<LedgerEntryRecord> {
    const record: LedgerEntryRecord = {
      id: nextId("entry"),
      potId: entry.potId,
      direction: entry.direction,
      amountMinor: entry.amountMinor,
      category: entry.category,
      payee: entry.payee,
      note: entry.note,
      actorId: entry.actorId,
      approvalId: entry.approvalId,
      createdAt: entry.createdAt ?? new Date(),
    };
    this.entries.push(record);
    return record;
  }

  async listEntries(limit?: number): Promise<LedgerEntryRecord[]> {
    const sorted = [...this.entries].sort((a, b) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return timeDiff !== 0 ? timeDiff : seqOf(b.id) - seqOf(a.id);
    });
    return limit === undefined ? sorted : sorted.slice(0, limit);
  }

  async listEntriesForPot(potId: string, limit?: number): Promise<LedgerEntryRecord[]> {
    const sorted = [...this.entries]
      .filter((e) => e.potId === potId)
      .sort((a, b) => {
        const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
        return timeDiff !== 0 ? timeDiff : seqOf(b.id) - seqOf(a.id);
      });
    return limit === undefined ? sorted : sorted.slice(0, limit);
  }

  async spentInPeriod(
    potId: string,
    asOf: Date,
    granularity: PeriodGranularity,
  ): Promise<MinorUnits> {
    const key = periodKey(asOf, granularity);
    return this.entries
      .filter(
        (e) =>
          e.potId === potId &&
          e.direction === "OUT" &&
          periodKey(e.createdAt, granularity) === key,
      )
      .reduce((sum, e) => sum + e.amountMinor, 0);
  }

  async potBalance(potId: string): Promise<MinorUnits> {
    return this.entries
      .filter((e) => e.potId === potId)
      .reduce(
        (sum, e) => sum + (e.direction === "IN" ? e.amountMinor : -e.amountMinor),
        0,
      );
  }

  async createRequest(input: {
    potId: string;
    amountMinor: MinorUnits;
    category: string;
    payee: string;
    note: string;
    requestedById: string;
  }): Promise<RequestRecord> {
    const record: RequestRecord = {
      id: nextId("req"),
      potId: input.potId,
      amountMinor: input.amountMinor,
      category: input.category,
      payee: input.payee,
      note: input.note,
      requestedById: input.requestedById,
      status: "PENDING",
      createdAt: new Date(),
      executedEntryId: null,
    };
    this.requests.push(record);
    return record;
  }

  async getRequest(id: string): Promise<RequestRecord | null> {
    return this.requests.find((r) => r.id === id) ?? null;
  }

  async listRequests(status?: RequestStatus): Promise<RequestRecord[]> {
    const sorted = [...this.requests].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    return status === undefined ? sorted : sorted.filter((r) => r.status === status);
  }

  async updateRequestStatus(id: string, status: RequestStatus): Promise<void> {
    const req = this.requests.find((r) => r.id === id);
    if (req === undefined) throw new Error(`Request not found: ${id}`);
    req.status = status;
  }

  async addApproval(
    requestId: string,
    approverId: string,
    decision: ApprovalDecision,
  ): Promise<ApprovalRecord> {
    if (this.approvals.some((a) => a.requestId === requestId && a.approverId === approverId)) {
      throw new Error("This approver already voted on the request.");
    }
    const record: ApprovalRecord = {
      id: nextId("appr"),
      requestId,
      approverId,
      decision,
      createdAt: new Date(),
    };
    this.approvals.push(record);
    return record;
  }

  async listApprovals(requestId: string): Promise<ApprovalRecord[]> {
    return this.approvals.filter((a) => a.requestId === requestId);
  }

  async markExecuted(requestId: string, entryId: string): Promise<void> {
    const req = this.requests.find((r) => r.id === requestId);
    if (req === undefined) throw new Error(`Request not found: ${requestId}`);
    req.status = "EXECUTED";
    req.executedEntryId = entryId;
  }

  async saveEvaluation(requestId: string, evaluation: RequestEvaluationRecord): Promise<void> {
    this.evaluations.set(requestId, evaluation);
  }

  async getEvaluation(requestId: string): Promise<RequestEvaluationRecord | null> {
    return this.evaluations.get(requestId) ?? null;
  }
}
