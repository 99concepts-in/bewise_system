/**
 * @screens CN-12 Clients (owner 2026-12-02): simply the list of every client, A to Z, with search. Tap for every detail.
 */
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { m } from 'motion/react'
import { Search, UserPlus, X } from 'lucide-react'
import { useStore } from '../state/store'
import { usePeople } from '../state/people'
import { useLive } from '../state/live'
import { AppHeader, Avatar, Empty, go } from '../ui/kit'
import { TypeBadge } from '../ui/bits'
import { RefChip } from '../ui/ref'
import { useSheets } from './Sheets'
import { personView, type Bucket } from '../lib/derive'

const BUCKETS: { v: Bucket; label: string; attn?: boolean }[] = [
  { v: 'missing', label: 'Missed remedy', attn: true }, { v: 'ending7', label: 'Ends this week', attn: true }, { v: 'ending14', label: 'Ends in 1–2 weeks' },
  { v: 'remedy', label: 'On a remedy' }, { v: 'scanning', label: 'Scanning' }, { v: 'all', label: 'Everyone' }, { v: 'archived', label: 'Archived' },
]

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

  const views = useMemo(() => people.map((p) => personView(p, byPerson.get(p.id), now)), [people, byPerson, now])
  const list = useMemo(() => {
    const l = views.filter((v) => (bucket === 'all' ? !v.p.archived : v.buckets.includes(bucket)) && (!dq || v.p.name.toLowerCase().includes(dq) || v.p.city.toLowerCase().includes(dq) || v.p.phone.replace(/\s/g, '').includes(dq.replace(/\s/g, ''))))
    // live members first, then the sample clients (owner 2026-12-03)
    return l.sort((a, b) => Number(src.isLive(b.p.id)) - Number(src.isLive(a.p.id)) || a.p.name.localeCompare(b.p.name))
  }, [views, bucket, dq]) // eslint-disable-line react-hooks/exhaustive-deps
  const firstSample = src.live ? list.findIndex((v) => !src.isLive(v.p.id)) : -1
  const filter = BUCKETS.find((b) => b.v === bucket && b.v !== 'all')
  const clear = () => { setBucket('all'); history.replaceState(null, '', '#/people') }

  const [limit, setLimit] = useState(40)
  useEffect(() => setLimit(40), [bucket, dq])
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
      {filter && <button type="button" className="cl-filter" onClick={clear}>Showing: {filter.label} <span>{list.length}</span><X size={14} aria-hidden /><span className="sr-only">, show everyone</span></button>}

      {list.length === 0 && <Empty img="owl-read" title={dq ? `No one matches “${q}”` : 'No one here right now'} body={dq ? 'Try a first name, a city, or the last digits of a phone number. Or add them now.' : 'This list is empty.'} action={dq && !src.live ? <button className="btn btn-primary" onClick={() => sheets.addPerson('profile')}><UserPlus size={16} /> Add a new person</button> : undefined} />}

      <ul className="cl-list">
        {list.slice(0, limit).map((v, i) => (<Fragment key={v.p.id}>
          {i === firstSample && <li className="cl-sample-head" aria-hidden><span>Sample clients</span><small>Demo data to try every screen. Not real people.</small></li>}
          <m.li className={'client-row' + (src.live && !src.isLive(v.p.id) ? ' is-sample' : '')} initial={i < 14 ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 14) * 0.02, duration: 0.2 }}>
            <button className="cl-hit" onClick={() => go(`/people/${v.p.id}${tabFor(bucket)}`)}>
              <Avatar name={v.p.name} size={46} layoutId={`av-${v.p.id}`} />
              <span className="cl-main"><b>{v.p.name}</b><small>{v.p.city ? `${v.p.city} · ` : ''}<TypeBadge service={v.service} /></small></span>
            </button>
            <RefChip p={v.p} small />
          </m.li>
        </Fragment>))}
      </ul>
      {limit < list.length && <div ref={sentinel} className="sentinel" aria-hidden />}
    </div>
  )
}

/** From a remedy group (missed, ending, on a remedy) open the person's Remedy tab; everywhere else the Overview. */
function tabFor(b: Bucket) { return b === 'missing' || b === 'ending7' || b === 'ending14' || b === 'remedy' ? '?remedy' : '' }
