/**
 * Dashboard, v8 (owner 2026-12-03: "keep the live dashboard, then repeat consultations, appointments soon, reviews, top
 * products, top customers. This is all the data we keep. Tap any of them: date-wise, search, export"). Spec:
 * design/v7-consultant/SPEC.md §5.
 *   /dashboard           live activity + five cards
 *   /dashboard/:metric   the data behind a card: date range, search, CSV export
 */
import { useMemo, useState } from 'react'
import { m } from 'motion/react'
import { ArrowLeft, ArrowUpRight, CalendarClock, Download, Repeat, Search, ShoppingBag, Star, Trophy, X } from 'lucide-react'
import { useStore } from '../state/store'
import { AppHeader, Avatar, CountUp, go, useToast } from '../ui/kit'
import { ActivityCloud } from '../ui/activity'
import { dataFor, isoDay, presetRange, toCsv, FUTURE, TITLE, type Metric, type Range } from '../lib/dashdata'
import { DAY, startOfDay } from '../data/seed'
import { dayLabel } from '../lib/time'

const EASE = [0.22, 1, 0.36, 1] as const
const LOOK: Record<Metric, { cls: string; icon: typeof Repeat; window: string }> = {
  upcoming: { cls: 'tile-blue', icon: CalendarClock, window: 'next 7 days' },
  repeat: { cls: 'tile-lilac', icon: Repeat, window: 'last 30 days' },
  reviews: { cls: 'tile-butter', icon: Star, window: 'last 30 days' },
  products: { cls: 'tile-peach', icon: ShoppingBag, window: 'last 30 days' },
  customers: { cls: 'tile-mint', icon: Trophy, window: 'last 30 days' },
}
const rise = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease: EASE, delay: 0.04 + i * 0.06 } })

export default function Dashboard({ metric }: { metric?: string }) {
  if (metric && metric in TITLE) return <DataView key={metric} metric={metric as Metric} />
  return <Overview />
}

