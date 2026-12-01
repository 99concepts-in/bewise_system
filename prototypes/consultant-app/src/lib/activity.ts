/**
 * @module   prototype/consultant-app/activity
 * @owner    CONSULTANT
 * Purpose:  Dashboard activity (owner 2026-12-01): what clients just did, each as one easy line —
 *           a chat ("Meera is feeling hurt today"), a mood log, drops taken. Live: notifications feed + journal + drops_log.
 */
import type { Mood, Person, Thread } from '../data/types'
import { DAY, startOfDay } from '../data/seed'

export type ActivityKind = 'chat' | 'mood' | 'drops'
export interface Activity { id: string; kind: ActivityKind; personId: string; at: number; line: string; mood?: Mood; text?: string }

const MOOD_WORD: Record<Mood, string> = { calm: 'calm', joyful: 'joyful', grateful: 'grateful', hopeful: 'hopeful', tired: 'tired', anxious: 'uneasy', sad: 'low', irritated: 'irritable' }
const FEELING: [RegExp, string][] = [
  [/hurt|betray/i, 'hurt'], [/anx|worr|nervous|panic|scared|fear/i, 'anxious'], [/sad|cry|low|down|lonely/i, 'low'],
  [/angry|irritat|frustrat|upset/i, 'upset'], [/tired|exhaust|drain|sleep/i, 'tired'], [/stress|overwhelm|pressure/i, 'stressed'],
  [/better|calm|peace|light|relief|relaxed/i, 'better'], [/thank|grateful|blessed/i, 'grateful'], [/happy|joy|great|good day/i, 'happy'],
]

/** One plain line for a chat message: a feeling when the words say one, otherwise the message itself, shortened. */
export function chatLine(first: string, text: string) {
  for (const [re, word] of FEELING) if (re.test(text)) return word === 'grateful' ? `${first} is feeling grateful` : `${first} is feeling ${word} today`
  const short = text.length > 46 ? text.slice(0, 44).replace(/\s+\S*$/, '') + '…' : text
  return `${first}: “${short}”`
}
export const moodLine = (first: string, mood: Mood) => `${first} feels ${MOOD_WORD[mood]}`
export const dropsLine = (first: string) => `${first} took today's drops`

export function recentActivity(people: Person[], threads: Thread[], now: number, days = 3): Activity[] {
  const from = now - days * DAY
  const byId = new Map(people.map((p) => [p.id, p]))
  const out: Activity[] = []
  for (const t of threads) {
    const p = byId.get(t.personId); if (!p || p.archived) continue
    const msg = [...t.messages].reverse().find((m) => m.from === 'client' && m.at >= from)
    if (msg) out.push({ id: `c-${msg.id}`, kind: 'chat', personId: p.id, at: msg.at, line: chatLine(p.first, msg.text), text: msg.text })
  }
  const today = startOfDay(now)
  for (const p of people) {
    if (p.archived) continue
    const m = p.moods.at(-1)
    if (m && m.day >= startOfDay(from)) out.push({ id: `m-${p.id}-${m.day}`, kind: 'mood', personId: p.id, at: m.day + 9 * 3600e3 + (p.id.length * 7919 % 36000) * 1000, line: moodLine(p.first, m.mood), mood: m.mood })
    if (p.drops?.some((d) => d.day === today && d.taken)) out.push({ id: `d-${p.id}-${today}`, kind: 'drops', personId: p.id, at: Math.min(now - 60e3, today + 8 * 3600e3 + (p.id.length * 104729 % 30000) * 1000), line: dropsLine(p.first) })
  }
  return out.filter((a) => a.at <= now).sort((a, b) => b.at - a.at)
}
