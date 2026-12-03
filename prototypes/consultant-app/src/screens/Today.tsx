/**
 * @screens CN-03 Today, v7 (owner 2026-12-03: "Today will have these things only"):
 *   1. Three squares: appointments today (ring: done of total), today's revenue, new appointment requests
 *   2. In focus: the people who come today, photo first, name, type. Done ones sink to the end with their rating and
 *      review, or a button that sends the automatic WhatsApp asking for one
 *   3. Activity today: how many took their drops, logged a feeling, left a review (one bar each)
 *   4. Revenue today: what brought it (by kind, then the top items)
 * Spec: design/v7-consultant/SPEC.md
 */
import { useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Bell, CalendarDays, CalendarPlus, Check, ChevronRight, Droplet, Heart, Inbox, IndianRupee, Link2, MapPin, MessageCircle, Phone, Play, Plus, Star, Video, Library } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, Avatar, CountUp, Sheet, go, spring, useMedia, useToast } from '../ui/kit'
import { TypeBadge } from '../ui/bits'
import { useSheets, waLink } from './Sheets'
import { personView, remedyBoard } from '../lib/derive'
import { todaySales, PRODUCT_IMG } from '../data/finance'
import { fmtDay, greeting, relative, inr } from '../lib/time'
import { DAY, startOfDay } from '../data/seed'
import type { Appt } from '../data/types'

const EASE = [0.22, 1, 0.36, 1] as const
const ORDER: Record<Appt['status'], number> = { in_session: 0, checked_in: 1, confirmed: 2, awaiting_payment: 3, completed: 4, no_show: 5 }
const fin = (a: Appt) => a.status === 'completed' || a.status === 'no_show'
const rise = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease: EASE, delay: 0.05 + i * 0.07 } })

export default function Today() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const sheets = useSheets()
  const today = startOfDay(now)
  const todays = useMemo(() => s.appts.filter((a) => startOfDay(a.start) === today && a.status !== 'awaiting_payment').sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.start - b.start), [s.appts, today])
  const done = todays.filter(fin).length
  const live = todays.find((a) => a.status === 'in_session')
  const next = live ?? todays.find((a) => a.status === 'checked_in') ?? todays.find((a) => a.status === 'confirmed')
  const unread = s.notices.filter((n) => n.at > s.readUpTo && !n.seen).length
  const sales = useMemo(() => todaySales(s.appts, s.people, now), [s.appts, s.people, now])
  const wide = useMedia('(min-width: 1000px)')
  const [sheet, setSheet] = useState<'revenue' | 'requests' | null>(null)

  const sub = todays.length === 0 ? 'No appointments today. A good day for follow-ups.'
    : !next ? `All ${todays.length} appointments done. Thank you for today.`
    : live ? `You're with ${person.get(live.personId)?.first} now.`
    : `Next: ${person.get(next.personId)?.name}.`
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const focus = <InFocus todays={todays} next={next} />
  const side = <><ActivityToday /><RevenueToday sales={sales} onAll={() => setSheet('revenue')} /></>
  return (
    <div className="screen today t7">
      <div className="t7-head">
        <AppHeader>
          <m.button className="icon-btn td-kb-btn" onClick={() => go('/knowledge')} whileTap={{ scale: 0.94 }} aria-label="Knowledge base"><Library size={20} /></m.button>
          <m.button className="icon-btn" onClick={sheets.share} whileTap={{ scale: 0.94 }} aria-label="Share my link"><Link2 size={20} /></m.button>
          <button className="icon-btn" aria-label={`Updates${unread ? `, ${unread} new` : ''}`} onClick={sheets.notices}>
            <Bell size={20} />
            <AnimatePresence>{unread > 0 && <m.span className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>{unread}</m.span>}</AnimatePresence>
          </button>
        </AppHeader>

        <div className="t7-hello">
          <p className="eyebrow">{fmtDay(now)}</p>
          <h1 className="hello">{greeting(now)}, Jitendra Khimlani</h1>
          <p className="hello-sub">{sub}</p>
        </div>
      </div>

      {/* 1. three squares */}
      <section className="t7-stats" aria-label="Today in numbers">
        <m.button type="button" className="t7-tile tile-blue" {...rise(0)} onClick={() => scrollTo('in-focus')} aria-label={`${done} of ${todays.length} appointments done today. See who`}>
          <span className="t7-tile-k">Appointments</span>
          <DoneRing done={done} total={todays.length} />
          <span className="t7-tile-s">{todays.length === 0 ? 'none today' : done === todays.length ? 'all done' : `${todays.length - done} to go`}</span>
        </m.button>
        <CalTile />
        <m.button type="button" className="t7-tile tile-mint" {...rise(2)} onClick={() => scrollTo('revenue-today')} aria-label={`Revenue today ${inr(sales.total)}. See what brought it`}>
          <span className="t7-tile-k">Revenue today</span>
          <span className="t7-tile-ic" aria-hidden><IndianRupee size={18} /></span>
          <b className="t7-tile-n"><CountUp to={sales.total} format={(n) => inr(Math.round(n))} /></b>
          <span className="t7-tile-s">{sales.lines.length} {sales.lines.length === 1 ? 'sale' : 'sales'}</span>
        </m.button>
        <m.button type="button" className="t7-tile tile-peach" {...rise(3)} onClick={() => setSheet('requests')} aria-label={`${s.requests.length} appointment requests waiting. Open`}>
          <span className="t7-tile-k">New requests</span>
          <span className="t7-tile-ic" aria-hidden><Inbox size={18} /></span>
          <b className="t7-tile-n"><CountUp to={s.requests.length} /></b>
          <span className="t7-tile-s">{s.requests.length ? 'waiting for a time' : 'none waiting'}</span>
        </m.button>
      </section>

      {wide ? <div className="t7-cols"><div>{focus}</div><div>{side}</div></div> : <>{focus}{side}</>}

      <Sheet open={sheet === 'revenue'} onClose={() => setSheet(null)} label="Revenue today">{sheet === 'revenue' && <RevenueBody sales={sales} />}</Sheet>
      <Sheet open={sheet === 'requests'} onClose={() => setSheet(null)} label="New requests">{sheet === 'requests' && <Requests />}</Sheet>
    </div>
  )
}

