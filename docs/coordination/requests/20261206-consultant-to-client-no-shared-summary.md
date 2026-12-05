# CONSULTANT → CLIENT: no session summary is shared with clients

**Date:** 2026-12-06
**Changes:** D-26 ("Client summary after session: optional, toggle")

## What the owner said
On the past-session editor in the consultant app, Jitendra asked: "Remove this optional thing, shared notes with the
client. We will never share notes with the client."

## What changed in the consultant app
- The **End session** dialog no longer has "Share a short summary with {client}". It asks only whether the session
  was completed or the client didn't come.
- Editing a past session no longer has "Summary shared with {client}".
- `Appt.sharedSummary` is never written now. The field stays in the type so that old data still loads.

## What this asks of you
- Please drop the consultant's summary from **CL-24 Session summary** in
  `docs/specs/client/00-CLIENT-FLOW-AND-SCREENS.md`. Keep the next follow-up date and Book follow-up if you want the
  screen, but show no consultant notes or summary.
- Don't read `sharedSummary` in the client app.
