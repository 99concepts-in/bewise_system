/**
 * @module   prototype/consultant-app/ui/activity
 * @owner    CONSULTANT
 * Purpose:  Dashboard (owner 2026-12-01): today's focus (who comes today, today's sale), a cloud of what clients just did
 *           floating around (chats, moods, drops; new ones pop in live), tap → the summary or the whole chat; all activity below.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { ChevronRight, Droplet, IndianRupee, MessageCircle, MessageSquare, Smile, UserRound } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { Avatar, CountUp, MoodFace, Sheet, go } from './kit'
import { AdherenceCard } from './care'
import { recentActivity, dropsLine, moodLine, type Activity } from '../lib/activity'
import { todaySales } from '../data/finance'
import { waLink } from '../lib/labels'
import { dayLabel, inr, relative } from '../lib/time'
import { startOfDay } from '../data/seed'
import type { Mood } from '../data/types'

const EASE = [0.22, 1, 0.36, 1] as const
const KIND_ICON = { chat: MessageSquare, mood: Smile, drops: Droplet }
const MOODS: Mood[] = ['calm', 'joyful', 'grateful', 'hopeful', 'tired', 'anxious', 'sad', 'irritated']

// ---------------------------------------------------------------- today in focus: who is coming, today's sale
export function TodayFocus() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const today = startOfDay(now)
  const todays = s.appts.filter((a) => startOfDay(a.start) === today && a.status !== 'awaiting_payment')
  const sales = useMemo(() => todaySales(s.appts, s.people, now), [s.appts, s.people, now])
  return (
    <m.section className="focus" aria-label="Today in focus" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="focus-top">
        <button type="button" className="focus-n" onClick={() => go('/')}>
          <b><CountUp to={todays.length} /></b><span>{todays.length === 1 ? 'client' : 'clients'} today</span>
        </button>
        <button type="button" className="focus-sale" onClick={() => go('/finance')} aria-label={`Today's sale ${inr(sales.total)}`}>
          <IndianRupee size={16} aria-hidden /><b><CountUp to={sales.total} format={(n) => inr(Math.round(n)).slice(1)} /></b><span>today's sale</span>
        </button>
      </div>
      <ul className="focus-names">
        {todays.map((a, i) => {
          const p = person.get(a.personId)!
          const done = a.status === 'completed' || a.status === 'no_show'
          return (
            <m.li key={a.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.06, type: 'spring', stiffness: 400, damping: 26 }}>
              <button type="button" className={'focus-name' + (done ? ' done' : '')} onClick={() => go(`/appt/${a.id}`)}><Avatar name={p.name} size={24} /><span>{p.name}</span></button>
            </m.li>
          )
        })}
        {todays.length === 0 && <li className="muted small">No one booked today.</li>}
      </ul>
    </m.section>
  )
}

// ---------------------------------------------------------------- the cloud: activity bubbles floating, new ones pop in
/** Spots for the bubbles inside the cloud (left %, top %), so they never sit on each other. */
const SPOTS: [number, number][] = [[3, 3], [30, 19], [8, 35], [34, 51], [4, 67], [24, 83]]

export function ActivityCloud() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const base = useMemo(() => recentActivity(s.people, s.threads, now), [s.people, s.threads, now])
  const [live, setLive] = useState<Activity[]>([])
  const [open, setOpen] = useState<Activity | null>(null)
  const still = useReducedMotion()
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
    for (let i = 0; out.length < SPOTS.length && i < 20; i++) for (const k of ['chat', 'mood', 'drops'] as const) { const a = q[k][i]; if (a && !out.includes(a) && out.length < SPOTS.length) out.push(a) }
    return out
  }, [all])
  return (
    <section className="block" aria-label="What clients are doing">
      <div className="block-head"><h2>Right now</h2><span className="live-pill"><i aria-hidden /> Live</span></div>
      <div className="cloud" role="list">
        <AnimatePresence initial={false}>
          {shown.map((a, i) => {
            const p = person.get(a.personId); if (!p) return null
            const Icon = KIND_ICON[a.kind]
            const [x, y] = SPOTS[i]
            const fresh = a.id.startsWith('live-') && i === 0
            return (
              <m.button key={a.id} role="listitem" type="button" className={`cloud-b k-${a.kind}` + (fresh ? ' fresh' : '')} style={{ left: `${x}%`, top: `${y}%`, maxWidth: `min(${96 - x}%, 300px)` }}
                onClick={() => setOpen(a)} aria-label={`${a.line}, ${relative(a.at, now)}. Open`}
                initial={{ opacity: 0, scale: 0.3 }} exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.25 } }}
                animate={still ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -7, 0, 5, 0] }}
                transition={still ? { type: 'spring', stiffness: 380, damping: 22 } : { opacity: { duration: 0.3 }, scale: { type: 'spring', stiffness: 380, damping: 18 }, y: { duration: 6 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 } }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} layout="position">
                <span className="cloud-ic" aria-hidden>{a.kind === 'mood' && a.mood ? <MoodFace mood={a.mood} size={26} /> : <Icon size={14} />}</span>
                <span className="cloud-t">{a.line}</span>
              </m.button>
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

function ActivityList({ items, onOpen }: { items: Activity[]; onOpen: (a: Activity) => void }) {
  const { now } = useStore()
  const { person } = useIndex()
  const [kind, setKind] = useState<'all' | Activity['kind']>('all')
  const [more, setMore] = useState(false)
  const list = items.filter((a) => kind === 'all' || a.kind === kind)
  const shown = more ? list : list.slice(0, 6)
  const tabs: [typeof kind, string][] = [['all', 'All'], ['chat', 'Chats'], ['mood', 'Feelings'], ['drops', 'Drops']]
  return (
    <div className="act-list">
      <div className="chips-scroll">{tabs.map(([k, l]) => <button key={k} type="button" className={'chip' + (kind === k ? ' is-on' : '')} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}<span className="chip-count">{k === 'all' ? items.length : items.filter((a) => a.kind === k).length}</span></button>)}</div>
      <ul className="rows">
        <AnimatePresence initial={false}>
          {shown.map((a) => {
            const p = person.get(a.personId); if (!p) return null
            const Icon = KIND_ICON[a.kind]
            return (
              <m.li key={a.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                <button type="button" className="row" onClick={() => onOpen(a)}>
                  <span className={`act-ic k-${a.kind}`} aria-hidden><Icon size={16} /></span>
                  <span className="row-main"><b>{a.line}</b><small>{relative(a.at, now)}</small></span>
                  <ChevronRight size={16} aria-hidden className="muted" />
                </button>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {list.length > 6 && <button type="button" className="link act-more" onClick={() => setMore((x) => !x)}>{more ? 'Show less' : `See all ${list.length}`}</button>}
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
