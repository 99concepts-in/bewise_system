/**
 * @module   prototype/consultant-app/lib/dashdata
 * @owner    CONSULTANT
 * Purpose:  The Dashboard's five data sets (owner 2026-12-03: "repeat consultations, appointments soon, reviews, top
 *           products, top customers; when one is clicked: date-wise, search, export"). One function, any date range, the
 *           same rows feed the screen and the CSV. Live: the same shape from the API with {from, to}.
 */
import type { Appt, Person } from '../data/types'
import { PRODUCTS, netOf, salesLedger } from '../data/finance'
export { netOf }
import { feeOf, typeLabel } from './labels'
import { DAY, startOfDay } from '../data/seed'

export type Metric = 'repeat' | 'upcoming' | 'reviews' | 'products' | 'customers'
export const METRICS: Metric[] = ['upcoming', 'repeat', 'reviews', 'products', 'customers']
export const TITLE: Record<Metric, string> = { repeat: 'Repeat consultations', upcoming: 'Coming up soon', reviews: 'Reviews', products: 'Top products', customers: 'Top customers' }
/** past data looks back; upcoming looks ahead */
export const FUTURE: Record<Metric, boolean> = { repeat: false, upcoming: true, reviews: false, products: false, customers: false }

export interface Range { from: number; to: number } // [from, to), whole days
export interface Row { id: string; personId?: string; img?: string; title: string; sub: string; value: string; extra?: string; stars?: number; cells: (string | number)[] }
export interface Data { columns: string[]; rows: Row[]; stats: { label: string; value: string }[] }

const BY_KEY = new Map(PRODUCTS.map((p) => [p.key, p]))
const d = (t: number) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(t)
const iso = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
const rupees = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
const STATUS: Record<Appt['status'], string> = { confirmed: 'Booked', awaiting_payment: 'Awaiting payment', checked_in: 'Arrived', in_session: 'In session', completed: 'Done', no_show: "Didn't come" }

export function presetRange(key: string, now: number, future: boolean): Range {
  const t0 = startOfDay(now)
  const days = key === 'today' ? 1 : key === '7' ? 7 : key === '30' ? 30 : key === '90' ? 90 : 365
  return future ? { from: t0, to: t0 + days * DAY } : { from: t0 - (days - 1) * DAY, to: t0 + DAY }
}

/** what a session brought in: the fee he confirmed (or the list price) plus products added with it */
/** Before any discount: the session fee he confirmed plus the products at the prices he set. */
export function apptGross(a: Appt) {
  const fee = a.status === 'completed' ? a.fee ?? feeOf(a.service, a.kind) : 0
  const prod = (a.products ?? []).reduce((t, p) => t + p.qty * (p.price ?? BY_KEY.get(p.key)?.price ?? 0), 0)
  return fee + prod
}
export function apptAmount(a: Appt) { return netOf(apptGross(a), a) }

