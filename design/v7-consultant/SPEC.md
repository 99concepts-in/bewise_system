# Consultant app v7 "Bloom Pop": design specification

Owner request, 2026-12-03: "Keep it a little on our theme but use colours, make it vibrant and more pleasant to look at.
Use real Bach flower images." References: colour stat tiles with big numbers (clinic, jewellery, pharmacy and
"Crowz" dashboards). This spec builds on v5 "Blue Bloom" (`design/v5-blue/DESIGN-SYSTEM.md`). Fonts, navy, logo and
motion stay the same; v7 adds colour tiles, bigger numbers and photos.

Code: `prototypes/consultant-app` (tokens and components under "v7" in `src/styles.css`).

---

## 1. Principles

1. **Numbers first, in colour.** Every screen opens with 3–4 colour tiles. Each tile has one big number and one line of
   context, and opens the list behind it.
2. **People are pictures.** Client photos are large: 64 px, as rounded squares on Today. A name is never shown without its face.
3. **Real flowers.** Bach flowers appear as real photographs (37 of 38). Rock Water and Rescue Remedy keep their
   illustrations.
4. **One action per card.** A card shows who and what, plus one button. Detail is one tap away.
5. **Done sinks.** Finished items move to the end and fade to 62%. They are never struck through.
6. **Calm colour.** Tiles use soft tints with dark ink of the same hue, and only the deep blue carries white text.
   Every pair passes WCAG AA.

## 2. Colour

| Token | Tint (background) | Ink (text on tint) | Used for |
|---|---|---|---|
| Blue | `#6C86FF → #3F5EF0` gradient | `#FFFFFF` | the hero tile (appointments, sessions), current step, live card ring |
| Mint | `#D5F5E8` | `#0E6447` | revenue, remedy, "done" |
| Peach | `#FFE2D6` | `#9A3A17` | requests, products |
| Lilac | `#E9E2FF` | `#4B36A0` | clients on a remedy, Lo Shu, knowledge base |
| Butter | `#FFF1C7` | `#6F4C00` | ratings, reviews, changed prices |
| Pink | `#FFE0EC` | `#962657` | feelings, moods |
| Sky | `#E0ECFF` | `#23409B` | appointments, sessions |
| WhatsApp | `#E2F7EA` | `#0F6A37` | every "send on WhatsApp" button |

Bars use gradient fills: teal `#4FD1B0→#1FA885`, rose `#FF9CC2→#E2558B`, gold `#FFD46B→#F2A93B`, coral `#FFA587→#F2734F`,
blue `#6C86FF→#3F5EF0`. The page background stays sky-50 `#F3F6FF`; cards are white.

## 3. Type and numbers

- Display (Fraunces 650) for names, headings and every big number. Body text is Inter.
- Tile number: 28 px on phones (19 px at 320 px), 32 px on tablets. Revenue total: 34 px. Review total: 30 px.
- A count over a total is written `2/5`: the total sits in smaller body text at 75% opacity.
- Use tabular figures for all money.

## 4. Shape and depth

- Tiles: 24 px radius (phones), 28 px (tablets). Cards: 26 px. Inputs: 14 px. Pills: fully rounded.
- One soft shadow: `0 8px 22px rgba(23,33,74,.08)`. Tiles carry a faint circle in their own ink at 8% opacity in the
  bottom-right corner, echoing the reference dashboards.
- Icon chips: a white circle at 85% opacity, 30 px, sitting on the tint.

## 5. Screens

### Today (only these four parts)
1. **Three squares**
   - **Appointments** (blue): a ring of done ÷ total with `2/5` in the middle, and "3 to go" beneath.
   - **Revenue today** (mint): ₹ total and the number of sales.
   - **New requests** (peach): the count; it opens the requests sheet (call, WhatsApp, assign a time).
