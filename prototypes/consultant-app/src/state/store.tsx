/**
 * App state: seeded demo data + the changes he makes (persisted per device, per day).
 * localStorage is a convenience only; every read/write is guarded so the app works without it.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { makeSeed, startOfDay, DAY, MIN } from '../data/seed'
import type { Adjust, RemedyRef } from '../data/types'
import type { InvState, PayMethod } from '../lib/accounts'

/** With automatic invoices on, sending the order for making also sends its invoice on WhatsApp (owner 2026-12-04). */
const autoSent = (s: State, id: string, now: number) => (s.acct?.autoSend ? { ...s.invoices, [id]: { ...s.invoices?.[id], sentAt: now } } : s.invoices)

/** Discount or complimentary as stored (a whole-order complimentary wins; zero values are not stored).
 *  Every field is written, so an earlier adjustment is cleared. */
const adj = (a: Adjust): Adjust => {
  const note = a.adjustNote?.trim() || undefined
  if (a.complimentary) return { complimentary: true, discount: undefined, discountPct: undefined, freeItems: undefined, freeValue: undefined, adjustNote: note }
  const free = a.freeItems?.length && a.freeValue && a.freeValue > 0
  const off = a.discount && a.discount > 0 ? Math.round(a.discount) : undefined
  const any = free || off
  return {
    complimentary: undefined,
    freeItems: free ? [...a.freeItems!] : undefined, freeValue: free ? Math.round(a.freeValue!) : undefined,
    discount: off, discountPct: off && a.discountPct && a.discountPct > 0 ? a.discountPct : undefined,
    adjustNote: any ? note : undefined,
  }
}
import { notePeople } from '../ui/portrait'
import type { Appt, ApptRequest, CalEvent, Kind, Mode, Notice, Person, Service, Staff, Thread } from '../data/types'

export interface State {
  day: number
  people: Person[]
  appts: Appt[]
  notices: Notice[]
  requests: ApptRequest[]
  threads: Thread[]
  readUpTo: number
  dismissed: string[]
  saturdayMorning: boolean
  /** marketing: what he shared, nudged and broadcast (owner 2026-11-25) */
  mkt: Mkt
  /** his own calendar entries: talks, workshops, personal (owner 2026-12-03) */
  events: CalEvent[]
  /** Accounts (owner 2026-12-04): invoice status he changed (sent, paid) and the invoice settings */
  invoices: Record<string, InvState>
  acct: Acct
}
export interface Acct { autoSend: boolean; autoPaid: boolean; upi: string }
const ACCT0: Acct = { autoSend: true, autoPaid: true, upi: '' }
export interface Mkt {
  nudges: { id: string; personId: string; at: number; kind: NudgeKind }[]
  broadcasts: { id: string; at: number; audience: string; text: string; count: number; channels: ('app' | 'whatsapp')[] }[]
  shares: { id: string; at: number; kind: string }[]
}
export type NudgeKind = 'app' | 'drifting' | 'due' | 'review' | 'drops' | 'ending'
const MKT0: Mkt = { nudges: [], broadcasts: [], shares: [] }

export type Action =
  | ({ type: 'giveRemedy'; apptId: string; flowers: string[]; now: number; products?: { key: string; qty: number; price?: number }[]; refs?: RemedyRef[]; fee?: number } & Adjust)
  | { type: 'addProducts'; apptId: string; products: { key: string; qty: number }[]; now: number }
  | { type: 'reschedule'; apptId: string; start: number }
  | { type: 'addEvent'; event: CalEvent }
  | { type: 'removeEvent'; id: string }
  | { type: 'book'; personId: string; start: number; service: Service; kind: Kind; mode: Mode; id: string; now: number; greeting: string; meetingUrl?: string; by: Staff; requestId?: string }
  | { type: 'setLink'; apptId: string; url: string }
  | { type: 'archive'; personId: string; on: boolean }
  | { type: 'addNote'; personId: string; id: string; at: number; text: string }
  | { type: 'setDob'; personId: string; dob: string }
  | { type: 'send'; personId: string; text: string; now: number }
  | { type: 'readThread'; personId: string; now: number }
  | { type: 'start'; apptId: string; now?: number }
  | { type: 'invoiceSent'; id: string; now: number }
  | { type: 'invoicePaid'; id: string; now: number; method: PayMethod }
  | { type: 'setAcct'; patch: Partial<Acct> }
  | { type: 'checkIn'; apptId: string }
  | { type: 'dismiss'; key: string }
  | { type: 'readAll'; now: number }
  | { type: 'saturday'; on: boolean }
  | { type: 'addPerson'; person: Person }
  | { type: 'setTroubling'; apptId: string; troubling: string[] }
  | { type: 'setNote'; apptId: string; note: string }
  | { type: 'setSummary'; apptId: string; summary: string }
  | { type: 'endSession'; apptId: string; outcome: 'completed' | 'no_show'; followUpWeeks?: number; shareSummary?: string; now?: number }
  | { type: 'reset'; now: number }
  | ({ type: 'giveRemedyBetween'; personId: string; id: string; flowers: string[]; now: number; refs?: RemedyRef[]; price?: number } & Adjust)
  | { type: 'nudge'; personIds: string[]; kind: NudgeKind; now: number }
  | { type: 'broadcast'; id: string; audience: string; text: string; count: number; channels: ('app' | 'whatsapp')[]; now: number }
  | { type: 'shared'; kind: string; now: number }

