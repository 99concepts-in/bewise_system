/**
 * Dashboard, v7 (owner 2026-12-03: "rethink the whole dashboard, vibrant, pleasant"). Spec: design/v7-consultant/SPEC.md
 *   1. Four colour tiles: revenue this month, sessions this week, clients on a remedy, rating (each with a small trend)
 *   2. What clients are doing right now (the live cloud)
 *   3. Remedy routine (bars + one WhatsApp CTA) and remedies about to end
 *   4. Trends: sessions per week, what people bring; your impact
 */
import { useMemo } from 'react'
import { m } from 'motion/react'
import { Check, Droplet, MessageCircle, Award, CalendarCheck, IndianRupee, Star, TrendingDown, TrendingUp } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, CountUp, go, softSpring, useToast } from '../ui/kit'
import { ActivityCloud } from '../ui/activity'
import { HBars, WeekBars } from '../ui/charts'
import { EndingSoon } from '../ui/ending'
import { FeltCard, ImpactStats } from './Impact'
import { KnowledgeEntry } from '../ui/knowledge'
import { DAY } from '../data/seed'
import { financeBoard } from '../data/finance'
import { growth, personView, remedyBoard, WEEK_GOAL } from '../lib/derive'
import { inr } from '../lib/time'

const EASE = [0.22, 1, 0.36, 1] as const

export default function Dashboard() {
  const { s, now } = useStore()
  const { byPerson } = useIndex()
  const views = useMemo(() => s.people.map((p) => personView(p, byPerson.get(p.id), now)), [s.people, byPerson, now])
  const b = useMemo(() => remedyBoard(views, now), [views, now])
  const g = useMemo(() => growth(s.appts, s.people, now), [s.appts, s.people, now])
  const fb = useMemo(() => financeBoard(s.appts, now), [s.appts, now])
  const delta = fb.lastMonth.revenue ? (fb.month.revenue - fb.lastMonth.revenue) / fb.lastMonth.revenue : 0
  const tiles = [
    { key: 'rev', cls: 'tile-mint', icon: IndianRupee, label: 'Revenue this month', value: <CountUp to={fb.month.revenue} format={(n) => inr(Math.round(n))} />, sub: <>{delta >= 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}{Math.abs(Math.round(delta * 100))}% vs last month</>, spark: fb.daily.map((d) => d.revenue), to: '/finance', aria: `Revenue this month ${inr(fb.month.revenue)}` },
    { key: 'ses', cls: 'tile-blue', icon: CalendarCheck, label: 'Sessions this week', value: <><CountUp to={g.thisWeek} /><small>/{WEEK_GOAL}</small></>, sub: <>{g.bookedRest} more booked</>, spark: g.weeks.map((w) => w.count), to: '/sessions', aria: `${g.thisWeek} of ${WEEK_GOAL} sessions this week` },
    { key: 'rem', cls: 'tile-lilac', icon: Droplet, label: 'On a remedy', value: <CountUp to={b.on.length} />, sub: <>{b.regular.length} taking it regularly</>, spark: [b.regular.length, b.missing.length, b.silent.length, b.ending7.length, b.ending14.length], to: '/people?remedy', aria: `${b.on.length} clients on a remedy` },
    { key: 'rat', cls: 'tile-butter', icon: Star, label: 'Rating this month', value: <>{g.avg ? g.avg.toFixed(1) : '–'}<small>/5</small></>, sub: <>{g.month} sessions this month</>, spark: g.weeks.map((w) => w.count), to: '/marketing', aria: `Average rating ${g.avg.toFixed(1)} of 5` },
  ]

  return (
    <div className="screen dash d7">
      <AppHeader />
      <h1 className="page-title">Dashboard</h1>
      <p className="d7-sub">How your practice is doing, at a glance.</p>

      <section className="d7-tiles" aria-label="Key numbers">
        {tiles.map((t, i) => (
          <m.button key={t.key} type="button" className={`d7-tile ${t.cls}`} onClick={() => go(t.to)} aria-label={`${t.aria}. Open`}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.04 + i * 0.07 }} whileTap={{ scale: 0.97 }}>
            <span className="d7-tile-top"><span className="d7-tile-ic" aria-hidden><t.icon size={17} /></span><span className="d7-tile-k">{t.label}</span></span>
            <b className="d7-tile-n">{t.value}</b>
            <span className="d7-tile-s">{t.sub}</span>
            <Spark values={t.spark} />
          </m.button>
        ))}
      </section>

      <ActivityCloud />

      <div className="d7-cols">
        <RemedyBars b={b} />
        <EndingSoon week={b.ending7} next={b.ending14} />
      </div>

      <div className="d7-cols">
        <section className="card chart-card">
          <h2>Sessions per week</h2>
          <p className="muted small">Completed sessions, last 8 weeks. This week is still in progress.</p>
          <WeekBars weeks={g.weeks} />
        </section>
        <section className="card chart-card">
          <h2>What people bring to you</h2>
          <p className="muted small">Troubling emotions you noted in the last 30 days.</p>
          <HBars rows={g.top} />
        </section>
      </div>

      <section className="block" aria-label="Your impact">
        <div className="block-head"><h2><span className="sec-ic c-gold" aria-hidden><Award size={16} /></span>Your impact</h2></div>
        <ImpactStats />
      </section>
      <FeltCard />
      <KnowledgeEntry />
    </div>
  )
}

