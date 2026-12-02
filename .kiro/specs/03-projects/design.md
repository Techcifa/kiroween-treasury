# Design — App 2: Crypt Keeper

## Reuse map
- Pots = budget lines: Equipment, Venue, Marketing, Contingency.
- Rules: category whitelists make every payout match a budget line; venue payee whitelist;
  $500 single-payout cap; all-time period-limits as budget totals (equipment $2,000,
  venue $1,500, marketing $600); approval-threshold ($100 → 2 approvals); weekday-only
  marketing payouts.
- Auth: dracula (treasurer, owner), elvira (lead, owner), frankenstein (member),
  creeper (viewer).
- UI: skeleton components for the dashboard; `LedgerTable` reused verbatim for the public
  transparency page.

## Public pages (no login)
- `/transparency` — raised vs. spent, budget-line balances, full ledger.
- `/donate` — public donation form; recorded as an inflow via the treasury (deposits are
  the only inflow path, so even public money lands in the append-only ledger).

## Flow
1. Donations recorded (team or public form) → IN entries.
2. Team member requests a payout against a budget line.
3. Blocked if the category doesn't match the line, the payee isn't approved, over the cap,
   or over the all-time budget. Otherwise treasurer + lead approve, then execute.

## Seed
Sponsor round from "Acme Corp", a community fundraiser, one executed equipment payout
(PA system rental), one pending venue booking, one blocked request to a non-approved venue.
