/**
 * @module   member-notes
 * @owner    CLIENT (preview) · CONSULTANT owns the real model + the summary for Jitendra Khimlani (request 20261201-feel-heard-ai)
 * Purpose:  owner 2026-12-01 "Feel heard, anytime": until Jitendra Khimlani replies, an AI listens. It reflects what the member
 *           shares, invites them to say more and to notice how they feel. It NEVER suggests or names a remedy, never gives
 *           medical advice, and points to helplines when someone may be in danger. Every reply is shown as AI.
 *           This is the on-device stand-in; production replies come from the server model with the same rules.
 */
import { crisisCheck } from './companion'
import type { NoteMsg } from './store'

const REMEDY = /(remed|flower|blend|essence|bach|drops? for|which (flower|one)|what should i take|suggest|recommend)/i
const MEDICAL = /(diagnos|medicine|tablet|pill|prescri|doctor|disease|cure|stop taking)/i
const HELLO = /^(hi|hii+|hello|hey|namaste|good (morning|evening|afternoon))\b/i
const THANKS = /(thank|thanks|dhanyavad|shukriya)/i
const FEELINGS: [RegExp, string[]][] = [
  // negatives first, so "not great" is never read as "great"
  [/(not (so |too |very )?(good|great|okay|ok|fine|well|happy)|n'?t (feel )?(good|great|okay|ok|fine|well)|\bbad\b|awful|terrible|horrible|worse|rough|hard day|struggl)/i, ['I’m sorry it’s been hard.', 'That sounds like a tough time.', 'Thank you for being honest about how it feels.']],
  [/(anxious|anxiety|worr|nervous|panic|stress|tense|overthink)/i, ['Worry can feel so loud from the inside.', 'That sounds really unsettling.', 'It makes sense to feel on edge with that on your mind.']],
  [/(sad|low|down|cry|crying|upset|hurt|heartbroken|empty)/i, ['I’m sorry it feels this heavy right now.', 'That sounds painful to carry.', 'It’s okay to feel low. You don’t have to hide it here.']],
  [/(tired|exhaust|drained|no energy|sleep|insomnia|can'?t sleep)/i, ['Being this tired touches everything else too.', 'That sounds draining.', 'Rest feels far away when the mind keeps going.']],
  [/(angry|anger|irritat|annoy|frustrat|furious|mad at)/i, ['That sounds really frustrating.', 'Anger often tells us something matters to us.', 'It’s understandable to feel that way.']],
  [/(lonely|alone|no one|nobody|isolated)/i, ['Feeling alone is one of the hardest feelings.', 'I’m glad you reached out here.', 'You’re not alone in this conversation.']],
  [/(scared|afraid|fear|frighten)/i, ['Fear can make everything feel bigger.', 'That sounds frightening.', 'Thank you for trusting me with that.']],
  [/(happy|good|great|better|calm|peaceful|relaxed|joy|grateful)/i, ['That’s lovely to hear 🌼', 'I’m really glad you’re feeling this way.', 'It’s good to notice the lighter moments too.']],
]
const ASK = ['What do you think is behind it?', 'When did you start feeling this way?', 'What feels heaviest about it right now?', 'Would you like to tell me a little more?', 'How is it showing up in your day?', 'What would help you feel even a little lighter today?']
const OPEN = ['Thank you for sharing that with me.', 'I’m listening.', 'I hear you.', 'That matters.']

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length]
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h }

/** never the same reply twice in a row */
const HELPS = 'Sharing this helps Jitendra Khimlani pick the best remedies for you.'
export function listen(text: string, name: string, history: NoteMsg[]): Pick<NoteMsg, 'text' | 'safety' | 'quick'> {
  const r = listenInner(text, name, history)
  // owner 2026-12-01: the first time someone shares a feeling, say why it matters (once per chat)
  if (!r.safety && FEELINGS.some(([re]) => re.test(text)) && !history.some((m) => m.from === 'ai' && m.text.includes(HELPS))) return { ...r, text: `${r.text} ${HELPS}` }
  return r
}

function listenInner(text: string, name: string, history: NoteMsg[]): Pick<NoteMsg, 'text' | 'safety' | 'quick'> {
  const lastAi = [...history].reverse().find((m) => m.from === 'ai')?.text ?? ''
  const tail = (x: string) => x.split(/(?<=[.?!])\s+/).pop() ?? x
  for (let k = 0; k < 6; k++) {
    const r = listenOnce(text, name, history.length + k * 7)
    if (r.safety || (r.text !== lastAi && tail(r.text) !== tail(lastAi))) return r
  }
  return { text: 'I’m here, and I’m listening. Tell me a little more about how today has been?' }
}

function listenOnce(text: string, name: string, n: number): Pick<NoteMsg, 'text' | 'safety' | 'quick'> {
  const t = text.trim(), h = hash(t) + n
  if (crisisCheck(t)) return {
    safety: true,
    text: `${name}, I’m really glad you told me. You don’t have to carry this alone. Please talk to someone right now, it’s free and confidential, and tell someone you trust. Jitendra Khimlani reads this chat too.`,
  }
  if (REMEDY.test(t)) return {
    text: 'Your blend is chosen only by Jitendra Khimlani, in your session, so I won’t suggest any remedy. He reads this chat, so he will see your question. What is making you ask about it today?',
    quick: ['I’m not feeling better yet', 'Something changed', 'Just curious'],
  }
  if (MEDICAL.test(t)) return {
    text: 'For anything about medicines or your health, your doctor is the right person to ask. I’m here for how it feels. How has it been for you emotionally?',
  }
  if (HELLO.test(t) && t.split(/\s+/).length <= 4) return {
    text: `Hello ${name} 🌼 I’m here and listening. How are you feeling right now?`,
    quick: ['I’m okay', 'Not great', 'Feeling stressed', 'Just want to talk'],
  }
  if (THANKS.test(t) && t.split(/\s+/).length <= 8) return { text: pick(['Thank you for sharing this space with me. I’m here whenever you want to talk. How are you feeling now?', 'That’s kind of you 🌼 What’s been on your mind today?', 'I’m glad you’re here. Is there anything you’d like to share today?'], h) }
  for (const [re, lines] of FEELINGS) if (re.test(t)) {
    const happy = re === FEELINGS[FEELINGS.length - 1][0]
    return {
      text: `${pick(lines, h)} ${happy ? 'What made today feel this way?' : pick(ASK, h >> 3)}`,
      quick: happy ? ['A good conversation', 'I slept well', 'Just a good day'] : ['Tell you more', 'I don’t know why', 'It’s been a while'],
    }
  }
  const long = t.length > 160
  return {
    text: `${long ? 'That’s a lot to hold, and you’ve put it so clearly.' : pick(OPEN, h)} ${pick(ASK, h >> 2)}`,
  }
}