2. **In focus**: the people with an appointment today.
   - Each card shows a 64 px photo, the name in display type, the type badge and one action (Start, Open or Remedy).
   - Cards rotate through soft tints. A live session gets a blue ring.
   - Done people sink to the end with a green tick. They show their **stars and review**, or a full-width WhatsApp
     button: "Ask {name} for a review on WhatsApp". Once sent it reads "Review asked on WhatsApp".
3. **Activity today**: three rows. Each has an icon chip, `8/10` in display type, a label, a gradient bar and up to 3 faces.
   - took their drops: clients on a remedy
   - logged a feeling: app users
   - left a review: sessions done today
4. **Revenue today**
   - the total, a split bar (Sessions blue, Remedies teal, Products coral) with a legend
   - the top 4 items, each with its product photo, units × price and the amount
   - "By client" opens the full breakdown.

From 1000 px wide, In focus sits on the left, with Activity and Revenue on the right.

### Dashboard (v8, owner 2026-12-03)
"Keep the live dashboard, then repeat consultations, appointments soon, reviews, top products, top customers. This is
all the data we keep." Everything else was removed: the old tiles, remedy routine, remedy about to end, sessions per
week, what people bring, your impact and feelings.

1. **Right now** (live): the activity cloud, then the latest 3 items with "See all" (the full list, with search, is
   at `/activity`).
2. **Five cards**. Each one is a button that opens its data.

   | Card | Tint | Shows | Window |
   |---|---|---|---|
   | Coming up soon | blue | count + the next 3 faces with their day | next 7 days |
   | Repeat consultations | lilac | count, % of all sessions, 8-week bars | last 30 days |
   | Reviews | butter | average, stars, count, latest quote | last 30 days |
   | Top products | peach | top 3 with photo, units, ₹ | last 30 days |
   | Top customers | mint | top 3 with rank, face, sessions, ₹ | last 30 days |

   Phones: Coming up, Products and Customers are full width; Repeat and Reviews sit side by side. From 1000 px:
   a 3-column bento.
3. **The data behind a card** (`/dashboard/{upcoming|repeat|reviews|products|customers}`):
   - Date chips: Today · 7 days · 30 days · 90 days · 1 year (Coming up: Today · Next 7 / 30 / 90 days), plus
     **Pick dates** with From and To.
   - Three summary numbers in the card's tint.
   - **Search** across every column, and **Export** a CSV of exactly the rows shown
     (`bewise-{metric}-{from}-to-{to}.csv`, UTF-8 with BOM so Excel shows ₹).
   - Rows: face or product photo, name, one line of detail, value. Appointments open the appointment; customers open
     the client.
   - Live: one endpoint per card with `{from, to}`; the rows and CSV columns are in `src/lib/dashdata.ts`.

### Knowledge base
- It opens on the **chat**. The welcome card shows five real flower photos overlapping, the question "What would you
  like to know?" and starter chips. The composer stays above the tab bar.
- **Books** is an icon in the header (library icon with the count badge). It opens a sheet to read or delete books
  and bring back the starter books. **Add a book** is the "+" icon next to it.
- **Adding** has three kinds: **Book file** (PDF, TXT, Markdown), **Photos** and **Text**.
  - Photos (owner 2026-12-05) can be book pages, charts or handwritten notes, up to 20 at a time.
  - Each photo is shrunk to a light JPEG.
  - With "Read the text in the photos" on, the words are read in the browser. The reader downloads once, so this
    needs the internet.
  - An optional "What's in them" caption makes photos findable even with no readable text.
  - Every passage keeps a link to its photo, so references, the book view and the live hints show the picture.
- **Hints as he types** (owner 2026-12-05) are a soft lilac card under the typing pad.
  - **Remedy ideas** are flower chips with photos. **References** are one or two passages, each with its book and
    page.
  - It waits for a half-second pause, reads the last sentence or two, and stays hidden when nothing in the books fits.
  - It shows in the knowledge chat (under the composer) and in Bach flower session notes, live or past. Scanning
    notes have no hints, because scanning has no remedy.
  - "×" tucks it away; a small "Book hints" chip brings it back.

