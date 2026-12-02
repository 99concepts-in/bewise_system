/**
 * @module   prototype/consultant-app/ui/activity
 * @owner    CONSULTANT
 * Purpose:  Dashboard (owner 2026-12-01): today's focus (who comes today, today's sale), a cloud of what clients just did
 *           floating around (chats, moods, drops; new ones pop in live), tap → the summary or the whole chat; all activity below.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { ChevronRight, Droplet, MessageCircle, MessageSquare, Smile, UserRound, Sparkles, ArrowLeft, Search, X } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { Avatar, MoodFace, Sheet, go } from './kit'
import { AdherenceCard } from './care'
import { recentActivity, dropsLine, moodLine, type Activity } from '../lib/activity'
import { waLink } from '../lib/labels'
import { dayLabel, relative } from '../lib/time'
import type { Mood } from '../data/types'

const EASE = [0.22, 1, 0.36, 1] as const
const KIND_ICON = { chat: MessageSquare, mood: Smile, drops: Droplet }
const MOODS: Mood[] = ['calm', 'joyful', 'grateful', 'hopeful', 'tired', 'anxious', 'sad', 'irritated']

// ---------------------------------------------------------------- the cloud: activity bubbles floating, new ones pop in
/** owner 2026-12-02: bubbles spread across the whole cloud and pop up anywhere. One bubble per row (two on wide screens),
 *  each at a random place along its row; the anchor trick (left: x%, shifted back by x% of its own width) keeps every
 *  bubble inside the cloud wherever it lands. */
const ROWS = [4, 24, 44, 64, 84] // owner 2026-12-02: only 4-5 at a time, one per row, so they never overlap
function rand(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295 }

