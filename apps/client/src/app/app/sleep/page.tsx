'use client'
/**
 * @module   evening
 * @owner    CLIENT
 * @screens  Sleep ritual (owner 2026-12-05): pick how long the sound plays and which sound, then a guided 4-7-8 breathing
 *           animation (four rounds), then rest with a softly glowing moon. The sound fades and stops on its own at the end.
 */
import { motion, useReducedMotion } from 'motion/react'
import { Moon, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUi } from '@/components/shell'
import { buzz, cx } from '@/components/ui'
import { AMBIENT, ambient, type AmbientKind } from '@/lib/ambient'
import { useApp } from '@/lib/store'
import { firstName } from '@/lib/format'
import { goSafe } from '@/lib/nav'
import { nightKey } from '@/lib/evening'

const MINUTES = [10, 20, 30]
const CYCLE = [{ t: 'Breathe in', s: 4 }, { t: 'Hold', s: 7 }, { t: 'Breathe out', s: 8 }]
const ROUNDS = 4

export default function SleepRitual() {
  const router = useRouter()
  const still = useReducedMotion()
  const setNavHidden = useUi((s) => s.setNavHidden)
  const setEvening = useApp((s) => s.setEvening)
  const name = firstName(useApp((s) => s.profile?.name))
  const [step, setStep] = useState<'set' | 'breathe' | 'rest' | 'night'>('set')
  const [mins, setMins] = useState(20)
  const [sound, setSound] = useState<AmbientKind>('calm')
  const [left, setLeft] = useState(0)
  const endAt = useRef(0)

  useEffect(() => { setNavHidden(true); try { void ambient().prepare('calm'); void ambient().prepare('chimes') } catch { /* no audio */ } return () => { setNavHidden(false); try { ambient().stop() } catch { /* */ } } }, [setNavHidden])

  const finish = useCallback(async () => {
    if (!endAt.current) return
    endAt.current = 0
    setStep('night')
    try { await ambient().fadeOut(6000) } catch { /* */ }
  }, [])

  const begin = () => {
    buzz(12)
    try { void ambient().play(sound) } catch { /* no audio */ }
    endAt.current = Date.now() + mins * 60_000
    setLeft(mins * 60); setStep('breathe')
    setEvening({ sleepRitualOn: nightKey() })
  }

  // the clock, and the sound's own tick (keeps going with the screen off on most phones)
  useEffect(() => {
    if (step !== 'breathe' && step !== 'rest') return
    const tick = () => { const r = Math.max(0, Math.round((endAt.current - Date.now()) / 1000)); setLeft(r); if (endAt.current && r <= 0) void finish() }
    const i = setInterval(tick, 1000)
    let off = () => {}
    try { off = ambient().onTime(tick) } catch { /* */ }
    const vis = () => { if (document.visibilityState === 'visible') tick() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(i); off(); document.removeEventListener('visibilitychange', vis) }
  }, [step, finish])

  // 4-7-8 breathing, four rounds, then rest: everything derives from the seconds since it began
  const [sec, setSec] = useState(0)
  useEffect(() => {
    if (step !== 'breathe') return
    setSec(0)
    const i = setInterval(() => setSec((x) => x + 1), 1000)
    return () => clearInterval(i)
  }, [step])
  const total = CYCLE.reduce((n, c) => n + c.s, 0)
  useEffect(() => { if (step === 'breathe' && sec >= total * ROUNDS) setStep('rest') }, [sec, step, total])
  const within = sec % total
  const phase = within < CYCLE[0].s ? 0 : within < CYCLE[0].s + CYCLE[1].s ? 1 : 2
  const start = phase === 0 ? 0 : phase === 1 ? CYCLE[0].s : CYCLE[0].s + CYCLE[1].s
  const count = CYCLE[phase].s - (within - start)
  const round = Math.min(ROUNDS, Math.floor(sec / total) + 1)
  useEffect(() => { if (step === 'breathe' && within === start && sec > 0) buzz(4) }, [sec]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { endAt.current = 0; try { ambient().stop() } catch { /* */ } goSafe(router, '/app') }
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  const scale = phase === 0 ? 1 : phase === 1 ? 1 : 0.55

  return (
    <main className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col overflow-hidden bg-[radial-gradient(120%_70%_at_50%_10%,#2B3880_0%,#141A3D_55%,#0B0F26_100%)] px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),14px)] text-white" aria-label="Sleep ritual">
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span key={i} aria-hidden className="pointer-events-none absolute size-[3px] rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%` }}
          animate={still ? { opacity: 0.5 } : { opacity: [0.15, 0.9, 0.15] }} transition={{ duration: 3 + (i % 4), repeat: Infinity, delay: i * 0.3 }} />
      ))}
      <div className="relative flex items-center justify-between">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/70">Sleep ritual</p>
        <button onClick={close} aria-label="Close sleep ritual" className="grid size-10 place-items-center rounded-full bg-white/10"><X className="size-5" /></button>
      </div>

      <>
        {step === 'set' && (
          <motion.div key="set" className="relative flex flex-1 flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <motion.div animate={still ? undefined : { y: [0, -6, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="grid size-28 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_35%,#FFF4CF,#F2D37E)] shadow-[0_0_60px_rgba(255,231,163,.45)]">
                <Moon className="size-12 fill-[#B88A2E]/30 text-[#B88A2E]/60" />
              </motion.div>
              <h1 className="mt-6 font-display text-[30px] font-semibold leading-9">Time to rest, {name}</h1>
              <p className="mt-2 max-w-[300px] text-[15px] leading-6 text-white/80">Dim the lights and get comfortable. We’ll breathe slowly together, then the sound plays softly and stops on its own.</p>
            </div>
            <p className="text-[13px] font-semibold text-white/70">Sound plays for</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="How long">
              {MINUTES.map((m) => (
                <button key={m} role="radio" aria-checked={mins === m} onClick={() => { buzz(5); setMins(m) }} className={cx('h-11 rounded-full text-[15px] font-semibold transition-colors', mins === m ? 'bg-white text-navy' : 'bg-white/10 text-white')}>{m} min</button>
              ))}
            </div>
            <p className="mt-4 text-[13px] font-semibold text-white/70">Sound</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Sound">
              {AMBIENT.map((a) => (
                <button key={a.id} role="radio" aria-checked={sound === a.id} onClick={() => { buzz(5); setSound(a.id) }} className={cx('h-11 rounded-full text-[15px] font-semibold transition-colors', sound === a.id ? 'bg-white text-navy' : 'bg-white/10 text-white')}>{a.emoji} {a.label}</button>
              ))}
            </div>
            <button onClick={begin} className="mt-6 h-14 rounded-full bg-[#FFE7A3] font-display text-[17px] font-semibold text-[#1B2452] shadow-[0_10px_30px_rgba(255,231,163,.3)]">Begin</button>
          </motion.div>
        )}

        {(step === 'breathe' || step === 'rest') && (
          <motion.div key="ritual" className="relative flex flex-1 flex-col items-center justify-center text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="relative grid size-[260px] place-items-center">
              <motion.span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(185,166,242,.45),rgba(185,166,242,0)_70%)]"
                animate={step === 'breathe' ? { scale } : { scale: [0.75, 0.9, 0.75] }}
                transition={step === 'breathe' ? { duration: CYCLE[phase].s, ease: 'easeInOut' } : { duration: 8, repeat: Infinity, ease: 'easeInOut' }} aria-hidden />
              <motion.span className="relative grid size-[150px] place-items-center rounded-full bg-[radial-gradient(circle_at_35%_35%,#FFF4CF,#F2D37E)] shadow-[0_0_70px_rgba(255,231,163,.4)]"
                animate={step === 'breathe' ? { scale: phase === 2 ? 0.8 : 1.05 } : { scale: [0.92, 1, 0.92] }}
                transition={step === 'breathe' ? { duration: CYCLE[phase].s, ease: 'easeInOut' } : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}>
                {step === 'breathe' && <span className="font-display text-[44px] font-semibold text-[#1B2452]/70 tnum">{count}</span>}
              </motion.span>
            </div>
            <motion.p key={step === 'breathe' ? `${phase}` : 'rest'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-8 font-display text-[28px] font-semibold" role="status">
              {step === 'breathe' ? `${CYCLE[phase].t}…` : 'Now rest'}
            </motion.p>
            <p className="mt-2 text-[14px] text-white/70">{step === 'breathe' ? `Round ${round} of ${ROUNDS} · in 4, hold 7, out 8` : 'Breathe naturally. Let the sound carry you.'}</p>
            <p className="absolute bottom-0 text-[13px] text-white/55 tnum">Sound stops in {mm}</p>
          </motion.div>
        )}

        {step === 'night' && (
          <motion.div key="night" className="relative flex flex-1 flex-col items-center justify-center text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2 }}>
            <Moon className="size-12 fill-[#FFE7A3]/70 text-[#FFE7A3]/70" />
            <p className="mt-4 font-display text-[28px] font-semibold text-white/85">Sleep well, {name} 🌙</p>
            <p className="mt-2 text-[14px] text-white/55">See you in the morning.</p>
            <button onClick={close} className="mt-8 h-11 rounded-full bg-white/10 px-6 text-[14px] font-semibold text-white/80">Close</button>
          </motion.div>
        )}
      </>
    </main>
  )
}
