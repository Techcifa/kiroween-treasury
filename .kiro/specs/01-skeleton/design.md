# Design — Treasury Skeleton

## Architecture

```
┌─────────────┐     rules/config      ┌──────────────────┐
│  App (UI)   │ ────────────────────▶ │  Treasury Core   │
│  Next.js    │                      │  (skeleton)      │
└─────────────┘                      └────────┬─────────┘
                                              │ repository interface
                                     ┌────────▼─────────┐
                                     │ Prisma + SQLite  │
                                     └──────────────────┘
```

**Purity boundary.** `src/domain` and `src/rules` are pure TypeScript: no Prisma, no React, no Node APIs. Services in `src/services` compose them with a `TreasuryRepository` interface, implemented twice: `PrismaTreasuryRepository` (SQLite) and `InMemoryTreasuryRepository` (used by tests and by apps' seed/demo tooling).

## Data Model (Prisma)

- `Pot` — id, name, order.
- `LedgerEntry` — id, potId, direction (`IN`/`OUT`), amountMinor (int), category, payee, note, actorId, approvalId?, createdAt. Append-only: no update/delete paths anywhere in code.
- `ApprovalRequest` — id, potId, amountMinor, category, payee, note, requestedById, status (`PENDING`/`APPROVED`/`REJECTED`/`EXECUTED`/`BLOCKED`), createdAt, executedEntryId?.
- `Approval` — id, requestId, approverId, decision (`APPROVE`/`REJECT`), createdAt.
- `User` — id, name, role (`OWNER`/`MEMBER`/`VIEWER`), passwordHash (scrypt).

Balances are derived: `SUM(IN) - SUM(OUT)` per pot. No cached balance column that can drift.

## Rules Engine

```ts
type PaymentRequest = {
  potId: string; amountMinor: number; category: string;
  payee: string; occurredAt: Date;
  approvalsSoFar: { approverId: string }[];
};

type SpendingSnapshot = Record<`${potId}:${periodKey}`, number>;

type Rule = { id: string; kind: RuleKind; ... }   // discriminated union

type EvaluationResult = {
  allowed: boolean;
  violations: { ruleId: string; kind: RuleKind; message: string }[];
  requiredApprovals: number;   // 0 when no threshold applies
  approvalsSatisfied: boolean;
};
```

`evaluateRules(payment, snapshot, potBalance, rules)` iterates all rules, collects violations, computes `requiredApprovals = max(0, thresholds)`, and returns `allowed = violations.length === 0`. The service layer then also checks `approvalsSatisfied` before executing. Every violation message is complete and human-readable, e.g. "Pot 'food' has a monthly limit of 300.00; 285.50 already spent, request is 20.00."

Adding a rule = new member of the `Rule` union + a case in `evaluate` + tests. A registry map `RuleKind → checkFn` keeps `evaluate` open for extension without editing the loop.

## Services (the only mutation path)

- `deposit(input)` — IN entry; allowed for owner/member; no category whitelist.
- `requestPayment(input)` — creates PENDING approval request; runs rule evaluation; stores violations on the request (status stays PENDING so a time-locked payment can still be approved and executed later).
- `approve(requestId, approverId)` / `reject(...)` — records decision; requester cannot approve own request.
- `execute(requestId, actorId)` — re-evaluates rules (source of truth is the engine), requires `approvalsSatisfied`, requires `allowed`, then creates the OUT ledger entry in the same transaction and marks request EXECUTED. **No execute path exists that skips `evaluateRules`.**

## Auth

`src/auth`: scrypt password hash, HMAC-signed session cookie (`uid`, `exp`), `requireRole(session, minimum)` helper. Apps own their login page; skeleton exports `hashPassword`, `verifyPassword`, `signSession`, `readSession`.

## UI Kit (`src/ui`)

Framework-agnostic React components consumed by both apps via `transpilePackages`:
`Money`, `PotCard`, `LedgerTable`, `BlockedBanner` (ghost 👻 + reason list), `StatusBadge`, `SpentBar` (spent vs. limit). Styled with Tailwind classes and the Halloween CSS variables from steering.

## Testing

Vitest. `InMemoryTreasuryRepository` makes service-level tests (approval flow, execute guards) possible without a DB. Rules tests cover every rule × pass/fail cases, plus aggregation (multiple violations) and approval counting.

## Package Layout

```
skeleton/
  prisma/schema.prisma
  src/domain/{money,periods}.ts
  src/rules/{types,engine,registry}.ts
  src/services/{repository,prisma-repo,in-memory-repo,treasury}.ts
  src/auth/{password,session,roles}.ts
  src/ui/*.tsx
  src/index.ts
  tests/*.test.ts
```
