# Request: CONSULTANT → CLIENT — show "Why these flowers" with references on the member's remedy (owner, 2026-12-01)

The owner asked for a knowledge base: Jitendra Khimlani adds books, remedy suggestions rest on them, and **the client sees the reference too**.
The consultant app now saves the references with every remedy. Please show them in the members' app.

**Data (consultant prototype, `prototypes/consultant-app/src/data/types.ts`):**
`remedy.refs?: { flower, bookId, passageId, cite, text }[]`, on an appointment's remedy and on remedies given between sessions.
`cite` is ready to show, for example "Twelve Healers, Fear" or "Bach Flower Therapy, p. 42". `text` is the passage, in our own words for the starter books.

**Ask:** on the member's remedy card (Remedies tab), add a small "Why these flowers" fold: one line per flower with its passage and the cite in small text.
Use emotional-wellbeing wording only, with no medical claims. Hide the fold when `refs` is empty.

**Backend (when live):** carry `refs` on `remedies.listFormulaHistory` items. The knowledge base itself (books, passages) needs a `knowledge` module:
upload and parse server-side, then search. The AI answers only from the retrieved passages, with cites.

Also FYI: Marketing in the consultant app now shares Learn story links, `https://app.bewiseglobal.in/client/s/<id>/` (your public story pages).
The list of ids is copied in `prototypes/consultant-app/src/data/learn.ts`. Tell us when you add a story.
