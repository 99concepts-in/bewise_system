# CONSULTANT → MANAGER: prices confirmed with each remedy

**Date:** 2026-12-03

## What changed
Jitendra Khimlani gives a remedy in three steps: blend, products, then a review screen. On the review screen he can
change the price of each item. The owner said: "that price will go to manager".

## Data sent with each remedy
- **Remedy given at an appointment** (`Appt`):
  - `fee`: the session price he confirmed. When it is missing, use the list price.
  - `products[]`: each item has `{ key, qty, price, at }`, where `price` is per unit and confirmed by him. When
    `price` is missing, use the list price.
- **Remedy given between sessions** (`Person.remedies[]`):
  - `price`: the price of the remedy bottle (₹600 by default).

## What the manager app should do
- Bill and pack using these prices, not the list prices.
- Show "price changed" next to any item that differs from the list price, so the office can see what he set.

## Also new: review request on WhatsApp
When a session is done, Jitendra Khimlani can tap "Ask {name} for a review on WhatsApp". It is stored as a nudge of
kind `review`. The WhatsApp template reads: "Thank you for today 🙏 How did you feel? Tap to leave a review." The link
should open the client app's review screen.
