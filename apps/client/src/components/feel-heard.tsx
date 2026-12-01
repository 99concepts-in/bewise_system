'use client'
/**
 * @module   member-notes
 * @owner    CLIENT
 * @screens  "Feel heard, anytime" (owner 2026-12-01): a small Jitendra Khimlani icon above the tab bar (Home, My care, Learn)
 *           that now and then pops a gentle line ("Hello Priya", "How do you feel right now?"). Tap → the chat, where an AI
 *           listens until he replies. Sits under sheets and pop-ups.
 */
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { buzz } from './ui'
import { usePath, useNavShown } from './shell'
import { useApp } from '@/lib/store'
import { firstName } from '@/lib/format'
import { BP } from '@/lib/asset'

const ON = new Set(['/app', '/app/remedies', '/app/learn'])

export function FeelHeard() {
  const path = usePath()
  const nav = useNavShown()
  const still = useReducedMotion()
  const name = firstName(useApp((s) => s.profile?.name))
  const lines = [`Hello ${name} 👋`, 'How do you feel right now?', 'How are you today?', 'Want to talk? I’m listening.', 'Share anything, big or small.']
  const [k, setK] = useState(-1)
  // a line every ~14 s, shown for ~5 s; starts a few seconds after the screen opens
  useEffect(() => {
    let i = 0, hide: ReturnType<typeof setTimeout>
    const show = () => { setK(i++ % lines.length); hide = setTimeout(() => setK(-1), 5200) }
    const first = setTimeout(show, 3500)
    const every = setInterval(show, 14000)
    return () => { clearTimeout(first); clearInterval(every); clearTimeout(hide) }
  }, [path]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!nav || !ON.has(path)) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[35] mx-auto flex max-w-[480px] justify-end px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }} data-tour="feel">
      <AnimatePresence>
        {k >= 0 && (
          <motion.div key={k} initial={{ opacity: 0, x: 12, scale: 0.92 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 8, scale: 0.95 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="pointer-events-auto mb-2 mr-2 max-w-[210px] self-end rounded-[18px] rounded-br-md bg-white px-3.5 py-2.5 text-[14px] font-semibold leading-5 text-ink shadow-[var(--shadow-float)]" role="status">
            <Link href="/app/chat" onClick={() => buzz(6)}>{lines[k]}</Link>
          </motion.div>
        )}
      </AnimatePresence>
      <Link href="/app/chat" onClick={() => buzz(8)} aria-label="Feel heard: chat with Jitendra Khimlani" className="pointer-events-auto relative shrink-0">
        <motion.span className="block rounded-full p-[3px] shadow-[0_8px_20px_rgba(36,61,145,.3)]" style={{ background: 'linear-gradient(135deg,#F7C873,#E5577A,#7D63D8)' }}
          animate={still ? undefined : { y: [0, -3, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
          <img src={`${BP}/img/jitu-portrait.webp`} alt="" className="size-[52px] rounded-full object-cover object-[50%_30%] ring-2 ring-white" />
        </motion.span>
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white">Feel heard</span>
      </Link>
    </div>
  )
}
