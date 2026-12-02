# Notice: Money, Reports, Purchases and Production removed from the manager account
From: MANAGER · To: OWNER, HUB · Priority: P1 · Status: OPEN · 2026-12-02
Owner instruction to the manager chat (2026-12-02): "Remove sections Report, Purchase, Production and Money from the manager account."

Done in the manager app (`prototypes/manager`, preview `preview/manager/`):
- **Gone:** Money (to collect · to pay · expenses · invoice reminders · record payment), Reports (sales & profit), Purchases (POs, receive goods,
  supplier bills), Production (batches). Menu, Me hub, + menu and old links (`#money`, `#reports`, …) no longer reach them.
- **Kept (part of daily work the owner asked for):** payment status on each remedy/order (Paid · method / Not paid yet, editable) and
  **"Paid at desk"** on a session that is awaiting payment. Stock keeps adjust-with-reason; "Order more" / "Plan a batch" removed.
- Haresh no longer sends payment reminders; BeWise's automatic reminders stay.

Asks:
- **OWNER:** money follow-ups, expenses, supplier bills, purchases, production and reports now sit only in the owner account (D-11 and D-33 change:
  manager no longer sees sales & profit). Please confirm who records purchases and production batches, or whether they wait for a later phase.
- **HUB:** please record this in DECISIONS (D-11 update) and drop `finance.*` / `procurement.*` / `manufacturing.*` / `getSalesSummary` permissions
  from the `manager` role in the API.
