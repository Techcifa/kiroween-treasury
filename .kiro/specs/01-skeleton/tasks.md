# Tasks — Treasury Skeleton

- [x] 1. Scaffold workspace: root package.json (npm workspaces), tsconfig base, .gitignore (keep `.kiro` tracked).
- [x] 2. Domain: `money.ts` (integer cents, format), `periods.ts` (period keys: monthly/weekly/daily/all-time) + unit tests.
- [x] 3. Rules types: discriminated union for all 6 rule kinds, config type.
- [x] 4. Rules engine: `evaluateRules` pure function + registry; violations with readable messages; approval-count aggregation. Unit tests for every rule (pass + fail) and multi-violation aggregation.
- [x] 5. Prisma schema: Pot, LedgerEntry, ApprovalRequest, Approval, User.
- [x] 6. Repository interface + InMemoryTreasuryRepository (unit-testable).
- [x] 7. PrismaTreasuryRepository.
- [x] 8. Services: deposit, requestPayment (evaluates rules), approve/reject, execute (re-evaluates, guardrails), views (balances, spent-vs-limit, audit trail). Unit tests via in-memory repo: happy path, blocked path, insufficient approvals, requester-self-approval rejection, reject-moves-no-money, append-only invariant.
- [x] 9. Auth: scrypt hash, signed session cookie, role helpers + tests.
- [x] 10. UI kit: Money, PotCard, SpentBar, LedgerTable, BlockedBanner (👻), StatusBadge.
- [x] 11. `src/index.ts` public API; build passes; full test suite green.
- [x] 12. Commit.

## Verification
- `npm test` — all rules and service tests pass.
- `npm run build -w skeleton` — type-checks clean under `strict`.
