'use client'
/**
 * @module   sharing
 * @owner    CLIENT
 * @screens  Home "Recommend to a friend" card · Me → Recommend BeWise (owner 2026-12-05)
 * Purpose:  Share the app with friends and family: a warm ready message + the app link, through the phone's share sheet,
 *           WhatsApp or Copy link. No referral rewards (none decided yet).
 */
import { motion, useReducedMotion } from 'motion/react'
import { ChevronRight, Gift, Link2, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Sheet, buzz, toast } from './ui'
import { appUrl, waLink } from '@/lib/share'
import { BP } from '@/lib/asset'

export const RECOMMEND_TEXT = 'I’ve been using BeWise for my emotional wellbeing, with Jitendra Khimlani, a Certified Bach Flower Remedy Therapist. I think you’ll like it too 🌼'

export function RecommendSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const url = appUrl()
  const share = async () => {
    buzz(10)
    if (navigator.share) { try { await navigator.share({ title: 'BeWise Holistic Wellness', text: RECOMMEND_TEXT, url }); onClose(); return } catch (e) { if ((e as Error)?.name === 'AbortError') return } }
    window.open(waLink(RECOMMEND_TEXT, url), '_blank', 'noopener')
  }
  const copy = async () => { try { await navigator.clipboard.writeText(`${RECOMMEND_TEXT}\n${url}`); toast('Message and link copied') } catch { toast(url) } }
  return (
    <Sheet open={open} onClose={onClose} title="Recommend BeWise">
      <div className="pb-2">
        <div className="flex justify-center -space-x-3" aria-hidden>
          {['rose', 'mimulus', 'chicory'].map((f, i) => <img key={f} src={`${BP}/img/deco/${f}.webp`} alt="" className="size-16 rounded-full bg-white object-contain p-1.5 shadow-[var(--shadow-card)] ring-2 ring-white" style={{ transform: `rotate(${(i - 1) * 10}deg)` }} />)}
        </div>
        <h2 className="h-duo mt-3 text-center text-[25px]">Share BeWise with <em>someone you care about</em></h2>
        <p className="mt-1.5 text-center text-[14px] text-ink-2">Friends and family can start their own wellness journey.</p>
        <p className="mt-4 rounded-[18px] bg-peri-50/70 p-4 text-[14px] leading-[21px] text-ink">{RECOMMEND_TEXT}<span className="mt-1 block break-all text-[12px] font-semibold text-navy">{url}</span></p>
        <button onClick={share} className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-navy text-[16px] font-semibold text-white shadow-[var(--shadow-cta)]"><Share2 className="size-5" /> Share</button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <a href={waLink(RECOMMEND_TEXT, url)} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#e7f7ee] text-[14px] font-semibold text-[#146c3c]">WhatsApp</a>
          <button onClick={copy} className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-peri-50 text-[14px] font-semibold text-navy"><Link2 className="size-4" /> Copy link</button>
        </div>
      </div>
    </Sheet>
  )
}

/** Home card */
export function RecommendCard() {
  const [open, setOpen] = useState(false)
  const still = useReducedMotion()
  return (
    <>
      <button onClick={() => { buzz(8); setOpen(true) }} className="card flex w-full items-center gap-3.5 p-4 text-left" aria-haspopup="dialog">
        <motion.span className="grid size-12 shrink-0 place-items-center rounded-full bg-rose-100 text-[#D9466C]" animate={still ? undefined : { rotate: [0, -8, 8, 0] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 3 }}><Gift className="size-6" /></motion.span>
        <span className="min-w-0 flex-1"><span className="block font-display text-[17px] font-semibold leading-[22px] text-ink">Recommend to a friend</span><span className="block text-[13px] text-ink-2">Share BeWise with friends and family</span></span>
        <ChevronRight className="size-5 shrink-0 text-navy" />
      </button>
      <RecommendSheet open={open} onClose={() => setOpen(false)} />
    </>
  )
}
