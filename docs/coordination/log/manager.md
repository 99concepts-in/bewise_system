# MANAGER chat — work log

> Only the MANAGER chat writes this file. **Newest entry at the top.** Format: see `docs/04-COORDINATION-PROTOCOL.md` §4.

## 2026-12-02 — Released to live (owner: "make this changes live")
**Status:** 🚀 Live — fast-forwarded `main` to `3198620`; the Hostinger workflow deployed it and https://app.bewiseglobal.in/manager/ serves the new build ~80 s later
(checked: "Start making remedy", "Book appointment", "Scanning" present; "Record payment", "brandy" gone). Still demo data — API wiring (P0) next.

## 2026-12-02 — Money, Reports, Purchases, Production removed from the manager account (branch claude/new-session-w9u6a1)
**Status:** Prototype updated · `preview/manager` rebuilt · notice `20261202-manager-to-owner-hub-money-reports-removed.md` filed
**Done:** deleted Money and Make (production + purchases) screens and Reports; menu is now Today · Orders · + · Appointments · Me (computer: Today, Orders, Appointments, Clients, Products, Stock); Me hub = Appointments, Clients, Products, Stock; + menu = Share booking link, Book appointment, Add client. Clients no longer show dues/invoices/reminders. Today's money section is now only "Not paid yet" orders (Mark paid). Stock item keeps Adjust only. Old hashes fall back to Today. Kept: order payment status and "Paid at desk".
**Needs:** OWNER confirm who handles purchases/production/money; HUB update D-11/D-33 and manager API permissions.

## 2026-12-02 — Owner simplification: simple remedy flow, Book appointment, Fresh / Follow-up / Scanning (branch claude/new-session-w9u6a1)
**Status:** Prototype updated · `preview/manager` rebuilt · notice `20261202-manager-to-all-session-types-simple-remedy.md` filed
**Done:** merged main. Order screen is now: **Start making remedy** → remedy (flowers + drops, 30 ml, alcohol-free) + products + instructions from Jitendra Khimlani + label text → **Done** → **Deliver / Hand over** + payment **Paid (Cash/UPI/Card/Online) / Not paid yet**, editable later (Edit on the order; "Mark paid" on Today). Removed from the UI: quality check, checklists, pick & pack, parcel weight, Shiprocket courier booking, problems/replacement panel, Shipments menu, journey rail. Stages shown: To make · Making · Out for delivery · Done/Handed over. "Express booking" → **Book appointment** with **Fresh / Follow-up / Scanning** (Scanning ₹1,200 / 45 min placeholder, same as consultant app). Share booking link: one link + one message, no Workshop. Brandy removed from app, seed stock and specs. Events unchanged (stage_changed with remedyOrderId, shipment.delivered).
**Needs:** OWNER confirm Scanning fee/duration; CONSULTANT add `instructions` to PrepSheet; API types `fresh|followup|scanning`.
**Still open to me:** P0 wire to real API (`20261118-hub-to-manager-wire-real-api`), request queue / assign time + WhatsApp (`20261120…`, `20261201…`), archive client, Shivani di role, Member wording.

## 2026-11-18 — Consultant alignment: add client, shared check-in, remedy tracking, alcohol-free (branch claude/new-session-w9u6a1)
**Status:** Prototype updated · `preview/manager` rebuilt · request `20261118-consultant-to-manager-clients-checkin-tracking` ACCEPTED (replied in file)
**Done:** merged main + `claude/new-session-1j1y0u`. CRM `findClientByPhone` / `createClient` with `pronoun` (she/he/they, default they) + Clients → Add with duplicate check. Express booking = consultant's flow (next free times → Greet and confirm → payment link sent automatically) + "Paid at desk". Shared check-in labels (Check in → Checked in, Awaiting payment, Completed) via `checkInAppointment()`, emits `appointment.checked_in`. Every stage move emits `fulfilment.stage_changed` with `remedyOrderId`; `shipment.dispatched/delivered/failed` too; order detail shows "Jitu Bhaiya sees: Given · Preparing · Dispatched · Delivered". All blends alcohol-free: banner + ALCOHOL-FREE on every sheet/label, glycerine base, labelText/dosage/base from PrepSheet. Booking link `bewise.in/book/jitu-bhaiya?type=…` with the consultant's three messages. Payment reminders no longer carry a hand-sent link ("the payment link is in that chat").
**Contracts changed (additive, proposed):** `crm.findClientByPhone`, `crm.createClient`, `clients.pronoun`; `remedyOrderId?` on `fulfilment.stage_changed` and `shipment.*`. Specs 01 & 05 updated.
**Needs from others:** CLIENT `/book/jitu-bhaiya` page; HUB fold the additive contract entries into `docs/03-CONTRACTS.md`; FOUNDATION ✅ to start M1.
**Next:** answer CLIENT catalog-fields and OWNER stock-valuation requests in M1/M4; port to `src/` when foundation lands.

