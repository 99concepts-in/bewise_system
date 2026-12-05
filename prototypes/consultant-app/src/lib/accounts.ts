/**
 * @module   prototype/consultant-app
 * @owner    CONSULTANT
 * Accounts (owner 2026-12-04): "one account section with all the reports: remedy, sales, product wise, consultations,
 *   how many consultations we have done, month wise, year wise, every day's sales, as detailed as you can, so I can
 *   analyse my business; and send the invoices on WhatsApp and receive payment on WhatsApp automatically."
 *
 * One sales ledger feeds every report:
 *   - sessions done (fee he confirmed) and the products added with them (price he set), less any discount
 *   - remedies given between sessions (bottle price), less any discount
 *   - demo shop and reorder sales from the BeWise app (salesLedger), ramping up over the history
 * Live: finance.getLedger {from, to} with the same row shape; invoices from finance.listInvoices.
 */
import { DAY, startOfDay } from '../data/seed'
import { PRODUCTS, netOf, salesLedger, splitNet, type Source } from '../data/finance'
import { feeOf, typeLabel } from './labels'
import type { Appt, Person } from '../data/types'

const BY_KEY = new Map(PRODUCTS.map((p) => [p.key, p]))
const REMEDY_BETWEEN = 600

export interface Sale {
  id: string
  at: number
  day: number
  key: string
  name: string
  source: Source
  personId?: string
  orderId?: string
  units: number
  gross: number // before any discount
  net: number // what the client pays
  cost: number
}

/** A bill: one session (with its remedy and products) or one remedy between sessions. */
export interface Order {
  id: string
  no: string
  at: number
  personId: string
  title: string
  lines: { name: string; qty: number; price: number; free?: boolean }[]
  subtotal: number
  /** ₹ discount (the whole subtotal when complimentary) */
  discount: number
  discountPct?: number
  /** ₹ of the lines given free (some items complimentary) */
  freeValue: number
  complimentary: boolean
  note?: string
  total: number
}

