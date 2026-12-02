/**
 * Dashboard (owner 2026-11-20; simplified 2026-12-01): who comes today and today's sale, what clients are doing right now,
 * how the remedies are going (each group one tap from its client list), the knowledge base, and the week. Lists that Today
 * already shows (missed, ending) are not repeated here. Impact and growth charts (from the old Growth page) at the end.
 */
import { useMemo } from 'react'
import { m } from 'motion/react'
import { Check, Droplet, MessageCircle, Sparkles, CalendarCheck, Award } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, CountUp, go, softSpring, useToast } from '../ui/kit'
import { KindWords, Ring } from '../ui/bits'
import { ActivityCloud } from '../ui/activity'
import { HBars, WeekBars } from '../ui/charts'
import { FeltCard, ImpactStats } from './Impact'
import { KnowledgeEntry } from '../ui/knowledge'
import { DAY } from '../data/seed'
import { growth, personView, remedyBoard, WEEK_GOAL } from '../lib/derive'

export default function Dashboard() {
  const { s, now } = useStore()
  const { byPerson } = useIndex()
  const views = useMemo(() => s.people.map((p) => personView(p, byPerson.get(p.id), now)), [s.people, byPerson, now])
  const b = useMemo(() => remedyBoard(views, now), [views, now])
  const g = useMemo(() => growth(s.appts, s.people, now), [s.appts, s.people, now])

  return (
    <div className="screen dash">
      <AppHeader />
      <h1 className="page-title">Dashboard</h1>

      {/* owner 2026-12-01: first in focus who comes today and today's sale, then what clients are doing right now */}
      <ActivityCloud />

      <RemedyBars b={b} />

      <KnowledgeEntry />

      <section className="block" aria-label="Your week">
        <div className="block-head"><h2><span className="sec-ic c-blue" aria-hidden><CalendarCheck size={16} /></span>Your week</h2></div>
        <div className="week card">
          <Ring value={g.thisWeek} goal={WEEK_GOAL} />
          <div className="week-stats">
            <p><b><CountUp to={g.thisWeek} /></b> of {WEEK_GOAL} sessions done this week</p>
            <p className="muted small">{g.bookedRest} more booked this week.</p>
            <p className="reach"><Sparkles size={14} /> <span>Bach flower and scanning together. Every one of them is a person you listened to.</span></p>
          </div>
        </div>
        <KindWords appts={g.kind} />
      </section>

      {/* owner 2026-12-02: the Growth page is gone; these parts of it live here */}
      <section className="block" aria-label="Your impact">
        <div className="block-head"><h2><span className="sec-ic c-gold" aria-hidden><Award size={16} /></span>Your impact</h2></div>
        <ImpactStats />
      </section>
      <section className="card chart-card">
        <h2>Sessions per week</h2>
        <p className="muted small">Completed sessions, last 8 weeks. This week is still in progress.</p>
        <WeekBars weeks={g.weeks} />
      </section>
      <FeltCard />
      <section className="card chart-card">
        <h2>What people bring to you</h2>
        <p className="muted small">Troubling emotions you noted in the last 30 days.</p>
        <HBars rows={g.top} />
      </section>
    </div>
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
