# Design — App 1: Haunted House Fund

## Reuse map
- Pots: Rent, Food, School Fees, Savings — seeded from `rules.config.ts`.
- Rules: monthly period-limits (food $600, school $300, rent $850), single-payment caps
  ($120 food, $200 school), category whitelists per pot, payee whitelist for rent
  (landlord only), approval-threshold ($50 → 2 approvals), weekday-only time-lock on
  food and school.
- Auth: parents = owners (approve + execute + deposit), kids = members (request + deposit),
  Lurch = viewer.
- UI: skeleton `PotCard` grid for "what's left this month", `SpentBar` vs monthly limit,
  `LedgerTable` audit trail, `BlockedBanner` (👻) for blocked requests.

## Flow
1. Kid requests a spend (form: pot, amount, payee, category, note).
2. Rules evaluated at request time → PENDING (with the 2-approval bar recorded) or
   BLOCKED with reasons shown next to the request.
3. Parents approve/reject; a second parent executes. The engine re-checks everything
   (limits, balance, weekday lock) at execution time.

## Seed
Users (pw = username): morticia, gomez, grandma (owners), wednesday, pugsley (members),
lurch (viewer). Opening deposits per pot; one executed rent payment, one pending savings
transfer ("Piranhas need a bigger tank"), one blocked fireworks request.
