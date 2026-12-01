/**
 * @screens CN-03 Today (owner 2026-12-01, simplified):
 *   1. Progress: appointments done today out of the day's total, with the leads waiting (people who asked for an appointment)
 *   2. Two numbers: today's appointments and today's revenue (tap → which products and clients brought it)
 *   3. Today's appointments as simple cards: names, no times (his timings are never fixed), one action each
 *   4. Leads: people asking for an appointment (call, WhatsApp, assign a time)
 *   5. Missed their remedy · Remedy about to end (automatic WhatsApp reminder)
 */
import { useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Bell, CalendarDays, CalendarPlus, Check, ChevronRight, Droplet, IndianRupee, Link2, MapPin, MessageCircle, Phone, Play, Plus, Send, UserCheck, Users, Video, Library } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { AppHeader, Avatar, CountUp, Empty, MoodFace, Segmented, Sheet, go, softSpring, spring, useMedia, useToast } from '../ui/kit'
import { FeelingChips, FlowerStack } from '../ui/art'
import { TypeBadge } from '../ui/bits'
import { useSheets, waLink } from './Sheets'
import { adherence, personView, remedyBoard, type PersonView } from '../lib/derive'
import { endingText } from '../lib/marketing'
import { todaySales } from '../data/finance'
import { fmtDay, greeting, relative, inr } from '../lib/time'
import { startOfDay } from '../data/seed'
import type { Appt } from '../data/types'

const EASE = [0.22, 1, 0.36, 1] as const
const ORDER: Record<Appt['status'], number> = { in_session: 0, checked_in: 1, confirmed: 2, awaiting_payment: 3, completed: 4, no_show: 5 }

export default function Today() {
  const { s, now } = useStore()
  const { person, byPerson } = useIndex()
  const sheets = useSheets()
  const today = startOfDay(now)
  const todays = useMemo(() => s.appts.filter((a) => startOfDay(a.start) === today && a.status !== 'awaiting_payment').sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.start - b.start), [s.appts, today])
  const done = todays.filter((a) => a.status === 'completed' || a.status === 'no_show').length
  const live = todays.find((a) => a.status === 'in_session')
  const next = live ?? todays.find((a) => a.status === 'checked_in') ?? todays.find((a) => a.status === 'confirmed')
  const unread = s.notices.filter((n) => n.at > s.readUpTo && !n.seen).length
  const views = useMemo(() => s.people.map((p) => personView(p, byPerson.get(p.id), now)), [s.people, byPerson, now])
  const board = useMemo(() => remedyBoard(views, now), [views, now])
  const sales = useMemo(() => todaySales(s.appts, s.people, now), [s.appts, s.people, now])
  const leads = s.requests.length
  const wide = useMedia('(min-width: 960px)')
  const [revenue, setRevenue] = useState(false)

  const sub = todays.length === 0 ? 'No appointments today. A good day for follow-ups.'
    : !next ? `All ${todays.length} appointments done. Thank you for today.`
    : live ? `You're with ${person.get(live.personId)?.first} now.`
    : `Next: ${person.get(next.personId)?.name}.`
  const pct = todays.length ? done / todays.length : 0
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const list = <TodayList todays={todays} next={next} />
  const rest = <><Leads /><MissedStrip people={board.missing} /><EndingSoon week={board.ending7} next={board.ending14} /></>
  return (
    <div className="screen today">
      <AppHeader>
        <m.button className="icon-btn td-kb-btn" onClick={() => go('/knowledge')} whileTap={{ scale: 0.94 }} aria-label="Knowledge base"><Library size={20} /></m.button>
        <m.button className="icon-btn" onClick={sheets.share} whileTap={{ scale: 0.94 }} aria-label="Share my link"><Link2 size={20} /></m.button>
        <button className="icon-btn" aria-label={`Updates${unread ? `, ${unread} new` : ''}`} onClick={sheets.notices}>
          <Bell size={20} />
          <AnimatePresence>{unread > 0 && <m.span className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>{unread}</m.span>}</AnimatePresence>
        </button>
      </AppHeader>

      <m.p className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{fmtDay(now)}</m.p>
      <m.h1 className="hello" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>{greeting(now)}, Jitendra Khimlani</m.h1>
      <p className="hello-sub">{sub}</p>

      {/* 1. progress */}
      <m.section className="td-progress" aria-label="Today's progress" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <div className="td-prog-top">
          <div><small>Appointments done</small><b><CountUp to={done} /><span className="td-of"> of {todays.length}</span></b></div>
          <button type="button" className="td-leads" onClick={() => scrollTo('leads')} aria-label={`${leads} leads waiting`}>
            <Users size={16} aria-hidden /><b><CountUp to={leads} /></b><span>{leads === 1 ? 'lead' : 'leads'}</span>
          </button>
        </div>
        <div className="td-bar" role="progressbar" aria-valuemin={0} aria-valuemax={todays.length} aria-valuenow={done} aria-label={`${done} of ${todays.length} appointments done`}>
          <m.i initial={{ width: 0 }} animate={{ width: `${Math.max(pct * 100, todays.length ? 3 : 0)}%` }} transition={{ duration: 1.1, ease: EASE, delay: 0.25 }} />
        </div>
        <p className="td-prog-foot">{todays.length === 0 ? 'Nothing booked today' : pct === 1 ? 'Every appointment done 🌸' : `${todays.length - done} still to come`}</p>
      </m.section>

      {/* 2. two numbers */}
      <div className="td-stats">
        <m.button type="button" className="td-stat" onClick={() => scrollTo('today-list')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.08 }} whileTap={{ scale: 0.97 }}>
          <span className="td-stat-ic" aria-hidden><CalendarDays size={18} /></span>
          <b><CountUp to={todays.length} /></b><small>Today's appointments</small>
        </m.button>
        <m.button type="button" className="td-stat td-stat-money" onClick={() => setRevenue(true)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.14 }} whileTap={{ scale: 0.97 }} aria-label={`Revenue today ${inr(sales.total)}. See where it came from`}>
          <span className="td-stat-ic" aria-hidden><IndianRupee size={18} /></span>
          <b><CountUp to={sales.total} format={(n) => inr(Math.round(n))} /></b><small>Revenue today <ChevronRight size={13} aria-hidden /></small>
        </m.button>
      </div>

      {wide ? <div className="today-cols"><div>{list}</div><div>{rest}</div></div> : <>{list}{rest}</>}

      {todays.length === 0 && s.requests.length === 0 && <Empty img="owl-read" title="A quiet day" body="Nothing booked and no one waiting. A good day to message clients whose remedy is ending." action={<button className="btn btn-quiet" onClick={() => go('/dashboard')}>Open the dashboard</button>} />}

      <Sheet open={revenue} onClose={() => setRevenue(false)} label="Revenue today">
        {revenue && <RevenueBody sales={sales} />}
      </Sheet>
    </div>
  )
}

