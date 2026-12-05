/**
 * @module   prototype/consultant-app/live
 * @owner    CONSULTANT
 * Purpose:  Talk to the real BeWise backend (api/, D-44) when the app runs on the live site, and turn its answers into the
 *           app's Person / Appt shapes. Same protocol as api/sdk/bewise-api.js (POST /api/v1/<module>.<fn>, X-BeWise header,
 *           HttpOnly session cookie). Previews (GitHub Pages, localhost, Claude) never call the API and keep demo data.
 * Phase 1 (owner 2026-12-01, "use the member's real birthdate"): members, their birthdate (Lo Shu), sessions, blends,
 *           drops and shared journal. Other screens stay on sample data until they are wired.
 */
import { notePeople } from '../ui/portrait'
import type { Appt, ApptStatus, Mood, Person, RemedyStage } from '../data/types'
import { startOfDay } from '../data/seed'

type W = Window & { BEWISE_API_BASE?: string }
export type Res<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string }; status?: number }

/** The live site (or an explicit API base for testing). */
export function liveSite(): boolean {
  if (typeof window === 'undefined') return false
  return !!(window as W).BEWISE_API_BASE || /(^|\.)bewiseglobal\.in$/.test(location.hostname)
}
function base(): string {
  const w = window as W
  if (w.BEWISE_API_BASE) return w.BEWISE_API_BASE.replace(/\/$/, '')
  return location.pathname.replace(/\/consultant(\/.*)?$/, '').replace(/\/$/, '') + '/api'
}

export async function call<T>(fn: string, input: object = {}): Promise<Res<T>> {
  try {
    const r = await fetch(`${base()}/v1/${fn}`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-BeWise': '1' },
      body: JSON.stringify(input),
    })
    const j = await r.json().catch(() => ({ ok: false, error: { code: 'bad_response', message: `The server sent an unexpected reply (${r.status}).` } }))
    return { ...j, status: r.status }
  } catch {
    return { ok: false, error: { code: 'offline', message: 'You seem to be offline. Please check your connection.' } }
  }
}

// ---------------------------------------------------------------- API shapes (api/modules/*.php)
export interface ApiUser { id: string; name?: string; email?: string; roles: string[] }
export interface ApiClient { id: string; code?: string; name: string; email?: string | null; phone?: string | null; dob?: string | null; gender?: string | null; city?: string | null; shareJournal?: boolean; createdAt?: string | null; hasAccount?: boolean; lastVisit?: string | null; nextVisit?: string | null; visits?: number }
export interface ApiAppt { id: string; type: string; mode: string; startsAt: string | null; endsAt: string | null; status: string; meetingUrl?: string | null; client?: { id: string; name: string; phone?: string } | null; feedback?: { rating?: number; tags?: string[]; benefits?: string[]; notes?: string | null } }
export interface ApiFormula { id: string; version: number; status: string; flowers: ({ name: string } | string)[]; days: number; givenAt: string | null; appointmentId?: string | null }

// ---------------------------------------------------------------- mapping
const ts = (s?: string | null) => (s ? Date.parse(s) : NaN)

export function toPerson(c: ApiClient): Person {
  const name = (c.name || 'Member').trim()
  const g = (c.gender || '').toLowerCase()
  const p: Person = {
    id: c.id, name, first: name.split(/\s+/)[0], pronoun: /^(f|female|woman)$/.test(g) ? 'she' : /^(m|male|man)$/.test(g) ? 'he' : 'they',
    city: c.city || '', phone: c.phone || '', joinedAt: Number.isFinite(ts(c.createdAt)) ? ts(c.createdAt) : Date.now(),
    moods: [], dob: c.dob ? c.dob.slice(0, 10) : undefined, app: { installed: !!c.hasAccount },
  }
  notePeople([p]) // demo picture matches the member's gender
  return p
}

