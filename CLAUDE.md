# Tea Farm Manager

A pnpm/Turborepo monorepo. Today it holds:

- `apps/api` — NestJS backend (GraphQL + a few REST auth routes), Postgres via Sequelize, Redis for refresh-token storage.
- `packages/shared` — framework-free TypeScript shared between the API and any future client: pay-rule math, PIN-strength checks, the `Role` enum.
- `packages/theme` — design tokens (colors, type, spacing, radius, size, shadow) generated from `design/tokens.json`. See "Design system" below.
- `design/` — the latest Claude Design export: tokens, one `.dc.html` per screen, component styles. Source of truth for UI, once `apps/mobile` exists.

`apps/mobile` doesn't exist yet — don't assume it does. There's no consumer of `packages/theme` yet either; it exists only to keep tokens generated and tested ahead of the mobile app.

## Commands

Run from the repo root unless noted.

- `pnpm install` — installs all workspace packages.
- `pnpm turbo run build` — builds everything (`@farm/shared` first, `@farm/api` depends on it).
- `pnpm --filter shared test` — pay-rule/PIN-rule unit tests, no DB needed.
- `pnpm --filter api test` — Nest integration tests; needs a live Postgres + Redis.
- `pnpm --filter api db:migrate` / `db:migrate:undo` / `db:seed` — schema migrations and the dev-only seeder (creates one OWNER login, phone `0700000000` PIN `2580` — never run this seeder against a real deployment).
- `pnpm --filter api import:excel "<path to .xlsx>"` — one-time/idempotent import of the historical Google Sheets export (Blocks, Workers, Daily Pickings only; see the script's header comment for what it deliberately skips).
- `pnpm design:status` — prints the design export's date and canvas/design-system versions from `design/VERSION.json`, so you know what the repo is built against.
- `pnpm --filter theme build` / `test` — regenerates `packages/theme/src/tokens.generated.ts` from `design/tokens.json`, then compiles / runs the generator's own tests. That generated file is gitignored; never hand-edit it or commit it.

## Design system

- `design/tokens.json` is the one source of truth for colors, type, spacing, radius, size and shadow. `packages/theme` generates typed TS from it (`pnpm --filter theme build`) — never hand-edit a color or size in app code; change it in the design system, re-export, and rebuild.
- Colors and the two `shadow` tokens are theme-aware (`light`/`dark`); use `colorsForTheme('light' | 'dark')` from `packages/theme` rather than reaching into `colorTokens` directly.
- Shadow tokens are kept as raw CSS `box-shadow` strings — React Native has no direct equivalent (no multi-layer shadows, Android uses `elevation` instead of `shadowOffset`/`shadowRadius`). Don't invent a lossy conversion; the mobile app will need its own per-platform mapping when it's built.
- `design/SCREENS.md` maps every `.dc.html` file to the route it becomes in `apps/mobile`. Read the matching screen file before building or changing it, once `apps/mobile` exists.
- **Refresh workflow:** when the canvas changes, ask Claude in the design chat to "export the latest design for the repo," unzip the export over `design/`, and commit it as `design: sync <date>` — the commit history then shows exactly when the design changed. Run `pnpm design:status` first if you're not sure the repo is current.

## Database rules

- **Schema changes go through migrations.** `synchronize` is off. Add a new file under `apps/api/src/database/migrations/`; never hand-edit a column in an entity file without a matching migration.
- **Money is a whole-KES integer. Kilos are stored as tenths of a kg** (16.5kg → `165`), on `Transaction.amount`, `Expense.amount` (whole KES), `Target.amount` (tenths-of-kg), and `Payout.huddleRate` (tenths-of-kg — the free-kg threshold). `Payout.amountPerKg` is the only KES-per-whole-kg rate field. Never store or compare these as floats.
- **No kilo, payment or stock record is ever hard-deleted or edited in place.** Two different patterns are in play, by design, because some tables are referenced by foreign key and some aren't:
  - `Transaction`, `Payout`, `Expense` — nothing points at these by id outside their own audit chain. A correction via `correctRecord()` (`apps/api/src/core/correct-record.ts`) soft-deletes the old row and inserts a new one with `supersedesId` pointing back and a required `correctionReason`.
  - `StaffMember`, `Block` — other tables carry `staffMemberId`/`blockId` foreign keys, so their row can't be replaced without orphaning those references. A correction via `reviseRecord()` (`apps/api/src/core/revise-record.ts`) updates the row **in place** (id never changes) and writes a `StaffMemberRevision`/`BlockRevision` row capturing the previous values, who changed it, and why.
  - Don't add a third pattern. If a new table needs corrections, decide which of the two it matches (is anything else FK'd to it?) before writing the service method.

## Auth & roles

- Login is phone number + 4-digit PIN, not a password — there is no `password` column. A user is created via `inviteUser` (OWNER/CO_OWNER only), which SMS's a 6-digit code; the invitee calls `POST /auth/claim-invite` with that code plus a chosen PIN to activate. `isWeakPin()` (`packages/shared`) rejects all-same-digit and simple-sequence PINs.
- 5 wrong PINs locks the account (`status: LOCKED`); only `POST /auth/reset` by an OWNER/CO_OWNER re-issues an invite code and unlocks it.
- `SmsService` (`apps/api/src/modules/sms/`) logs to the console in dev; it switches to Africa's Talking automatically when `AT_API_KEY` is set. Don't branch on that env var yourself elsewhere — inject `SMS_SERVICE`.
- Four roles only: `OWNER`, `CO_OWNER`, `MANAGER`, `VIEWER` (`packages/shared/src/roles.ts`). There is no separate "recorder/checker" role — that was merged into Manager.
- Enforcement is server-side via `@Roles(...)` + `RolesGuard`, checked against the JWT's `role` claim — never trust a client-supplied role. Money- and roster-affecting mutations (`checkout`, `editTransaction`, `editMember`, `editPayout`, `deactivate`) are OWNER/CO_OWNER only; reads are open to any authenticated role.
- A module whose resolver/controller uses `GqlAuthGuard`/`JwtAuthGuard`/`RolesGuard` must import `AuthModule` (with `forwardRef()`, since `AuthModule` imports `UserModule`) — otherwise Nest instantiates the guard without `AuthService` and every guarded call fails with a `Cannot read properties of undefined` error that only shows up at request time, not at build time.

## What's deliberately not built yet

M-Pesa B2C payouts, quarterly-target redesign, fertilizer tracking, and the mobile app itself (`apps/mobile`). Don't scaffold these speculatively — ask before adding scope here.