export function dataFor(m: Metric, appts: Appt[], people: Person[], r: Range, now: number): Data {
  const person = new Map(people.map((p) => [p.id, p]))
  const inR = (t: number) => t >= r.from && t < r.to
  const name = (id: string) => person.get(id)?.name ?? 'Client'
  if (m === 'repeat') {
    const list = appts.filter((a) => a.kind === 'followup' && a.status !== 'no_show' && inR(a.start)).sort((a, b) => b.start - a.start)
    const all = appts.filter((a) => a.status !== 'no_show' && inR(a.start))
    const people = new Set(list.map((a) => a.personId)).size
    return {
      columns: ['Date', 'Client', 'Type', 'Status'],
      stats: [{ label: 'Repeat consultations', value: String(list.length) }, { label: 'Of all sessions', value: all.length ? `${Math.round((list.length / all.length) * 100)}%` : '–' }, { label: 'Clients who came back', value: String(people) }],
      rows: list.map((a) => ({ id: a.id, personId: a.personId, title: name(a.personId), sub: `${typeLabel(a)} · ${STATUS[a.status]}`, value: d(a.start), cells: [iso(a.start), name(a.personId), typeLabel(a), STATUS[a.status]] })),
    }
  }
  if (m === 'upcoming') {
    const list = appts.filter((a) => (a.status === 'confirmed' || a.status === 'awaiting_payment' || a.status === 'checked_in') && a.start >= Math.min(now, r.from) && inR(a.start)).sort((a, b) => a.start - b.start)
    return {
      columns: ['Date', 'Time', 'Client', 'Type', 'Mode', 'Status'],
      stats: [{ label: 'Appointments', value: String(list.length) }, { label: 'Repeat', value: String(list.filter((a) => a.kind === 'followup').length) }, { label: 'First visits', value: String(list.filter((a) => a.kind === 'first').length) }],
      rows: list.map((a) => {
        const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(a.start)
        return { id: a.id, personId: a.personId, title: name(a.personId), sub: `${typeLabel(a)} · ${a.mode === 'online' ? 'Online' : 'In person'}${a.status === 'awaiting_payment' ? ' · awaiting payment' : ''}`, value: d(a.start), extra: time, cells: [iso(a.start), time, name(a.personId), typeLabel(a), a.mode === 'online' ? 'Online' : 'In person', STATUS[a.status]] }
      }),
    }
  }
  if (m === 'reviews') {
    const list = appts.filter((a) => a.rating && inR(a.start)).sort((a, b) => b.start - a.start)
    const avg = list.length ? list.reduce((t, a) => t + a.rating!, 0) / list.length : 0
    return {
      columns: ['Date', 'Client', 'Stars', 'Review', 'Type'],
      stats: [{ label: 'Average', value: avg ? `${avg.toFixed(1)} ★` : '–' }, { label: 'Reviews', value: String(list.length) }, { label: 'Five-star', value: String(list.filter((a) => a.rating === 5).length) }],
      rows: list.map((a) => ({ id: a.id, personId: a.personId, title: name(a.personId), sub: a.feedback ? `“${a.feedback}”` : typeLabel(a), value: d(a.start), stars: a.rating, cells: [iso(a.start), name(a.personId), a.rating!, a.feedback ?? '', typeLabel(a)] })),
    }
  }
  if (m === 'products') {
    // shop and remedy sales (the demo ledger) + products he added with a remedy
    const tally = new Map<string, { units: number; amount: number }>()
    const add = (key: string, units: number, amount: number) => { const t = tally.get(key) ?? { units: 0, amount: 0 }; t.units += units; t.amount += amount; tally.set(key, t) }
    const days = Math.max(62, Math.ceil((now - r.from) / DAY) + 1)
    for (const row of salesLedger(appts, now, days)) if (inR(row.day) && BY_KEY.get(row.key)?.source !== 'consultations') add(row.key, row.units, row.units * BY_KEY.get(row.key)!.price)
    for (const a of appts) for (const p of a.products ?? []) if (inR(p.at)) add(p.key, p.qty, p.qty * (p.price ?? BY_KEY.get(p.key)?.price ?? 0))
    const list = [...tally.entries()].sort((a, b) => b[1].amount - a[1].amount)
    const total = list.reduce((t, [, v]) => t + v.amount, 0)
    return {
      columns: ['Rank', 'Product', 'Units sold', 'Revenue'],
      stats: [{ label: 'Revenue', value: rupees(total) }, { label: 'Units sold', value: String(list.reduce((t, [, v]) => t + v.units, 0)) }, { label: 'Products', value: String(list.length) }],
      rows: list.map(([key, v], i) => ({ id: key, img: `./img/products/${key}.webp`, title: BY_KEY.get(key)?.name ?? key, sub: `${v.units} sold · ${total ? Math.round((v.amount / total) * 100) : 0}% of sales`, value: rupees(v.amount), extra: `#${i + 1}`, cells: [i + 1, BY_KEY.get(key)?.name ?? key, v.units, v.amount] })),
    }
  }
  // customers: what each client brought in (sessions done + products), most first
  const tally = new Map<string, { sessions: number; amount: number; last: number }>()
  for (const a of appts) {
    const done = a.status === 'completed' && inR(a.start)
    const prod = (a.products ?? []).filter((p) => inR(p.at))
    if (!done && !prod.length) continue
    const t = tally.get(a.personId) ?? { sessions: 0, amount: 0, last: 0 }
    if (done) { t.sessions++; t.amount += a.fee ?? feeOf(a.service, a.kind); t.last = Math.max(t.last, a.start) }
    for (const p of prod) t.amount += p.qty * (p.price ?? BY_KEY.get(p.key)?.price ?? 0)
    tally.set(a.personId, t)
  }
  const list = [...tally.entries()].sort((a, b) => b[1].amount - a[1].amount)
  const total = list.reduce((t, [, v]) => t + v.amount, 0)
  return {
    columns: ['Rank', 'Client', 'Sessions', 'Spent', 'Last visit', 'City'],
    stats: [{ label: 'Clients', value: String(list.length) }, { label: 'Revenue', value: rupees(total) }, { label: 'Average', value: list.length ? rupees(total / list.length) : '–' }],
    rows: list.map(([pid, v], i) => ({ id: pid, personId: pid, title: name(pid), sub: `${v.sessions} ${v.sessions === 1 ? 'session' : 'sessions'}${v.last ? ` · last ${d(v.last)}` : ''}`, value: rupees(v.amount), extra: `#${i + 1}`, cells: [i + 1, name(pid), v.sessions, v.amount, v.last ? iso(v.last) : '', person.get(pid)?.city ?? ''] })),
  }
}

