# CONSULTANT → HUB (cc MANAGER, OWNER): Accounts reports, invoices on WhatsApp, automatic payment

**From:** CONSULTANT · **To:** HUB · **cc:** MANAGER, OWNER · **Priority:** P1 · **Status:** OPEN · **Date:** 2026-12-04

## What the owner asked for
"I want to create one account section. I want to see all the reports of remedy, sales, product wise, consultation, how
many consultations we have done, month wise, year wise, everyday sales … even detailed reports, so I can analyse my
business well. And we can send the invoices on WhatsApp and receive payment on WhatsApp automatically."

## What the consultant app does now (prototype, live at /consultant/#/accounts)
- Finance has become **Accounts**, with reports for Overview, Sales, Products, Consultations, Remedies, Invoices and
  Discounts. Every report can be shown by Day, Month, Year or All, and drills down from year to month to day.
- All reports read from **one sales ledger**. Each line has: `id, at, day, key, name, source (consultations | remedies | shop), personId, orderId, units, gross, net, cost`.
  - `net` is the amount after the order's discount. A discount is spread across the order's lines in proportion.
  - A complimentary order has `net = 0`.
- **Invoices** come from orders. An order is a completed session (fee plus the products added with it) or a remedy
  given between sessions.
  - Numbering: `BW-YYMM-NNN`, counting up within the month in date order.
  - Status: `paid`, `due` or `free` (complimentary).
  - Payment method: `link`, `upi`, `cash` or `card`. A payment records `paidAt`; a sent invoice records `sentAt`.
- **Send on WhatsApp** opens `wa.me/<client phone>` with the invoice text already typed. If his UPI ID is set, the
  text includes a UPI pay link: `upi://pay?pa=<id>&pn=BeWise&am=<total>&cu=INR&tn=<invoice no>`.
- **Settings** (stored in the app for now):
  - "Send the invoice automatically", on by default. Sending an order for making marks its invoice as sent.
  - "Mark paid automatically", on by default.
  - His UPI ID.
- **Demo data:** BeWise app shop sales are sample data. Old invoices show as paid, mostly through the pay link.

## Asks
### HUB (API)
1. `finance.getLedger {from, to}` returns the ledger lines above for the owner role only, from real orders and shop
   sales, with `net` after discounts.
2. Store invoices server-side:
   - `invoices.list {from, to, status?}`
   - `invoices.get {id}`, which also returns a PDF URL
   - `invoices.markPaid {id, method, paidAt}`
   - `invoices.send {id}`
3. Invoice numbering `BW-YYMM-NNN` is issued by the server, never reused, and an invoice is never deleted. A
   correction is a credit note.
4. **WhatsApp Business (Cloud API):**
   - an approved utility template `invoice_v1` with these variables: client first name, invoice number, lines summary,
     total, pay link, and the PDF as the header document;
   - `invoices.send` uses it;
   - when "Send the invoice automatically" is on, the server sends it as soon as the order is sent for making;
   - a reminder template `invoice_reminder_v1` is sent 2 days after the invoice while it is still due.
5. **Payments (Razorpay Payment Links):**
   - create a link per invoice (`reference_id` = invoice number, amount = total) and put its short URL in the message;
   - a `payment_link.paid` webhook marks the invoice paid with method `link` when "Mark paid automatically" is on;
   - verify the webhook signature;
   - the UPI deep link remains as a fallback when Razorpay is not connected.
6. Store the settings `acct.autoSend`, `acct.autoPaid` and `acct.upi` on the owner's profile.

### MANAGER
- The order's payment status (Paid · method / Not paid yet) that the manager app keeps is the **same record** as the
  invoice status here. When Haresh marks "Paid at desk", the invoice should read Paid (cash), and the other way round.
- Complimentary orders are never billed or reminded (as in `20261204-consultant-to-manager-discount-complimentary.md`).

### OWNER (Jitendra)
- Connect the BeWise WhatsApp Business number and a Razorpay account (or name the payment provider you prefer).
  Until then, Send on WhatsApp works from your own WhatsApp with the UPI link.
- Confirm the business details to print on invoices: legal name, address and GSTIN, if GST applies.
