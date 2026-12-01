/**
 * @module   prototype/consultant-app/data/learn
 * @owner    CONSULTANT
 * Purpose:  The stories in the members' app Learn section (apps/client/src/lib/stories.ts, owned by CLIENT). Marketing shares
 *           their links (owner 2026-12-01: "share link of the stories from our learn section, not a story sized image").
 *           Each link opens the public story page with its own WhatsApp preview; members land on it inside the app.
 *           Keep in step with apps/client/src/lib/stories.ts when stories are added.
 */
export interface LearnStory { id: string; title: string; tag: string; sub: string; tint: string; minutes: number }

export const LEARN_BASE = 'https://app.bewiseglobal.in/client/s/'
export const learnUrl = (id: string) => `${LEARN_BASE}${id}/`
export const learnCover = (id: string) => `./img/learn/${id}.webp`

export const LEARN: LearnStory[] = [
  { id: 'sleep', title: 'Bach flowers and sleep', tag: 'Sleep', sub: 'When your body is tired but your mind won’t switch off', tint: '#2b2f6b', minutes: 3 },
  { id: 'anxiety', title: 'Bach flowers and anxiety', tag: 'Anxiety', sub: 'Gentle support for a worried mind', tint: '#5b6b1f', minutes: 3 },
  { id: 'relationships', title: 'Bach flowers in relationships', tag: 'Relationships', sub: 'Feel more like yourself with the people you love', tint: '#7a3b4b', minutes: 3 },
  { id: 'confidence', title: 'Bach flowers and confidence', tag: 'Confidence', sub: 'When you know you can, but something holds you back', tint: '#8a4b1f', minutes: 3 },
  { id: 'finance', title: 'Bach flowers for money and business worries', tag: 'Finance & work', sub: 'Steadier feelings when finances and business feel heavy', tint: '#3f5a3a', minutes: 3 },
  { id: 'change', title: 'Bach flowers for constant change', tag: 'Change', sub: 'Feeling steady when life keeps moving', tint: '#2f5d63', minutes: 3 },
  { id: 'self-doubt', title: 'Bach flowers and self-doubt', tag: 'Self-doubt', sub: 'Learning to trust your own inner voice again', tint: '#4b4a8a', minutes: 3 },
  { id: 'anger', title: 'Bach flowers and anger', tag: 'Anger', sub: 'When small things set you off, and you wish they didn’t', tint: '#8a2f24', minutes: 3 },
  { id: 'spotlight', title: 'Bach flowers in the spotlight', tag: 'In the spotlight', sub: 'Actors and athletes who have spoken about their little bottle', tint: '#5a3a2a', minutes: 3 },
]

export const learnMessage = (s: LearnStory) => `${s.title} 🌸\n${s.sub}. A 3-minute read from BeWise:\n${learnUrl(s.id)}`
