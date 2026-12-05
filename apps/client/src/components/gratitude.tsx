'use client'
/**
 * @module   evening
 * @owner    CLIENT
 * @screens  Home evening card · gratitude sheet · celebration (owner 2026-12-05)
 * Purpose:  "What was the best thing that happened today?" Type it, keep "Send this to Jitendra Khimlani" ticked (default) or
 *           untick to only save it in the app, one tap. Then a gentle celebration with the day's benefit.
 */
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, ChevronRight, Heart, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Sheet, buzz, cx } from './ui'
import { useApp } from '@/lib/store'
import { dayKey, firstName } from '@/lib/format'
import { BP } from '@/lib/asset'
import { GRATITUDE_ASK, benefitOfDay, nothingOpen } from '@/lib/evening'

export function GratitudeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useApp((s) => s.addGratitude)
  const [text, setText] = useState('')
  const [send, setSend] = useState(true)
  const [done, setDone] = useState<{ sent: boolean } | null>(null)
  useEffect(() => { if (open) { setText(''); setSend(true); setDone(null) } }, [open])
  const save = () => {
    if (!text.trim()) return
    add(text, send); buzz(16)
    setDone({ sent: send })
  }
  return (
    <>
      <Sheet open={open && !done} onClose={onClose} title="Gratitude journal">
        <div className="pb-2">
          <p className="eyebrow text-[#8a4b6b]">Gratitude journal</p>
          <h2 className="h-duo mt-1 pr-10 text-[25px]">What was the best thing that <em>happened today?</em></h2>
          <p className="mt-1.5 text-[13px] text-ink-2">Big or small. A kind word, a cup of tea, a quiet minute.</p>
          <label htmlFor="grat" className="sr-only">Your gratitude</label>
          <textarea id="grat" rows={4} autoFocus value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} placeholder="Today I’m grateful for…"
            className="mt-4 w-full resize-none rounded-[20px] bg-[#FFF4EC] p-4 text-[16px] leading-6 outline-none ring-1 ring-[#F6DCCB] focus:ring-2 focus:ring-[#E5577A]" />
          <button type="button" role="checkbox" aria-checked={send} onClick={() => { buzz(5); setSend((v) => !v) }}
            className="mt-3 flex w-full items-center gap-3 rounded-[16px] bg-peri-50/70 px-3.5 py-3 text-left">
            <span className={cx('grid size-6 shrink-0 place-items-center rounded-[8px] border-2 transition-colors', send ? 'border-navy bg-navy text-white' : 'border-[#c9cfe1] bg-white')}>{send && <Check className="size-4" strokeWidth={3} />}</span>
            <span className="flex-1 text-[14px] font-semibold text-navy">Send this to Jitendra Khimlani</span>
            <img src={`${BP}/img/jitu-avatar.webp`} alt="" className="size-8 rounded-full object-cover" />
          </button>
          <button onClick={save} disabled={!text.trim()}
            className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-navy text-[16px] font-semibold text-white shadow-[var(--shadow-cta)] disabled:opacity-50">
            {send ? <><Send className="size-4" /> Save & send</> : <><Heart className="size-4" /> Save</>}
          </button>
        </div>
      </Sheet>
      <Celebrate open={!!done} sent={!!done?.sent} onDone={() => { setDone(null); onClose() }} />
    </>
  )
}

