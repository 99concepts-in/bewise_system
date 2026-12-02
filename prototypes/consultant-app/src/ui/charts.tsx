/**
 * @module   prototype/consultant-app/ui/charts
 * @owner    CONSULTANT
 * Purpose:  Charts moved from the Growth page to the Dashboard (owner 2026-12-02: "remove growth page"): sessions per week
 *           and horizontal bars (what people bring to you).
 */
import { useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { softSpring } from './kit'
import { feelingTone } from './tone'
import { fmtShort } from '../lib/time'

export function WeekBars({ weeks }: { weeks: { start: number; count: number }[] }) {
  const [sel, setSel] = useState<number | null>(weeks.length - 1)
  const max = Math.max(...weeks.map((w) => w.count), 1)
  const H = 140
  return (
    <div className="wbars" role="group" aria-label={`Sessions per week: ${weeks.map((w) => `week of ${fmtShort(w.start)}, ${w.count}`).join('; ')}`}>
      <div className="wbars-plot" style={{ height: H }}>
        {[0.5, 1].map((f) => <span key={f} className="gridline" style={{ bottom: f * H }}><small>{Math.round(max * f)}</small></span>)}
        {weeks.map((w, i) => (
          <button key={w.start} className={'wbar' + (i === weeks.length - 1 ? ' is-now' : '') + (sel === i ? ' is-sel' : '')} onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} aria-label={`Week of ${fmtShort(w.start)}: ${w.count} sessions`}>
            <m.span className="wbar-fill" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...softSpring, delay: 0.1 + i * 0.04 }} style={{ height: Math.max(4, (w.count / max) * H) }} />
            <AnimatePresence>{sel === i && <m.span className="tip" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ bottom: (w.count / max) * H + 8 }}>{w.count}{i === weeks.length - 1 ? ' so far' : ''}</m.span>}</AnimatePresence>
          </button>
        ))}
      </div>
      <div className="wbars-x">{weeks.map((w, i) => <small key={w.start}>{i === weeks.length - 1 ? 'Now' : i % 2 === 0 ? fmtShort(w.start).replace('Sept', 'Sep') : ''}</small>)}</div>
    </div>
  )
}

export function HBars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(...rows.map((r) => r[1]), 1)
  if (!rows.length) return <p className="muted small">No notes yet this month.</p>
  return (
    <ul className="hbars">
      {rows.map(([name, v], i) => (
        <li key={name}>
          <span className="hb-name">{name}</span>
          <span className="hb-track"><m.span className={`hb-fill tone-${feelingTone(name)}`} initial={{ scaleX: 0 }} animate={{ scaleX: v / max }} transition={{ ...softSpring, delay: 0.1 + i * 0.06 }} /></span>
          <span className="hb-v">{v}</span>
        </li>
      ))}
    </ul>
  )
}