function Overview() {
  const { s, now } = useStore()
  const d = useMemo(() => {
    const get = (k: Metric) => dataFor(k, s.appts, s.people, presetRange(FUTURE[k] ? '7' : '30', now, FUTURE[k]), now)
    return { upcoming: get('upcoming'), repeat: get('repeat'), reviews: get('reviews'), products: get('products'), customers: get('customers') }
  }, [s.appts, s.people, now])
  // repeat consultations per week, last 8 weeks (the trend in the lilac card)
  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const to = startOfDay(now) + DAY - (7 - i) * 7 * DAY
    return dataFor('repeat', s.appts, s.people, { from: to - 7 * DAY, to }, now).rows.length
  }), [s.appts, s.people, now])
  const card = (k: Metric, i: number, body: JSX.Element, label: string) => {
    const L = LOOK[k]
    return (
      <m.button type="button" className={`d8-card d8-${k} ${L.cls}`} onClick={() => go(`/dashboard/${k}`)} aria-label={`${label}. Open with dates, search and export`} {...rise(i)} whileTap={{ scale: 0.985 }}>
        <span className="d8-top"><span className="d8-ic" aria-hidden><L.icon size={18} /></span><span className="d8-k">{TITLE[k]}<small>{L.window}</small></span><span className="d8-go" aria-hidden><ArrowUpRight size={18} /></span></span>
        {body}
      </m.button>
    )
  }
  const up = d.upcoming, rep = d.repeat, rev = d.reviews
  const avg = rev.stats[0].value
  const quote = rev.rows.find((r) => r.sub.startsWith('“'))
  const dayOf = new Map(s.appts.map((a) => [a.id, a.start]))
  return (
    <div className="screen dash d8">
      <AppHeader />
      <h1 className="page-title">Dashboard</h1>

      <ActivityCloud />

      <section className="d8-grid" aria-label="Your numbers">
        {card('upcoming', 0, <>
          <span className="d8-big"><b><CountUp to={up.rows.length} /></b><span>{up.rows.length === 1 ? 'appointment' : 'appointments'} coming up</span></span>
          <span className="d8-next">
            {up.rows.slice(0, 3).map((r) => <span key={r.id} className="d8-next-i"><Avatar name={r.title} size={34} /><span><b>{r.title.split(' ')[0]}</b><small>{dayLabel(dayOf.get(r.id) ?? now, now)}</small></span></span>)}
            {up.rows.length === 0 && <small>Nothing booked in the next 7 days.</small>}
          </span>
        </>, `${up.rows.length} appointments in the next 7 days`)}

        {card('repeat', 1, <>
          <span className="d8-big"><b><CountUp to={rep.rows.length} /></b><span>{rep.stats[1].value} of sessions</span></span>
          <span className="d8-spark" aria-hidden>{weeks.map((n, i) => <m.i key={i} className={i === weeks.length - 1 ? 'is-last' : ''} initial={{ height: 0 }} animate={{ height: `${Math.max(8, (n / Math.max(1, ...weeks)) * 100)}%` }} transition={{ duration: 0.6, ease: EASE, delay: 0.2 + i * 0.03 }} />)}</span>
        </>, `${rep.rows.length} repeat consultations in the last 30 days`)}

        {card('reviews', 2, <>
          <span className="d8-big"><b>{avg.replace(' ★', '')}</b><span className="d8-stars" aria-hidden>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={15} className={n <= Math.round(parseFloat(avg) || 0) ? 'on' : ''} />)}</span></span>
          <span className="d8-sub">{rev.rows.length} {rev.rows.length === 1 ? 'review' : 'reviews'}</span>
          {quote && <q className="d8-quote">{quote.sub.slice(1, -1)}</q>}
        </>, `Average rating ${avg}, ${rev.rows.length} reviews in the last 30 days`)}

        {card('products', 3, <span className="d8-list" aria-hidden>
          {d.products.rows.slice(0, 3).map((r) => <span className="d8-li" key={r.id}><span className="d8-pimg" aria-hidden><img src={r.img} alt="" loading="lazy" /></span><span className="d8-l-main"><b>{r.title}</b><small>{r.sub.split(' · ')[0]}</small></span><b className="d8-amt">{r.value}</b></span>)}
          {d.products.rows.length === 0 && <span className="d8-li"><small>No sales yet.</small></span>}
        </span>, `Top products: ${d.products.rows.slice(0, 3).map((r) => r.title).join(', ')}`)}

        {card('customers', 4, <span className="d8-list" aria-hidden>
          {d.customers.rows.slice(0, 3).map((r, i) => <span className="d8-li" key={r.id}><span className="d8-rank" aria-hidden>{i + 1}</span><Avatar name={r.title} size={36} /><span className="d8-l-main"><b>{r.title}</b><small>{r.sub.split(' · ')[0]}</small></span><b className="d8-amt">{r.value}</b></span>)}
          {d.customers.rows.length === 0 && <span className="d8-li"><small>No sessions yet.</small></span>}
        </span>, `Top customers: ${d.customers.rows.slice(0, 3).map((r) => r.title).join(', ')}`)}
      </section>
    </div>
  )
}

// ---------------------------------------------------------------- the data behind a card: dates, search, export
const PAST = [{ k: 'today', l: 'Today' }, { k: '7', l: '7 days' }, { k: '30', l: '30 days' }, { k: '90', l: '90 days' }, { k: '365', l: '1 year' }]
const AHEAD = [{ k: 'today', l: 'Today' }, { k: '7', l: 'Next 7 days' }, { k: '30', l: 'Next 30 days' }, { k: '90', l: 'Next 90 days' }]

