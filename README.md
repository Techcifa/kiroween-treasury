# 👻 Kiroween Treasury Starter

A lean, reusable **treasury skeleton** — a money system where funds move only when hard
rules allow it — plus two apps built from it, for **Kiroween 2026** (Skeleton Crew).

- `skeleton/` — the shared core: append-only ledger, rules engine, approval flow, auth, UI kit
- `apps/household` — **Haunted House Fund**: a family budget with monthly caps and two-parent approvals
- `apps/projects` — **Crypt Keeper**: community project funds with a public transparency ledger

The skeleton contains zero app-specific wording. Each app configures pots, limits, and
thresholds in a single `rules.config.ts` and builds its own UI on top.

## Run it (under 2 minutes each)

Requires Node 18+.

```bash
npm install
npm run setup          # creates .env files + pushes the SQLite schemas
npm run dev:household  # http://localhost:3100
npm run dev:projects   # http://localhost:3200  (transparency page: /transparency)
```

Each app seeds itself on first load (users, pots, opening funding, and sample requests —
all created *through* the rules engine, never by SQL shortcuts).

> **Weekend note:** food & school (household) and marketing (projects) pots are
> weekday-only. If you demo on a Saturday or Sunday, requests against those pots show
> the ghost — that's the `time-lock` rule working exactly as configured, not a bug.

**Haunted House Fund** (login, password = username):
`morticia` / `gomez` / `grandma` (parents, owners) · `wednesday` / `pugsley` (kids, members) · `lurch` (viewer)

**Crypt Keeper**: `dracula` / `elvira` (treasurer + lead, owners) · `frankenstein` (member) · `creeper` (viewer) —
and the public pages `/transparency` and `/donate` need no login.

Run the skeleton test suite: `npm test` (54 tests, Vitest).

## The skeleton

| Piece | What it does |
| --- | --- |
| Pots & ledger | Pots (budget categories) with balances **derived** from an append-only ledger. Every entry records who, what, when, why. |
| Rules engine | Pure, fully unit-tested. A payment that breaks any rule is blocked with a readable reason. |
| Approval flow | request → approve/reject → execute. Nothing executes without passing the rules (re-checked at execution time). |
| Views | Balance per pot, spent vs. limit, readable audit trail. |
| Auth | scrypt passwords, signed-cookie sessions, roles: owner / member / viewer. |

**Invariant: no money moves outside the rules engine.** The only code path that creates an
`OUT` ledger entry is `Treasury.execute`, which re-evaluates every rule (including the
insufficient-funds check) at execution time.

## Rules Engine

The current rule set (`skeleton/src/rules/types.ts`, registry in `skeleton/src/rules/registry.ts`):

| Rule kind | What it enforces | Config keys |
| --- | --- | --- |
| `spending-cap` | Max amount per single outflow, per pot | `maxAmount`, `potIds` |
| `period-limit` | Max total spent per pot per period (daily / weekly / monthly / all-time) | `granularity`, `limit`, `potIds` |
| `allowed-categories` | Whitelist of categories per pot | `categories`, `potIds` |
| `allowed-payees` | Whitelist of payees per pot | `payees`, `potIds` |
| `approval-threshold` | Outflows above an amount require N approvals | `aboveAmount`, `minApprovals` |
| `time-lock` | Outflows only inside a time window (dates, weekdays, hours) | `notBefore`, `notAfter`, `daysOfWeek`, `hours` |

System invariants (always on, not configurable): insufficient funds always blocks, and
missing approvals always block execution. Violations from multiple rules are all reported.
When a payment is blocked, the UI shows a ghost 👻 with the exact reasons.

**Adding a rule**: add a member to the `Rule` union in `skeleton/src/rules/types.ts`, a case
in `checkRule` (`skeleton/src/rules/engine.ts`), an entry in the registry, and tests in
`skeleton/tests/`. (A Kiro hook reminds you to update this table — see `.kiro/hooks/`.)

## How each app reuses the skeleton

Both apps do exactly three things:

1. **Configure** a `rules.config.ts`: pot ids, the rule list, approver roles. That file is
   the only place app-specific money policy lives.
2. **Instantiate** one `Treasury` (`new Treasury(repo, config)`) backed by the shared Prisma
   schema and their own SQLite file.
3. **Build pages** from the skeleton UI kit (`PotCard`, `SpentBar`, `LedgerTable`,
   `BlockedBanner` with the ghost, `StatusBadge`, `Money`) and server actions that call
   `treasury.requestPayment / approve / reject / execute / deposit`.

- **Haunted House Fund** rules: $600/mo food, $300/mo school, $850/mo rent, $120 single
  food purchase cap, category & payee whitelists, weekday-only food/school spending, and
  **two approvals** for anything above $50.
- **Crypt Keeper** rules: pots are budget lines (equipment / venue / marketing /
  contingency), payouts must match a budget-line category, $500 single payout cap, all-time
  budget totals per line, approved venues only, weekdays-only marketing, **two approvals**
  above $100 — plus a public ledger at `/transparency` and a login-free `/donate` page.

## Repo layout

```
skeleton/            core template (domain, rules, services, auth, ui kit, 54 tests)
apps/household/      App 1 — Haunted House Fund
apps/projects/       App 2 — Crypt Keeper
.kiro/               specs (requirements/design/tasks), steering, hooks — committed
```

## Stack

TypeScript (strict) · Next.js App Router · Tailwind CSS v4 · Prisma + SQLite · Vitest.
No other runtime dependencies. Money is always integer cents.

## License

MIT — see [LICENSE](./LICENSE).