// ---------------------------------------------------------------- revenue today: by product / by client
function RevenueBody({ sales }: { sales: ReturnType<typeof todaySales> }) {
  const { person } = useIndex()
  const [by, setBy] = useState<'product' | 'client'>('product')
  const groups = by === 'product' ? sales.byProduct : sales.byClient
  const max = Math.max(1, ...groups.map((g) => g.amount))
  return (
    <div className="rev">
      <p className="eyebrow">Revenue today</p>
      <h3 className="rev-total"><CountUp to={sales.total} format={(n) => inr(Math.round(n))} /></h3>
      <p className="muted small">{sales.lines.length} {sales.lines.length === 1 ? 'sale' : 'sales'} so far today</p>
      <Segmented id="rev-by" value={by} onChange={setBy} options={[{ value: 'product', label: 'By product' }, { value: 'client', label: 'By client' }]} />
      {groups.length === 0 && <p className="muted small">No sales yet today.</p>}
      <ul className="rev-list">
        {groups.map((g, i) => {
          const p = by === 'client' && g.key !== 'walk-in' ? person.get(g.key) : undefined
          const label = by === 'product' ? g.lines[0].name : p?.name ?? 'Walk-in or online shop'
          const sub = by === 'product'
            ? `${g.units} ${g.units === 1 ? 'sold' : 'sold'}${g.lines.some((l) => l.personId) ? ` · ${[...new Set(g.lines.map((l) => person.get(l.personId ?? '')?.first).filter(Boolean))].slice(0, 3).join(', ')}` : ''}`
            : g.lines.map((l) => l.name).filter((x, k, arr) => arr.indexOf(x) === k).join(', ')
          return (
            <m.li key={`${by}-${g.key}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
              <button type="button" className="rev-row" disabled={!p} onClick={() => p && go(`/people/${p.id}`)}>
                {p ? <Avatar name={p.name} size={36} /> : <span className={`rev-dot src-${g.lines[0].source}`} aria-hidden />}
                <span className="rev-main"><b>{label}</b><small>{sub}</small>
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

// ---------------------------------------------------------------- 3. today's appointments: simple cards, names only
function TodayList({ todays, next }: { todays: Appt[]; next?: Appt }) {
  const { person, byPerson } = useIndex()
  const { dispatch } = useStore()
  const sheets = useSheets()
  const toast = useToast()
  return (
    <section className="block today-list" id="today-list" aria-label="Today's appointments">
      <div className="block-head">
        <h2>Appointments</h2>
        <span className="tl-head-acts">
          <button className="link link-ic" onClick={sheets.calendar} aria-label="Calendar"><CalendarDays size={16} aria-hidden /> <span className="hide-xs">Calendar</span></button>
          <button className="btn btn-primary btn-sm new-btn" onClick={() => sheets.newAppt()} aria-label="New appointment"><Plus size={16} aria-hidden /> New</button>
        </span>
      </div>
      {todays.length === 0 && <p className="muted small">None booked.</p>}
      <ul className="td-cards">
        {todays.map((a, i) => {
          const p = person.get(a.personId)!
          const fin = a.status === 'completed' || a.status === 'no_show'
          const lastTroubling = [...(byPerson.get(p.id) ?? [])].reverse().find((x) => x.start < a.start && x.troubling)?.troubling
          const feelings = a.feelings ?? a.troubling ?? lastTroubling ?? []
          let action: JSX.Element | null = null
          if (a.status === 'confirmed') action = <>
            <m.button className="btn btn-quiet btn-sm" whileTap={{ scale: 0.95 }} onClick={() => { dispatch({ type: 'checkIn', apptId: a.id }); toast(`${p.first} ${a.mode === 'online' ? 'has joined' : 'has arrived'}. Start when you're ready.`) }}><UserCheck size={16} aria-hidden /> Check in</m.button>
            <m.button className="btn btn-quiet btn-sm" whileTap={{ scale: 0.95 }} onClick={() => go(`/session/${a.id}`)}><Play size={16} aria-hidden /> Start</m.button>
          </>
          else if (a.status === 'checked_in') action = <m.button className="btn btn-primary btn-sm" whileTap={{ scale: 0.95 }} onClick={() => go(`/session/${a.id}`)}><Play size={16} aria-hidden /> Start</m.button>
          else if (a.status === 'in_session') action = <m.button className="btn btn-primary btn-sm" whileTap={{ scale: 0.95 }} onClick={() => go(`/session/${a.id}`)}><Play size={16} aria-hidden /> Open</m.button>
          else if (a.status === 'completed' && !a.remedy && a.service === 'bach') action = <m.button className="btn btn-primary btn-sm" whileTap={{ scale: 0.95 }} onClick={() => sheets.remedy(a.id)}><Droplet size={16} aria-hidden /> Give remedy</m.button>
          const state = a.status === 'checked_in' ? { cls: 'teal', text: a.mode === 'online' ? 'Joined' : 'Arrived' }
            : a.status === 'in_session' ? { cls: 'blue', text: 'In session' }
            : a.status === 'completed' ? { cls: 'done', text: 'Done' }
            : a.status === 'no_show' ? { cls: 'coral', text: "Didn't come" }
            : a === next ? { cls: 'sky', text: 'Next' } : null
          return (
            <m.li key={a.id} className={'td-card' + (fin ? ' is-fin' : '') + (a.status === 'in_session' ? ' is-live' : '')} layout
              initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.12 + i * 0.06, duration: 0.4, ease: EASE }}>
              <button className="td-card-hit" onClick={() => sheets.session(a.id)}>
                <Avatar name={p.name} size={46} mood={p.moods.at(-1)?.mood} />
                <span className="td-card-main">
                  <span className="td-card-name">{p.name}</span>
                  <span className="td-card-meta"><TypeBadge service={a.service} kind={a.kind} />{a.mode === 'online' ? <Video size={14} aria-label="Online" /> : <MapPin size={14} aria-label="In person" />}</span>
                </span>
                {state && <span className={`state state-${state.cls}`}>{(state.cls === 'done' || state.cls === 'teal') && <Check size={13} strokeWidth={3} aria-hidden />}{state.text}</span>}
              </button>
              {feelings.length > 0 && !fin && <FeelingChips items={feelings} size="sm" />}
              {fin && a.remedy && <span className="tl-blend"><FlowerStack flowers={a.remedy.flowers} size={24} /><span className="muted small">Remedy given</span></span>}
              {!fin && a.mode === 'online' && !a.meetingUrl && <button className="form-miss" onClick={() => sheets.session(a.id)}><Link2 size={15} aria-hidden /> Add the video link</button>}
              {action && <div className="td-card-acts">{action}</div>}
            </m.li>
          )
        })}
      </ul>
    </section>
  )
}

