/**
 * Dashboard (owner 2026-11-20; simplified 2026-12-01): who comes today and today's sale, what clients are doing right now,
 * how the remedies are going (each group one tap from its client list), the knowledge base, and the week. Lists that Today
 * already shows (missed, ending) and the impact numbers (Growth) are not repeated here.
 */
import { useMemo } from 'react'
import { m } from 'motion/react'
import { ChevronRight, Droplet, Sparkles } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, CountUp, go, softSpring } from '../ui/kit'
import { KindWords, Ring } from '../ui/bits'
import { ActivityCloud, TodayFocus } from '../ui/activity'
import { KnowledgeEntry } from '../ui/knowledge'
import { growth, personView, remedyBoard, WEEK_GOAL } from '../lib/derive'

export default function Dashboard() {
  const { s, now } = useStore()
  const { byPerson } = useIndex()
  const views = useMemo(() => s.people.map((p) => personView(p, byPerson.get(p.id), now)), [s.people, byPerson, now])
  const b = useMemo(() => remedyBoard(views, now), [views, now])
  const g = useMemo(() => growth(s.appts, s.people, now), [s.appts, s.people, now])
  const total = Math.max(1, b.on.length)
  const parts = [
    { key: 'regular', label: 'Taking it regularly', n: b.regular.length, cls: 'ok' },
    { key: 'missing', label: 'Missing days', n: b.missing.length, cls: 'warn' },
    { key: 'silent', label: 'Not logging', n: b.silent.length, cls: 'mute' },
  ]

  return (
    <div className="screen dash">
      <AppHeader />
      <h1 className="page-title">Dashboard</h1>

      {/* owner 2026-12-01: first in focus who comes today and today's sale, then what clients are doing right now */}
      <TodayFocus />
      <ActivityCloud />

      <m.section className="card remedy-hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={softSpring} aria-label="People taking a remedy">
        <p className="rh-big"><Droplet size={22} /><b><CountUp to={b.on.length} /></b><span>people are on a remedy right now</span></p>
        <div className="stack" role="img" aria-label={parts.map((x) => `${x.label}: ${x.n}`).join(', ')}>
          {parts.map((x, i) => x.n > 0 && (
            <m.span key={x.key} className={`stack-seg ${x.cls}`} initial={{ width: 0 }} animate={{ width: `${(x.n / total) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 + i * 0.08 }} />
          ))}
        </div>
        <ul className="stack-legend">
          {parts.map((x) => <li key={x.key}><i className={x.cls} /><b>{x.n}</b> {x.label.toLowerCase()}</li>)}
        </ul>
        <div className="rh-links">
          {b.missing.length > 0 && <button type="button" className="chip chip-attn" onClick={() => go('/people?missing')}>Missing days<span className="chip-count">{b.missing.length}</span></button>}
          {b.ending7.length > 0 && <button type="button" className="chip" onClick={() => go('/people?ending7')}>Ends this week<span className="chip-count">{b.ending7.length}</span></button>}
          {b.ending14.length > 0 && <button type="button" className="chip" onClick={() => go('/people?ending14')}>Ends in 1–2 weeks<span className="chip-count">{b.ending14.length}</span></button>}
        </div>
      </m.section>

      <KnowledgeEntry />

      <section className="block" aria-label="Your week">
        <div className="block-head"><h2>Your week</h2><button className="link" onClick={() => go('/growth')}>Growth and impact <ChevronRight size={14} /></button></div>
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
    </div>
  )
}