export function ActivityCloud() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const base = useMemo(() => recentActivity(s.people, s.threads, now), [s.people, s.threads, now])
  const [live, setLive] = useState<Activity[]>([])
  const [open, setOpen] = useState<Activity | null>(null)
  const still = useReducedMotion()
  const COLS = 1
  const SLOTS = ROWS.length * COLS
  const slots = useRef(new Map<string, number>())
  // demo: something new happens every few seconds (live: the notifications feed pushes these)
  const seed = useRef(1)
  useEffect(() => {
    const pool = s.people.filter((p) => !p.archived && p.drops?.length)
    if (!pool.length) return
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      const k = seed.current++
      const p = pool[(k * 7919) % pool.length]
      const mood = MOODS[(k * 31) % MOODS.length]
      const a: Activity = k % 2
        ? { id: `live-${k}`, kind: 'mood', personId: p.id, at: Date.now(), line: moodLine(p.first, mood), mood }
        : { id: `live-${k}`, kind: 'drops', personId: p.id, at: Date.now(), line: dropsLine(p.first) }
      setLive((x) => [a, ...x].slice(0, 20))
      t = setTimeout(tick, 7000 + ((k * 1301) % 5000))
    }
    t = setTimeout(tick, 4500)
    return () => clearTimeout(t)
  }, [s.people])
  const all = useMemo(() => [...live, ...base].sort((a, b) => b.at - a.at), [live, base])
  // a calm mix in the cloud: newest chat, feeling and drops in turn
  const shown = useMemo(() => {
    const q = { chat: all.filter((a) => a.kind === 'chat'), mood: all.filter((a) => a.kind === 'mood'), drops: all.filter((a) => a.kind === 'drops') }
    const out: Activity[] = []
    if (all[0]?.id.startsWith('live-')) out.push(all[0])
    for (let i = 0; out.length < SLOTS && i < 20; i++) for (const k of ['chat', 'mood', 'drops'] as const) { const a = q[k][i]; if (a && !out.includes(a) && out.length < SLOTS) out.push(a) }
    return out
  }, [all, SLOTS])
  // keep each bubble where it is; a new one takes a random free spot
  const placed = useMemo(() => {
    const m = slots.current
    for (const id of [...m.keys()]) if (!shown.some((a) => a.id === id) || m.get(id)! >= SLOTS) m.delete(id)
    for (const a of shown) if (!m.has(a.id)) {
      const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => ![...m.values()].includes(i))
      m.set(a.id, free[Math.floor(rand(a.id + 'slot') * free.length)] ?? 0)
    }
    return shown.map((a) => {
      const slot = m.get(a.id)!, row = slot % ROWS.length, col = Math.floor(slot / ROWS.length)
      const span = 100 / COLS, x = col * span + rand(a.id) * span
      return { a, x: Math.round(x), y: ROWS[row] }
    })
  }, [shown, SLOTS, COLS])
  return (
    <section className="block" aria-label="What clients are doing">
      <div className="block-head"><h2><span className="sec-ic c-lilac" aria-hidden><Sparkles size={16} /></span>Right now</h2><span className="live-pill"><i aria-hidden /> Live</span></div>
      <div className="cloud" role="list">
        <AnimatePresence initial={false}>
          {placed.map(({ a, x, y }, i) => {
            const p = person.get(a.personId); if (!p) return null
            const Icon = KIND_ICON[a.kind]
            const fresh = a.id.startsWith('live-') && i === 0
            return (
              <m.div key={a.id} role="listitem" className="cloud-spot" style={{ left: `${x}%`, top: `${y}%`, x: `-${x}%`, maxWidth: `${100 / COLS - 2}%` }}
                initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.25 } }}
                transition={still ? { duration: 0.2 } : { opacity: { duration: 0.3 }, scale: { type: 'spring', stiffness: 380, damping: 18 } }}>
                <m.button type="button" className={`cloud-b k-${a.kind}` + (fresh ? ' fresh' : '')}
                  onClick={() => setOpen(a)} aria-label={`${a.line}, ${relative(a.at, now)}. Open`}
                  animate={still ? undefined : { y: [0, -7, 0, 5, 0] }}
                  transition={still ? undefined : { y: { duration: 6 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 } }}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  <span className="cloud-ic" aria-hidden>{a.kind === 'mood' && a.mood ? <MoodFace mood={a.mood} size={26} /> : <Icon size={14} />}</span>
                  <span className="cloud-t">{a.line}</span>
                </m.button>
              </m.div>
            )
          })}
        </AnimatePresence>
        {shown.length === 0 && <p className="muted small cloud-empty">Quiet for now. Chats, feelings and drops show up here as they happen.</p>}
      </div>
      <ActivityList items={all} onOpen={setOpen} />
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Activity">
        {open && <ActivityBody a={open} close={() => setOpen(null)} />}
      </Sheet>
    </section>
  )
}

