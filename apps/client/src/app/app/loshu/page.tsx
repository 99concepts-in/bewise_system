'use client'
/**
 * @module   profile @owner CLIENT @screens CL-35 Your Lo Shu grid (owner 2026-11-23 / 12-01: "the member enters a birthdate and the app shows their grid")
 * The grid redraws live as the date of birth changes; a valid date is saved to the profile straight away (CL-05 field, API clients.dob),
 * so Jitendra Khimlani sees the same grid in his app. Short general reading underneath: driver, conductor, this year, missing numbers.
 */
import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, Compass, Sparkles, Sun, Target } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '@/components/shell'
import { buzz } from '@/components/ui'
import { useApp } from '@/lib/store'
import { NUMBER_MEANING, PLANES, generalReading, loShu, parseDob } from '@/lib/loshu'
import { LoShuGrid } from '@/components/loshu-grid'

const TODAY = () => new Date().toISOString().slice(0, 10)

export default function LoShuPage() {
  const profile = useApp((s) => s.profile)
  const setProfile = useApp((s) => s.setProfile)
  const [dob, setDob] = useState(profile?.dob ?? '')
  useEffect(() => { if (profile?.dob && !dob) setDob(profile.dob) }, [profile?.dob]) // eslint-disable-line react-hooks/exhaustive-deps
  const valid = !!parseDob(dob) && dob <= TODAY() && dob >= '1900-01-01'
  const ls = useMemo(() => (valid ? loShu(dob) : null), [dob, valid])
  const g = useMemo(() => (valid ? generalReading(dob, Date.now()) : null), [dob, valid])
  const onDate = (v: string) => {
    setDob(v)
    // save straight away once it's a real date, so the grid stays the same everywhere (Jitendra Khimlani's app too)
    if (parseDob(v) && v <= TODAY() && v >= '1900-01-01' && v !== profile?.dob) { setProfile({ dob: v }); buzz(6) }
  }
  const year = new Date().getFullYear()

  return (
    <main className="px-5 pb-32">
      <AppHeader back="/app/me" />
      <h1 className="h-duo pt-2">Your Lo Shu <em>grid</em></h1>
      <p className="mt-1 text-[14px] leading-5 text-muted">A numerology grid from your date of birth. Jitendra Khimlani sees the same grid and may talk about it in your session.</p>

      <label className="mt-5 flex h-14 items-center gap-3 rounded-[18px] bg-white px-4 shadow-[var(--shadow-card)] ring-1 ring-line focus-within:ring-2 focus-within:ring-blue">
        <CalendarDays className="size-5 text-navy" aria-hidden />
        <span className="text-[14px] font-semibold text-muted">Date of birth</span>
        <input type="date" value={dob} max={TODAY()} min="1900-01-01" onChange={(e) => onDate(e.target.value)} aria-label="Date of birth"
          className="ml-auto min-w-0 flex-1 bg-transparent text-right text-[16px] font-semibold text-navy outline-none" />
      </label>
      {dob && !valid && <p className="mt-2 px-1 text-[13px] font-semibold text-rose">Please check the date.</p>}

      <AnimatePresence mode="wait">
        {ls && g ? (
          <motion.div key="grid" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 space-y-4">
            <section className="card p-5" aria-label="Your grid">
              <div className="mb-4 grid grid-cols-2 gap-2">
                <div className="rounded-[18px] bg-navy px-3 py-2.5 text-center text-white"><p className="text-[12px] font-semibold text-white/75">Driver · Mulank</p><p className="font-display text-[28px] font-semibold leading-8">{ls.driver}</p></div>
                <div className="rounded-[18px] bg-navy px-3 py-2.5 text-center text-white"><p className="text-[12px] font-semibold text-white/75">Conductor · Bhagyank</p><p className="font-display text-[28px] font-semibold leading-8">{ls.conductor}</p></div>
              </div>
              <LoShuGrid ls={ls} />
              <p className="mt-3 text-center text-[12px] leading-4 text-muted">Digits of your birth date{ls.added.length === 2 ? `, plus driver ${ls.driver} and conductor ${ls.conductor}` : `, plus conductor ${ls.conductor}`} (in blue). Zeros are not placed.</p>
            </section>

            <section className="card p-5" aria-label="General reading">
              <h2 className="h-section">A general <em>reading</em></h2>
              <ul className="mt-3 space-y-3">
                <li className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-peri-50 text-navy"><Compass className="size-[18px]" aria-hidden /></span><span><b className="block text-[14px] text-ink">Day to day</b><span className="text-[14px] leading-5 text-ink-2">{g.driver}</span></span></li>
                <li className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-peri-50 text-navy"><Target className="size-[18px]" aria-hidden /></span><span><b className="block text-[14px] text-ink">Life path</b><span className="text-[14px] leading-5 text-ink-2">{g.conductor}</span></span></li>
                <li className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-marigold-100 text-ink"><Sun className="size-[18px]" aria-hidden /></span><span><b className="block text-[14px] text-ink">{year}: personal year {g.year}, {g.yearTheme.word.toLowerCase()}</b><span className="text-[14px] leading-5 text-ink-2">{g.yearTheme.line}</span></span></li>
              </ul>
            </section>

            {ls.missing.length > 0 && (
              <section className="card p-5" aria-label="Missing numbers">
                <h2 className="h-section">Missing <em>numbers</em></h2>
                <ul className="mt-3 space-y-2.5">
                  {ls.missing.map((n) => (
                    <li key={n} className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-[14px] border-[1.5px] border-dashed border-sky-200 font-display text-[17px] font-semibold text-muted">{n}</span>
                      <span><b className="block text-[14px] text-ink">{NUMBER_MEANING[n].word}</b><span className="text-[13px] text-muted">{NUMBER_MEANING[n].line}</span></span></li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card p-5" aria-label="Planes">
              <h2 className="h-section">Your <em>strengths</em></h2>
              {ls.planes.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {ls.planes.map((p) => <li key={p.name} className="rounded-full bg-teal-100 px-3 py-1.5 text-[13px] font-semibold text-ink">{p.name}: {p.line}</li>)}
                </ul>
              ) : <p className="mt-2 text-[14px] text-muted">No complete line in your grid. That is common, and it says nothing about what you can do.</p>}
              <p className="mt-3 text-[12px] text-muted">{PLANES.length} lines are read in a Lo Shu grid; a complete line is a natural strength.</p>
            </section>

            <p className="flex items-start gap-2 px-1 text-[12px] leading-4 text-muted"><Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />General tendencies from numerology, to start a conversation. Not a prediction or advice.</p>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card mt-5 p-6 text-center">
            <p className="font-display text-[19px] font-semibold text-ink">Add your date of birth</p>
            <p className="mt-1 text-[14px] text-muted">Your grid appears here as soon as you pick the date.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}