/** owner 2026-12-03: "Calendar beside today's appointments: the number of appointments on the coming days". */
function CalTile() {
  const { s, now } = useStore()
  const sheets = useSheets()
  const t0 = startOfDay(now)
  const days = Array.from({ length: 5 }, (_, i) => t0 + (i + 1) * DAY)
  const counts = days.map((d) => s.appts.filter((a) => a.start >= d && a.start < d + DAY && a.status !== 'no_show').length)
  const week = s.appts.filter((a) => a.start >= t0 + DAY && a.start < t0 + 8 * DAY && a.status !== 'no_show').length
  const max = Math.max(1, ...counts)
  return (
    <m.button type="button" className="t7-tile tile-lilac t7-cal" {...rise(1)} onClick={() => sheets.calendar()} aria-label={`Calendar: ${week} appointments in the next 7 days. Open`}>
      <span className="t7-tile-k">Calendar</span>
      <span className="t7-cal-days" aria-hidden>
        {days.map((d, i) => (
          <span key={d} className="t7-cal-d">
            <small>{new Intl.DateTimeFormat('en-IN', { weekday: 'narrow' }).format(d)}</small>
            <i style={{ height: `${counts[i] ? 22 + 78 * (counts[i] / max) : 10}%` }} className={counts[i] ? '' : 'is-zero'} />
            <b>{counts[i]}</b>
          </span>
        ))}
      </span>
      <span className="t7-tile-s">{week} in the next 7 days</span>
    </m.button>
  )
}

/** Appointments ring: done out of today's total, the count in the middle. */
function DoneRing({ done, total }: { done: number; total: number }) {
  const r = 26, c = 2 * Math.PI * r
  const pct = total ? done / total : 0
  return (
    <span className="t7-ring" aria-hidden>
      <svg viewBox="0 0 64 64" width="64" height="64">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="7" />
        <m.circle cx="32" cy="32" r={r} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" transform="rotate(-90 32 32)"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(pct, total ? 0.02 : 0)) }} transition={{ duration: 1.1, ease: EASE, delay: 0.3 }} />
      </svg>
      <b><CountUp to={done} /><small>/{total}</small></b>
    </span>
  )
}

