/**
 * @screens CN-12 Clients (owner 2026-12-02): every client, with search. Tap for every detail.
 * Owner 2026-12-06: "cards like before: photo and name, very simple, clean and beautiful", with chips for
 * recent, most frequent, top clients and upcoming appointments.
 */
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { m } from 'motion/react'
import { Search, UserPlus, X } from 'lucide-react'
import { useStore } from '../state/store'
import { usePeople } from '../state/people'
import { useLive } from '../state/live'
import { AppHeader, Avatar, Chip, Empty, go } from '../ui/kit'
import { TypeBadge } from '../ui/bits'
import { apptAmount } from '../lib/dashdata'
import { dayLabel, fmtShort, fmtTime, inr, relative } from '../lib/time'
import { useSheets } from './Sheets'
import { personView, type Bucket, type PersonView } from '../lib/derive'

const BUCKETS: { v: Bucket; label: string; attn?: boolean }[] = [
  { v: 'missing', label: 'Missed remedy', attn: true }, { v: 'ending7', label: 'Ends this week', attn: true }, { v: 'ending14', label: 'Ends in 1–2 weeks' },
  { v: 'remedy', label: 'On a remedy' }, { v: 'scanning', label: 'Scanning' }, { v: 'all', label: 'Everyone' }, { v: 'archived', label: 'Archived' },
]

type Sort = 'az' | 'recent' | 'frequent' | 'top' | 'upcoming'
const SORTS: { v: Sort; label: string }[] = [
  { v: 'az', label: 'A to Z' }, { v: 'recent', label: 'Recent' }, { v: 'frequent', label: 'Most visits' }, { v: 'top', label: 'Top clients' }, { v: 'upcoming', label: 'Upcoming' },
]
let KEEP: Sort = 'az' // remembered while the app is open
interface Row { v: PersonView; visits: number; spent: number; lastAt?: number; nextAt?: number }
const rowOf = (v: PersonView): Row => {
  const done = v.past.filter((a) => a.status === 'completed')
  return { v, visits: done.length, spent: done.reduce((t, a) => t + apptAmount(a), 0), lastAt: v.last?.start, nextAt: v.next?.start }
}
/** The one line under the name, matching the chip he picked. */
function lineOf(r: Row, sort: Sort, now: number): string {
  if (sort === 'upcoming' && r.nextAt) return `${dayLabel(r.nextAt, now)}, ${fmtTime(r.nextAt)}`
  if (sort === 'frequent') return r.visits === 1 ? '1 session' : `${r.visits} sessions`
  if (sort === 'top') return r.spent ? `${inr(r.spent)} in all` : 'No bills yet'
  if (r.nextAt && sort === 'az') return `Next ${dayLabel(r.nextAt, now).toLowerCase() === 'today' ? 'today' : fmtShort(r.nextAt)}`
  return r.lastAt ? `Last visit ${relative(r.lastAt, now)}` : 'No visit yet'
}

