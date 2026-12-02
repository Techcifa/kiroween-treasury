import { PrismaClient } from "@prisma/client";
import { periodKey } from "../domain";
import type { MinorUnits, PeriodGranularity } from "../domain";
import type {
  ApprovalDecision,
  ApprovalRecord,
  LedgerEntryRecord,
  NewLedgerEntry,
  PotRecord,
  RequestEvaluationRecord,
  RequestRecord,
  RequestStatus,
  Role,
  TreasuryRepository,
  UserRecord,
  Direction,
} from "./repository";

/**
 * SQLite-backed repository via Prisma. The client must be generated first:
 *   npx prisma generate --schema skeleton/prisma/schema.prisma
 * Each app sets its own DATABASE_URL (its own SQLite file).
 */

type DbRequest = {
  id: string;
  potId: string;
  amountMinor: number;
  category: string;
  payee: string;
  note: string;
  requestedById: string;
  status: string;
  createdAt: Date;
  executedEntryId: string | null;
  evaluationJson: string | null;
};

type DbEntry = {
  id: string;
  potId: string;
  direction: string;
  amountMinor: number;
  category: string;
  payee: string;
  note: string;
  actorId: string | null;
  approvalId: string | null;
  createdAt: Date;
};

export class PrismaTreasuryRepository implements TreasuryRepository {
  constructor(private readonly db: PrismaClient) {}

  async listPots(): Promise<PotRecord[]> {
    const pots = await this.db.pot.findMany({ orderBy: { order: "asc" } });
    return pots.map((p) => ({ id: p.id, name: p.name, order: p.order }));
  }

  async getUserById(id: string) {
    const u = await this.db.user.findUnique({ where: { id } });
    return u === null ? null : { id: u.id, name: u.name, role: u.role as Role, passwordHash: u.passwordHash };
  }

  async getUserByName(name: string) {
    const u = await this.db.user.findUnique({ where: { name } });
    return u === null ? null : { id: u.id, name: u.name, role: u.role as Role, passwordHash: u.passwordHash };
  }

  async listUsers(): Promise<UserRecord[]> {
    const users = await this.db.user.findMany();
    return users.map((u) => ({ id: u.id, name: u.name, role: u.role as Role }));
  }

  async appendEntry(entry: NewLedgerEntry): Promise<LedgerEntryRecord> {
    const created = await this.db.ledgerEntry.create({
      data: {
        potId: entry.potId,
        direction: entry.direction,
        amountMinor: entry.amountMinor,
        category: entry.category,
        payee: entry.payee,
        note: entry.note,
        actorId: entry.actorId,
        approvalId: entry.approvalId,
        ...(entry.createdAt === undefined ? {} : { createdAt: entry.createdAt }),
      },
    });
    return this.toEntryRecord(created);
  }

  async listEntries(limit?: number): Promise<LedgerEntryRecord[]> {
    const entries = await this.db.ledgerEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: limit ?? 1000,
    });
    return entries.map((e) => this.toEntryRecord(e));
  }

  async listEntriesForPot(potId: string, limit?: number): Promise<LedgerEntryRecord[]> {
    const entries = await this.db.ledgerEntry.findMany({
      where: { potId },
      orderBy: { createdAt: "desc" },
      take: limit ?? 1000,
    });
    return entries.map((e) => this.toEntryRecord(e));
  }

  async spentInPeriod(
    potId: string,
    asOf: Date,
    granularity: PeriodGranularity,
  ): Promise<MinorUnits> {
    const entries = await this.db.ledgerEntry.findMany({
      where: { potId, direction: "OUT" },
      select: { amountMinor: true, createdAt: true },
    });
    const key = periodKey(asOf, granularity);
    return entries
      .filter((e) => periodKey(e.createdAt, granularity) === key)
      .reduce((sum, e) => sum + e.amountMinor, 0);
  }

  async potBalance(potId: string): Promise<MinorUnits> {
    const entries = await this.db.ledgerEntry.findMany({
      where: { potId },
      select: { direction: true, amountMinor: true },
    });
    return entries.reduce(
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
    const r = await this.db.approvalRequest.create({ data: input });
    return this.toRequestRecord(r);
  }

  async getRequest(id: string): Promise<RequestRecord | null> {
    const r = await this.db.approvalRequest.findUnique({ where: { id } });
    return r === null ? null : this.toRequestRecord(r);
  }

  async listRequests(status?: RequestStatus): Promise<RequestRecord[]> {
    const requests = await this.db.approvalRequest.findMany({
      ...(status === undefined ? {} : { where: { status } }),
      orderBy: { createdAt: "desc" },
    });
    return requests.map((r) => this.toRequestRecord(r));
  }

  async updateRequestStatus(id: string, status: RequestStatus): Promise<void> {
    await this.db.approvalRequest.update({ where: { id }, data: { status } });
  }

  async addApproval(
    requestId: string,
    approverId: string,
    decision: ApprovalDecision,
  ): Promise<ApprovalRecord> {
    const a = await this.db.approval.create({ data: { requestId, approverId, decision } });
    return { id: a.id, requestId: a.requestId, approverId: a.approverId, decision: a.decision as ApprovalDecision, createdAt: a.createdAt };
  }

  async listApprovals(requestId: string): Promise<ApprovalRecord[]> {
    const list = await this.db.approval.findMany({
      where: { requestId },
      orderBy: { createdAt: "asc" },
    });
    return list.map((a) => ({
      id: a.id,
      requestId: a.requestId,
      approverId: a.approverId,
      decision: a.decision as ApprovalDecision,
      createdAt: a.createdAt,
    }));
  }

  async markExecuted(requestId: string, entryId: string): Promise<void> {
    await this.db.approvalRequest.update({
      where: { id: requestId },
      data: { status: "EXECUTED", executedEntryId: entryId },
    });
  }

  async saveEvaluation(requestId: string, evaluation: RequestEvaluationRecord): Promise<void> {
    await this.db.approvalRequest.update({
      where: { id: requestId },
      data: { evaluationJson: JSON.stringify(evaluation) },
    });
  }

  async getEvaluation(requestId: string): Promise<RequestEvaluationRecord | null> {
    const r = await this.db.approvalRequest.findUnique({
      where: { id: requestId },
      select: { evaluationJson: true },
    });
    if (r?.evaluationJson === null || r?.evaluationJson === undefined) return null;
    return JSON.parse(r.evaluationJson) as RequestEvaluationRecord;
  }

  // seed helpers (not part of the interface)
  async seedUser(user: { id?: string; name: string; passwordHash: string; role: Role }) {
    return this.db.user.create({
      data: {
        name: user.name,
        passwordHash: user.passwordHash,
        role: user.role,
        ...(user.id === undefined ? {} : { id: user.id }),
      },
    });
  }

  async seedPot(pot: { id: string; name: string; order: number }) {
    return this.db.pot.create({ data: pot });
  }

  private toEntryRecord(e: DbEntry): LedgerEntryRecord {
    return {
      id: e.id,
      potId: e.potId,
      direction: e.direction as Direction,
      amountMinor: e.amountMinor,
      category: e.category,
      payee: e.payee,
      note: e.note,
      actorId: e.actorId,
      approvalId: e.approvalId,
      createdAt: e.createdAt,
    };
  }

  private toRequestRecord(r: DbRequest): RequestRecord {
    return {
      id: r.id,
      potId: r.potId,
      amountMinor: r.amountMinor,
      category: r.category,
      payee: r.payee,
      note: r.note,
      requestedById: r.requestedById,
      status: r.status as RequestRecord["status"],
      createdAt: r.createdAt,
      executedEntryId: r.executedEntryId,
    };
  }
}
