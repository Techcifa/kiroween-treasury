# Requirements — App 1: Household Budget ("Haunted House Fund")

Built on the skeleton. Family money management with hard caps.

## FRs
- **H-1** Pots: Rent, Food, School Fees, Savings (seeded).
- **H-2** Parents (role `owner`) deposit into pots and set monthly limits via a config file.
- **H-3** Members (kids) request spends from a pot; requests pass household rules.
- **H-4** Big spends (configurable threshold, default $50) require **two approvals** (two parents, or parent + co-owner).
- **H-5** No weekend/night spend rule for kid requests (time-lock) — configurable.
- **H-6** Dashboard: what's left in each pot this month, spent vs. monthly limit bar, recent requests with status.
- **H-7** Audit trail page readable by any role.
- **H-8** Login as parent or kid; kid sees only request + dashboard flows.

## Non-goals
Real bank sync, receipts, multi-currency.