export default function People({ initialBucket }: { initialBucket?: Bucket }) {
  // owner 2026-12-02: "In clients simply show all client list, nothing else". A link from elsewhere (e.g. Dashboard,
  // "Missing days") can still open a filtered list, with one tap back to everyone.
  const { now } = useStore()
  const src = usePeople()
  const live = useLive()
  const { byPerson, people } = src
  const sheets = useSheets()
  const [bucket, setBucket] = useState<Bucket>(initialBucket ?? 'all')
  useEffect(() => { setBucket(initialBucket ?? 'all') }, [initialBucket])
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q.trim().toLowerCase())

  const [sort, setSortState] = useState<Sort>(KEEP)
  const setSort = (x: Sort) => { KEEP = x; setSortState(x) }
  const rows = useMemo(() => people.map((p) => rowOf(personView(p, byPerson.get(p.id), now))), [people, byPerson, now])
  const list = useMemo(() => {
    const l = rows.filter(({ v, nextAt }) => (bucket === 'all' ? !v.p.archived : v.buckets.includes(bucket)) && (!dq || v.p.name.toLowerCase().includes(dq) || v.p.city.toLowerCase().includes(dq) || v.p.phone.replace(/\s/g, '').includes(dq.replace(/\s/g, '')))
      && (sort !== 'upcoming' || nextAt !== undefined))
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      az: () => 0,
      recent: (a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0),
      frequent: (a, b) => b.visits - a.visits,
      top: (a, b) => b.spent - a.spent,
      upcoming: (a, b) => (a.nextAt ?? Infinity) - (b.nextAt ?? Infinity),
    }
    // live members first, then the sample clients (owner 2026-12-03)
    return l.sort((a, b) => Number(src.isLive(b.v.p.id)) - Number(src.isLive(a.v.p.id)) || by[sort](a, b) || a.v.p.name.localeCompare(b.v.p.name))
  }, [rows, bucket, dq, sort]) // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => ({ upcoming: rows.filter((r) => !r.v.p.archived && r.nextAt !== undefined).length }), [rows])
  const firstSample = src.live ? list.findIndex((r) => !src.isLive(r.v.p.id)) : -1
  const filter = BUCKETS.find((b) => b.v === bucket && b.v !== 'all')
  const clear = () => { setBucket('all'); history.replaceState(null, '', '#/people') }

  const [limit, setLimit] = useState(40)
  useEffect(() => setLimit(40), [bucket, dq, sort])
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimit((x) => x + 40) }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [list.length])

  return (
    <div className="screen clients">
      <AppHeader />
      <div className="title-row">
        <h1 className="page-title">Clients<span className="title-count">{src.live ? `${people.filter((p) => !p.archived && src.isLive(p.id)).length} registered` : `${people.filter((p) => !p.archived).length} registered`}</span></h1>
        {!src.live && <button className="icon-btn cl-add" onClick={() => sheets.addPerson('profile')} aria-label="New client"><UserPlus size={20} /></button>}
      </div>
      {src.live && <p className="live-note"><span className="live-dot" aria-hidden />Live clients{live.me?.name ? `, signed in as ${live.me.name}` : ''}. <button className="link" onClick={() => void live.signOut()}>Sign out</button></p>}
      <div className="search-wrap">
        <Search size={18} aria-hidden />
        <input className="search" placeholder="Search name, city or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search clients" />
        {q && <button className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear search"><X size={16} /></button>}
      </div>
      <div className="chips-scroll cl-sorts" role="group" aria-label="Sort clients">
        {SORTS.map((x) => <Chip key={x.v} active={sort === x.v} onClick={() => setSort(x.v)} count={x.v === 'upcoming' ? counts.upcoming : undefined}>{x.label}</Chip>)}
      </div>
      {filter && <button type="button" className="cl-filter" onClick={clear}>Showing: {filter.label} <span>{list.length}</span><X size={14} aria-hidden /><span className="sr-only">, show everyone</span></button>}

      {list.length === 0 && <Empty img="owl-read" title={dq ? `No one matches “${q}”` : sort === 'upcoming' ? 'No upcoming appointments' : 'No one here right now'} body={dq ? 'Try a first name, a city, or the last digits of a phone number. Or add them now.' : sort === 'upcoming' ? 'When someone books, they show here, soonest first.' : 'This list is empty.'} action={dq && !src.live ? <button className="btn btn-primary" onClick={() => sheets.addPerson('profile')}><UserPlus size={16} /> Add a new person</button> : undefined} />}

      <ul className="cl-list cl-cards">
        {list.slice(0, limit).map((r, i) => {
          const { v } = r
          return (<Fragment key={v.p.id}>
            {i === firstSample && <li className="cl-sample-head" aria-hidden><span>Sample clients</span><small>Demo data to try every screen. Not real people.</small></li>}
            <m.li className={'client-row' + (src.live && !src.isLive(v.p.id) ? ' is-sample' : '') + (sort === 'upcoming' ? ' is-next' : '')} initial={i < 12 ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.025, duration: 0.22 }}>
              <button className="cl-hit" onClick={() => go(`/people/${v.p.id}${tabFor(bucket)}`)}>
                <Avatar name={v.p.name} size={76} layoutId={`av-${v.p.id}`} />
                <span className="cl-main">
                  <b>{v.p.name}</b>
                  <small className="cl-meta">{v.p.city && <span>{v.p.city}</span>}<TypeBadge service={v.service} /></small>
                  <small className="cl-line">{lineOf(r, sort, now)}</small>
                </span>
              </button>
            </m.li>
          </Fragment>)
        })}
      </ul>
      {limit < list.length && <div ref={sentinel} className="sentinel" aria-hidden />}
    </div>
  )
}

/** From a remedy group (missed, ending, on a remedy) open the person's Remedy tab; everywhere else the Overview. */
function tabFor(b: Bucket) { return b === 'missing' || b === 'ending7' || b === 'ending14' || b === 'remedy' ? '?remedy' : '' }
