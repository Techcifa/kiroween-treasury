# Kiroween — Project Conventions

## Language & Types
- TypeScript strict mode everywhere (`tsconfig.base.json`). `any` is a build error.
- All money values are integer cents (`MinorUnits` from `skeleton/src/domain/money.ts`). Never floats.
- Every exported function has explicit parameter and return types.
- Prefer `type` over `interface` for plain data shapes.

## Architecture (as built)
- **Domain** (`skeleton/src/domain`): pure money/period helpers. No framework, no DB, no Node APIs.
- **Rules** (`skeleton/src/rules`): pure evaluation. `evaluateRules(payment, snapshot, potBalance, rules, approvals)` in `engine.ts` returns `{ blocked, allowed, violations, requiredApprovals, approvalsSatisfied }`. Rules are a discriminated union in `types.ts`; kinds are registered in `registry.ts`.
- **Services** (`skeleton/src/services`): the `Treasury` class is the only money-mover. `execute()` is the only creator of `OUT` ledger entries and re-evaluates every rule at execution time. `approve()` flips a request to `APPROVED` once the approval bar is met; `requestPayment()` auto-approves zero-threshold requests. Repositories implement `TreasuryRepository` (Prisma/SQLite in production, in-memory in tests).
- **Auth** (`skeleton/src/auth`): scrypt hashes, HMAC-signed session cookie, roles owner/member/viewer.
- **Apps** configure everything app-specific in a single `rules.config.ts` (pots, rule list, approver/depositor roles) and build UI from `skeleton/src/ui`.
- The skeleton contains no app-specific wording, and no app touches the ledger directly.

## Rules Engine
- No money moves outside the rules engine. Any change that mutates a balance or creates a ledger entry must go through `Treasury`.
- Rules never throw; they report violations with complete, human-readable messages (amounts included).
- Adding a rule = new member of the `Rule` union, a case in `checkRule`, a registry entry, unit tests (pass + fail), and updating the Rules Engine table in the README (a hook reminds you).

## Testing
- Vitest, `skeleton/tests/`. Every rule has a passing and a failing case.
- Service-level tests run against `InMemoryTreasuryRepository`.
- Run: `npm test` (workspace root) — must stay green before any commit.

## Styling
- Dark mode first. Halloween palette via CSS variables: `--clr-bg: #0f0f1a`, `--clr-surface: #1a1a2e`, `--clr-orange: #f97316`, `--clr-purple: #a855f7`, `--clr-text: #e2e8f0`.
- No radial gradient blobs; flat surfaces with a subtle vignette (`box-shadow: inset ...`).
- Headings use `.font-display` (serif stack); money uses tabular numerals (`.num` / `tabular-nums`).
- Ghost 👻 appears whenever the rules engine blocks a payment.
- Both apps must list `@source "../../../../skeleton/src/ui/**/*.{ts,tsx}"` in `globals.css` so the shared kit's Tailwind classes are not purged.

## Commits
- Conventional commits: `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
- Never commit secrets, `.env`, or `*.db` files (`.kiro/` IS committed).

## Dependencies
- Allowed: TypeScript, Next.js, React, Tailwind, Prisma (@prisma/client), Vitest. Anything else requires asking the user first.