### Sample data
The sample-data warning banners are off for now (owner 2026-12-03). The "See sample data" button on sign-in stays.

### Clients (owner 2026-12-06: "cards … photo, name … very simple, clean and beautiful")
- Under the search box is one row of chips: **A to Z** (the default), **Recent**, **Most visits**, **Top clients** and
  **Upcoming** (with a count). The chosen chip is remembered while the app is open.
- The clients are white cards: 2 across on phones, 3 on tablets, 4 from 1100 px. Each card has:
  - a 76 px round photo with a white ring;
  - the name;
  - the city and the service badge;
  - one line that matches the chip:
    - A to Z: the next visit, or the last one;
    - Recent: "Last visit 3 days ago";
    - Most visits: "12 sessions";
    - Top clients: "₹14,500 in all" (billed, after discounts);
    - Upcoming: "Mon, 7 Dec, 10:00 AM" in blue, soonest first, and only people with a booking.
- There is no reference chip on the card; it is on the client page. Signed in, live members come first, then the
  sample clients.

### Client
The client page used to have 7 tabs, each opening with a summary. It now has 4 tabs plus Lo Shu:
**Overview · Remedy · Sessions · Notes · Lo Shu**.
- **Right now**: a peach-to-pink card with the latest mood face, "Feeling calm, 2 days ago", and the feelings they
  picked when booking or found harder at check-in.
- **At a glance**: a 2×2 grid of colour tiles.
  - Remedy (mint): taking it regularly, or not
  - Most picked emotions (pink)
  - Lo Shu driver and conductor (lilac)
  - Appointments done (sky)
- The 4-week mood board and the last 3 sessions.
- **Contact and details** is folded at the end: phone, city, date of birth, app use and Archive.
- Old links still work: `?moods` and `?about` open the Overview. The Moods and About tabs are gone, and Remedy and
  Sessions no longer open with a summary.

### Menu (v8, owner 2026-12-03: "menu items in a contrast colour, not bland")
- Navy on every size: the phone tab bar, the tablet rail and the desktop sidebar (`#263C86 → #142254`), with the
  white logo on desktop.
- Each item has its own colour, the same hues as the tiles: Today blue, Dashboard lilac, Clients mint, Messages pink,
  Accounts butter (₹ icon), Marketing peach, Knowledge sky. Resting icons use a light version of that colour on navy.
- The current screen lights up as a chip in its colour (a pill above the label on phones and tablets, a square chip
  in a lit row on desktop). Labels are white.

### The session: three stages (v9, owner 2026-12-03: "first of all their form")
1. **Before**: the client's photo card, then two numbered cards.
   1. **{Name}'s form**: their intake answers from the BeWise app. These cover sleep and hours, energy and stress
      (5 dots), what is changing in life, physical discomfort, doctor or therapist, medicines, and allergies. The
      self-harm answer is shown in a peach row when it is not "No".
   2. **Struggling with**: the feelings they picked when booking, their note in their own words, and one line on last
      time.

   One button: **Start today's session**. The clock starts here (`startedAt`). A session that is already running
   without a stamp gets one when it opens, so the timer never counts from the booked time.
2. **During**: the timer. For Bach flower sessions, "What's troubling them today?" chips sit on the page (they shape
   the remedy suggestions); scanning has none. A lined notes page sits below the chips and grows as he writes. For
   Bach flower sessions, book hints appear just under it.
   Tapping a feeling chip keeps one line at the top of the notes up to date: "Troubling today: Grief, Indecision."
   Everything he writes below that line stays as it is. **End session** is a small white pill in the bottom-right
   corner, not a full-width button (owner 2026-12-05: "subtle and non-intrusive").
   - **The side panel**, with four tabs: **Form**, **Lo Shu**, **Past sessions** and **Mood board**.
     - Past sessions shows each visit's emotions, remedy, private notes and the review they gave (stars, words, tags).
       Tapping a visit (owner 2026-12-05) opens it to edit, and changes save as he types. He can change:
       - the emotions
       - the private notes, with book hints

       Nothing there is shared with the client (owner 2026-12-06: "We will never share notes with the client").

       The remedy is shown but not changed there, because its order has already been sent.
     - From 1100 px wide it is a sticky right column. On phones and tablets the tabs are colour pills that open it in
       a sheet.
   - **End session** asks only Completed or "didn't come". There is no summary to share (owner 2026-12-06: notes are
     never shared with the client). The follow-up is not
     asked: Bach flower sessions get 25 days on their own, and scanning gets none (there is no fixed next visit, so
     no "due" date either).
