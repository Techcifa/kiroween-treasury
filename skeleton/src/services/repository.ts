import type { MinorUnits } from "../domain";
import type { RuleEvaluation } from "../rules";

export type Role = "OWNER" | "MEMBER" | "VIEWER";
export type Direction = "IN" | "OUT";
export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXECUTED" | "BLOCKED";
export type ApprovalDecision = "APPROVE" | "REJECT";

export interface UserRecord {
  id: string;
  name: string;
  role: Role;
}

export interface PotRecord {
  id: string;
  name: string;
  order: number;
}

export interface LedgerEntryRecord {
  id: string;
  potId: string;
  direction: Direction;
  amountMinor: MinorUnits;
  category: string;
  payee: string;
  note: string;
  actorId: string | null;
  approvalId: string | null;
  createdAt: Date;
}

export interface ApprovalRecord {
  id: string;
  requestId: string;
  approverId: string;
  decision: ApprovalDecision;
  createdAt: Date;
}

export interface RequestRecord {
  id: string;
  potId: string;
  amountMinor: MinorUnits;
  category: string;
  payee: string;
  note: string;
  requestedById: string;
  status: RequestStatus;
  createdAt: Date;
  executedEntryId: string | null;
}

/** Stored evaluation result at request time, for the audit trail. */
export interface RequestEvaluationRecord {
  requestId: string;
  violations: RuleEvaluation["violations"];
  requiredApprovals: number;
}

export interface NewLedgerEntry {
  potId: string;
  direction: Direction;
  amountMinor: MinorUnits;
  category: string;
  payee: string;
  note: string;
  actorId: string | null;
  approvalId: string | null;
  createdAt?: Date;
}

export interface TreasuryRepository {
  // pots / users
  listPots(): Promise<PotRecord[]>;
  getUserById(id: string): Promise<(UserRecord & { passwordHash: string }) | null>;
  getUserByName(name: string): Promise<(UserRecord & { passwordHash: string }) | null>;
  listUsers(): Promise<UserRecord[]>;

  // ledger (append-only)
  appendEntry(entry: NewLedgerEntry): Promise<LedgerEntryRecord>;
  listEntries(limit?: number): Promise<LedgerEntryRecord[]>;
  listEntriesForPot(potId: string, limit?: number): Promise<LedgerEntryRecord[]>;
  /** Sum of OUT amounts for a pot in the period containing `asOf`. */
  spentInPeriod(potId: string, asOf: Date, granularity: "daily" | "weekly" | "monthly" | "all-time"): Promise<MinorUnits>;
  potBalance(potId: string): Promise<MinorUnits>;

  // approvals
  createRequest(input: {
    potId: string;
    amountMinor: MinorUnits;
    category: string;
    payee: string;
    note: string;
    requestedById: string;
  }): Promise<RequestRecord>;
  getRequest(id: string): Promise<RequestRecord | null>;
  listRequests(status?: RequestStatus): Promise<RequestRecord[]>;
  updateRequestStatus(id: string, status: RequestStatus): Promise<void>;
  addApproval(requestId: string, approverId: string, decision: ApprovalDecision): Promise<ApprovalRecord>;
  listApprovals(requestId: string): Promise<ApprovalRecord[]>;
  markExecuted(requestId: string, entryId: string): Promise<void>;
  saveEvaluation(requestId: string, evaluation: RequestEvaluationRecord): Promise<void>;
  getEvaluation(requestId: string): Promise<RequestEvaluationRecord | null>;
}
