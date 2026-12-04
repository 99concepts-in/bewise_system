# CONSULTANT → MANAGER: discount and complimentary on remedy orders

**Date:** 2026-12-04

## What changed
The owner asked for two buttons on the last remedy step, the price and quantity review: **Discount** and
**Complimentary**. In his words: "many times I have to give discounts to the clients, and sometimes the whole amount
is complimentary. I'll put the amount, and this will go to the Office Manager app. When we create the accounts side I
want a report of complimentary and discount."

- **Discount**: he enters an amount in ₹, taken off the whole order. He can add an optional reason, such as "Student".
- **Complimentary**: the whole order is free (₹0 to bill). The office still makes and packs it. He can add an optional
  reason, such as "Seva" or "Family".

He picks one or the other, not both.

## Data sent with each order
This adds to the request of 2026-12-03 (`20261203-consultant-to-manager-remedy-prices.md`).

- **Remedy at an appointment** (`Appt`): `fee` and `products[]` as before, plus:
  - `discount?: number`: ₹ off the whole order (whole rupees, never more than the subtotal).
  - `complimentary?: true`: the whole order is free. `discount` is not set.
  - `adjustNote?: string`: the reason, up to 120 characters.
- **Remedy between sessions** (`Person.remedies[]`): `price`, plus the same three fields.

What the client pays:

- complimentary: ₹0
- otherwise: the subtotal (fee + products at his prices) minus the discount

## What the manager app should do
- Make and pack the order as usual, whatever the amount.
- Bill the amount after the discount. For a complimentary order, raise no bill and no payment reminder.
- On the order, show a "Discount ₹200" tag or a "Complimentary" tag, with the reason.
- In money reports, add **Discounts and complimentary** for a month. It should show:
  - the total and count of each
  - one row per order: date, client, what it was for, the subtotal, the amount given, and the reason

The consultant app's Finance screen already shows this report for this month and last month.