/** the gratitude jar fills with a glowing heart and petals */
function Celebrate({ open, sent, onDone }: { open: boolean; sent: boolean; onDone: () => void }) {
  const still = useReducedMotion()
  const count = useApp((s) => (s.gratitude ?? []).length)
  const name = firstName(useApp((s) => s.profile?.name))
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Gratitude saved" className="fixed inset-0 z-[70] mx-auto flex max-w-[480px] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(120%_80%_at_50%_30%,#FFE7D6_0%,#FCE1EA_45%,#E9E4FF_100%)] px-8 text-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="relative grid size-[200px] place-items-center">
            {!still && [0, 1, 2].map((i) => (
              <motion.span key={i} className="absolute inset-0 rounded-full border-2 border-[#F4A3B4]" initial={{ scale: 0.5, opacity: 0.8 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 1.8, delay: 0.3 + i * 0.35, repeat: Infinity, repeatDelay: 0.8 }} aria-hidden />
            ))}
            <motion.div className="grid size-[130px] place-items-center rounded-full bg-white shadow-[0_20px_50px_rgba(229,87,122,.3)]"
              initial={{ scale: 0.3, rotate: -20 }} animate={{ scale: [0.3, 1.12, 1], rotate: [-20, 6, 0] }} transition={{ duration: 0.8 }}>
              <motion.span animate={still ? undefined : { scale: [1, 1.12, 1] }} transition={{ duration: 1.6, repeat: Infinity, delay: 0.8 }}>
                <Heart className="size-16 fill-[#E5577A] text-[#E5577A]" />
              </motion.span>
            </motion.div>
            {!still && Array.from({ length: 14 }, (_, i) => (
              <motion.span key={i} aria-hidden className="absolute left-1/2 top-1/2 block h-3.5 w-2.5 rounded-[60%_10%_60%_10%]"
                style={{ background: ['#F7C873', '#F4A3B4', '#B9A6F2', '#9ED3C2'][i % 4] }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: Math.cos(i * 0.45) * 150, y: Math.sin(i * 0.45) * 150, opacity: 0, scale: 1.2, rotate: 200 }} transition={{ duration: 1.2, delay: 0.35 }} />
            ))}
          </div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-4 text-[12px] font-bold uppercase tracking-[0.14em] text-[#8a4b6b]">Gratitude saved</motion.p>
          <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="h-duo mt-1 text-[30px]">Beautiful, <em>{name}</em> 🌸</motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }} className="mt-2 text-[15px] text-ink-2">
            {count === 1 ? 'Your first good thing is in your journal.' : `${count} good things in your journal so far.`}{sent ? ' Jitendra Khimlani will see it too.' : ''}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95 }} className="mt-5 w-full rounded-[20px] bg-white/80 p-4 text-left shadow-[var(--shadow-card)]">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#8a4b6b]">Today’s benefit</p>
            <p className="mt-1 text-[15px] leading-6 text-ink">{benefitOfDay()}</p>
          </motion.div>
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} onClick={() => { buzz(8); onDone() }}
            className="mt-6 h-[52px] w-full rounded-full bg-navy text-[16px] font-semibold text-white shadow-[var(--shadow-cta)]">Done</motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Home, from 7 PM: the prompt, or tonight's entry once written */
export function GratitudeCard({ onWrite }: { onWrite: () => void }) {
  const today = dayKey(new Date())
  const entry = useApp((s) => (s.gratitude ?? []).find((g) => dayKey(g.at) === today))
  if (entry) return (
    <Link href="/app/gratitude" className="flex items-center gap-3 rounded-[24px] bg-[#FFF4EC] p-4 ring-1 ring-[#F6DCCB]">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white"><Heart className="size-5 fill-[#E5577A] text-[#E5577A]" /></span>
      <span className="min-w-0 flex-1"><span className="block text-[12px] font-bold uppercase tracking-[0.1em] text-[#8a4b6b]">Today’s gratitude</span><span className="block truncate text-[15px] italic text-ink">“{entry.text}”</span></span>
      <ChevronRight className="size-5 shrink-0 text-navy" />
    </Link>
  )
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(150deg,#FFF1E6,#FDE6EE)] p-5" aria-labelledby="grat-h">
      <img src={`${BP}/img/deco/rose.webp`} alt="" aria-hidden className="pointer-events-none absolute -right-4 -top-4 w-[70px] rotate-[18deg]" />
      <p className="eyebrow text-[#8a4b6b]">Gratitude journal</p>
      <h2 id="grat-h" className="mt-1 pr-12 font-display text-[20px] font-semibold leading-[26px] text-ink">What was the best thing that happened today?</h2>
      <p className="mt-1.5 text-[13px] leading-5 text-ink-2">{benefitOfDay()}</p>
      <button onClick={() => { buzz(8); onWrite() }} className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy text-[15px] font-semibold text-white shadow-[var(--shadow-cta)]"><Heart className="size-4" /> Write it down</button>
    </section>
  )
}

/** once a night after 8 PM, if nothing written yet and nothing else is open */
export function useGratitudePrompt(open: () => void) {
  useEffect(() => {
    const check = () => {
      const st = useApp.getState(), now = new Date(), today = dayKey(now)
      if (now.getHours() < GRATITUDE_ASK || !st.profile?.onboardedAt || st.profile?.tourPending) return
      if (st.gratitudeAskOn === today || (st.gratitude ?? []).some((g) => dayKey(g.at) === today) || !nothingOpen()) return
      st.setEvening({ gratitudeAskOn: today }); open()
    }
    const t = setTimeout(check, 2500), i = setInterval(check, 60_000)
    return () => { clearTimeout(t); clearInterval(i) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}