export type InvStatus = 'paid' | 'due' | 'free'
export type PayMethod = 'link' | 'upi' | 'cash' | 'card'
export interface InvState { sentAt?: number; paidAt?: number; method?: PayMethod }
export interface Invoice extends Order { status: InvStatus; sentAt?: number; paidAt?: number; method?: PayMethod }

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0) / 4294967296 }
function rng(seed: number) { let a = seed >>> 0; return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const sessionKey = (a: Appt) => (a.service === 'scanning' ? 'scanning' : a.kind === 'first' ? 'bach_first' : 'bach_followup')

/** Every bill, oldest first, numbered BW-YYMM-0001 per month. */
export function ordersOf(appts: Appt[], people: Person[]): Order[] {
  const list: Omit<Order, 'no'>[] = []
  for (const a of appts) {
    if (a.status !== 'completed') continue
    const free = new Set(a.freeItems ?? [])
    const lines = [{ name: typeLabel(a) + (a.remedy ? ' with remedy' : ''), qty: 1, price: a.fee ?? feeOf(a.service, a.kind), free: free.has('session') || undefined }]
    for (const pr of a.products ?? []) lines.push({ name: BY_KEY.get(pr.key)?.name ?? pr.key, qty: pr.qty, price: pr.price ?? BY_KEY.get(pr.key)?.price ?? 0, free: free.has(pr.key) || undefined })
    const subtotal = lines.reduce((t, l) => t + l.qty * l.price, 0)
    const total = netOf(subtotal, a)
    const freeValue = a.complimentary ? 0 : lines.filter((l) => l.free).reduce((t, l) => t + l.qty * l.price, 0)
    list.push({ id: a.id, at: a.remedy?.givenAt ?? a.endedAt ?? a.start, personId: a.personId, title: typeLabel(a), lines, subtotal, discount: a.complimentary ? subtotal : subtotal - freeValue - total, discountPct: a.discountPct, freeValue, complimentary: !!a.complimentary, note: a.adjustNote, total })
  }
  for (const p of people) for (const r of p.remedies ?? []) {
    const price = r.price ?? REMEDY_BETWEEN
    const total = netOf(price, r)
    list.push({ id: r.id, at: r.givenAt, personId: p.id, title: 'Remedy between sessions', lines: [{ name: `Remedy bottle (${r.flowers.length} flowers)`, qty: 1, price }], subtotal: price, discount: price - total, discountPct: r.discountPct, freeValue: 0, complimentary: !!r.complimentary, note: r.adjustNote, total })
  }
  list.sort((x, y) => x.at - y.at)
  const seq = new Map<string, number>()
  return list.map((o) => {
    const d = new Date(o.at)
    const ym = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`
    const n = (seq.get(ym) ?? 0) + 1; seq.set(ym, n)
    return { ...o, no: `BW-${ym}-${String(n).padStart(3, '0')}` }
  })
}

/** Invoice status: what he set (sent, paid) wins; demo history is mostly paid through the WhatsApp link. */
export function invoicesOf(orders: Order[], stored: Record<string, InvState>, now: number): Invoice[] {
  const today = startOfDay(now)
  return orders.map((o) => {
    const st = stored[o.id] ?? {}
    if (o.complimentary || o.total === 0) return { ...o, status: 'free' as const, sentAt: st.sentAt }
    if (st.paidAt) return { ...o, status: 'paid' as const, ...st }
    const h = hash(o.id)
    const old = o.at < today - 3 * DAY
    if (old || (o.at < today && h >= 0.45)) {
      const method: PayMethod = h < 0.68 ? 'link' : h < 0.88 ? 'cash' : h < 0.95 ? 'upi' : 'card'
      return { ...o, status: 'paid' as const, sentAt: st.sentAt ?? o.at + 5 * 60e3, paidAt: o.at + (method === 'link' ? Math.round(h * 20) * 3600e3 : 0), method }
    }
    return { ...o, status: 'due' as const, sentAt: st.sentAt ?? (o.at < today ? o.at + 5 * 60e3 : undefined) }
  }).reverse()
}

/** The sales ledger behind every report. */
export function ledgerOf(appts: Appt[], people: Person[], now: number): Sale[] {
  const out: Sale[] = []
  const push = (s: Omit<Sale, 'day' | 'cost' | 'source' | 'name'> & { name?: string }) => {
    const p = BY_KEY.get(s.key)
    out.push({ ...s, day: startOfDay(s.at), name: s.name ?? p?.name ?? s.key, source: p?.source ?? 'shop', cost: (p?.cost ?? 0) * s.units })
  }
  // sessions and what was sold with them; a discount lowers every line of the order in proportion
  for (const a of appts) {
    if (a.status !== 'completed') continue
    const lines: Omit<Sale, 'day' | 'cost' | 'source' | 'name' | 'net'>[] = [{ id: `s-${a.id}`, at: a.start, key: sessionKey(a), personId: a.personId, orderId: a.id, units: 1, gross: a.fee ?? feeOf(a.service, a.kind) }]
    for (const [i, pr] of (a.products ?? []).entries()) lines.push({ id: `p-${a.id}-${i}`, at: pr.at, key: pr.key, personId: a.personId, orderId: a.id, units: pr.qty, gross: pr.qty * (pr.price ?? BY_KEY.get(pr.key)?.price ?? 0) })
    const nets = splitNet(lines.map((l) => ({ key: l.id.startsWith('s-') ? 'session' : l.key, gross: l.gross })), a)
    lines.forEach((l, i) => push({ ...l, net: nets[i] }))
  }
  for (const p of people) for (const r of p.remedies ?? []) {
    const price = r.price ?? REMEDY_BETWEEN
    push({ id: `r-${r.id}`, at: r.givenAt, key: 'reorder', name: 'Remedy between sessions', personId: p.id, orderId: r.id, units: 1, gross: price, net: netOf(price, r) })
  }
  // demo: BeWise app shop and reorder sales, growing over the history (the app is newer than the practice)
  const first = Math.min(startOfDay(now) - 60 * DAY, ...appts.map((a) => a.start))
  const days = Math.max(62, Math.ceil((startOfDay(now) - startOfDay(first)) / DAY) + 1)
  const today = startOfDay(now)
  const recent = (day: number) => people.filter((p) => p.joinedAt <= day)
  const r = rng(4711)
  for (const row of salesLedger(appts, now, days)) {
    if (['bach_first', 'bach_followup', 'scanning'].includes(row.key)) continue
    const ramp = 0.35 + 0.65 * Math.min(1, 1 - (today - row.day) / (days * DAY))
    for (let u = 0; u < row.units; u++) {
      if (r() > ramp) continue
      const pool = recent(row.day)
      const pr = BY_KEY.get(row.key)!
      push({ id: `d-${row.day}-${row.key}-${u}`, at: row.day + (10 + Math.floor(r() * 9)) * 3600e3, key: row.key, personId: pool.length ? pool[Math.floor(r() * pool.length)].id : undefined, units: 1, gross: pr.price, net: pr.price })
    }
  }
  return out.sort((x, y) => x.at - y.at)
}

// ---------------------------------------------------------------- periods
export type Grain = 'day' | 'month' | 'year' | 'all'
export interface Period { grain: Grain; from: number; to: number; label: string }
const mFmt = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const dFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const mShort = new Intl.DateTimeFormat('en-IN', { month: 'short' })

export function periodOf(grain: Grain, anchor: number, now: number, firstDay: number): Period {
  const d = new Date(anchor); d.setHours(0, 0, 0, 0)
  if (grain === 'day') return { grain, from: d.getTime(), to: d.getTime() + DAY, label: startOfDay(now) === d.getTime() ? 'Today' : dFmt.format(d) }
  if (grain === 'month') { d.setDate(1); const e = new Date(d); e.setMonth(e.getMonth() + 1); return { grain, from: d.getTime(), to: e.getTime(), label: mFmt.format(d) } }
  if (grain === 'year') { d.setMonth(0, 1); const e = new Date(d); e.setFullYear(e.getFullYear() + 1); return { grain, from: d.getTime(), to: e.getTime(), label: String(d.getFullYear()) } }
  return { grain, from: startOfDay(firstDay), to: startOfDay(now) + DAY, label: 'All time' }
}
/** The same length of time just before (for "vs last month"). */
export function previousOf(p: Period, now: number, firstDay: number): Period | null {
  if (p.grain === 'all') return null
  const back = new Date(p.from)
  if (p.grain === 'day') back.setDate(back.getDate() - 1)
  else if (p.grain === 'month') back.setMonth(back.getMonth() - 1)
  else back.setFullYear(back.getFullYear() - 1)
  const prev = periodOf(p.grain, back.getTime(), now, firstDay)
  // a period still running is compared with the same stretch of the one before (1-4 Dec vs 1-4 Nov), not all of it
  if (now >= p.from && now < p.to && p.grain === 'day') return { ...prev, to: prev.from + (now - p.from) }
  if (now >= p.from && now < p.to) return { ...prev, to: Math.min(prev.to, startOfDay(prev.from + (startOfDay(now) - p.from)) + DAY) }
  return prev
}
export function step(grain: Grain, anchor: number, dir: 1 | -1) {
  const d = new Date(anchor)
  if (grain === 'day') d.setDate(d.getDate() + dir)
  else if (grain === 'month') d.setMonth(d.getMonth() + dir, 1)
  else if (grain === 'year') d.setFullYear(d.getFullYear() + dir, 0, 1)
  return d.getTime()
}

/** Buckets inside a period: a day by hour, a month by day, a year by month, all time by year. */
export interface Bucket { from: number; to: number; label: string; short: string; drill?: Grain }
export function bucketsOf(p: Period): Bucket[] {
  const out: Bucket[] = []
  if (p.grain === 'day') {
    for (let h = 8; h < 21; h++) out.push({ from: p.from + h * 3600e3, to: p.from + (h + 1) * 3600e3, label: `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`, short: String(h % 12 || 12) })
    return out
  }
  if (p.grain === 'month') {
    for (let t = p.from; t < p.to; t += DAY) { const d = new Date(t); out.push({ from: startOfDay(t), to: startOfDay(t) + DAY, label: dFmt.format(d), short: String(d.getDate()), drill: 'day' }) }
    return out
  }
  if (p.grain === 'year') {
    const d = new Date(p.from)
    for (let m = 0; m < 12; m++) { const s = new Date(d.getFullYear(), m, 1).getTime(), e = new Date(d.getFullYear(), m + 1, 1).getTime(); out.push({ from: s, to: e, label: mFmt.format(s), short: mShort.format(s), drill: 'month' }) }
    return out
  }
  for (let y = new Date(p.from).getFullYear(); y <= new Date(p.to - 1).getFullYear(); y++) out.push({ from: new Date(y, 0, 1).getTime(), to: new Date(y + 1, 0, 1).getTime(), label: String(y), short: String(y), drill: 'year' })
  return out
}

// ---------------------------------------------------------------- reports
const inP = (t: number, p: { from: number; to: number }) => t >= p.from && t < p.to

export function summary(ledger: Sale[], appts: Appt[], invoices: Invoice[], p: { from: number; to: number }) {
  const rows = ledger.filter((s) => inP(s.at, p))
  const sales = rows.reduce((t, s) => t + s.net, 0)
  const cost = rows.reduce((t, s) => t + s.cost, 0)
  const orders = invoices.filter((i) => inP(i.at, p))
  const shopOrders = new Set(rows.filter((s) => !s.orderId).map((s) => s.id)).size
  const bills = orders.length + shopOrders
  const done = appts.filter((a) => a.status === 'completed' && inP(a.start, p))
  const clients = new Set(rows.map((s) => s.personId).filter(Boolean)).size
  const bySource = (['consultations', 'remedies', 'shop'] as Source[]).map((src) => ({ source: src, amount: rows.filter((s) => s.source === src).reduce((t, s) => t + s.net, 0) }))
  return {
    sales, profit: sales - cost, cost, bills, clients, consultations: done.length,
    avgBill: bills ? sales / bills : 0,
    discounts: orders.reduce((t, o) => t + (o.complimentary ? 0 : o.discount), 0),
    complimentary: orders.reduce((t, o) => t + (o.complimentary ? o.subtotal : o.freeValue), 0),
    due: orders.filter((o) => o.status === 'due').reduce((t, o) => t + o.total, 0),
    bySource,
  }
}

export function series(ledger: Sale[], buckets: Bucket[]) {
  let i = 0
  const rows = ledger.filter((s) => s.at >= (buckets[0]?.from ?? 0) && s.at < (buckets.at(-1)?.to ?? 0))
  return buckets.map((b) => {
    const mine = rows.filter((s) => s.at >= b.from && s.at < b.to)
    i++
    const sales = mine.reduce((t, s) => t + s.net, 0)
    return { ...b, i, sales, profit: sales - mine.reduce((t, s) => t + s.cost, 0), bills: new Set(mine.map((s) => s.orderId ?? s.id)).size, units: mine.reduce((t, s) => t + s.units, 0) }
  })
}

export function byProduct(ledger: Sale[], p: { from: number; to: number }) {
  const rows = ledger.filter((s) => inP(s.at, p))
  const total = rows.reduce((t, s) => t + s.net, 0)
  const m = new Map<string, { key: string; name: string; source: Source; units: number; sales: number; profit: number; discount: number }>()
  for (const s of rows) {
    const k = s.key === 'reorder' ? 'reorder' : s.key
    const g = m.get(k) ?? { key: k, name: BY_KEY.get(k)?.name ?? s.name, source: s.source, units: 0, sales: 0, profit: 0, discount: 0 }
    g.units += s.units; g.sales += s.net; g.profit += s.net - s.cost; g.discount += s.gross - s.net
    m.set(k, g)
  }
  return { total, rows: [...m.values()].map((g) => ({ ...g, share: total ? g.sales / total : 0, margin: g.sales ? g.profit / g.sales : 0 })) }
}

export function consultationReport(appts: Appt[], p: { from: number; to: number }, buckets: Bucket[]) {
  const all = appts.filter((a) => inP(a.start, p) && (a.status === 'completed' || a.status === 'no_show'))
  const done = all.filter((a) => a.status === 'completed')
  const rated = done.filter((a) => a.rating)
  const count = (f: (a: Appt) => boolean) => done.filter(f).length
  return {
    done: done.length,
    first: count((a) => a.service === 'bach' && a.kind === 'first'),
    followup: count((a) => a.service === 'bach' && a.kind === 'followup'),
    scanning: count((a) => a.service === 'scanning'),
    online: count((a) => a.mode === 'online'),
    inPerson: count((a) => a.mode === 'in_person'),
    noShow: all.length - done.length,
    noShowRate: all.length ? (all.length - done.length) / all.length : 0,
    clients: new Set(done.map((a) => a.personId)).size,
    newClients: count((a) => a.kind === 'first'),
    fees: done.reduce((t, a) => t + netOf(a.fee ?? feeOf(a.service, a.kind), a), 0),
    avgRating: rated.length ? rated.reduce((t, a) => t + (a.rating ?? 0), 0) / rated.length : 0,
    rows: buckets.map((b) => {
      const d = done.filter((a) => a.start >= b.from && a.start < b.to)
      return { ...b, total: d.length, first: d.filter((a) => a.service === 'bach' && a.kind === 'first').length, followup: d.filter((a) => a.service === 'bach' && a.kind === 'followup').length, scanning: d.filter((a) => a.service === 'scanning').length, noShow: all.filter((a) => a.status === 'no_show' && a.start >= b.from && a.start < b.to).length }
    }),
  }
}

export function remedyReport(appts: Appt[], people: Person[], p: { from: number; to: number }) {
  const atSession = appts.filter((a) => a.remedy && inP(a.remedy.givenAt, p))
  const between = people.flatMap((x) => (x.remedies ?? []).filter((r) => inP(r.givenAt, p)).map((r) => ({ ...r, personId: x.id })))
  const blends = [...atSession.map((a) => a.remedy!.flowers), ...between.map((r) => r.flowers)]
  const count = new Map<string, number>()
  for (const b of blends) for (const f of b) count.set(f, (count.get(f) ?? 0) + 1)
  const flowers = [...count.entries()].sort((a, b) => b[1] - a[1])
  return {
    total: blends.length, atSession: atSession.length, between: between.length,
    clients: new Set([...atSession.map((a) => a.personId), ...between.map((r) => r.personId)]).size,
    avgFlowers: blends.length ? blends.reduce((t, b) => t + b.length, 0) / blends.length : 0,
    complimentary: atSession.filter((a) => a.complimentary).length + between.filter((r) => r.complimentary).length,
    betweenSales: between.reduce((t, r) => t + netOf(r.price ?? REMEDY_BETWEEN, r), 0),
    flowers,
  }
}

/** Clients who bring the most, in the period. */
export function byClient(ledger: Sale[], p: { from: number; to: number }) {
  const m = new Map<string, { personId: string; sales: number; bills: Set<string> }>()
  for (const s of ledger) {
    if (!inP(s.at, p) || !s.personId) continue
    const g = m.get(s.personId) ?? { personId: s.personId, sales: 0, bills: new Set<string>() }
    g.sales += s.net; g.bills.add(s.orderId ?? s.id); m.set(s.personId, g)
  }
  return [...m.values()].map((g) => ({ personId: g.personId, sales: g.sales, bills: g.bills.size })).sort((a, b) => b.sales - a.sales)
}

/** The WhatsApp message for an invoice (owner 2026-12-04). A UPI link is added when his UPI ID is set. */
export function invoiceMessage(inv: Invoice, first: string, upi: string | undefined) {
  const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
  const lines = inv.lines.map((l) => `• ${l.name}${l.qty > 1 ? ` × ${l.qty}` : ''}: ${l.free && !inv.complimentary ? `${inr(l.qty * l.price)} complimentary 🙏` : inr(l.qty * l.price)}`)
  const adj = inv.complimentary ? ['Complimentary 🙏'] : inv.discount ? [`Discount${inv.discountPct ? ` (${inv.discountPct}%)` : ''}: −${inr(inv.discount)}`] : []
  const pay = inv.status === 'paid' ? 'Paid, thank you 🙏'
    : inv.status === 'free' ? ''
    : upi ? `Pay ${inr(inv.total)} by UPI: upi://pay?pa=${encodeURIComponent(upi)}&pn=BeWise&am=${inv.total}&cu=INR&tn=${inv.no}` : `Amount to pay: ${inr(inv.total)}`
  return [`Namaste ${first} 🙏`, `Your BeWise invoice ${inv.no}`, ...lines, ...adj, `Total: ${inr(inv.total)}`, pay].filter(Boolean).join('\n')
}

export function csvOf(columns: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [columns, ...rows].map((r) => r.map(esc).join(',')).join('\n')
}
