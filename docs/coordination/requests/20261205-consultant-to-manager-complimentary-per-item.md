# CONSULTANT → MANAGER: complimentary per item, and discounts in %

**Date:** 2026-12-05
**Extends:** `20261204-consultant-to-manager-discount-complimentary.md`

## What changed
The owner asked: "You should be able to give complimentary product, not just the whole order, so he can select which
product or consultation he wants to give complimentary. And in discount we should also add a percentage, but that
option will be hidden. By default the option will be price."

On the price review, Discount and Complimentary now work independently, and both can be used on one order.

- **Complimentary**: he ticks which lines are free, such as the session, the Sleep Oil, or both. When every line is
  ticked, the whole order is free, the same as before.
- **Discount**: ₹ by default. A small link switches it to a percentage. The discount is taken off what is left after
  the free lines.

## Data sent with each order
These are new optional fields on `Appt`, and on `Person.remedies[]` for a remedy between sessions:

- `freeItems?: string[]`: the free lines. `'session'` is the session or remedy fee; any other value is a product key.
  It is only set when part of the order is free. A fully free order still uses `complimentary: true`.
- `freeValue?: number`: the ₹ total of those free lines.
- `discount?: number`: the ₹ off. It is now counted after the free lines.
- `discountPct?: number`: set when he gave the discount as a percent. `discount` still holds the ₹ amount.

To bill:

- if `complimentary`, ₹0;
- otherwise, the subtotal minus `freeValue` minus `discount`.

## What the manager app should do
- On the order and the bill, tag each free line "Complimentary". Show the discount as "Discount 10%: −₹100" when
  `discountPct` is set.
- In the Discounts and complimentary report:
  - count free lines under complimentary, with the item names;
  - show the discount as its own row.
