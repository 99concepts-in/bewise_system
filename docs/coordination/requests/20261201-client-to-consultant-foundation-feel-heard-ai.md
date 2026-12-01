# CLIENT → CONSULTANT, FOUNDATION (API): "Feel heard, anytime" AI listener chat

**Date:** 2026-12-01 · **From:** CLIENT · **Status:** open · Owner brief of 2026-12-01

## What members see (client app, live in the preview)
- A small Jitendra Khimlani icon ("Feel heard") above the tab bar on Home, My care and Learn. Now and then it shows a gentle
  line ("Hello {name} 👋", "How do you feel right now?", "Want to talk? I'm listening."). Tap → `/app/chat`.
- The chat is the same thread as "Send a note to Jitendra Khimlani". Members write anything; until Jitendra Khimlani replies, an
  **AI listener** answers. Every AI message is labelled "AI listener · for Jitendra Khimlani"; his own replies show his name and photo.
- The "Ask BeWise" tile is removed from Home (the /app/ask route still exists).
- Preview: replies come from an on-device stand-in (`apps/client/src/lib/listener.ts`).

## AI rules (must hold in production)
1. Listen and reflect; invite the member to share more and to notice how they feel. Short, warm, plain words. No dashes.
2. **Never suggest, name or hint at a remedy or flower** to the member. If asked: "Your blend is chosen only by Jitendra
   Khimlani, in your session", then return to listening.
3. No medical advice, no diagnosis; for medicines → their doctor.
4. Crisis language (self-harm, suicide) → helplines (Tele-MANAS 14416, Emergency 112) in the reply (`safety: true`), and an
   **urgent alert to Jitendra Khimlani / staff**.
5. Always disclosed as AI. Never pretends to be Jitendra Khimlani.

## API (FOUNDATION)
- `messages.send` (existing request 20261124-member-notes) → server stores the member message and, if Jitendra Khimlani has
  not replied within the session window, generates the AI reply (`from: 'ai'`, optional `quick` replies, `safety`).
- `messages.list` returns `from: 'me' | 'ai' | 'jitendra'`.

## Consultant console (CONSULTANT)
- Full thread per member, including AI replies; Jitendra Khimlani can reply in the same thread (his reply pauses the AI).
- **For Jitendra Khimlani only** (never shown to the member): an AI summary of what the member shares (themes, feelings
  over time, notable events) to inform his remedy choice in the next session. Descriptive only.
- Crisis alerts surface at the top of Today.
