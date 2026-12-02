# Requirements — Treasury Skeleton

## Overview
A generic, reusable "money system" core: pots of money, an append-only ledger, a rules engine that gates every outflow, an approval workflow, role-based auth, and shared UI pieces. App-specific wording must never appear in the skeleton; apps configure it via a rules/config file and their own UI.

## Functional Requirements

### 1. Accounts & Pots
- **FR-1.1** Support multiple "pots" (budget categories), each with an id, name, and balance derived from the ledger.
- **FR-1.2** Every money movement is an append-only ledger entry recording: pot, direction (in/out), amount, category, payee, note, acting user, timestamp, and (for outflows) the linked approval id.
- **FR-1.3** A pot's balance is always equal to the sum of its ledger entries.

### 2. Rules Engine (pure, fully unit-tested)
- **FR-2.1** Rules are configured per app via a typed config; the engine is generic.
- **FR-2.2** A payment request is evaluated against ALL active rules and returns an aggregate result: allowed or blocked, with one clear human-readable reason per violated rule.
- **FR-2.3** Rule types (minimum set):
  - `spending-cap`: max amount per single outflow, per pot.
  - `period-limit`: max total spent per pot per period (monthly / weekly / daily).
  - `allowed-categories`: whitelist of categories per pot.
  - `allowed-payees`: whitelist of payees per pot.
  - `approval-threshold`: outflows above an amount require N approvals.
  - `time-lock`: outflows only allowed inside a time window (dates and/or days of week).
- **FR-2.4** Spending snapshot input: the engine receives already-spent amounts per pot/period from the caller; it performs no I/O.
- **FR-2.5** Insufficient funds in a pot always blocks, regardless of other rules.

### 3. Approval Flow
- **FR-3.1** Lifecycle: `pending → approved | rejected → executed` (or `pending → blocked` if rules fail at request time).
- **FR-3.2** Requests record requester, amount, pot, category, payee, note, and each approval decision (who, when).
- **FR-3.3** A request can only execute when: rules pass AND required approvals are satisfied AND status is `approved`.
- **FR-3.4** Rejecting a request never moves money.
- **FR-3.5** Approvals from the requester do not count.

### 4. Accounting Views
- **FR-4.1** Balance per pot.
- **FR-4.2** Spent vs. limit per pot for the current period (with % used).
- **FR-4.3** Readable audit trail: every ledger entry with who/what/when/why, newest first.

### 5. Auth & Roles
- **FR-5.1** Roles: `owner` (configure, deposit, approve, execute), `member` (deposit, request, view), `viewer` (view only).
- **FR-5.2** Session-based login (signed cookie), seeded users, no external auth service.

### 6. Non-Functional
- **NFR-6.1** TypeScript strict; money in integer cents; no `any`.
- **NFR-6.2** Core logic (domain, rules) has zero framework/DB imports and is fully unit-tested with Vitest.
- **NFR-6.3** The only allowed way to mutate balances is through the skeleton's execute/deposit services, which always invoke the rules engine.
- **NFR-6.4** Dependencies limited to: TypeScript, Vitest, Prisma (+@prisma/client), zod. Next.js/React/Tailwind only for the shared UI kit used by apps.
- **NFR-6.5** Tests run in < 10s.

## Out of Scope
- Multi-currency conversion, recurring payments, external bank integration, notifications.
