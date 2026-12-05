'use client'
/**
 * @module   evening
 * @owner    CLIENT
 * @screens  Gratitude journal (owner 2026-12-05): every good thing the member wrote, newest first, and which ones were sent
 *           to Jitendra Khimlani. Write a new one anytime.
 */
import { motion } from 'motion/react'
import { Heart, Plus, Send } from 'lucide-react'
import { useState } from 'react'
import { AppHeader } from '@/components/shell'
import { GratitudeSheet } from '@/components/gratitude'
import { buzz, ease } from '@/components/ui'
import { useApp } from '@/lib/store'
import { dayKey, fmtDay, fmtTime } from '@/lib/format'
import { benefitOfDay } from '@/lib/evening'

export default function Gratitude() {
  const list = useApp((s) => s.gratitude) ?? []
  const [open, setOpen] = useState(false)
  return (
    <main className="px-5 pb-32">
      <AppHeader back="/app" />
      <h1 className="h-duo pt-2">Gratitude <em>journal</em></h1>
      <p className="mt-1 text-[14px] text-ink-2">{list.length ? `${list.length} good thing${list.length === 1 ? '' : 's'} so far` : 'One good thing a day, written down.'}</p>
      <button onClick={() => { buzz(8); setOpen(true) }} className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-navy text-[16px] font-semibold text-white shadow-[var(--shadow-cta)]"><Plus className="size-5" /> Write today’s good thing</button>
      {list.length === 0 ? (
        <div className="mt-6 rounded-[24px] bg-[#FFF4EC] p-6 text-center ring-1 ring-[#F6DCCB]">
          <Heart className="mx-auto size-9 fill-[#F4A3B4] text-[#E5577A]" />
          <p className="mt-2 font-display text-[18px] font-semibold text-ink">Your journal is waiting</p>
          <p className="mt-1 text-[14px] leading-5 text-ink-2">{benefitOfDay()}</p>
        </div>
      ) : (
        <ol className="mt-6 space-y-3" aria-label="Your gratitude notes">
          {list.map((g, i) => (
            <motion.li key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, ease }} className="rounded-[22px] bg-white p-4 shadow-[var(--shadow-card)]">
              <p className="flex items-center justify-between text-[12px] font-semibold text-muted">
                <span>{dayKey(g.at) === dayKey(new Date()) ? 'Today' : fmtDay(g.at)} · {fmtTime(g.at)}</span>
                {g.sent && <span className="inline-flex items-center gap-1 text-navy"><Send className="size-3" /> Sent to Jitendra Khimlani</span>}
              </p>
              <p className="mt-1.5 text-[16px] leading-6 text-ink">{g.text}</p>
            </motion.li>
          ))}
        </ol>
      )}
      <GratitudeSheet open={open} onClose={() => setOpen(false)} />
    </main>
  )
}