const KEY = 'bewise.consult.v2' // v2: services, requests, chat (2026-11-20)

/** sample entries: the Sunday talk from the marketing templates, and a personal day */
function seedEvents(now: number): CalEvent[] {
  const t0 = startOfDay(now)
  const sunday = t0 + (((7 - new Date(t0).getDay()) % 7) || 7) * DAY
  return [
    { id: 'ev-talk', day: sunday, time: '11:00', title: 'Free talk: calming an anxious mind (online)', kind: 'talk' },
    { id: 'ev-off', day: t0 + 9 * DAY, title: 'Family function, no sessions', kind: 'personal' },
  ]
}

export function fresh(now: number): State {
  const s = makeSeed(now)
  return { day: startOfDay(now), ...s, readUpTo: 0, dismissed: [], saturdayMorning: false, mkt: MKT0, events: seedEvents(now), invoices: {}, acct: ACCT0 }
}

function load(now: number): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (s.day === startOfDay(now)) return { ...s, mkt: s.mkt ?? MKT0, events: s.events ?? seedEvents(now), invoices: s.invoices ?? {}, acct: { ...ACCT0, ...s.acct } }
    }
  } catch { /* storage unavailable — start fresh */ }
  return fresh(now)
}

/** Products sold with a session (owner 2026-12-01: "with remedy he should be able to add products also after appointment"). */
function addTo(list: Appt['products'], add: { key: string; qty: number; price?: number }[] | undefined, at: number): Appt['products'] {
  const more = (add ?? []).filter((x) => x.qty > 0).map((x) => ({ ...x, at }))
  return more.length ? [...(list ?? []), ...more] : list
}

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'giveRemedy':
      // v7 (owner 2026-12-03): the prices he confirmed on the review screen go to the manager with the remedy
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, remedy: { flowers: a.flowers, stage: 'preparing', givenAt: a.now, refs: a.refs }, products: addTo(x.products, a.products, a.now), fee: a.fee ?? x.fee, ...adj(a) } : x), invoices: autoSent(s, a.apptId, a.now) }
    case 'addProducts':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, products: addTo(x.products, a.products, a.now) } : x) }
    case 'reschedule': {
      const p = s.appts.find((x) => x.id === a.apptId)
      const appts = s.appts.map((x) => x.id === a.apptId ? { ...x, start: a.start } : x).sort((x, y) => x.start - y.start)
      return { ...s, appts, notices: p ? [{ id: `n${Date.now()}`, at: Date.now(), kind: 'rescheduled', text: `You moved ${s.people.find((q) => q.id === p.personId)?.first}'s session`, personId: p.personId, seen: true }, ...s.notices] : s.notices }
    }
    case 'book': {
      // Flow (owner 2026-11-18/20): the team assigns the time, greets + confirms; the client gets it on WhatsApp and in the app,
      // then BeWise sends the payment link automatically. A request (if any) is closed by the booking.
      const appt: Appt = {
        id: a.id, personId: a.personId, start: a.start, durationMin: durationOf(a.service, a.kind), service: a.service, kind: a.kind, mode: a.mode,
        status: 'awaiting_payment', greeting: a.greeting, meetingUrl: a.mode === 'online' ? a.meetingUrl : undefined, assignedBy: a.by,
      }
      const first = s.people.find((q) => q.id === a.personId)?.first ?? 'Client'
      const n = (k: 'booked' | 'payment', text: string, d: number) => ({ id: `n${a.id}${k}`, at: a.now + d, kind: k, text, personId: a.personId, seen: true })
      return {
        ...s, appts: [...s.appts, appt].sort((x, y) => x.start - y.start),
        requests: a.requestId ? s.requests.filter((r) => r.id !== a.requestId) : s.requests,
        notices: [n('payment', `Payment link sent automatically to ${first}`, 2000), n('booked', `${first} got the time on WhatsApp and in the app`, 0), ...s.notices],
      }
    }
    case 'setLink':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, meetingUrl: a.url.trim() || undefined } : x) }
    case 'archive':
      return { ...s, people: s.people.map((p) => p.id === a.personId ? { ...p, archived: a.on } : p) }
    case 'giveRemedyBetween':
      return { ...s, people: s.people.map((p) => p.id === a.personId ? { ...p, remedies: [...(p.remedies ?? []), { id: a.id, flowers: a.flowers, givenAt: a.now, stage: 'preparing', refs: a.refs, price: a.price, ...adj(a) }] } : p), invoices: autoSent(s, a.id, a.now) }
    case 'nudge':
      return { ...s, mkt: { ...s.mkt, nudges: [...a.personIds.map((personId, i) => ({ id: `nd${a.now}-${i}`, personId, at: a.now, kind: a.kind })), ...s.mkt.nudges] } }
    case 'broadcast':
      return { ...s, mkt: { ...s.mkt, broadcasts: [{ id: a.id, at: a.now, audience: a.audience, text: a.text, count: a.count, channels: a.channels }, ...s.mkt.broadcasts] } }
    case 'shared':
      return { ...s, mkt: { ...s.mkt, shares: [{ id: `sh${a.now}`, at: a.now, kind: a.kind }, ...s.mkt.shares] } }
    case 'setDob':
      return { ...s, people: s.people.map((p) => p.id === a.personId ? { ...p, dob: a.dob } : p) }
    case 'addNote': {
      const text = a.text.trim()
      if (!text) return s
      return { ...s, people: s.people.map((p) => p.id === a.personId ? { ...p, notes: [...(p.notes ?? []), { id: a.id, at: a.at, text }] } : p) }
    }
    case 'send': {
      const text = a.text.trim()
      if (!text) return s
      const msg = { id: `m${a.now}`, from: 'jb' as const, text, at: a.now }
      const has = s.threads.some((t) => t.personId === a.personId)
      const threads = has
        ? s.threads.map((t) => t.personId === a.personId ? { ...t, messages: [...t.messages, msg], readAt: a.now } : t)
        : [{ personId: a.personId, messages: [msg], readAt: a.now }, ...s.threads]
      return { ...s, threads }
    }
    case 'readThread':
      return { ...s, threads: s.threads.map((t) => t.personId === a.personId ? { ...t, readAt: Math.max(t.readAt, a.now) } : t) }
    case 'start':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, status: 'in_session', startedAt: x.startedAt ?? a.now } : x) }
    case 'invoiceSent':
      return { ...s, invoices: { ...s.invoices, [a.id]: { ...s.invoices[a.id], sentAt: a.now } } }
    case 'invoicePaid':
      return { ...s, invoices: { ...s.invoices, [a.id]: { ...s.invoices[a.id], paidAt: a.now, method: a.method } } }
    case 'setAcct':
      return { ...s, acct: { ...s.acct, ...a.patch } }
    case 'addEvent':
      return { ...s, events: [...(s.events ?? []), a.event] }
    case 'removeEvent':
      return { ...s, events: (s.events ?? []).filter((e) => e.id !== a.id) }
    case 'checkIn':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId && x.status === 'confirmed' ? { ...x, status: 'checked_in' } : x) }
    case 'dismiss':
      return s.dismissed.includes(a.key) ? s : { ...s, dismissed: [...s.dismissed, a.key] }
    case 'readAll':
      return { ...s, readUpTo: a.now }
    case 'saturday':
      return { ...s, saturdayMorning: a.on }
    case 'setTroubling':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, troubling: a.troubling } : x) }
    case 'setNote':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, privateNote: a.note } : x) }
    case 'setSummary': // owner 2026-12-05: a past session can be opened and edited
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, sharedSummary: a.summary || undefined } : x) }
    case 'endSession':
      return { ...s, appts: s.appts.map((x) => x.id === a.apptId ? { ...x, status: a.outcome, followUpWeeks: a.followUpWeeks, sharedSummary: a.shareSummary, endedAt: a.now } : x) }
    case 'addPerson':
      return { ...s, people: [a.person, ...s.people], notices: [{ id: `n${a.person.id}`, at: a.person.joinedAt, kind: 'booked', text: `You added ${a.person.first}`, personId: a.person.id, seen: true }, ...s.notices] }
    case 'reset':
      return fresh(a.now)
  }
}

interface Ctx { s: State; dispatch: React.Dispatch<Action>; now: number }
const C = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now())
  const [s, dispatch] = useReducer(reducer, now, load)
  notePeople(s.people) // demo pictures match each client's pronoun
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    const id = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, 250)
    return () => clearTimeout(id)
  }, [s])
  const value = useMemo(() => ({ s, dispatch, now }), [s, now])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function useStore() {
  const c = useContext(C)
  if (!c) throw new Error('StoreProvider missing')
  return c
}

/** Fast lookups shared by every screen. */
export function useIndex() {
  const { s, now } = useStore()
  return useMemo(() => {
    const person = new Map(s.people.map((p) => [p.id, p]))
    const byPerson = new Map<string, Appt[]>()
    for (const a of s.appts) {
      const l = byPerson.get(a.personId)
      if (l) l.push(a); else byPerson.set(a.personId, [a])
    }
    return { person, byPerson, now }
  }, [s.people, s.appts, now])
}

/** Scanning sessions are 45 min; Bach flower first consultation 60, follow-up 30 (owner to confirm durations, D-09). */
export function durationOf(service: Service, kind: Kind) { return service === 'scanning' ? 45 : kind === 'first' ? 60 : 30 }

export const minutes = (n: number) => n * MIN
