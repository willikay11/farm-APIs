# Tea Farm Manager

One repository for the whole system: the backend API, the mobile app (owner and field modes), and the code they share. Built for a tea farm in Lari, Kiambu, that delivers to Kambaa (KTDA).

**What it solves:** record keeping, profit and loss by month and year, yield forecasts by block, advance and fertilizer theft, and paying workers correctly every week.

---

## 1. Repository layout

```
tea-farm-manager/
├── apps/
│   ├── api/            Node.js backend (your existing backend moves here)
│   └── mobile/         Expo (React Native) app: one app, two modes by role
├── packages/
│   ├── shared/         Types, zod schemas, pay rules, KTDA parsing (used by api AND mobile)
│   └── theme/          Design tokens for React Native, generated from design/tokens.json
├── design/             Latest export of the Claude Design work (source of truth for UI)
│   ├── VERSION.json    Which canvas and design-system versions this export is
│   ├── SCREENS.md      Every screen → its route in apps/mobile
│   ├── screens/        One .dc.html file per screen (markup, copy, spacing)
│   ├── tokens.json     Colours (light + night emerald), type, radius, shadows
│   ├── tfm-tokens.css  The same tokens as CSS variables
│   └── components/     Design-system component styles (Button, StatusPill, WorkerCard …)
├── scripts/
│   └── design-status.mjs   Prints which design version the repo is built against
├── .claude/
│   ├── skills/         Project skills Claude Code loads automatically (see section 5)
│   └── rules/          Rules that load only for matching files (e.g. mobile UI)
├── CLAUDE.md           Standing instructions for Claude Code in this repo
└── README.md
```

**Tooling:** pnpm workspaces + Turborepo, TypeScript everywhere.

| Part | Choice | Why |
|---|---|---|
| Mobile | Expo + Expo Router, TypeScript | One codebase for Android first; over-the-air updates |
| Offline | expo-sqlite queue, sync when online | The farm signal is weak; nothing typed may be lost |
| API | Your existing Node.js backend, moved into `apps/api` | Keep what works; audit it against the requirements |
| Database | PostgreSQL | Money and kilos need transactions and constraints |
| Shared rules | `packages/shared` with unit tests | Pay is calculated the same way on phone and server |
| SMS | Africa's Talking (invites, alerts) | Works on any phone, including the manager's |
| Payments | M-Pesa Daraja B2C | Weekly pay straight to each worker's own number |

---

## 2. Getting started

```bash
# 1. Install
corepack enable
pnpm install

# 2. Environment
cp apps/api/.env.example apps/api/.env      # database URL, Daraja keys, Africa's Talking keys
cp apps/mobile/.env.example apps/mobile/.env

# 3. Database
pnpm --filter api db:migrate
pnpm --filter api db:seed                   # sample farm: blocks A–E, the workers, rates

# 4. Run
pnpm dev                                    # api + mobile together (Turborepo)
pnpm --filter mobile android                # or scan the Expo QR code

# 5. Check
pnpm test                                   # pay rules, KTDA parsing, permissions
pnpm design:status                          # which design version you are building against
```

**Moving the existing backend in:** copy it to `apps/api` with its history (`git subtree add` or a plain copy), then ask Claude Code to audit it against section 4 before adding anything new.

**Importing your history:** the 2025/26 and 2026/27 Excel files go in through `pnpm --filter api import:excel <file>`. They become the first plucking records, which drive the plucking plan and the forecast.

---

## 3. The app at a glance

One mobile app. What you see depends on your role.

| Role | Mode | Can | Cannot |
|---|---|---|---|
| **Owner** | Owner app (English) | Everything: approve and pay, settings, people | — |
| **Co-owner** | Owner app | Same as owner | — |
| **Manager** | Field app (Kiswahili) | Record plucking, weigh-ins, store, work done; ask for advances; add day workers | Approve, pay, add salaried workers, see profit |
| **Viewer** | Owner app, read only | See Today, reports, payroll, alerts | Change or pay anything |

**Sign-in:** the owner adds a person in Settings → People. They get an SMS with a 6-digit code that lasts 24 hours. They enter it, choose a 4-digit PIN (weak PINs refused), and confirm it. The owner never sees anyone's PIN. If someone forgets theirs, the owner sends a new code. Every record stores who made it.

**Owner app tabs:** Today · Payroll · Reports · Settings. Alerts open from the bell on Today, and Record kilos from the **+** button.

**Field app tabs:** Kuchuma · Kupima · Stoo · Zaidi.

---

## 4. What to build, in order

### Stage 1: foundations
- Monorepo, `packages/shared` (schemas and pay rules with tests), database, roles and permissions on the API.
- People and PINs: invite by SMS, set a PIN, lock after 5 wrong tries, owner resets.
- Import the Excel history.

### Stage 2: the owner's daily loop (works without the field app)
- **Record kilos:** after the manager's evening call. One line per worker per block, day workers in their own section, totals by block, and a check against the KTDA SMS. Sources: phone call, manager SMS, weigh sheet.
- **Today:**
  - last week's kilos
  - today's kilos
  - the money to send this week
  - advances waiting
  - the KTDA gap
  - next to pluck (the next three days)