function DataView({ metric }: { metric: Metric }) {
  const { s, now } = useStore()
  const toast = useToast()
  const future = FUTURE[metric]
  const [preset, setPreset] = useState<string>(future ? '7' : '30')
  const [custom, setCustom] = useState<Range>(() => presetRange(future ? '7' : '30', now, future))
  const [q, setQ] = useState('')
  const range = preset === 'custom' ? custom : presetRange(preset, now, future)
  const data = useMemo(() => dataFor(metric, s.appts, s.people, range, now), [metric, s.appts, s.people, range.from, range.to, now]) // eslint-disable-line react-hooks/exhaustive-deps
  const ql = q.trim().toLowerCase()
  const rows = ql ? data.rows.filter((r) => (r.title + ' ' + r.sub + ' ' + r.cells.join(' ')).toLowerCase().includes(ql)) : data.rows
  const L = LOOK[metric]
  const parse = (v: string) => { const [y, mo, dd] = v.split('-').map(Number); return new Date(y, mo - 1, dd).getTime() }
  const exportCsv = () => {
    const csv = toCsv({ ...data, rows })
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = `bewise-${metric}-${isoDay(range.from)}-to-${isoDay(range.to - DAY)}.csv`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    toast(`Exported ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} as CSV`)
  }
  const openRow = (r: (typeof rows)[number]) => { if (r.personId) go(metric === 'upcoming' || metric === 'repeat' || metric === 'reviews' ? `/appt/${r.id}` : `/people/${r.personId}`) }
  return (
    <div className="screen d8-data">
      <header className="topbar">
        <button className="icon-btn" onClick={() => (history.length > 1 ? history.back() : go('/dashboard'))} aria-label="Back"><ArrowLeft size={20} /></button>
      </header>
      <div className="d8-dhead">
        <span className={`d8-ic d8-ic-lg ${L.cls}`} aria-hidden><L.icon size={22} /></span>
        <h1 className="page-title">{TITLE[metric]}</h1>
      </div>

      <div className="d8-ranges" role="radiogroup" aria-label="Dates">
        {(future ? AHEAD : PAST).map((p) => <button key={p.k} type="button" role="radio" aria-checked={preset === p.k} className={'chip' + (preset === p.k ? ' is-on' : '')} onClick={() => setPreset(p.k)}>{p.l}</button>)}
        <button type="button" role="radio" aria-checked={preset === 'custom'} className={'chip' + (preset === 'custom' ? ' is-on' : '')} onClick={() => { setCustom(range); setPreset('custom') }}>Pick dates</button>
      </div>
      {preset === 'custom' && (
        <div className="d8-custom">
          <label><span>From</span><input type="date" value={isoDay(custom.from)} max={isoDay(custom.to - DAY)} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: parse(e.target.value) }))} /></label>
          <label><span>To</span><input type="date" value={isoDay(custom.to - DAY)} min={isoDay(custom.from)} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: parse(e.target.value) + DAY }))} /></label>
        </div>
      )}

      <section className={`d8-stats ${L.cls}`} aria-label="Summary">
        {data.stats.map((st) => <div key={st.label}><b>{st.value}</b><small>{st.label}</small></div>)}
      </section>

      <div className="d8-tools">
        <div className="search-wrap">
          <Search size={18} aria-hidden />
          <input className="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${TITLE[metric].toLowerCase()}`} />
          {q && <button type="button" className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear search"><X size={16} /></button>}
        </div>
        <button type="button" className="btn btn-primary d8-export" onClick={exportCsv} disabled={!rows.length} aria-label={`Export ${rows.length} rows as CSV`}><Download size={17} aria-hidden /><span>Export</span></button>
      </div>
      <p className="d8-count" aria-live="polite">{rows.length} {rows.length === 1 ? 'result' : 'results'}{ql ? ` for “${q.trim()}”` : ''}</p>

      <ul className="d8-rows">
        {rows.map((r, i) => (
          <m.li key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE, delay: Math.min(i, 10) * 0.03 }}>
            <button type="button" className="d8-row" disabled={!r.personId} onClick={() => openRow(r)}>
              {r.extra?.startsWith('#') && <span className="d8-rank" aria-hidden>{r.extra.slice(1)}</span>}
              {r.img ? <span className="d8-pimg" aria-hidden><img src={r.img} alt="" loading="lazy" /></span> : <Avatar name={r.title} size={42} />}
              <span className="d8-r-main">
                <b>{r.title}</b>
                {r.stars ? <span className="d8-stars" role="img" aria-label={`${r.stars} of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={13} className={n <= r.stars! ? 'on' : ''} aria-hidden />)}</span> : null}
                <small>{r.sub}</small>
              </span>
              <span className="d8-r-val"><b>{r.value}</b>{r.extra && !r.extra.startsWith('#') && <small>{r.extra}</small>}</span>
            </button>
          </m.li>
        ))}
      </ul>
      {rows.length === 0 && <p className="muted d8-empty">Nothing {ql ? 'matches your search' : 'in these dates'}. Try {ql ? 'other words' : 'a longer range'}.</p>}
    </div>
  )
}
