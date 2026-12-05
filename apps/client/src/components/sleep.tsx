'use client'
/**
 * @module   evening
 * @owner    CLIENT
 * @screens  Home: evening "Sleep ritual" card, a gentle prompt after 10 PM, and the morning "How did you sleep?" card
 *           (owner 2026-12-05). The ritual itself is /app/sleep.
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronRight, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MoodImg } from './brand'
import { Btn, Sheet, buzz, cx } from './ui'
import { useApp } from '@/lib/store'
import { dayKey } from '@/lib/format'
import { SLEEP_ASK, SLEEP_RATINGS, nightKey, nothingOpen } from '@/lib/evening'
import type { Emotion } from '@/lib/data'

function Stars() {
  const still = useReducedMotion()
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {[[14, 18], [78, 14], [64, 40], [90, 62], [30, 70], [8, 50], [50, 22]].map(([x, y], i) => (
        <motion.span key={i} className="absolute size-1 rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%` }}
          animate={still ? { opacity: 0.6 } : { opacity: [0.2, 1, 0.2] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.4 }} />
      ))}
    </span>
  )
}

export function SleepCard() {
  const done = useApp((s) => s.sleepRitualOn === nightKey())
  return (
    <Link href="/app/sleep" onClick={() => buzz(8)} className="relative flex items-center gap-4 overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#1B2452,#3A2F78)] p-5 text-white shadow-[var(--shadow-float)]">
      <Stars />
      <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-white/12"><Moon className="size-6 fill-[#FFE7A3] text-[#FFE7A3]" /></span>
      <span className="relative min-w-0 flex-1">
        <span className="block font-display text-[19px] font-semibold leading-6">{done ? 'Sleep ritual again?' : 'Start your sleep ritual'}</span>
        <span className="block text-[13px] text-white/80">Slow breathing and soft sound, then rest</span>
      </span>
      <ChevronRight className="relative size-5 shrink-0" />
    </Link>
  )
}

/** once a night after 10 PM, if the ritual hasn't started and nothing else is open */
export function SleepAsk() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const check = () => {
      const st = useApp.getState(), now = new Date(), night = nightKey(now)
      const late = now.getHours() >= SLEEP_ASK || now.getHours() < 3
      if (!late || !st.profile?.onboardedAt || st.profile?.tourPending) return
      if (st.sleepAskOn === night || st.sleepRitualOn === night || !nothingOpen()) return
      st.setEvening({ sleepAskOn: night }); setOpen(true)
    }
    const t = setTimeout(check, 3000), i = setInterval(check, 60_000)
    return () => { clearTimeout(t); clearInterval(i) }
  }, [])
  return (
    <Sheet open={open} onClose={() => setOpen(false)} title="Sleep ritual">
      <div className="pb-2 text-center">
        <div className="relative mx-auto grid size-24 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#1B2452,#3A2F78)]"><Stars /><Moon className="relative size-10 fill-[#FFE7A3] text-[#FFE7A3]" /></div>
        <h2 className="h-duo mt-3 text-[26px]">Would you like to start your <em>sleep ritual?</em></h2>
        <p className="mx-auto mt-1.5 max-w-[300px] text-[14px] leading-5 text-ink-2">A few minutes of slow breathing and soft sound. It stops on its own when you drift off.</p>
        <div className="mt-5 space-y-2">
          <Btn full onClick={() => { buzz(10); setOpen(false); router.push('/app/sleep') }}>Start my sleep ritual</Btn>
          <Btn full variant="ghost" size="md" onClick={() => setOpen(false)}>Not tonight</Btn>
        </div>
      </div>
    </Sheet>
  )
}

/** morning: rate last night's sleep, once */
export function MorningSleep() {
  const today = dayKey(new Date())
  const rated = useApp((s) => (s.sleepRatings ?? {})[today])
  const rate = useApp((s) => s.rateSleep)
  const [just, setJust] = useState(false)
  if (rated && !just) return null
  const r = SLEEP_RATINGS.find((x) => x.v === rated)
  return (
    <section className="rounded-[24px] bg-[linear-gradient(150deg,#FFF8E6,#EAF2FF)] p-5" aria-labelledby="sleep-h">
      <AnimatePresence mode="wait" initial={false}>
        {!rated ? (
          <motion.div key="ask" exit={{ opacity: 0 }}>
            <p className="eyebrow text-[#7a5a1c]">Good morning ☀️</p>
            <h2 id="sleep-h" className="mt-1 font-display text-[20px] font-semibold leading-[26px] text-ink">How did you sleep last night?</h2>
            <div className="mt-3 flex justify-between" role="radiogroup" aria-label="Rate your sleep">
              {SLEEP_RATINGS.map((x) => (
                <button key={x.v} role="radio" aria-checked={false} aria-label={x.label} onClick={() => { buzz(10); setJust(true); rate(today, x.v) }}
                  className="flex w-[19%] flex-col items-center gap-1 rounded-[16px] py-1.5 active:scale-95">
                  <MoodImg mood={x.mood as Emotion} size={44} />
                  <span className="text-[11px] font-semibold leading-3 text-ink-2">{x.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="thanks" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3" role="status">
            <MoodImg mood={r!.mood as Emotion} size={48} />
            <div><p className="font-display text-[18px] font-semibold text-ink">You slept {r!.label.toLowerCase()}</p>
              <p className="text-[13px] text-ink-2">{r!.v >= 4 ? 'Lovely. Carry that rest into your day 🌿' : 'Thank you for noting it. Tonight’s sleep ritual may help you unwind.'}</p></div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

