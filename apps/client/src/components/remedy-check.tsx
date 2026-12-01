'use client'
/**
 * @module   remedies-ux
 * @owner    CLIENT
 * @screens  CL-08 Home · daily "Did you take your remedy?" (owner 2026-12-01)
 * Purpose:  The first time the app opens each day (once the first dose time has passed and nothing is logged yet):
 *           Yes → the owl celebrates, "When did you take it?" Now / Choose a time → the dose is logged (then, like every
 *           dose, the mood check). No → a gentle, motivating nudge. Never on top of the tour or the first-time setup.
 */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Mascot } from './brand'
import { Btn, Sheet, buzz, toast } from './ui'
import { setupState } from './prompts'
import { useApp } from '@/lib/store'
import { dayKey } from '@/lib/format'
import { dosesOn } from '@/lib/doses'

const NUDGES = [
  'Your blend works best with a steady rhythm. 4 drops now is a lovely way to start.',
  'A few drops, a slow breath, and a moment just for you. Whenever you’re ready.',
  'Small steps count. Your drops are a little act of care for yourself today.',
]
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export function RemedyCheck({ onLogged }: { onLogged: () => void }) {
  const s = useApp()
  const still = useReducedMotion()
  const [step, setStep] = useState<'ask' | 'when' | 'nudge' | null>(null)
  const [pick, setPick] = useState(false)
  const [time, setTime] = useState(hhmm())
  const today = dayKey(new Date())
  useEffect(() => {
    const st = useApp.getState()
    if (!st.blend || st.profile?.tourPending || !st.reminders?.askedAt) return
    if (!['done', 'notify-later'].includes(setupState())) return
    if (st.remedyAskOn === today || dosesOn(st, today) > 0) return
    const first = st.reminders?.firstAt ?? st.blend.reminderTimes?.[0] ?? '08:00'
    if (toMin(hhmm()) < toMin(first)) return
    const t = setTimeout(() => { useApp.getState().setRemedyAskOn(today); setStep('ask') }, 1500)
    return () => clearTimeout(t)
  }, [today, s.blend, s.profile?.tourPending, s.reminders?.askedAt])

  const log = (at: Date) => {
    s.logDoses(today, Math.max(1, dosesOn(s, today)))
    s.setReminders({ lastDoseAt: at.toISOString() })
    buzz(14); setStep(null)
    toast('Dose 1 checked in 🌿')
    setTimeout(onLogged, 500)
  }
  const saveTime = () => { const [h, m] = time.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); log(d > new Date() ? new Date() : d) }

  return (
    <Sheet open={!!step} onClose={() => setStep(null)} title="Your remedy today">
      <AnimatePresence mode="wait">
        {step === 'ask' && (
          <motion.div key="ask" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pb-2 text-center">
            <Mascot pose="bottle" height={130} className="mx-auto" />
            <h2 className="h-duo mt-2 text-[26px]">Did you take <em>your remedy?</em></h2>
            <p className="mt-1 text-[14px] text-ink-2">Your first 4 drops of the day</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Btn variant="white" onClick={() => { buzz(6); setStep('nudge') }}>Not yet</Btn>
              <Btn onClick={() => { buzz(10); setStep('when') }}>Yes, I did</Btn>
            </div>
          </motion.div>
        )}
        {step === 'when' && (
          <motion.div key="when" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="pb-2 text-center">
            <div className="relative mx-auto w-max">
              <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: [0.6, 1.12, 1], rotate: [-10, 6, 0] }} transition={{ duration: 0.7 }}>
                <Mascot pose="wave" height={130} float={!still} />
              </motion.div>
              {!still && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <motion.span key={i} aria-hidden className="absolute left-1/2 top-1/2 block h-3 w-2 rounded-[60%_10%_60%_10%]"
                  style={{ background: ['#F7C873', '#F4A3B4', '#B9A6F2', '#8FC9E8'][i % 4] }}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: Math.cos(i * 0.8) * 90, y: Math.sin(i * 0.8) * 70 - 10, opacity: 0, scale: 1.2, rotate: 160 }} transition={{ duration: 0.9, delay: 0.15 }} />
              ))}
            </div>
            <h2 className="h-duo mt-2 text-[26px]">Lovely, <em>well done</em> 🌸</h2>
            <p className="mt-1 text-[14px] text-ink-2">When did you take it?</p>
            {pick ? (
              <div className="mt-4 space-y-2">
                <label className="flex items-center justify-between rounded-[20px] bg-peri-50/70 px-4 py-3">
                  <span className="text-[15px] font-semibold text-navy">Time</span>
                  <input type="time" value={time} max={hhmm()} onChange={(e) => setTime(e.target.value || time)} aria-label="When you took your drops"
                    className="rounded-full bg-white px-4 py-2 text-[17px] font-semibold text-navy outline-none focus:ring-2 focus:ring-navy" />
                </label>
                <Btn full onClick={saveTime}>Save</Btn>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Btn variant="white" onClick={() => { buzz(6); setPick(true) }}>Choose a time</Btn>
                <Btn onClick={() => log(new Date())}>Just now</Btn>
              </div>
            )}
          </motion.div>
        )}
        {step === 'nudge' && (
          <motion.div key="nudge" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pb-2 text-center">
            <Mascot pose="read" height={120} className="mx-auto" />
            <h2 className="h-duo mt-2 text-[26px]">That’s <em>okay</em> 🌿</h2>
            <p className="mx-auto mt-1.5 max-w-[300px] text-[15px] leading-6 text-ink-2">{NUDGES[new Date().getDate() % NUDGES.length]}</p>
            <div className="mt-5 space-y-2">
              <Btn full onClick={() => log(new Date())}>I’ve taken them now</Btn>
              <Btn full variant="ghost" size="md" onClick={() => { setStep(null); toast('We’ll remind you gently 🌿') }}>Remind me later</Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  )
}