const STATUS: Record<string, ApptStatus | null> = {
  pending_payment: 'awaiting_payment', confirmed: 'confirmed', checked_in: 'checked_in', in_session: 'in_session',
  completed: 'completed', no_show: 'no_show', cancelled: null, expired: null,
}
export function toAppt(a: ApiAppt, personId?: string): Appt | null {
  const status = STATUS[a.status]
  const start = ts(a.startsAt)
  const pid = personId ?? a.client?.id
  if (!status || !Number.isFinite(start) || !pid) return null // cancelled, expired or a time still being requested
  const end = ts(a.endsAt)
  return {
    id: a.id, personId: pid, start, durationMin: Number.isFinite(end) ? Math.max(15, Math.round((end - start) / 60000)) : 30,
    service: a.type === 'scanning' ? 'scanning' : 'bach', kind: a.type === 'first' ? 'first' : 'followup',
    mode: a.mode === 'online' ? 'online' : 'in_person', status, meetingUrl: a.meetingUrl ?? undefined,
    rating: a.feedback?.rating, feedback: a.feedback?.notes ?? undefined, benefits: a.feedback?.benefits?.length ? a.feedback.benefits : undefined,
  }
}

/** Blends: each given formula becomes a remedy on the member (shown on the Remedy tab and the blend journey). */
export function toRemedies(fs: ApiFormula[]): NonNullable<Person['remedies']> {
  return fs.filter((f) => f.givenAt && (f.status === 'given' || f.status === 'superseded' || f.status === 'ended'))
    .map((f) => ({ id: f.id, flowers: f.flowers.map((x) => (typeof x === 'string' ? x : x.name)), givenAt: ts(f.givenAt), stage: 'given' as RemedyStage, weeks: f.days ? Math.max(1, Math.round(f.days / 7)) : 3 }))
    .sort((a, b) => a.givenAt - b.givenAt)
}

export function toDrops(rows: { date: string; taken: boolean }[]): NonNullable<Person['drops']> {
  return rows.map((r) => { const [y, m, d] = r.date.split('-').map(Number); return { day: startOfDay(new Date(y, m - 1, d).getTime()), taken: r.taken } })
}

/** The client app's feeling words → the consultant app's eight moods. */
export function toMood(emotion: string): Mood | null {
  const e = emotion.toLowerCase()
  if (/joy|happy|excit|cheer|proud|content/.test(e)) return 'joyful'
  if (/calm|peace|relax|settled|okay|ok\b|neutral/.test(e)) return 'calm'
  if (/grate|thank|loved|love/.test(e)) return 'grateful'
  if (/hope|optimis|motivat/.test(e)) return 'hopeful'
  if (/tired|exhaust|drain|sleep|fatigue/.test(e)) return 'tired'
  if (/anx|worr|fear|scared|stress|nerv|panic|overwhelm|restless/.test(e)) return 'anxious'
  if (/sad|low|lonel|grief|down|hopeless|empty/.test(e)) return 'sad'
  if (/ang|irrit|frustrat|annoy|jealous/.test(e)) return 'irritated'
  return null
}
export function toMoods(rows: { emotion: string; at: string }[]): Person['moods'] {
  const byDay = new Map<number, Mood>()
  for (const r of [...rows].sort((a, b) => ts(a.at) - ts(b.at))) { const m = toMood(r.emotion); if (m) byDay.set(startOfDay(ts(r.at)), m) }
  return [...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([day, mood]) => ({ day, mood }))
}

/** owner 2026-12-05: "as I tap chips it should be added in notes automatically". The chips keep one line at the top of
 *  the notes up to date ("Troubling today: Grief, Indecision."); everything he writes stays as it is. */
const FEEL_LINE = /^Troubling today:[^\n]*\n?/
export function withFeelings(note: string, feelings: string[]): string {
  const rest = note.replace(FEEL_LINE, '')
  if (!feelings.length) return rest.replace(/^\n/, '')
  return `Troubling today: ${feelings.join(', ')}.\n${rest.startsWith('\n') || !rest ? rest : '\n' + rest}`
}
