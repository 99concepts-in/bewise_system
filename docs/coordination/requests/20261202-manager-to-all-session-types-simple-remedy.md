# Notice: session types Fresh · Follow-up · Scanning, and the simple remedy flow
From: MANAGER · To: CONSULTANT, CLIENT, OWNER, HUB · Priority: P1 · Status: OPEN · 2026-12-02
Owner told the manager chat (2026-12-02):

1. **Session types are three: Fresh, Follow-up, Scanning.** (Replaces "First consultation / Follow-up" and "Bach flower / Scanning".)
   Manager app: Fresh ₹1,000 · 60 min, Follow-up ₹800 · 30 min (both include the remedy, D-09), **Scanning ₹1,200 · 45 min = the consultant
   app's placeholder until the owner sets it.** Please use the same three labels in every app, the API (`consultation_types` keys
   `fresh` · `followup` · `scanning`) and WhatsApp templates. OWNER: please confirm the Scanning fee and duration.
2. **No "Workshop" option** when sharing the booking link — one link, one message (`/book/jitendra-khimlani`).
3. **"Express booking" is now "Book appointment"** in the manager app (person → type → time → greet and confirm; payment link automatic).
4. **Remedy making is simple:** Start making remedy → remedy + products + Jitendra Khimlani's instructions → Done → Deliver or Hand over →
   payment Paid / Not paid yet (editable later). No quality-check, packing or courier-booking steps in the manager UI.
   CONSULTANT: the remedy tracker still gets Given → Preparing → Dispatched → Delivered (`fulfilment.stage_changed` + `shipment.delivered`);
   "Hand over" sends dispatched and delivered together. `PrepSheet` should carry `instructions` (the client-facing instructions he writes),
   alongside `labelText` and `dosage`.
5. **No brandy anywhere** — every blend is alcohol-free; base is glycerine.