/** A tiny bar trend inside a tile (decorative; the number above is the data). */
function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values)
  return (
    <span className="d7-spark" aria-hidden>
      {values.map((v, i) => <m.i key={i} className={i === values.length - 1 ? 'is-last' : ''} initial={{ height: 0 }} animate={{ height: `${Math.max(8, (v / max) * 100)}%` }} transition={{ duration: 0.6, ease: EASE, delay: 0.25 + i * 0.03 }} />)}
    </span>
  )
}

/** owner 2026-12-02: "show a bar graph, simplify, give a CTA". One bar per group (tap to see who), one clear next step. */
function RemedyBars({ b }: { b: ReturnType<typeof remedyBoard> }) {
  const { s, dispatch } = useStore()
  const toast = useToast()
  const week = Date.now() - 7 * DAY
  const rows = [
    { key: 'regular', label: 'Taking it regularly', n: b.regular.length, cls: 'ok', to: '/people?remedy' },
    { key: 'missing', label: 'Missing days', n: b.missing.length, cls: 'warn', to: '/people?missing' },
    { key: 'silent', label: 'Not logging', n: b.silent.length, cls: 'mute', to: '/people?remedy' },
    { key: 'ending7', label: 'Ends this week', n: b.ending7.length, cls: 'gold', to: '/people?ending7' },
    { key: 'ending14', label: 'Ends in 1–2 weeks', n: b.ending14.length, cls: 'gold2', to: '/people?ending14' },
  ]
  const max = Math.max(1, ...rows.map((r) => r.n))
  const todo = b.missing.filter((v) => !s.mkt.nudges.some((n) => n.personId === v.p.id && n.kind === 'drops' && n.at > week))
  const remind = () => {
    dispatch({ type: 'nudge', personIds: todo.map((v) => v.p.id), kind: 'drops', now: Date.now() })
    toast(`WhatsApp reminder sent to ${todo.length} ${todo.length === 1 ? 'client' : 'clients'}`)
  }
  return (
    <section className="block rb-block" aria-label="People taking a remedy">
    <div className="block-head"><h2><span className="sec-ic c-teal" aria-hidden><Droplet size={16} /></span>Remedy routine</h2></div>
    <m.div className="card remedy-hero rbars" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}>
      <p className="rh-big"><b><CountUp to={b.on.length} /></b><span>clients on a remedy right now</span></p>
      <ul className="rb-list">
        {rows.map((r, i) => (
          <li key={r.key}>
            <button type="button" className="rb-row" onClick={() => go(r.to)} aria-label={`${r.label}: ${r.n}. See who`}>
              <span className="rb-label">{r.label}</span>
              <span className="rb-track"><m.i className={`rb-fill ${r.cls}`} initial={{ width: 0 }} animate={{ width: `${Math.max(r.n ? 6 : 0, (r.n / max) * 100)}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 + i * 0.07 }} /></span>
              <b className="rb-n">{r.n}</b>
            </button>
          </li>
        ))}
      </ul>
      {b.missing.length > 0 && (todo.length > 0
        ? <m.button type="button" className="btn btn-primary btn-block rb-cta" onClick={remind} aria-label={`Send a WhatsApp reminder to the ${todo.length} clients missing days`} whileTap={{ scale: 0.97 }}><MessageCircle size={17} aria-hidden /> Remind {todo.length} on WhatsApp</m.button>
        : <p className="rb-done"><Check size={15} strokeWidth={3} aria-hidden /> Everyone missing days was reminded this week</p>)}
    </m.div>
    </section>
  )
}
