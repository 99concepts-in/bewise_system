/**
 * @screens CN-30…32 Accounts (replaces Finance).
 * Owner 2026-12-04: "one account section where I see all the reports: remedy, sales, product wise, consultations,
 *   how many consultations we have done, month wise, year wise, every day's sales; as detailed as you can, so I can
 *   analyse my business well. And send the invoices on WhatsApp and receive payment on WhatsApp automatically."
 *
 *   /accounts/:tab   overview · sales · products · consultations · remedies · invoices · discounts
 *   One period bar for every tab: Day · Month · Year · All, with ‹ › and drill-down (tap a year → its months → a day).
 *   Every report downloads as CSV.
 */
import { useMemo, useState, type ReactNode } from 'react'
import { m } from 'motion/react'
import { BadgePercent, Check, ChevronLeft, ChevronRight, Download, FileText, Gift, IndianRupee, MessageCircle, Printer, Send, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, Sheet, go, softSpring, useToast } from '../ui/kit'
import { FlowerArt } from '../ui/art'
import { adjustReport } from '../lib/dashdata'
import { startOfDay } from '../data/seed'
import { fmtShort, fmtTime } from '../lib/time'
import {
  bucketsOf, byClient, byProduct, consultationReport, csvOf, invoiceMessage, invoicesOf, ledgerOf, ordersOf, periodOf, previousOf,
  remedyReport, series, step, summary, type Bucket, type Grain, type Invoice, type PayMethod, type Period, type Sale,
} from '../lib/accounts'

const TABS = [
  { k: 'overview', label: 'Overview' },
  { k: 'sales', label: 'Sales' },
  { k: 'products', label: 'Products' },
  { k: 'consultations', label: 'Consultations' },
  { k: 'remedies', label: 'Remedies' },
  { k: 'invoices', label: 'Invoices' },
  { k: 'discounts', label: 'Discounts' },
] as const
type Tab = (typeof TABS)[number]['k']
const GRAINS: { k: Grain; label: string }[] = [{ k: 'day', label: 'Day' }, { k: 'month', label: 'Month' }, { k: 'year', label: 'Year' }, { k: 'all', label: 'All' }]
const SOURCE_LABEL = { consultations: 'Consultations', remedies: 'Remedies', shop: 'Shop products' } as const
const METHOD: Record<PayMethod, string> = { link: 'WhatsApp link', upi: 'UPI', cash: 'Cash', card: 'Card' }
const money = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
const pct = (n: number) => `${Math.round(n * 100)}%`