export function ActivityList({ items, onOpen, full }: { items: Activity[]; onOpen: (a: Activity) => void; full?: boolean }) {
  const { now } = useStore()
  const { person } = useIndex()
  const [kind, setKind] = useState<'all' | Activity['kind']>('all')
  const [q, setQ] = useState('')
  const ql = q.trim().toLowerCase()
  const list = items.filter((a) => (kind === 'all' || a.kind === kind) && (!ql || a.line.toLowerCase().includes(ql) || (a.text ?? '').toLowerCase().includes(ql)))
  const shown = full ? list : list.slice(0, 6)
  const tabs: [typeof kind, string][] = [['all', 'All'], ['chat', 'Chats'], ['mood', 'Feelings'], ['drops', 'Drops']]
  return (
    <div className="act-list">
      {full && (
        <div className="search-wrap act-search">
          <Search size={18} aria-hidden />
          <input className="search" placeholder="Search a name or a feeling" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search activity" />
          {q && <button type="button" className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear search"><X size={16} /></button>}
        </div>
      )}
      <div className="chips-scroll">{tabs.map(([k, l]) => <button key={k} type="button" className={'chip' + (kind === k ? ' is-on' : '')} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}<span className="chip-count">{k === 'all' ? items.length : items.filter((a) => a.kind === k).length}</span></button>)}</div>
      <ul className="rows">
        <AnimatePresence initial={false}>
          {shown.map((a) => {
            const p = person.get(a.personId); if (!p) return null
            const Icon = KIND_ICON[a.kind]
            return (
              <m.li key={a.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                <button type="button" className="row" onClick={() => onOpen(a)}>
                  {a.kind === 'mood' && a.mood
                    ? <span className="act-ic k-mood act-face" aria-hidden><MoodFace mood={a.mood} size={40} /></span>
                    : <span className={`act-ic k-${a.kind}`} aria-hidden><Icon size={16} /></span>}
                  <span className="row-main"><b>{a.line}</b><small>{relative(a.at, now)}</small></span>
                  <ChevronRight size={16} aria-hidden className="muted" />
                </button>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {full && list.length === 0 && <p className="muted small act-none">{ql ? `Nothing matches “${q.trim()}”.` : 'Nothing here yet.'}</p>}
      {!full && list.length > 6 && <button type="button" className="link act-more" onClick={() => go('/activity')}>See all {list.length} <ChevronRight size={14} aria-hidden /></button>}
    </div>
  )
}

/** owner 2026-12-02: "See all" opens its own screen with search. Everything clients did in the last 7 days. */
export function ActivityScreen() {
  const { s, now } = useStore()
  const items = useMemo(() => recentActivity(s.people, s.threads, now, 7), [s.people, s.threads, now])
  const [open, setOpen] = useState<Activity | null>(null)
  return (
    <div className="screen activity-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => (history.length > 1 ? history.back() : go('/dashboard'))} aria-label="Back"><ArrowLeft size={20} /></button>
      </header>
      <h1 className="page-title">All activity<span className="title-count">last 7 days</span></h1>
      <ActivityList items={items} onOpen={setOpen} full />
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Activity">
        {open && <ActivityBody a={open} close={() => setOpen(null)} />}
      </Sheet>
    </div>
  )
}

/** Tap a bubble: the summary, then the chat / the feelings / the drops, and the way to act on it. */
function ActivityBody({ a, close }: { a: Activity; close: () => void }) {
  const { s, now } = useStore()
  const { person } = useIndex()
  const p = person.get(a.personId)!
  const t = s.threads.find((x) => x.personId === p.id)
  const nav = (to: string) => { close(); go(to) }
  return (
    <div className="act-sheet">
      <div className="act-who"><Avatar name={p.name} size={52} mood={p.moods.at(-1)?.mood} /><span><b>{p.name}</b><small>{relative(a.at, now)}</small></span></div>
      <p className="act-line">{a.line}</p>
      {a.kind === 'chat' && t && (
        <div className="act-chat">
          {t.messages.slice(-5).map((msg) => <p key={msg.id} className={msg.from === 'client' ? 'b-them' : 'b-me'}>{msg.text}</p>)}
        </div>
      )}
      {a.kind === 'mood' && (
        <div className="act-moods">
          {p.moods.slice(-7).map((m) => <span key={m.day}><MoodFace mood={m.mood} size={34} /><small>{dayLabel(m.day, now).slice(0, 3)}</small></span>)}
        </div>
      )}
      {a.kind === 'drops' && <AdherenceCard p={p} now={now} compact />}
      <div className="act-btns">
        {a.kind === 'chat' ? <button type="button" className="btn btn-primary" onClick={() => nav(`/messages/${p.id}`)}><MessageSquare size={16} aria-hidden /> Open the chat</button>
          : <button type="button" className="btn btn-primary" onClick={() => nav(`/messages/${p.id}`)}><MessageSquare size={16} aria-hidden /> Message {p.first}</button>}
        <a className="btn btn-quiet" href={waLink(p.phone, `Namaste ${p.first} 🙏 `)} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden /> WhatsApp</a>
        <button type="button" className="btn btn-quiet" onClick={() => nav(`/people/${p.id}`)}><UserRound size={16} aria-hidden /> Client</button>
      </div>
    </div>
  )
}
