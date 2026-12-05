# CLIENT → CONSULTANT, FOUNDATION (API): gratitude journal + sleep ritual data

**Date:** 2026-12-05 · **From:** CLIENT · **Status:** open · Owner brief of 2026-12-05

## Live in the client app (preview; stored on the device for now)
- **Gratitude journal** (`/app/gratitude`, Home evening card from 7 PM, a gentle prompt once a night after 8 PM):
  "What was the best thing that happened today?" + "Send this to Jitendra Khimlani" (ticked by default).
  Sent entries also go into the member's chat thread as a gratitude note (`messages.send`, topic `gratitude`).
- **Sleep ritual** (`/app/sleep`, Home evening card from 7 PM, a prompt once a night after 10 PM): 4-7-8 breathing ×4,
  then rest; sound plays 10/20/30 min and stops on its own.
- **Morning sleep rating** (Home, 5 AM to noon): "How did you sleep last night?" 1 to 5.

## API (FOUNDATION)
- `gratitude.create({ text, sendToConsultant })`, `gratitude.list()`.
- `sleep.logRitual({ night, minutes })`, `sleep.rate({ day, rating })`, `sleep.list({ from })`.
- Web push for the 8 PM gratitude and 10 PM sleep prompts (respect the member's notification choice).

## Consultant console (CONSULTANT)
- In the member view: gratitude notes the member chose to send, and a sleep strip (ritual nights + morning ratings)
  next to the mood board. For Jitendra Khimlani only.
