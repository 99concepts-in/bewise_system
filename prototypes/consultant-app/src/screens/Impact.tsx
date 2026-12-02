/**
 * "Your impact": real outcomes, shown on the Dashboard (owner 2026-12-02: the Growth page is gone; its best parts live here).
 * v5 (HUB 2026-11-20): Blue Bloom; what people felt shows in each feeling's accent colour.
 */
import { useMemo } from 'react'
import { m } from 'motion/react'
import { HeartHandshake } from 'lucide-react'
import { useStore } from '../state/store'
import { CountUp, softSpring } from '../ui/kit'
import { impact } from '../lib/derive'
import { feelingTone } from '../ui/tone'

export function useImpact() {
  const { s, now } = useStore()
  return useMemo(() => impact(s.appts, s.people, now), [s.appts, s.people, now])
}

/** Three numbers worth being proud of. */
export function ImpactStats() {
  const i = useImpact()
  return (
    <div className="g-stats imp-grid imp-3">
      <div className="stat"><b><CountUp to={i.helped} /></b><span>people helped on the app</span></div>
      <div className="stat"><b><CountUp to={Math.round(i.cameBackPct * 100)} />%</b><span>came back for a follow-up</span></div>
      <div className="stat"><b><CountUp to={i.fiveStar} /></b><span>five-star sessions</span></div>
    </div>
  )
}

export function FeltCard() {
  const i = useImpact()
  const max = i.benefits[0]?.[1] ?? 1
  return (
    <section className="card chart-card" aria-label="What people said they felt">
      <h2><HeartHandshake size={20} aria-hidden /> What people said they felt</h2>
      <p className="muted small">From feedback after sessions. {i.betterPeople} people said something feels better, {Math.round(i.betterPct * 100)}% of those who answered.</p>
      <ul className="hbars">
        {i.benefits.slice(0, 8).map(([name, v], k) => (
          <li key={name}>
            <span className="hb-name">{name}</span>
            <span className="hb-track"><m.span className={`hb-fill tone-${feelingTone(name)}`} initial={{ scaleX: 0 }} animate={{ scaleX: v / max }} transition={{ ...softSpring, delay: 0.1 + k * 0.05 }} /></span>
            <span className="hb-v">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