3. **After**: "Create remedy for {name}?" for every completed Bach flower session. Scanning has no remedy: it ends on
   "Session done", with the notes saved on the profile, and the buttons Profile and Back to Today. It lists four steps: choose
   the remedy, add products, price and quantity, send order for making. The buttons are **Not now** and **Create remedy
   for {name}**. Once sent, a mint card reads "Order sent for making", with the flowers and the total.

### Creating a remedy: three steps, then the order
A pill stepper runs along the top (Remedy, Products, Review). Done steps are mint with a tick, the current step is blue,
and later steps are grey.
1. **Remedy**: **suggested flowers first** (photo tiles, with the reason under each), then "In the bottle", then
   "From your books". All 38 flowers sit behind one button, "Choose from all 38 flowers". "Next: products".
2. **Products**: "Products for {name}?" The BeWise shop, with product photos and quantity steppers. The buttons are
   "No products" and "Next: review". This step is skipped for a remedy given between sessions.
3. **Price and quantity**: one row per item with an editable ₹ field.
   - The session with its remedy, at the fee (between sessions: the remedy bottle at ₹600).
   - Each product, with a − / + quantity stepper and its price per unit. − at 1 removes the product.

   A changed price turns butter yellow.

   **Discount** and **Complimentary** (owner 2026-12-04, per line and % on 2026-12-05) are two buttons under the rows.
   Each turns on its own, and he can use both on one order.
   - Complimentary: a lilac panel lists every line (the session or remedy bottle, then each product) with its amount,
     all ticked. He unticks what the client pays for, and ticked amounts are struck through. When every line is
     ticked, the whole order is free. A remedy between sessions has one line, so the panel just says it is free.
   - Discount: a peach panel asks for the ₹ amount off what is left after the free lines. A quiet underlined link,
     "Give a % instead", switches it to a percent box and shows the ₹ it works out to. "Give an amount in ₹ instead"
     switches back. ₹ is the default.
   - One optional reason box sits under both panels.

   Subtotal, "Complimentary: Sleep Oil −₹650" and "Discount 10% −₹100" lines appear above the total. The total is
   shown in display type. The button reads **"Send order for making · ₹2,150"**, or "· Free" when the total is ₹0.
   The toast reads "Order sent for making. ₹900 to bill Arjun after a ₹100 (10%) discount, with Sleep Oil
   complimentary". Stored as:
   - `complimentary` (the whole order);
   - `freeItems` (`'session'` or product keys) and `freeValue`;
   - `discount` (₹) and `discountPct`;
   - `adjustNote`.

   Invoices tag free lines "Complimentary". The Discounts report lists free lines as a complimentary row and the
   discount as its own row, with the %.

### Accounts (owner 2026-12-04: "all the reports … month wise, year wise, everyday sales, product wise … and send the invoices on WhatsApp")
Replaces Finance in the menu (`/accounts`; old `/finance` links land here). One sales ledger feeds every report, so
day, month, year and product totals always add up to the same number. Revenue is always the amount after any discount.

- **Top of every report:** scrollable report pills (Overview, Sales, Products, Consultations, Remedies, Invoices,
  Discounts), then the period: Day / Month / Year / All, with ‹ › to step back and forward. The period stays the
  same when he moves between reports.