export function toCsv(data: Data) {
  const esc = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [data.columns, ...data.rows.map((r) => r.cells)].map((row) => row.map(esc).join(',')).join('\n')
}
export { iso as isoDay }

/** v10 (owner 2026-12-04: "I want a report of complimentary and discount"): every order he gave a discount on or made
 *  complimentary, at a session or between sessions, newest first. Live: finance.getAdjustments {from, to}. */
const productsWord = (a: Appt) => { const n = (a.products ?? []).reduce((t, x) => t + x.qty, 0); return n ? ` + ${n} ${n === 1 ? 'product' : 'products'}` : '' }
export interface AdjustRow { id: string; at: number; personId: string; what: string; gross: number; off: number; kind: 'discount' | 'complimentary'; pct?: number; note?: string }
/** Names of the lines given free on an appointment ('session' is the session itself). */
export function freeNames(a: Appt) {
  return (a.freeItems ?? []).map((k) => (k === 'session' ? typeLabel(a) : BY_KEY.get(k)?.name ?? k))
}
export function adjustReport(appts: Appt[], people: Person[], from: number, to: number) {
  const rows: AdjustRow[] = []
  for (const a of appts) {
    if (!a.discount && !a.complimentary && !a.freeItems?.length) continue
    const at = a.remedy?.givenAt ?? a.start
    if (at < from || at >= to) continue
    const gross = apptGross(a)
    const base = { at, personId: a.personId, note: a.adjustNote }
    if (a.complimentary) { rows.push({ ...base, id: a.id, what: typeLabel(a) + productsWord(a), gross, off: gross, kind: 'complimentary' }); continue }
    const free = a.freeValue ?? 0
    if (free > 0) rows.push({ ...base, id: a.id + '-free', what: freeNames(a).join(', '), gross: free, off: free, kind: 'complimentary' })
    const off = gross - free - netOf(gross, a)
    if (off > 0) rows.push({ ...base, id: a.id, what: typeLabel(a) + productsWord(a), gross: gross - free, off, kind: 'discount', pct: a.discountPct })
  }
  for (const p of people) for (const r of p.remedies ?? []) {
    if ((!r.discount && !r.complimentary) || r.givenAt < from || r.givenAt >= to) continue
    const gross = r.price ?? 600
    rows.push({ id: r.id, at: r.givenAt, personId: p.id, what: 'Remedy between sessions', gross, off: gross - netOf(gross, r), kind: r.complimentary ? 'complimentary' : 'discount', pct: r.discountPct, note: r.adjustNote })
  }
  rows.sort((x, y) => y.at - x.at)
  const sum = (k: AdjustRow['kind']) => rows.filter((x) => x.kind === k).reduce((t, x) => t + x.off, 0)
  return { rows, discount: { total: sum('discount'), count: rows.filter((x) => x.kind === 'discount').length }, complimentary: { total: sum('complimentary'), count: rows.filter((x) => x.kind === 'complimentary').length } }
}
