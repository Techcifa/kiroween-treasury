# Kiroween – Project Conventions

## Language & Types
- TypeScript strict mode everywhere. `any` is a build error.
- All money values are integers in cents (never floats).
- Every public function has explicit parameter and return types.
- Prefer `type` over `interface` for plain data shapes; use `interface` only when extension is intended.

## Functions & Modules
- Keep functions small: one clear responsibility, ≤ 40 lines preferred.
- Pure logic lives in `skeleton/src/domain` or `skeleton/src/rules` — no I/O, no framework imports.
- Server actions and DB calls live in `skeleton/src/services`.

## Rules Engine
- **No money moves outside the rules engine.** Any code that mutates a balance or creates a ledger entry MUST call `RulesEngine.evaluate()` first.
- Every rule returns `{ allowed: boolean; reason: string }` — never throws.
- Adding a rule = adding a file in `skeleton/src/rules/`, exporting a `Rule` function, registering it in `skeleton/src/rules/index.ts`, and adding at least one unit test.

## Testing
- Test framework: Vitest.
- Rules engine tests live in `skeleton/tests/rules/`.
- Target: every rule has a passing and a failing test case.
- Run with `npm test` from the workspace root or `npm test --workspace=skeleton`.

## Commits
- Conventional commits: `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
- Never commit secrets or `.env` files.

## Dependencies
- Ask the user before adding anything outside: Next.js, Tailwind, Prisma, Vitest, TypeScript, zod.

## Styling
- Dark mode first. CSS variables for the Halloween palette:
  - `--clr-bg`: #0f0f1a  
  - `--clr-surface`: #1a1a2e  
  - `--clr-orange`: #f97316  
  - `--clr-purple`: #a855f7  
  - `--clr-text`: #e2e8f0
- Ghost icon (`👻`) when a payment is blocked.
- Tailwind utility classes only; no custom CSS files unless unavoidable.
