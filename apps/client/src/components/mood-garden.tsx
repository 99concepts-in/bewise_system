'use client'
/**
 * @module   journal
 * @owner    CLIENT
 * @screens  CL-08 Home · "How you've been feeling" (owner 2026-11-24; redesigned 2026-12-01)
 * Purpose:  owner 2026-12-01: less flowery, and it must say clearly how the member has felt. A one-line summary with the
 *           feeling's own face ("Mostly calm"), simple bars for the top feelings, two gentle lines, and the last 14 days
 *           (as faces) behind a tap. Before 10 check-ins, a 10-step progress row asks for a few more. Never medical, never a score.
 */
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Lightbulb, Plus } from 'lucide-react'
import { useState } from 'react'
import { MoodImg } from './brand'
import { buzz, cx, ease } from './ui'
import { useApp } from '@/lib/store'
import { moodOf } from '@/lib/data'
import { dailyInsight, lastNDays, moodMix, progressLines } from '@/lib/insights'
import { fmtDay } from '@/lib/format'

export const GARDEN_MIN = 10

export function MoodGarden({ onLog }: { onLog: () => void }) {
  const journal = useApp((s) => s.journal)
  const blend = useApp((s) => s.blend)
  const [days14, setDays14] = useState(false)
  if (journal.length < GARDEN_MIN) return <Seedling n={journal.length} onLog={onLog} colors={[...journal].reverse().map((e) => moodOf(e.emotion).color)} />
  const mix = moodMix(journal, 30).slice(0, 5)
  const top = mix[0]
  const max = Math.max(1, ...mix.map((m) => m.pct))
  const days = lastNDays(journal, 14)
  const lines = progressLines(journal, blend?.startedOn).slice(0, 2)
  return (
    <section className="rounded-[28px] bg-white p-5 shadow-[var(--shadow-card)] ring-1 ring-[#eef0f6]" aria-labelledby="garden-h">
      <p className="eyebrow text-muted">{blend ? `Since ${fmtDay(blend.startedOn)}` : 'Last 30 days'}</p>
      <h2 id="garden-h" className="h-section mt-0.5">How you’ve been feeling</h2>

      {top && (
        <div className="mt-4 flex items-center gap-3 rounded-[20px] p-3" style={{ background: `color-mix(in srgb, ${moodOf(top.mood).color} 22%, white)` }}>
          <MoodImg mood={top.mood} size={52} />
          <div className="min-w-0">
            <p className="font-display text-[20px] font-semibold leading-6 text-ink">Mostly {moodOf(top.mood).label.toLowerCase()}</p>
            <p className="text-[13px] text-ink-2">{top.pct}% of your {journal.length} check-ins</p>
          </div>
        </div>
      )}

      <ul className="mt-4 space-y-3" aria-label="How often you felt each way">
        {mix.map((m, i) => (
          <li key={m.mood} className="flex items-center gap-2.5">
            <MoodImg mood={m.mood} size={26} />
            <span className="w-[72px] shrink-0 truncate text-[14px] font-semibold text-ink">{moodOf(m.mood).label}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F1F2F7]" aria-hidden>
              <motion.span className="block h-full rounded-full" style={{ background: `color-mix(in srgb, ${moodOf(m.mood).color} 85%, #17214A)` }}
                initial={{ width: 0 }} animate={{ width: `${(m.pct / max) * 100}%` }} transition={{ delay: 0.1 + i * 0.07, duration: 0.6, ease }} />
            </span>
            <span className="w-9 shrink-0 text-right text-[13px] font-bold text-navy tnum">{m.pct}%</span>
          </li>
        ))}
      </ul>

      {lines.length > 0 && (
        <ul className="mt-4 space-y-2.5 border-t border-[#eef0f6] pt-4">
          {lines.map((l, i) => (
            <li key={i} className="flex items-center gap-3"><MoodImg mood={l.mood} size={28} /><p className="text-[14px] leading-5 text-ink">{l.text}</p></li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-start gap-2 rounded-[14px] bg-[#FFF8E6] px-3 py-2.5 text-[13px] leading-5 text-ink-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-gold" />{dailyInsight(journal)}</p>

      {/* owner 2026-12-01: the last 14 days behind a tap */}
      <button onClick={() => { buzz(5); setDays14((o) => !o) }} aria-expanded={days14} className="mt-3 flex w-full items-center justify-between border-t border-[#eef0f6] pt-3 text-left">
        <span className="text-[14px] font-semibold text-navy">Last 14 days</span>
        <ChevronDown className={cx('size-5 text-muted transition-transform', days14 && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {days14 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease }} className="overflow-hidden">
            <div className="grid grid-cols-7 gap-y-2.5 pt-3" role="img" aria-label={`Last 14 days: ${days.filter((d) => d.mood).length} days with a check-in`}>
              {days.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  {d.mood ? <MoodImg mood={d.mood} size={26} /> : <span className="grid size-[26px] place-items-center"><span className="size-1.5 rounded-full bg-[#d6d9e6]" /></span>}
                  <span className="text-[10px] font-semibold text-muted">{d.date.toLocaleDateString('en-IN', { weekday: 'narrow' })}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-3 text-[11px] text-muted">From your check-ins · not medical advice</p>
    </section>
  )
}

/** Before 10 check-ins: ten steps that fill in, one per check-in, in that feeling's colour. */
function Seedling({ n, colors, onLog }: { n: number; colors: string[]; onLog: () => void }) {
  const left = GARDEN_MIN - n
  return (
    <section className="rounded-[28px] bg-white p-5 shadow-[var(--shadow-card)] ring-1 ring-[#eef0f6]" aria-labelledby="garden-h">
      <h2 id="garden-h" className="h-section">How you’ve been feeling</h2>
      <p className="mt-1 text-[14px] leading-5 text-ink-2">Log how you feel {GARDEN_MIN} times and you’ll see your patterns here.</p>
      <div className="mt-4 flex gap-1" role="img" aria-label={`${n} of ${GARDEN_MIN} check-ins`}>
        {Array.from({ length: GARDEN_MIN }, (_, i) => (
          <motion.span key={i} className="h-2.5 flex-1 rounded-full" style={{ background: i < n ? `color-mix(in srgb, ${colors[i] ?? '#B5D3B8'} 85%, #17214A)` : '#EEF0F6' }}
            initial={i < n ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ delay: i * 0.05 }} />
        ))}
      </div>
      <p className="mt-2 text-[13px] font-semibold text-navy">{n} of {GARDEN_MIN} · {left} more to go</p>
      <button onClick={() => { buzz(8); onLog() }} className="mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-navy text-[15px] font-semibold text-white shadow-[var(--shadow-cta)] active:scale-[0.98]">
        <Plus className="size-4" strokeWidth={3} /> Log how you feel
      </button>
    </section>
  )
}