- **Bars:** one bar per day (in a month), per month (in a year) or per year (in All). Tapping a bar shows its total and
  "Open the day/month"; with a mouse, hovering shows it and one click opens it. A day shows every sale, line by line.
- **Comparisons:** a period still running is compared with the same stretch before it: "vs 1–4 Nov", "vs 2025 to
  4 Dec", or "vs this time yesterday". A finished period is compared with the whole one before it.
- **Overview:** Sales, Profit, Bills, Consultations, Average bill and Due to collect tiles; the sales bars; where the
  money comes from (consultations, remedies, shop); top 5 products and top 5 clients; a line for discounts given.
- **Sales:** a table by day, month or year (bills, units, sales, profit), or every sale for a day.
- **Products:** every product with units, sales, profit, margin and share of sales, sortable by sales, units or profit.
- **Consultations:** done, first visits, follow-ups, scanning, didn't come (and the rate), fees, average rating, online
  vs in person, and a table or the day's list.
- **Remedies:** remedies given (at sessions and between them), sales between sessions, flowers per blend, top flowers.
- **Invoices:** Paid / Due / Complimentary totals, a list with a status (Paid, Due, Due and sent, Free) and filters.
  Opening one shows the invoice (BeWise, client, lines, discount, total) with **Send on WhatsApp** (or **Remind on
  WhatsApp** once sent), **Mark as paid** (UPI, Cash, Card, Pay link) and **Print or save PDF**. At the end: the
  settings for "Send the invoice automatically", "Mark paid automatically" and his UPI ID for the pay link.
- **Discounts:** the discounts and complimentary report: two tiles with totals and counts, then one row per order.
- **CSV** on every report card downloads exactly what the card shows, for his accountant.

Invoices are numbered `BW-YYMM-NNN`, counting up within the month. Until the WhatsApp Business number and payment
account are connected (see `docs/coordination/requests/20261204-consultant-to-hub-accounts-invoices-whatsapp.md`),
Send on WhatsApp opens WhatsApp with the invoice and a UPI pay link already typed.

Stored on the appointment: `fee`, and `products[].price` (per unit). A remedy between sessions stores `remedy.price`.

### Sheets (owner 2026-12-05: "it goes down accidentally while scrolling")
Every bottom sheet closes only with its **X** button (top right, labelled "Close {sheet}"), or Escape on a keyboard.
Dragging down and tapping the dimmed page do nothing, so scrolling a long list never closes it.

### Booking
A new appointment starts on **In person** (listed first). Online is one tap away, and only then does the video link
field appear.

## 6. Photos and credits

- **Flowers**: `public/img/bach/{flower-id}.webp`, 360×360, about 18 KB each. They come from research-grade
  iNaturalist observations licensed CC BY, CC BY-SA or CC0; non-commercial licences were left out. The photographer,
  licence and source link for each are in `public/img/bach/credits.json`, and must appear on a credits page before
  launch. The aspen photo is the American aspen (*Populus tremuloides*); replace it with *P. tremula* when one is found.
- **Products**: `public/img/products/{key}.webp`, from the BeWise shop images (`apps/client/public/img/products`).
- **People**: the demo model photos (unchanged).

## 7. Accessibility

- Every tile is a button with a full spoken label, e.g. "2 of 5 appointments done today. See who". Decorative trend
  bars and faces are hidden from screen readers.
- Price fields are labelled with the item and its list price ("Sleep Oil price each, list price ₹650").
- Touch targets are at least 44 px (48 px on tablets). There is no horizontal scroll from 320 px up.

## 8. Handoffs

- **Manager**: the confirmed prices arrive with each remedy (`fee`, `products[].price`, `remedy.price`). See
  `docs/coordination/requests/20261203-consultant-to-manager-remedy-prices.md`.
- **Client app**: the review request is sent on WhatsApp ("Thank you for today 🙏 How did you feel? Tap to leave a
  review."), and the link opens the review screen.