// ---------------------------------------------------------------- 4. leads: people who asked for an appointment
function Leads() {
  const { s, now } = useStore()
  const { person } = useIndex()
  const sheets = useSheets()
  const list = [...s.requests].sort((a, b) => a.at - b.at)
  return (
    <section className="block" id="leads" aria-label="Leads">
      <div className="block-head"><h2>Leads <span className="count-pill">{list.length}</span></h2><span className="muted small">Asked for an appointment</span></div>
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

// ---------------------------------------------------------------- 5a. mood board strip: clients who missed their remedy
function MissedStrip({ people }: { people: PersonView[] }) {
  const { now } = useStore()
  if (!people.length) return null
  return (
    <section className="block" aria-label="Missed their remedy">
      <div className="block-head"><h2>Missed their remedy</h2><button className="link" onClick={() => go('/people?missing')}>Mood board <ChevronRight size={14} /></button></div>
      <div className="mood-strip" role="list">
        {people.slice(0, 12).map((v, i) => {
          const a = adherence(v.p, now)
          return (
            <m.button key={v.p.id} role="listitem" className="mood-card" onClick={() => go(`/people/${v.p.id}?remedy`)} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...softSpring, delay: 0.1 + i * 0.04 }} whileTap={{ scale: 0.95 }}>
              {v.latestMood ? <MoodFace mood={v.latestMood} size={56} /> : <Avatar name={v.p.name} size={56} />}
              <b>{v.p.first}</b>
              <small className="miss">Missed {a?.last7Missed ?? 0} of 7 days</small>
            </m.button>
          )
        })}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- 5b. remedies about to end: automatic WhatsApp reminder
function EndingSoon({ week, next }: { week: PersonView[]; next: PersonView[] }) {
  const { s, dispatch, now } = useStore()
  const sheets = useSheets()
  const toast = useToast()
  const [tab, setTab] = useState<'week' | 'next'>('week')
  if (!week.length && !next.length) return null
  const list = tab === 'week' ? week : next
  const reminded = (id: string) => s.mkt.nudges.some((n) => n.personId === id && n.kind === 'ending' && now - n.at < 7 * 864e5)
  const remind = (vs: PersonView[]) => {
    const todo = vs.filter((v) => !reminded(v.p.id))
    if (!todo.length) return
    dispatch({ type: 'nudge', personIds: todo.map((v) => v.p.id), kind: 'ending', now: Date.now() })
    toast(todo.length === 1 ? `WhatsApp reminder sent to ${todo[0].p.first}: "${endingText(todo[0].p.first, todo[0].daysLeft ?? 0).split('.')[0].replace(/^Namaste \S+ 🙏 /, '')}"` : `WhatsApp reminders sent to ${todo.length} clients`)
  }
  const pending = list.filter((v) => !reminded(v.p.id)).length
  return (
    <section className="block" aria-label="Remedy about to end">
      <div className="block-head"><h2>Remedy about to end</h2>{pending > 1 && <button className="link link-ic" onClick={() => remind(list)}><Send size={15} aria-hidden /> Remind all {pending}</button>}</div>
      <div className="mini-seg" role="tablist">
        <button role="tab" aria-selected={tab === 'week'} className={tab === 'week' ? 'on' : ''} onClick={() => setTab('week')}>Within a week <em>{week.length}</em></button>
        <button role="tab" aria-selected={tab === 'next'} className={tab === 'next' ? 'on' : ''} onClick={() => setTab('next')}>In 1–2 weeks <em>{next.length}</em></button>
      </div>
      <ul className="end-cards">
        <AnimatePresence initial={false}>
          {list.map((v, i) => {
            const done = reminded(v.p.id)
            return (
              <m.li key={v.p.id} className="end-card" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
                <button className="end-who" onClick={() => go(`/people/${v.p.id}?remedy`)}>
                  <Avatar name={v.p.name} size={40} mood={v.latestMood} />
                  <span className="row-main"><b>{v.p.name}</b><small className={v.daysLeft! <= 2 ? 'warn' : ''}><Droplet size={12} aria-hidden /> {v.daysLeft === 0 ? 'Ends today' : v.daysLeft === 1 ? 'Ends tomorrow' : `Ends in ${v.daysLeft} days`}</small></span>
                </button>
                <div className="end-acts">
                  {done
                    ? <span className="end-sent"><Check size={14} strokeWidth={3} aria-hidden /> Reminded</span>
                    : <m.button className="btn btn-sm end-wa" whileTap={{ scale: 0.95 }} onClick={() => remind([v])} aria-label={`WhatsApp reminder to ${v.p.first}`}><MessageCircle size={16} aria-hidden /><span className="end-wa-t">Remind</span></m.button>}
                  {!v.next && <button className="icon-btn sm" aria-label={`Book ${v.p.first}`} onClick={() => sheets.newAppt({ personId: v.p.id, service: 'bach' })}><CalendarPlus size={15} /></button>}
                </div>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {list.length === 0 && <p className="muted small">No one in this group.</p>}
      <p className="muted small end-foot">The reminder goes from the BeWise WhatsApp number: “Your Bach flower remedy ends in {list[0]?.daysLeft === 1 ? '1 day' : `${list[0]?.daysLeft ?? 10} days`}…”, with a link to reorder or ask for a follow-up.</p>
    </section>
  )
}