## 2026-11-18 — Today screen simplified (owner feedback) (branch claude/new-session-w9u6a1)
**Status:** Prototype updated · `preview/manager` rebuilt for GitHub Pages
**Done:** MG-02 Today is now one list in Haresh's work order: **Share booking link** button (WhatsApp / copy, first ₹1,000 or follow-up ₹800) → **Sessions today** with big Check in / Send link → **Remedies to make** (Start / Continue / Check) → **Deliveries** (Retry, Replace, Ship, Hand over, Pack + "on the way" link) → **Payments pending** with Remind / Again and copy payment link. Stage rail and stat tiles removed. "Share booking link" added to the + menu.
**Contracts changed:** none · **Needs:** a booking deep link per consultation type from CLIENT/CONSULTANT (`/book?type=first|followup`), domain D-12
**Open requests to me:** client catalog fields, owner stock valuation events — will answer with M1/M4.

## 2026-11-17 — Manager app prototype (front end, demo data) (branch claude/new-session-w9u6a1)
**Status:** Prototype done · real build still waits for `FOUNDATION: ✅`
**Done:** `prototypes/manager/` (Vite + React + TS + Tailwind v4 + motion + zustand, outside `src/` so it can't clash with the HUB scaffold). Screens MG-02…MG-31: Today with stage rail, orders, prep sheet with ALCOHOL-FREE banner + checklist, QC with photo, pick & pack, Shiprocket dispatch (rates, recommended courier, hold-to-confirm, AWB/label) + manual AWB, shipments & problems (reattempt / replacement, no refunds), studio pickup, money (to collect / to pay / expenses, WhatsApp reminder preview, record payment), appointments & walk-in, clients, products (phone quick edit + computer table/editor with live shop preview), stock ledger with adjust-with-reason, production batch stepper, purchases & receive goods → supplier bill, reports, notifications, light/dark. Shiprocket, WhatsApp and payments are simulated.
**Contracts changed:** none
**Migrations:** none
**Needs from others:** unchanged (see entry below)
**Next:** port screens into `src/app/(manager)/ops/**` and store actions into module server functions once the foundation lands; M1 first.

## 2026-11-17 — Step 0 specs (no PR yet, branch claude/new-session-w9u6a1)
**Status:** Specs done · waiting for `FOUNDATION: ✅` before M1
**Done:** `docs/specs/manager/01` fulfilment stage machine · `02` Shiprocket integration plan (endpoints, webhook `/api/webhooks/courier`, idempotent step-resume, label storage) · `03` stock movement rules & moving-weighted-average valuation · `04` product editor fields/validation + CSV import template for tomorrow's product list · `05` prep sheet (ALCOHOL-FREE banner), bottle label, batch sheet layouts
**Contracts changed:** none yet — proposed additions in request `20261117-manager-to-hub-contract-additions.md`
**Events:** will emit `fulfilment.stage_changed`, `shipment.*` (+ `freightPaise`), `stock.low`, `stock.expiring`, `batch.received`; handle `order.paid`, `order.cancelled`
**Migrations:** none
**Needs from others:** CLIENT `order.paid` item shape, delivery method, `createReplacementOrder` · CONSULTANT `PrepSheet` shape with `bachRemedyKey` · OWNER setting keys + approvals API · HUB contract additions; D-16 refund leftovers in contracts
**Needs from owner:** product list (2026-11-18, template ready), Shiprocket API user + pickup address (8b), supplier list, confirm: SLA 24h/48h, write-off approval ₹2,000, remedy "use within 3 months", 20 drops = 1 ml, price changes need approval?
**Breaking changes:** none
**Next:** M1 Products & clients as soon as foundation is ✅