function download(name: string, csv: string, toast: (t: string) => void, rows: number) {
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  toast(`Downloaded ${rows} ${rows === 1 ? 'row' : 'rows'} as CSV`)
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
const KEEP: { grain: Grain; anchor?: number } = { grain: 'month' }

export default function Accounts({ tab: tab0 }: { tab?: string }) {
  const { s, dispatch, now } = useStore()
  const { person } = useIndex()
  const toast = useToast()
  const tab: Tab = (TABS.find((t) => t.k === tab0)?.k ?? 'overview')
  // the chosen period stays while he moves between reports (the screen can remount on a tab change)
  const [grain, setGrain0] = useState<Grain>(() => KEEP.grain)
  const [anchor, setAnchor0] = useState(() => KEEP.anchor ?? now)
  const setGrain = (g: Grain) => { KEEP.grain = g; setGrain0(g) }
  const setAnchor = (a: number) => { KEEP.anchor = a; setAnchor0(a) }
  const ledger = useMemo(() => ledgerOf(s.appts, s.people, now), [s.appts, s.people, now])
  const firstDay = ledger[0]?.day ?? startOfDay(now)
  const invoices = useMemo(() => invoicesOf(ordersOf(s.appts, s.people), s.invoices, now), [s.appts, s.people, s.invoices, now])
  const period = periodOf(grain, anchor, now, firstDay)
  const prev = previousOf(period, now, firstDay)
  const buckets = useMemo(() => bucketsOf(period), [period.grain, period.from, period.to]) // eslint-disable-line react-hooks/exhaustive-deps
  const drill = (b: Bucket) => { if (b.drill) { setGrain(b.drill); setAnchor(b.from) } }
  const name = (id?: string) => (id ? person.get(id)?.name ?? 'Client' : 'BeWise app shop')
  const file = (what: string) => `bewise-${what}-${period.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  const ctx: Ctx = { s, now, ledger, invoices, period, prev, buckets, drill, name, file, toast, dispatch, firstDay }

  return (
    <div className="screen acc">
      <AppHeader />
      <div className="title-row"><h1 className="page-title">Accounts</h1></div>
      <nav className="acc-tabs" aria-label="Reports">
        {TABS.map((t) => <button key={t.k} type="button" className={'acc-tab' + (tab === t.k ? ' is-on' : '')} aria-current={tab === t.k ? 'page' : undefined} onClick={() => go(t.k === 'overview' ? '/accounts' : `/accounts/${t.k}`)}>{t.label}</button>)}
      </nav>

      <div className="acc-period" role="group" aria-label="Period">
        <div className="mini-seg sm acc-grain" role="tablist" aria-label="Show by">
          {GRAINS.map((g) => <button key={g.k} role="tab" aria-selected={grain === g.k} className={grain === g.k ? 'on' : ''} onClick={() => { setGrain(g.k); if (g.k !== 'all') setAnchor(Math.min(anchor, now)) }}>{g.label}</button>)}
        </div>
        {grain !== 'all' && (
          <div className="acc-step">
            <button type="button" className="icon-btn sm" aria-label="Earlier" disabled={period.from <= startOfDay(firstDay)} onClick={() => setAnchor(step(grain, period.from, -1))}><ChevronLeft size={18} /></button>
            <b aria-live="polite">{period.label}</b>
            <button type="button" className="icon-btn sm" aria-label="Later" disabled={period.to > now} onClick={() => setAnchor(step(grain, period.from, 1))}><ChevronRight size={18} /></button>
          </div>
        )}
        {grain === 'all' && <b className="acc-step-all">All time, since {fmtShort(firstDay)} {new Date(firstDay).getFullYear()}</b>}
      </div>

      {tab === 'overview' && <Overview c={ctx} />}
      {tab === 'sales' && <Sales c={ctx} />}
      {tab === 'products' && <Products c={ctx} />}
      {tab === 'consultations' && <Consultations c={ctx} />}
      {tab === 'remedies' && <Remedies c={ctx} />}
      {tab === 'invoices' && <Invoices c={ctx} />}
      {tab === 'discounts' && <Discounts c={ctx} />}
      <p className="muted small fin-foot">Sessions, remedies and the products added with them come from your appointments. BeWise app shop sales are sample data until the shop is live. Prices and costs are placeholders until the product list is final. Profit = sales minus product and remedy cost.</p>
    </div>
  )
}

interface Ctx {
  s: ReturnType<typeof useStore>['s']; now: number; ledger: Sale[]; invoices: Invoice[]; period: Period; prev: Period | null; buckets: Bucket[]
  drill: (b: Bucket) => void; name: (id?: string) => string; file: (what: string) => string; toast: (t: string) => void
  dispatch: ReturnType<typeof useStore>['dispatch']; firstDay: number
}

// ---------------------------------------------------------------- shared bits
function Kpi({ label, value, prev, tone, sub, cash, vs = 'vs before' }: { label: string; value: number; prev?: number; tone: string; sub?: string; cash?: boolean; vs?: string }) {
  const d = prev ? (value - prev) / prev : null
  return (
    <div className={`acc-kpi ${tone}`}>
      <span>{label}</span>
      <b>{cash ? money(value) : Math.round(value).toLocaleString('en-IN')}</b>
      {d !== null && Number.isFinite(d) ? <small className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />} {d >= 0 ? '+' : '−'}{pct(Math.abs(d))} {vs}</small> : sub ? <small>{sub}</small> : null}
    </div>
  )
}

function Bars({ data, value, label, onPick, fmt = money }: { data: (Bucket & Record<string, unknown>)[]; value: (b: Bucket & Record<string, unknown>) => number; label: string; onPick?: (b: Bucket) => void; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.map(value))
  const [sel, setSel] = useState<number | null>(null)
  const show = sel ?? data.reduce((bi, b, i) => (value(b) > 0 ? i : bi), data.length - 1)
  const many = data.length > 16
  return (
    <div className="acc-chart">
      <div className={'acc-bars' + (many ? ' is-many' : '')} role="group" aria-label={label}>
        {data.map((b, i) => (
          <button key={b.from} type="button" className={'acc-bar' + (i === show ? ' is-sel' : '')} aria-label={`${b.label}: ${fmt(value(b))}${b.drill ? '. Open' : ''}`}
            onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => (onPick && b.drill && i === show ? onPick(b) : setSel(i))}>
            <m.span className="acc-bar-fill" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...softSpring, delay: Math.min(0.4, i * 0.015) }} style={{ height: `${Math.max(2, (value(b) / max) * 100)}%` }} />
            <small aria-hidden>{many && i % 5 !== 0 && i !== data.length - 1 ? '' : b.short}</small>
          </button>
        ))}
      </div>
      {data[show] && (
        <p className="acc-tip"><b>{data[show].label}</b> {fmt(value(data[show]))}
          {onPick && data[show].drill && <button type="button" className="link" onClick={() => onPick(data[show])}>Open {data[show].drill === 'day' ? 'the day' : data[show].drill === 'month' ? 'the month' : 'the year'}</button>}
        </p>
      )}
    </div>
  )
}

function Card({ title, sub, children, csv, label }: { title: string; sub?: string; children: ReactNode; csv?: () => void; label?: string }) {
  return (
    <section className="card acc-card" aria-label={label ?? title}>
      <div className="acc-card-h"><h2>{title}</h2>{csv && <button type="button" className="btn btn-quiet acc-csv" onClick={csv}><Download size={16} aria-hidden /> CSV</button>}</div>
      {sub && <p className="muted small">{sub}</p>}
      {children}
    </section>
  )
}

// ---------------------------------------------------------------- overview
function Overview({ c }: { c: Ctx }) {
  const sm = useMemo(() => summary(c.ledger, c.s.appts, c.invoices, c.period), [c.ledger, c.s.appts, c.invoices, c.period])
  const pv = useMemo(() => (c.prev ? summary(c.ledger, c.s.appts, c.invoices, c.prev) : null), [c.ledger, c.s.appts, c.invoices, c.prev])
  const sr = useMemo(() => series(c.ledger, c.buckets), [c.ledger, c.buckets])
  const prods = useMemo(() => byProduct(c.ledger, c.period).rows.sort((a, b) => b.sales - a.sales).slice(0, 5), [c.ledger, c.period])
  const clients = useMemo(() => byClient(c.ledger, c.period).slice(0, 5), [c.ledger, c.period])
  const srcMax = Math.max(1, sm.sales)
  const running = c.now >= c.period.from && c.now < c.period.to
  const pf = c.prev, dm = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
  const vs = !pf ? '' : c.period.grain === 'day' ? (running ? 'vs this time yesterday' : 'vs day before')
    : c.period.grain === 'month' ? (running ? `vs ${new Date(pf.from).getDate()}–${dm.format(pf.to - 1)}` : `vs ${new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(pf.from)}`)
    : running ? `vs ${new Date(pf.from).getFullYear()} to ${dm.format(pf.to - 1)}` : `vs ${new Date(pf.from).getFullYear()}`
  return (
    <>
      <div className="acc-kpis">
        <Kpi cash label="Sales" value={sm.sales} prev={pv?.sales} vs={vs} tone="tile-blue" />
        <Kpi cash label="Profit" value={sm.profit} prev={pv?.profit} vs={vs} tone="tile-mint" />
        <Kpi label="Bills" value={sm.bills} prev={pv?.bills} vs={vs} tone="tile-butter" />
        <Kpi label="Consultations" value={sm.consultations} prev={pv?.consultations} vs={vs} tone="tile-lilac" />
        <Kpi cash label="Average bill" value={sm.avgBill} prev={pv?.avgBill} vs={vs} tone="tile-pink" />
        <Kpi cash label="Due to collect" value={sm.due} tone="tile-peach" sub={sm.due ? 'Open Invoices to remind' : 'Nothing due'} />
      </div>
      {c.period.grain !== 'day' && (
        <Card title="Sales" sub={c.period.grain === 'all' ? 'By year. Tap a bar, then Open.' : c.period.grain === 'year' ? 'By month. Tap a bar, then Open.' : 'By day. Tap a bar, then Open.'}>
          <Bars data={sr} value={(b) => b.sales as number} label={`Sales, ${c.period.label}`} onPick={c.drill} />
        </Card>
      )}
      <Card title="Where the money comes from">
        <div className="acc-split" aria-hidden>{sm.bySource.map((x) => <i key={x.source} className={x.source} style={{ flexGrow: x.amount / srcMax }} />)}</div>
        <ul className="acc-legend">{sm.bySource.map((x) => <li key={x.source}><i className={x.source} /> {SOURCE_LABEL[x.source]} <b>{money(x.amount)}</b> <small>{sm.sales ? pct(x.amount / sm.sales) : '0%'}</small></li>)}</ul>
      </Card>
      <div className="acc-two">
        <Card title="Top products">
          {prods.length ? <ol className="acc-rank">{prods.map((p) => <li key={p.key}><span>{p.name}<small>{p.units} sold</small></span><b>{money(p.sales)}</b></li>)}</ol> : <p className="muted small">No sales in this period.</p>}
          <button type="button" className="link" onClick={() => go('/accounts/products')}>All products</button>
        </Card>
        <Card title="Top clients">
          {clients.length ? <ol className="acc-rank">{clients.map((x) => <li key={x.personId}><span>{c.name(x.personId)}<small>{x.bills} {x.bills === 1 ? 'bill' : 'bills'}</small></span><b>{money(x.sales)}</b></li>)}</ol> : <p className="muted small">No clients in this period.</p>}
        </Card>
      </div>
      {(sm.discounts > 0 || sm.complimentary > 0) && (
        <button type="button" className="acc-adj-line" onClick={() => go('/accounts/discounts')}>
          <BadgePercent size={18} aria-hidden /> <span>{money(sm.discounts)} in discounts, {money(sm.complimentary)} complimentary</span><ChevronRight size={18} aria-hidden />
        </button>
      )}
    </>
  )
}

// ---------------------------------------------------------------- sales
function Sales({ c }: { c: Ctx }) {
  const sr = useMemo(() => series(c.ledger, c.buckets), [c.ledger, c.buckets])
  const day = c.period.grain === 'day'
  const lines = useMemo(() => (day ? c.ledger.filter((x) => x.at >= c.period.from && x.at < c.period.to).reverse() : []), [day, c.ledger, c.period])
  const total = day ? lines.reduce((t, l) => t + l.net, 0) : sr.reduce((t, b) => t + b.sales, 0)
  const csv = () => day
    ? download(c.file('sales'), csvOf(['Time', 'Client', 'Item', 'Units', 'Before discount', 'Amount', 'Profit'], lines.map((l) => [fmtTime(l.at), c.name(l.personId), l.name, l.units, l.gross, l.net, l.net - l.cost])), c.toast, lines.length)
    : download(c.file('sales'), csvOf([c.period.grain === 'month' ? 'Day' : c.period.grain === 'year' ? 'Month' : 'Year', 'Bills', 'Units', 'Sales', 'Profit'], sr.map((b) => [b.label, b.bills, b.units, b.sales, b.profit])), c.toast, sr.length)
  return (
    <>
      <div className="acc-total"><span>Sales, {c.period.label}</span><b>{money(total)}</b></div>
      {!day && <Card title={c.period.grain === 'month' ? 'Every day' : c.period.grain === 'year' ? 'Month by month' : 'Year by year'} csv={csv} label="Sales table">
        <Bars data={sr} value={(b) => b.sales as number} label={`Sales, ${c.period.label}`} onPick={c.drill} />
        <div className="acc-table" role="table" aria-label={`Sales, ${c.period.label}`}>
          <div role="row" className="acc-tr acc-th"><span role="columnheader">{c.period.grain === 'month' ? 'Day' : c.period.grain === 'year' ? 'Month' : 'Year'}</span><span role="columnheader">Bills</span><span role="columnheader">Sales</span><span role="columnheader">Profit</span></div>
          {[...sr].reverse().filter((b) => b.from <= c.now).map((b) => (
            <button type="button" role="row" key={b.from} className="acc-tr" onClick={() => c.drill(b)}>
              <span role="cell">{c.period.grain === 'month' ? fmtShort(b.from) + ', ' + new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(b.from) : b.label}</span>
              <span role="cell">{b.bills}</span><span role="cell"><b>{money(b.sales)}</b></span><span role="cell">{money(b.profit)}</span>
            </button>
          ))}
        </div>
      </Card>}
      {day && <Card title="Every sale" sub={`${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`} csv={csv} label="Sales table">
        {lines.length === 0 ? <p className="muted small">No sales on this day.</p> : (
          <ul className="acc-lines">{lines.map((l) => (
            <li key={l.id}><small>{fmtTime(l.at)}</small><span><b>{l.name}{l.units > 1 ? ` × ${l.units}` : ''}</b><small>{c.name(l.personId)}{l.net < l.gross ? `, ${money(l.gross - l.net)} off` : ''}</small></span><b>{money(l.net)}</b></li>
          ))}</ul>
        )}
      </Card>}
    </>
  )
}

// ---------------------------------------------------------------- products
function Products({ c }: { c: Ctx }) {
  const [by, setBy] = useState<'sales' | 'units' | 'profit'>('sales')
  const r = useMemo(() => byProduct(c.ledger, c.period), [c.ledger, c.period])
  const rows = [...r.rows].sort((a, b) => b[by] - a[by])
  const max = Math.max(1, ...rows.map((x) => x[by]))
  const csv = () => download(c.file('products'), csvOf(['Product', 'Type', 'Units', 'Sales', 'Profit', 'Margin %', 'Share %', 'Discount given'], rows.map((x) => [x.name, SOURCE_LABEL[x.source], x.units, x.sales, x.profit, Math.round(x.margin * 100), Math.round(x.share * 100), x.discount])), c.toast, rows.length)
  return (
    <Card title="Product wise" sub={`${c.period.label}. Sessions, remedies and shop products.`} csv={csv}>
      <div className="mini-seg sm" role="tablist" aria-label="Sort by">
        {(['sales', 'units', 'profit'] as const).map((k) => <button key={k} role="tab" aria-selected={by === k} className={by === k ? 'on' : ''} onClick={() => setBy(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}
      </div>
      {rows.length === 0 ? <p className="muted small">No sales in this period.</p> : (
        <ul className="acc-prods">{rows.map((x, i) => (
          <li key={x.key}>
            <div className="ap-top"><b>{x.name}</b><span>{by === 'units' ? `${x.units} sold` : money(x[by])}</span></div>
            <div className="ap-bar"><m.i className={x.source} initial={{ scaleX: 0 }} animate={{ scaleX: x[by] / max }} transition={{ ...softSpring, delay: 0.03 * i }} /></div>
            <small>{x.units} sold · {money(x.sales)} sales · {money(x.profit)} profit ({pct(x.margin)}) · {pct(x.share)} of sales{x.discount ? ` · ${money(x.discount)} discount` : ''}</small>
          </li>
        ))}</ul>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------- consultations
function Consultations({ c }: { c: Ctx }) {
  const day = c.period.grain === 'day'
  const r = useMemo(() => consultationReport(c.s.appts, c.period, c.buckets), [c.s.appts, c.period, c.buckets])
  const list = useMemo(() => (day ? c.s.appts.filter((a) => a.start >= c.period.from && a.start < c.period.to && (a.status === 'completed' || a.status === 'no_show')) : []), [day, c.s.appts, c.period])
  const unit = c.period.grain === 'month' ? 'Day' : c.period.grain === 'year' ? 'Month' : 'Year'
  const rows = [...r.rows].reverse().filter((b) => b.from <= c.now && (c.period.grain !== 'month' || b.total || b.noShow))
  const csv = () => day
    ? download(c.file('consultations'), csvOf(['Time', 'Client', 'Type', 'Mode', 'Status', 'Rating'], list.map((a) => [fmtTime(a.start), c.name(a.personId), a.service === 'scanning' ? 'Scanning' : a.kind === 'first' ? 'First visit' : 'Follow-up', a.mode === 'online' ? 'Online' : 'In person', a.status === 'completed' ? 'Done' : "Didn't come", a.rating ?? ''])), c.toast, list.length)
    : download(c.file('consultations'), csvOf([unit, 'Done', 'First visits', 'Follow-ups', 'Scanning', "Didn't come"], rows.map((b) => [b.label, b.total, b.first, b.followup, b.scanning, b.noShow])), c.toast, rows.length)
  return (
    <>
      <div className="acc-kpis">
        <Kpi label="Consultations done" value={r.done} tone="tile-lilac" sub={`${r.clients} clients`} />
        <Kpi label="First visits" value={r.first} tone="tile-blue" sub="New clients" />
        <Kpi label="Follow-ups" value={r.followup} tone="tile-mint" />
        <Kpi label="Scanning" value={r.scanning} tone="tile-pink" />
        <Kpi label="Didn't come" value={r.noShow} tone="tile-peach" sub={`${pct(r.noShowRate)} of booked`} />
        <Kpi cash label="Consultation fees" value={r.fees} tone="tile-butter" sub={r.avgRating ? `Rated ${r.avgRating.toFixed(1)} of 5` : undefined} />
      </div>
      <Card title="Online and in person">
        <div className="acc-split" aria-hidden><i className="consultations" style={{ flexGrow: r.online }} /><i className="shop" style={{ flexGrow: r.inPerson }} /></div>
        <ul className="acc-legend"><li><i className="consultations" /> Online <b>{r.online}</b></li><li><i className="shop" /> In person <b>{r.inPerson}</b></li></ul>
      </Card>
      {!day ? (
        <Card title={`${unit} by ${unit.toLowerCase()}`} csv={csv} label="Consultations table">
          <Bars data={r.rows} value={(b) => b.total as number} label={`Consultations, ${c.period.label}`} onPick={c.drill} fmt={(n) => `${n} done`} />
          <div className="acc-table acc-t5" role="table" aria-label={`Consultations, ${c.period.label}`}>
            <div role="row" className="acc-tr acc-th"><span role="columnheader">{unit}</span><span role="columnheader">Done</span><span role="columnheader">First</span><span role="columnheader">Follow-up</span><span role="columnheader">Scan</span></div>
            {rows.map((b) => (
              <button type="button" role="row" key={b.from} className="acc-tr" onClick={() => c.drill(b)}>
                <span role="cell">{c.period.grain === 'month' ? fmtShort(b.from) : b.label}</span><span role="cell"><b>{b.total}</b></span><span role="cell">{b.first}</span><span role="cell">{b.followup}</span><span role="cell">{b.scanning}</span>
              </button>
            ))}
          </div>
        </Card>
      ) : (
        <Card title="Sessions" csv={csv} label="Consultations table">
          {list.length === 0 ? <p className="muted small">No sessions on this day.</p> : (
            <ul className="acc-lines">{list.map((a) => (
              <li key={a.id}><small>{fmtTime(a.start)}</small><span><b>{c.name(a.personId)}</b><small>{a.service === 'scanning' ? 'Scanning' : a.kind === 'first' ? 'First visit' : 'Follow-up'}, {a.mode === 'online' ? 'online' : 'in person'}</small></span><b>{a.status === 'completed' ? 'Done' : "Didn't come"}</b></li>
            ))}</ul>
          )}
        </Card>
      )}
    </>
  )
}

// ---------------------------------------------------------------- remedies
function Remedies({ c }: { c: Ctx }) {
  const r = useMemo(() => remedyReport(c.s.appts, c.s.people, c.period), [c.s.appts, c.s.people, c.period])
  const top = r.flowers.slice(0, 12)
  const max = Math.max(1, ...top.map(([, n]) => n))
  const csv = () => download(c.file('remedy-flowers'), csvOf(['Flower', 'Blends'], r.flowers.map(([f, n]) => [f, n])), c.toast, r.flowers.length)
  return (
    <>
      <div className="acc-kpis">
        <Kpi label="Remedies given" value={r.total} tone="tile-mint" sub={`${r.clients} clients`} />
        <Kpi label="At sessions" value={r.atSession} tone="tile-blue" />
        <Kpi label="Between sessions" value={r.between} tone="tile-lilac" />
        <Kpi cash label="Between-session sales" value={r.betweenSales} tone="tile-butter" />
        <Kpi label="Flowers per blend" value={Math.round(r.avgFlowers * 10) / 10} tone="tile-pink" sub="on average" />
        <Kpi label="Complimentary" value={r.complimentary} tone="tile-peach" />
      </div>
      <Card title="Flowers used most" sub={`${c.period.label}. How many blends had each flower.`} csv={csv}>
        {top.length === 0 ? <p className="muted small">No remedies in this period.</p> : (
          <ul className="acc-flowers">{top.map(([f, n], i) => (
            <li key={f}><FlowerArt name={f} size={30} decorative /><span className="af-name">{f}</span>
              <span className="af-track"><m.i initial={{ scaleX: 0 }} animate={{ scaleX: n / max }} transition={{ ...softSpring, delay: 0.03 * i }} /></span><b>{n}</b></li>
          ))}</ul>
        )}
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- invoices on WhatsApp
function Invoices({ c }: { c: Ctx }) {
  const { s, dispatch } = c
  const [filter, setFilter] = useState<'all' | 'due' | 'paid' | 'free'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const inP = c.invoices.filter((i) => i.at >= c.period.from && i.at < c.period.to)
  const list = filter === 'all' ? inP : inP.filter((i) => i.status === filter)
  const sum = (st: Invoice['status']) => inP.filter((i) => i.status === st).reduce((t, i) => t + i.total, 0)
  const inv = open ? c.invoices.find((i) => i.id === open) : undefined
  const csv = () => download(c.file('invoices'), csvOf(['Invoice', 'Date', 'Client', 'For', 'Subtotal', 'Discount', 'Total', 'Status', 'Paid by', 'Paid on', 'Reason'], list.map((i) => [i.no, fmtShort(i.at), c.name(i.personId), i.title, i.subtotal, i.discount, i.total, i.status === 'free' ? 'Complimentary' : i.status === 'paid' ? 'Paid' : 'Due', i.method ? METHOD[i.method] : '', i.paidAt ? fmtShort(i.paidAt) : '', i.note ?? ''])), c.toast, list.length)
  return (
    <>
      <div className="acc-kpis acc-kpis-3">
        <Kpi cash label="Paid amount" value={sum('paid')} tone="tile-mint" sub={plural(inP.filter((i) => i.status === 'paid').length, 'invoice')} />
        <Kpi cash label="Due amount" value={sum('due')} tone="tile-peach" sub={plural(inP.filter((i) => i.status === 'due').length, 'invoice')} />
        <Kpi label="Complimentary" value={inP.filter((i) => i.status === 'free').length} tone="tile-lilac" sub={inP.filter((i) => i.status === 'free').length === 1 ? 'free order' : 'free orders'} />
      </div>
      <Card title="Invoices" sub={c.period.label} csv={csv}>
        <div className="mini-seg sm" role="tablist" aria-label="Show">
          {(['all', 'due', 'paid', 'free'] as const).map((k) => <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{k === 'all' ? 'All' : k === 'due' ? 'Due' : k === 'paid' ? 'Paid' : 'Free'}</button>)}
        </div>
        {list.length === 0 ? <p className="muted small">No invoices here.</p> : (
          <ul className="acc-invs">{list.slice(0, 80).map((i) => (
            <li key={i.id}><button type="button" className="acc-inv" onClick={() => setOpen(i.id)}>
              <span className="ai-ic"><FileText size={18} aria-hidden /></span>
              <span className="ai-main"><b>{c.name(i.personId)}</b><small>{i.no} · {fmtShort(i.at)} · {i.title}</small></span>
              <span className="ai-end"><b>{money(i.total)}</b><em className={'ai-st st-' + i.status}>{i.status === 'paid' ? 'Paid' : i.status === 'free' ? 'Free' : i.sentAt ? 'Due, sent' : 'Due'}</em></span>
            </button></li>
          ))}</ul>
        )}
        {list.length > 80 && <p className="muted small">Showing the latest 80. Download the CSV for all {list.length}.</p>}
      </Card>
      <section className="card acc-card acc-auto" aria-label="Invoices on WhatsApp">
        <div className="acc-card-h"><h2><MessageCircle size={20} aria-hidden /> Invoices on WhatsApp</h2></div>
        <label className="toggle-row"><input type="checkbox" checked={s.acct.autoSend} onChange={(e) => dispatch({ type: 'setAcct', patch: { autoSend: e.target.checked } })} /><span>Send the invoice automatically <small>When you send an order for making, the client gets the invoice on WhatsApp with a pay link.</small></span></label>
        <label className="toggle-row"><input type="checkbox" checked={s.acct.autoPaid} onChange={(e) => dispatch({ type: 'setAcct', patch: { autoPaid: e.target.checked } })} /><span>Mark paid automatically <small>When the client pays through the link, the invoice turns Paid by itself.</small></span></label>
        <label className="acc-upi"><span>Your UPI ID for the pay link</span><input value={s.acct.upi} onChange={(e) => dispatch({ type: 'setAcct', patch: { upi: e.target.value.trim().slice(0, 60) } })} placeholder="name@bank" aria-label="Your UPI ID" autoComplete="off" /></label>
        <p className="acc-note">Automatic sending and payment need the BeWise WhatsApp Business number and the payment account (Razorpay) connected by the office. Until then, tap <b>Send on WhatsApp</b> on an invoice: WhatsApp opens with the invoice and the UPI pay link ready.</p>
      </section>
      <Sheet open={!!inv} onClose={() => setOpen(null)} label="Invoice">
        {inv && <InvoiceBody inv={inv} c={c} />}
      </Sheet>
    </>
  )
}

function InvoiceBody({ inv, c }: { inv: Invoice; c: Ctx }) {
  const p = c.s.people.find((x) => x.id === inv.personId)
  const [paying, setPaying] = useState(false)
  const msg = invoiceMessage(inv, p?.first ?? 'there', c.s.acct.upi || undefined)
  const phone = (p?.phone ?? '').replace(/\D/g, '')
  const wa = `https://wa.me/${phone}?text=${encodeURIComponent(inv.status === 'due' && inv.sentAt ? `A gentle reminder 🙏\n${msg}` : msg)}`
  return (
    <div className="inv">
      <div className="inv-head">
        <div><h3 className="sheet-title">Invoice {inv.no}</h3><p className="muted small">{fmtShort(inv.at)} {new Date(inv.at).getFullYear()}, {fmtTime(inv.at)}</p></div>
        <em className={'ai-st st-' + inv.status}>{inv.status === 'paid' ? 'Paid' : inv.status === 'free' ? 'Complimentary' : 'Due'}</em>
      </div>
      <div className="inv-paper">
        <div className="inv-from"><b>BeWise</b><small>Jitendra Khimlani, Vadodara</small></div>
        <div className="inv-to"><small>Billed to</small><b>{p?.name ?? 'Client'}</b><small>{p?.phone}</small></div>
        <ul className="inv-lines">{inv.lines.map((l, i) => <li key={i}><span>{l.name}{l.qty > 1 ? ` × ${l.qty}` : ''}{l.free && !inv.complimentary && <em className="inv-free">Complimentary</em>}</span><b>{money(l.qty * l.price)}</b></li>)}</ul>
        {(inv.discount > 0 || inv.freeValue > 0) && <p className="inv-sub"><span>Subtotal</span><span>{money(inv.subtotal)}</span></p>}
        {inv.freeValue > 0 && <p className="inv-sub is-off"><span>Complimentary{inv.note && !inv.discount ? ` (${inv.note})` : ''}</span><span>−{money(inv.freeValue)}</span></p>}
        {inv.discount > 0 && <p className="inv-sub is-off"><span>{inv.complimentary ? 'Complimentary' : `Discount${inv.discountPct ? ` ${inv.discountPct}%` : ''}`}{inv.note ? ` (${inv.note})` : ''}</span><span>−{money(inv.discount)}</span></p>}
        <p className="inv-total"><span>Total</span><b>{money(inv.total)}</b></p>
        {inv.status === 'paid' && <p className="inv-paid"><Check size={15} aria-hidden /> Paid {inv.method ? `by ${METHOD[inv.method]}` : ''}{inv.paidAt ? `, ${fmtShort(inv.paidAt)}` : ''}</p>}
        {inv.sentAt && <p className="muted small">Sent on WhatsApp {fmtShort(inv.sentAt)}, {fmtTime(inv.sentAt)}</p>}
      </div>
      {!paying ? (
        <div className="inv-acts">
          {phone && <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer" onClick={() => c.dispatch({ type: 'invoiceSent', id: inv.id, now: Date.now() })}><Send size={18} aria-hidden /> {inv.status === 'due' && inv.sentAt ? 'Remind on WhatsApp' : 'Send on WhatsApp'}</a>}
          {inv.status === 'due' && <button type="button" className="btn btn-quiet" onClick={() => setPaying(true)}><Wallet size={18} aria-hidden /> Mark as paid</button>}
          <button type="button" className="btn btn-quiet" onClick={() => window.print()}><Printer size={18} aria-hidden /> Print or save PDF</button>
        </div>
      ) : (
        <div className="inv-pay" role="group" aria-label="Paid by">
          <p><b>How did {p?.first ?? 'they'} pay?</b></p>
          <div className="inv-pay-opts">
            {(['upi', 'cash', 'card', 'link'] as PayMethod[]).map((k) => <button key={k} type="button" className="btn btn-quiet" onClick={() => { c.dispatch({ type: 'invoicePaid', id: inv.id, now: Date.now(), method: k }); c.toast(`${inv.no} marked paid by ${METHOD[k]}`); setPaying(false) }}><IndianRupee size={16} aria-hidden /> {METHOD[k]}</button>)}
          </div>
          <button type="button" className="link" onClick={() => setPaying(false)}>Cancel</button>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- discounts and complimentary
function Discounts({ c }: { c: Ctx }) {
  const adj = useMemo(() => adjustReport(c.s.appts, c.s.people, c.period.from, c.period.to), [c.s.appts, c.s.people, c.period])
  const csv = () => download(c.file('discounts'), csvOf(['Date', 'Client', 'For', 'Type', 'Before', 'Given', 'Reason'], adj.rows.map((r) => [fmtShort(r.at), c.name(r.personId), r.what, r.kind === 'complimentary' ? 'Complimentary' : 'Discount', r.gross, r.off, r.note ?? ''])), c.toast, adj.rows.length)
  return (
    <Card title="Discounts and complimentary" sub={`${c.period.label}. What you gave on the price review. The office sees the same list.`} csv={csv} label="Discounts and complimentary">
      <div className="fin-adj-tiles">
        <div className="fin-adj-tile tile-peach"><BadgePercent size={20} aria-hidden /><b>{money(adj.discount.total)}</b><span>{adj.discount.count} {adj.discount.count === 1 ? 'discount' : 'discounts'}</span></div>
        <div className="fin-adj-tile tile-lilac"><Gift size={20} aria-hidden /><b>{money(adj.complimentary.total)}</b><span>{adj.complimentary.count} complimentary</span></div>
      </div>
      {adj.rows.length === 0 ? <p className="muted small">No discounts or complimentary orders in {c.period.label}.</p> : (
        <ul className="fin-adj-list">{adj.rows.map((r) => (
          <li key={r.id}>
            <span className={'fin-adj-ic ' + (r.kind === 'complimentary' ? 'tile-lilac' : 'tile-peach')}>{r.kind === 'complimentary' ? <Gift size={16} aria-hidden /> : <BadgePercent size={16} aria-hidden />}</span>
            <span className="fin-adj-main"><b>{c.name(r.personId)}</b><small>{fmtShort(r.at)}, {r.what}{r.note ? `. ${r.note}` : ''}</small></span>
            <span className="fin-adj-v"><b>−{money(r.off)}</b><small>{r.kind === 'complimentary' ? 'Complimentary' : `${r.pct ? `${r.pct}% ` : ''}of ${money(r.gross)}`}</small></span>
          </li>
        ))}</ul>
      )}
    </Card>
  )
}