- **Payroll:**
  - salaried: the first 16 kg a day (32 kg for a couple) are the owner's, then KES 13/kg
  - day workers: KES 13 for every kilo
  - advances deducted, owner approves, then M-Pesa B2C
- **Workers:** add a worker. Salaried workers need both sides of their national ID photographed before saving.
- **Blocks:**
  - list and add a block: crop, owned or leased with rent and end date, acres (walk the edge with GPS), sections
- **Alerts and advances:** cap at 30% of pay; only the owner approves.

### Stage 3: money and planning
- **KTDA reconciliation:** farm kilos vs KTDA kilos by day; flag gaps over 6%.
- **Plucking plan:** next due date per section = last plucked + that block's round (from the records); this week and the next two weeks.
- **Forecast:** by month, compared with last year.
- **Profit and loss:**
  - monthly pay at KES 30/kg
  - the factory bonus is **yearly**: estimated at KES 35/kg until it's announced, then replaced by the amount actually received (kilos × rate − deductions)
- **Expenses:** by category and block, with a receipt photo.

### Stage 4: the field app
- For when the manager has a farm-owned phone. Plucking entry, weigh-in with a slip photo, fertilizer store (issue, count, receive), work log, advance requests.
- Offline first, sending when back online.

### Stage 5: the weighing room (later)
- A connected scale, a card tap per plucker and a CCTV still per weigh-in.
- A weigh-in with no card is never counted until the owner assigns it.
- Daily 20 kg test weight; tamper alerts.

### Parked for later
- Quarterly targets per section (from last year's same quarter, adjusted for farm-wide weather), with a small reward per kilo above target, paid only if leaf quality, rounds and the KTDA gap are all fine.

---

## 5. Claude skills that make this faster

Claude Code loads project skills from `.claude/skills/<name>/SKILL.md`. It uses one when its description matches what you ask, or you can call it by name, for example `/farm-pay-rules`. These four are in the repo:

| Skill | Use it for | Why it saves time |
|---|---|---|
| `tfm-design` | Building or changing any screen | Turns a `design/screens/*.dc.html` into a React Native screen with the right tokens, components and copy |
| `farm-pay-rules` | Payroll, advances, bonus, P&L | The pay rules in one place, with test cases. Pay bugs are the costliest mistakes |
| `ktda-reconcile` | KTDA SMS parsing and gap checks | The message format, the matching rules and the 6% threshold |
| `mpesa-payouts` | Sending weekly pay | Owner approval first, a record for every payment, no retries that pay twice |

**Also useful:**
- **Excel skill:** for the history import. Anthropic publishes example skills, including one for Excel and one for frontend design, that can be added to Claude Code.
- **Subagents:** ask Claude Code to "review this pay change with a fresh subagent" before merging anything that moves money.
- **`/init`** is not needed: `CLAUDE.md` is already written.

---

## 6. Keeping Claude Code on the latest design

The design lives in Claude Design:
- **Canvas:** https://claude.ai/artifact/MnFV87giGvr5KV3USo7FCV
- **Design system:** https://claude.ai/artifact/JK9yc7YiiL2Mh3tRCofV5S

Claude Code builds from the copy in `design/`, so the rule is simple: **`design/` is the only design Claude Code builds from, and it must match the canvas.**

1. **Read every session.** `CLAUDE.md` tells Claude Code to read `design/VERSION.json` and `design/SCREENS.md` at the start. A path rule in `.claude/rules/mobile-ui.md` makes it open the matching `.dc.html` before touching any file in `apps/mobile`.
2. **Refresh after every design change.** When you change something on the canvas, ask Claude in the design chat to *"export the latest design for the repo"*. Unzip the export over `design/` and commit it as `design: sync <date>`. The commit history then shows exactly when the design changed.
3. **Check what you're building against.** `pnpm design:status` prints the export date and versions. If you know the canvas has changed since then, refresh first.
4. **Tokens flow one way.** `design/tokens.json` → `packages/theme` (generated by `pnpm --filter theme build`). Never hand-edit colours in the app. Change them in the design system, export, and rebuild.
5. **Copy is part of the design.** Kiswahili and English text come from the screens, not from Claude Code's own wording.

If your Claude Code session can reach your claude.ai artifacts directly, Claude Code may read the canvas instead of the export. It should still update `design/` and `VERSION.json` in the same commit, so the repo and the design never drift apart.

---

## 7. Rules that never bend

- Only the owner or a co-owner approves advances and sends money. The API enforces this, not just the app.
- No kilo, payment or stock change is ever deleted; corrections are new records that point to the old one.
- Money is stored as whole shillings (integers), and kilos as tenths of a kilo (integers).
- A weigh-in with no card, an advance above the cap, or a KTDA gap over 6% creates an alert.
- Personal data (ID photos, phone numbers, CCTV stills) is stored encrypted and is visible only to the owner and co-owners. Register with the ODPC before CCTV goes live.

---

## 8. Open questions

- Acreage of each block (walk the edges with the phone).
- The new manager's name, and whether Simon, Winnie and Mama Stacy are still working.
- The lease price and size for the new 6 acres of tea and the herb section.
- Whether D and E leaf is delivered under your own KTDA grower number.
- The actual 2025/26 bonus received and its deductions.