// ---------------------------------------------------------------- 2. in focus: today's people, photo first
function InFocus({ todays, next }: { todays: Appt[]; next?: Appt }) {
  const { s, dispatch, now } = useStore()
  const { person } = useIndex()
  const sheets = useSheets()
  const toast = useToast()
  const today = startOfDay(now)
  const list = [...todays].sort((a, b) => Number(fin(a)) - Number(fin(b)))
  const asked = (pid: string) => s.mkt.nudges.some((n) => n.personId === pid && n.kind === 'review' && n.at >= today)
  const ask = (a: Appt) => {
    const p = person.get(a.personId)!
    dispatch({ type: 'nudge', personIds: [p.id], kind: 'review', now: Date.now() })
    toast(`WhatsApp sent to ${p.first}: "Thank you for today 🙏 How did you feel? Tap to leave a review."`)
  }
  return (
    <section className="block t7-focus" id="in-focus" aria-label="In focus today">
      <div className="block-head">
        <h2>In focus</h2>
        <span className="tl-head-acts">
          <button className="btn btn-primary btn-sm new-btn" onClick={() => sheets.newAppt()} aria-label="New appointment"><Plus size={16} aria-hidden /> New</button>
        </span>
      </div>
      {todays.length === 0 && <div className="t7-empty"><img src="./img/owl-read-160.webp" alt="" width={80} height={80} /><p><b>A quiet day</b><span>No one booked today. Requests from the app show in the orange square.</span></p></div>}
      <ul className="t7-people">
        {list.map((a, i) => {
          const p = person.get(a.personId)!
          const isDone = fin(a)
          const state = a.status === 'checked_in' ? { cls: 'teal', text: a.mode === 'online' ? 'Joined' : 'Arrived' }
            : a.status === 'in_session' ? { cls: 'blue', text: 'In session' }
            : a.status === 'no_show' ? { cls: 'coral', text: "Didn't come" }
            : a === next ? { cls: 'sky', text: 'Next' } : null
          let action: JSX.Element | null = null
          if (a.status === 'confirmed' || a.status === 'checked_in') action = <m.button className={'btn btn-sm ' + (a.status === 'checked_in' ? 'btn-primary' : 'btn-quiet')} whileTap={{ scale: 0.95 }} onClick={() => go(`/session/${a.id}`)} aria-label={`Start ${p.first}'s session`}><Play size={16} aria-hidden /><span className="td-act-t">Start</span></m.button>
          else if (a.status === 'in_session') action = <m.button className="btn btn-primary btn-sm" whileTap={{ scale: 0.95 }} onClick={() => go(`/session/${a.id}`)} aria-label={`Open ${p.first}'s live session`}><Play size={16} aria-hidden /><span className="td-act-t">Open</span></m.button>
          else if (a.status === 'completed' && !a.remedy && a.service === 'bach') action = <m.button className="btn btn-primary btn-sm" whileTap={{ scale: 0.95 }} onClick={() => sheets.remedy(a.id)} aria-label={`Give ${p.first}'s remedy`}><Droplet size={16} aria-hidden /><span className="td-act-t">Remedy</span></m.button>
          return (
            <m.li key={a.id} layout className={'t7-person' + (isDone ? ' is-done' : '') + (a.status === 'in_session' ? ' is-live' : '')} {...rise(i + 3)}>
              <div className="t7-p-top">
                <span className="t7-p-photo"><Avatar name={p.name} size={64} />{isDone && a.status === 'completed' && <span className="fn-tick" role="img" aria-label="Done"><Check size={12} strokeWidth={3.5} aria-hidden /></span>}</span>
                <div className="t7-p-main">
                  <button className="td-card-hit t7-p-name" onClick={() => sheets.session(a.id)} aria-label={`${p.name}. Open the appointment`}>{p.name}</button>
                  <span className="t7-p-meta"><TypeBadge service={a.service} kind={a.kind} />{state && <span className={`state state-${state.cls}`}>{state.cls === 'teal' && <Check size={13} strokeWidth={3} aria-hidden />}{state.text}</span>}</span>
                </div>
                {action && <div className="td-card-acts">{action}</div>}
              </div>
              {a.status === 'completed' && (a.rating
                ? <div className="t7-review"><span className="t7-stars" role="img" aria-label={`Rated ${a.rating} of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= a.rating! ? 'on' : ''} aria-hidden />)}</span>{a.feedback && <q>{a.feedback}</q>}</div>
                : asked(p.id)
                  ? <p className="t7-asked"><Check size={14} strokeWidth={3} aria-hidden /> Review asked on WhatsApp</p>
                  : <m.button type="button" className="t7-ask" whileTap={{ scale: 0.97 }} onClick={() => ask(a)}><MessageCircle size={16} aria-hidden /> Ask {p.first} for a review on WhatsApp</m.button>)}
            </m.li>
          )
        })}
      </ul>
    </section>
  )
}

// ---------------------------------------------------------------- 3. activity today
export function useActivityToday() {
  const { s, now } = useStore()
  const { byPerson } = useIndex()
  return useMemo(() => {
    const today = startOfDay(now)
    const views = s.people.filter((p) => !p.archived).map((p) => personView(p, byPerson.get(p.id), now))
    const on = remedyBoard(views, now).on.map((v) => v.p)
    const drops = on.filter((p) => p.drops?.some((d) => d.day === today && d.taken))
    const appUsers = s.people.filter((p) => !p.archived && p.app?.installed)
    const moods = appUsers.filter((p) => p.moods.some((m) => startOfDay(m.day) === today))
    const doneToday = s.appts.filter((a) => a.status === 'completed' && startOfDay(a.start) === today)
    const reviews = doneToday.filter((a) => a.rating)
    return [
      { key: 'drops', icon: Droplet, cls: 'teal', label: 'took their drops', n: drops.length, of: on.length, who: drops.map((p) => p.name), to: '/people?remedy' },
      { key: 'moods', icon: Heart, cls: 'rose', label: 'logged a feeling', n: moods.length, of: appUsers.length, who: moods.map((p) => p.name), to: '/activity' },
      { key: 'reviews', icon: Star, cls: 'gold', label: 'left a review', n: reviews.length, of: doneToday.length, who: reviews.map((a) => s.people.find((p) => p.id === a.personId)?.name ?? ''), to: '/marketing' },
    ]
  }, [s.people, s.appts, byPerson, now])
}

function ActivityToday() {
  const rows = useActivityToday()
  return (
    <section className="block t7-act" aria-label="Activity today">
      <div className="block-head"><h2>Activity today</h2><button className="link" onClick={() => go('/activity')}>See all <ChevronRight size={14} aria-hidden /></button></div>
      <div className="card t7-act-card">
        <ul>
          {rows.map((r, i) => (
            <li key={r.key}>
              <button type="button" className="t7-act-row" onClick={() => go(r.to)} aria-label={`${r.n} of ${r.of} ${r.label}. See who`}>
                <span className={`t7-act-ic c-${r.cls}`} aria-hidden><r.icon size={18} /></span>
                <span className="t7-act-main">
                  <span className="t7-act-top"><b><CountUp to={r.n} /><small>/{r.of}</small></b><span>{r.label}</span></span>
                  <span className="t7-track"><m.i className={`f-${r.cls}`} initial={{ width: 0 }} animate={{ width: `${r.of ? Math.max(r.n ? 4 : 0, (r.n / r.of) * 100) : 0}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.1 }} /></span>
                </span>
                <span className="t7-faces" aria-hidden>{r.who.slice(0, 3).map((n) => <Avatar key={n} name={n} size={26} />)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- 4. revenue today: what brought it
const SRC = { consultations: { label: 'Sessions', cls: 'blue' }, remedies: { label: 'Remedies', cls: 'teal' }, shop: { label: 'Products', cls: 'coral' } } as const
function RevenueToday({ sales, onAll }: { sales: ReturnType<typeof todaySales>; onAll: () => void }) {
  const bySrc = (Object.keys(SRC) as (keyof typeof SRC)[]).map((k) => ({ k, amount: sales.lines.filter((l) => l.source === k).reduce((t, l) => t + l.amount, 0) })).filter((x) => x.amount > 0)
  const top = sales.byProduct.slice(0, 4)
  return (
    <section className="block t7-rev" id="revenue-today" aria-label="Revenue today">
      <div className="block-head"><h2>Revenue today</h2>{sales.lines.length > 0 && <button className="link" onClick={onAll}>By client <ChevronRight size={14} aria-hidden /></button>}</div>
      <div className="card t7-rev-card">
        <p className="t7-rev-total"><b><CountUp to={sales.total} format={(n) => inr(Math.round(n))} /></b><span>from {sales.lines.length} {sales.lines.length === 1 ? 'sale' : 'sales'}</span></p>
        {sales.total > 0 && <>
          <div className="t7-split" role="img" aria-label={bySrc.map((x) => `${SRC[x.k].label} ${inr(x.amount)}`).join(', ')}>
            {bySrc.map((x, i) => <m.i key={x.k} className={`f-${SRC[x.k].cls}`} initial={{ flexGrow: 0 }} animate={{ flexGrow: x.amount }} transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.08 }} />)}
          </div>
          <ul className="t7-legend">{bySrc.map((x) => <li key={x.k}><i className={`f-${SRC[x.k].cls}`} aria-hidden />{SRC[x.k].label}<b>{inr(x.amount)}</b></li>)}</ul>
          <ul className="t7-top">
            {top.map((g) => (
              <li key={g.key}>
                <span className={`t7-top-img src-${g.lines[0].source}`} aria-hidden>{PRODUCT_IMG[g.key] ? <img src={PRODUCT_IMG[g.key]} alt="" loading="lazy" /> : g.lines[0].source === 'consultations' ? <CalendarDays size={18} /> : <Droplet size={18} />}</span>
                <span className="t7-top-main"><b>{g.lines[0].name}</b><small>{g.units} × {inr(Math.round(g.amount / Math.max(1, g.units)))}</small></span>
                <b className="t7-top-amt">{inr(g.amount)}</b>
              </li>
            ))}
          </ul>
        </>}
        {sales.total === 0 && <p className="muted small">No sales yet today. Sessions, remedies and products show here as they happen.</p>}
      </div>
    </section>
  )
}

function RevenueBody({ sales }: { sales: ReturnType<typeof todaySales> }) {
  const { person } = useIndex()
  const groups = sales.byClient
  const max = Math.max(1, ...groups.map((g) => g.amount))
  return (
    <div className="rev">
      <p className="eyebrow">Revenue today, by client</p>
      <h3 className="rev-total"><CountUp to={sales.total} format={(n) => inr(Math.round(n))} /></h3>
      <ul className="rev-list">
        {groups.map((g, i) => {
          const p = g.key !== 'walk-in' ? person.get(g.key) : undefined
          return (
            <m.li key={g.key} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
              <button type="button" className="rev-row" disabled={!p} onClick={() => p && go(`/people/${p.id}`)}>
                {p ? <Avatar name={p.name} size={36} /> : <span className={`rev-dot src-${g.lines[0].source}`} aria-hidden />}
                <span className="rev-main"><b>{p?.name ?? 'Walk-in or online shop'}</b><small>{g.lines.map((l) => l.name).filter((x, k, arr) => arr.indexOf(x) === k).join(', ')}</small>
                  <span className="rev-bar"><m.i initial={{ width: 0 }} animate={{ width: `${(g.amount / max) * 100}%` }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 + i * 0.04 }} /></span>
                </span>
                <span className="rev-amt">{inr(g.amount)}</span>
              </button>
            </m.li>
          )
        })}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- new requests (opened from the orange square)
function Requests() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const sheets = useSheets()
  const list = [...s.requests].sort((a, b) => a.at - b.at)
  return (
    <section id="leads" aria-label="New requests">
      <h3 className="sheet-title">New requests <span className="count-pill">{list.length}</span></h3>
      <p className="muted small">People who asked for an appointment in the app. Call or WhatsApp, then assign a time.</p>
      {list.length === 0 && <p className="muted small">No one waiting. New requests from the app show here.</p>}
      <ul className="req-list">
        <AnimatePresence initial={false}>
          {list.map((r, i) => {
            const p = person.get(r.personId)!
            return (
              <m.li key={r.id} className="req" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.35, ease: EASE }}>
                <button className="req-who" onClick={() => go(`/people/${p.id}`)}>
                  <Avatar name={p.name} size={42} />
                  <span className="req-main">
                    <b>{p.name}</b>
                    <span className="req-meta"><TypeBadge service={r.service} kind={r.kind} />{r.mode === 'online' ? <Video size={12} aria-label="Online" /> : <MapPin size={12} aria-label="In person" />}<span>asked {relative(r.at, now)}</span></span>
                    {r.note && <small className="req-note">“{r.note}”</small>}
                  </span>
                </button>
                <div className="req-acts">
                  <a className="icon-btn sm" href={`tel:${p.phone.replace(/\s/g, '')}`} aria-label={`Call ${p.first}`}><Phone size={16} /></a>
                  <a className="icon-btn sm wa" href={waLink(p.phone, `Namaste ${p.first} 🙏 This is BeWise. Thank you for asking for an appointment with Jitendra Khimlani. When would suit you?`)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${p.first}`}><MessageCircle size={16} /></a>
                  <button className="tdl-act act-in" onClick={() => sheets.assign(r.id)}><CalendarPlus size={14} /> Assign</button>
                </div>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </section>
  )
}
