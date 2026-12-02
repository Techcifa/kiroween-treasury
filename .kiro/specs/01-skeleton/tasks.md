# Tasks — Treasury Skeleton

- [ ] 1. Scaffold workspace: root package.json (npm workspaces), tsconfig base, .gitignore (keep `.kiro` tracked).
- [ ] 2. Domain: `money.ts` (integer cents, format), `periods.ts` (period keys: monthly/weekly/daily/all-time) + unit tests.
- [ ] 3. Rules types: discriminated union for all 6 rule kinds, config type.
- [ ] 4. Rules engine: `evaluateRules` pure function + registry; violations with readable messages; approval-count aggregation. Unit tests for every rule (pass + fail) and multi-violation aggregation.
- [ ] 5. Prisma schema: Pot, LedgerEntry, ApprovalRequest, Approval, User.
- [ ] 6. Repository interface + InMemoryTreasuryRepository (unit-testable).
- [ ] 7. PrismaTreasuryRepository.
- [ ] 8. Services: deposit, requestPayment (evaluates rules), approve/reject, execute (re-evaluates, guardrails), views (balances, spent-vs-limit, audit trail). Unit tests via in-memory repo: happy path, blocked path, insufficient approvals, requester-self-approval rejection, reject-moves-no-money, append-only invariant.
- [ ] 9. Auth: scrypt hash, signed session cookie, role helpers + tests.
- [ ] 10. UI kit: Money, PotCard, SpentBar, LedgerTable, BlockedBanner (👻), StatusBadge.
- [ ] 11. `src/index.ts` public API; build passes; full test suite green.
- [ ] 12. Commit.

## Verification
- `npm test` — all rules and service tests pass.
- `npm run build -w skeleton` — type-checks clean under `strict`.
