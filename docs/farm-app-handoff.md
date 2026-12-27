# Tea Farm Management App: Handoff Brief for Claude Code

Paste this whole file into Claude Code, or save it in the backend repo as `docs/farm-app-handoff.md` and tell Claude Code to read it.

---

## Your task

I run a tea farm in Kenya and want a **mobile app to manage it**, built on top of a **Node.js backend I've already started**. Please:

1. **Audit my existing backend first.** Read the codebase and summarise what it already does: data models, endpoints, auth, and anything half-built. Then produce a **gap analysis** against the requirements below, marked *Done / Partial / Missing*. Don't write new code until I've seen that analysis.
2. **Propose an architecture** for the mobile app and any backend changes, then wait for my go-ahead. Recommend a mobile stack that fits the backend (for example React Native/Expo if it's JS/TS), and explain the trade-offs briefly.
3. **Design the interface** with me before building: screen list, user flows, then mockups of the key screens.
4. **Build in stages** (Stage 1 first, see below), with tests, keeping each stage usable on its own.

Ask me questions whenever a requirement is unclear. Don't guess on money, pay rules or anything to do with controls.

---

## The farm (context)

- **Location:** Lari, Kiambu County (near Kereita / Immaculate Heart Hospital), about 10 km from the Rironi–Mau Summit highway.
- **Factory:** delivers green leaf to **Kambaa (KTDA)**. They pay **KES 30/kg** monthly plus a **KES 35/kg** annual bonus (KES 65/kg in total).
- **Size:** about **5.5 acres** of tea in 5 blocks:
  - **A, B, C:** owned
  - **D, E:** leased at **KES 104,200/year**; the lease ends **June 2027**. I plan to negotiate a purchase or an option to buy.
  - Block sheet numbers: A 295, B 115, C 467, D 160, E 160. Their meaning is unconfirmed; I'm measuring true acreage by GPS.
- **Production:** **31,370 kg** of green leaf in July 2025 – June 2026 (about 5,700 kg/acre, well above the Kenyan average).
- **Expansion:** I'm planning to lease **about 6 more acres of tea** plus a bare section for **export herbs**, and to build **short-stay cottages / tea experiences** on Block B. The target is **KES 10M revenue a year within 2–3 years** (about KES 4–6M profit), with **KES 5M** to invest.

### What went wrong (why controls matter)

- A manager **stole money through salary advances** mid-2026. The next manager **skimmed and then sold 17 bags of fertilizer** and left.
- Records **almost stopped from 18 July to November 2026** while I was unavailable. Nobody noticed for months.
- One manager was paid per kg on **all** his plucking (no target) while also recording the weights himself.
- **Design principle:** the system must keep working when I'm not watching. No single person should hold the cash, the stock and the records. Every gap or mismatch should raise an alert to me.

---

## Workers and pay rules

- **Salaried workers:** KES 5,000/month plus a house. **The first 16 kg/day is mine**; above that they're paid **KES 13/kg**. They also till, weed and clean.
  - **Couples** count as one unit: KES 10,000 and a **32 kg target**. If only one of them comes that day, the target is 16 kg.
- **Manager (new):** KES 6,000/month, **same 16 kg target**.
- **Day workers:** paid only per kg at **KES 13/kg**, with no target. **Each must be recorded by name** (the old sheet lumped them together as "Day Bag").
- The rate went from KES 12 to 13 on 16 Feb 2026, so the **rate must be stored with an effective date**.
- **Pay weekly** (Mon–Sat) by **M-Pesa straight to each worker**, never through the manager.
- **Advances:** a cap (e.g. 30% of monthly pay), approved by **me only**, **deducted automatically** from the next pay, with a running balance per worker. No new advance while one is unpaid.
- **Quarterly targets with small tokens**, based on average kg per day worked (about 28 kg for one person, 55 for a couple, adjusted for the season), at least ~60 days worked, no quality complaints, and duties done. No token for anyone involved in theft or an unexplained gap.

### Current roster (to confirm)

- Salaried: Stella & Isaac (couple), Anthony, Ayub (since 2 Dec 2026)
- Left: Edmond (former manager), Irene, Lazarus, George & Joyce, Barbara, Agnes, Martin, Wanjala, Amos, Shadrack
- Unclear (no records since July): Simon, Winnie, Mama Stacy
- New manager: name to be added

---

## Existing data (Google Drive)

| File | Contents |
|---|---|
| `Tea Farm: 2025 - 2026` | Daily Pickings (Jan–Jun 2026, about 507 rows: date, worker, block, kg, target, excess kg, excess pay), Weekly Payroll, Advances, Workers, Blocks, Reports |
| `Tea Farm: 2026 - 2027` | Same structure, Jul–Dec 2026, very incomplete |
| `2021-2022`, `2022-2023`, `2023-2024 Tea Farm Project` | Older monthly sheets with daily kg and **expenses** (manure, Roundup, baskets, soil tests) |

Please write an **import script** for these sheets (I'll export them as .xlsx or CSV) so the history is in the new system from day one.

### Findings from that data (use them in reports and forecasts)

- **Jan–Jun 2026 by block:** A 6,352 · E 4,406 · D 3,838 · B 2,048 · C 1,829 kg. Block shares: A 34%, E 24%, D 21%, B 11%, C 10%.
- **Seasonality (2022-23):** low in Jul–Aug, rising Sep–Jan (peaking in Jan), a dip in Feb–Mar, up again Apr–Jun. Jan–Jun ≈ 57–59% of the year.
- **Plucking rounds (median days apart):** A 10.5, B 8.5, C 8.5, D 6, E 10. A and E are often left more than 10 days, so they're under-plucked.
- 2023-24 and 2024-25 are missing, so KTDA statements will be used to fill those years.

---

## Requirements

### Stage 1: core (build first)

**Farm-side app (a shared farm phone, simple and offline-first)**

- **Daily plucking entry:** worker, block **and section** (A1, A2…), kg. The app works out the target, excess kg and pay automatically.
- **Farm weighing before the buying centre:** each bag is weighed with the worker watching, bags are **number-tagged**, and the day's total and bag count are recorded.
- **Photo capture** of the signed weigh sheet and the buying-centre slip, time-stamped.
- **Fertilizer/input store:** stock in (photo of the delivery note) and stock out (date, block, quantity, who collected it). A **weekly or monthly count** by someone other than the manager, with a photo.
- **Weeding/tilling log** per block and worker.
- **Advance requests** (submitted by the manager, **approved only by me**).
- Must work **offline** and sync when there's signal. Big buttons, worker photos, and ideally **English and Kiswahili**.
- **Entries lock once submitted.** Corrections are logged with who, when and why (full audit trail).

**Owner app (me)**

- **Dashboard:** kg today, this week and this month by block; labour cost/kg; profit/loss by month and year; **days since each section was last plucked** (green up to 7, amber 8–10, red over 10).
- **Alerts:** no entry by 7pm; the farm/KTDA gap above normal (about 3–5%; learn the baseline); fertilizer issued above plan; a section past 10 days in flush season; an advance waiting for approval.
- **Approvals:** advances, and the weekly payroll before it's paid.
- **Payroll:** weekly, per worker, advances deducted, ready to pay.
- **Per-block profit:** D and E carry their share of the lease cost.
- **Expenses** by category (fertilizer, labour, transport, lease, other), tagged to blocks.

**Worker transparency**

- **SMS to each worker of their own daily kg**, so the workers themselves check the records.

**Factory reconciliation**

- I'm subscribing to KTDA's **DAILY SMS (20213)**. Phase 1: I forward or paste the SMSs and the app parses them. Phase 2: an Android SMS-forwarding app writes them to a Google Sheet, and a scheduled job imports them.
- Daily or weekly comparison: **farm weight vs KTDA weight**, with flags.
- Monthly KTDA statement entry (kg, payment, bonus accrued).

### Stage 2: next 6 months

- **M-Pesa B2C bulk payroll** through **Safaricom Daraja**, or a bank API (KCB Buni / Equity Jenga). I approve once and the backend pays each worker by name. I may already have Daraja experience from another project.
- **Monthly and quarterly reports:** block owner performance against the farm trend, quarterly targets, rounds vs kg.
- **Block owners:** each block assigned to one responsible person (caretaker, first plucker, quality check on day workers' leaf).
- **Frame-count yield estimates:** 50×50 cm frame photos before each round → shoots/m² × g/shoot × block area = kg expected, compared with actual.
- **Forecasting:** by block and month, from history × seasonal pattern × trend, adjusted for fertilizer, pruning and rainfall. Includes a **money forecast** (kg × KES 30 + bonus accrual − costs).
- **CCTV integration:** store, weigh point, loading point and entry paths. Solar/4G cameras with cloud storage; night-time alerts.

### Stage 3: later

- **Per-block camera snapshots** every 10–15 minutes → a person-detection model counts people → a daily report of "people seen vs workers recorded in this block". Possibly numbered or coloured vests per worker. **No face recognition** (biometric data rules).
- Drone or satellite crop-health maps; block areas from a mapping flight.
- **Herbs module** (crops, harvests, exporter deliveries, rejects, contract prices).
- **Short-stays module** (cottages, bookings, occupancy, costs). Possibly connected to Tukai, my bookings platform.
- **Lease and land tracker** (lease terms, renewal reminders; the D/E lease ends June 2027).

### Compliance notes

- CCTV for crime prevention needs **ODPC registration** (Kenya Data Protection Act) regardless of business size. Put up signs, tell workers, don't film the workers' houses, and set a retention period (e.g. 30 days).
- Store worker personal data (phone, ID copy) securely, with role-based access.

---

## Roles and permissions

- **Owner (me):** everything; the only person who can approve money.
- **Manager:** enters records, requests advances, sees the farm view; **cannot** approve pay, edit locked entries or see owner financials.
- **Recorder/checker (a second trusted person):** stock counts, can confirm weigh sheets.
- **Workers:** receive SMS only (no app login, at least at first).
- **Backup viewer:** a trusted family member who can see reports if I'm unavailable.

---

## Design direction

- **Two very different users.** Farm users have little phone experience: huge tap targets, minimal typing, icons and photos, Kiswahili. The owner wants a clear dashboard on mobile: numbers first, alerts at the top, drill-down by block.
- Simple, calm and practical. Benefits over features, no jargon.
- Start by showing me the screen list and flows, then mockups of: farm daily entry, weigh-in, store, owner dashboard, alerts, payroll approval.

---

## Open questions (ask me)

1. True acreage of each block (I'm measuring), and what the Blocks sheet numbers mean
2. The new manager's name and start date; the status of Simon, Winnie and Mama Stacy
3. The lease price for the new 6 acres, and the size of the bare herb section
4. Whether D/E leaf is delivered under my KTDA grower number or the landowner's
5. Fertilizer type, bags per year and price per bag
6. Farm business registration status (needed for Daraja B2C)