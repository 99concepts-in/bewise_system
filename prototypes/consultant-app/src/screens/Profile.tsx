/**
 * @screens CN-13 Person + CN-09 Appointment (owner 2026-11-25): one screen, two ways in.
 *   /people/:id      → person header + actions, then sliding tabs
 *   /appt/:apptId    → the appointment card, then the same sliding tabs
 * Tabs (swipe left / right, or tap; remembered in the URL), v7: Overview · Remedy · Sessions · Notes · Lo Shu.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { m, useDragControls, type PanInfo } from 'motion/react'
import { Archive, ArchiveRestore, ArrowLeft, CalendarPlus, MessageCircle, MessageSquare, Phone } from 'lucide-react'
import { useStore } from '../state/store'
import { usePeople } from '../state/people'
import { useLive } from '../state/live'
import { Avatar, Empty, go, softSpring, spring, useToast } from '../ui/kit'
import { TypeBadge } from '../ui/bits'
import { LoShuPanel } from '../ui/loshu'
import { OverviewV6 } from '../ui/overview'
import { JourneyTag, LastSeen } from '../ui/console'
import { ApptCard } from '../ui/apptcard'
import { RefChip } from '../ui/ref'
import { LoShuReading, NotesTab, RemedyTab, SessionsList, TabSummary } from '../ui/persontabs'
import { useSheets, waLink } from './Sheets'
import { personView, type PersonView } from '../lib/derive'
import { ageOn, parseDob } from '../lib/loshu'
import type { PersonTab } from '../lib/summaries'
import { dayLabel, fmtLong, relative } from '../lib/time'
import { DAY, MIN } from '../data/seed'
import type { Person } from '../data/types'

// v7 (owner 2026-12-03: "the people data is too much"): four tabs. Moods live on the Overview (the mood board), and the
// contact details fold away at its end.
const TABS: PersonTab[] = ['overview', 'remedy', 'sessions', 'notes', 'loshu']
const LABEL: Record<PersonTab, string> = { overview: 'Overview', loshu: 'Lo Shu', moods: 'Moods', notes: 'Notes', remedy: 'Remedy', sessions: 'Sessions', about: 'About' }
/** old links (?care) still land somewhere sensible */
const ALIAS: Record<string, PersonTab> = { care: 'remedy', moods: 'overview', about: 'overview' }

export default function Profile({ id, apptId, tab: initialTab }: { id?: string; apptId?: string; tab?: string }) {
  const { s, now } = useStore()
  const src0 = usePeople()
  // signed in: real members are live; the sample clients listed after them behave as demo data
  const src = { ...src0, live: src0.live && !!id && src0.isLive(id) }
  const live = useLive()
  const { person, byPerson } = src
  const sheets = useSheets()
  const appt = apptId && !src.live ? s.appts.find((a) => a.id === apptId) : undefined
  const pid = id ?? appt?.personId
  const p = pid ? person.get(pid) : undefined
  const v = useMemo(() => p && personView(p, byPerson.get(p.id), now), [p, byPerson, now])
  const start = (ALIAS[initialTab ?? ''] ?? initialTab) as PersonTab
  const [tab, setTabState] = useState<PersonTab>(TABS.includes(start) ? start : 'overview')
  const [dir, setDir] = useState(0)
  const barRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Partial<Record<PersonTab, HTMLButtonElement | null>>>({})
  const drag = useDragControls()
  useEffect(() => { tabRefs.current[tab]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }, [tab])
  // live: blends, drops and the shared journal load the first time a member is opened
  useEffect(() => { if (src.live && pid) live.loadMember(pid) }, [src.live, pid]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !v) return <div className="screen"><Empty img="owl-read" title={apptId ? 'Appointment not found' : 'Client not found'} body="It may have been removed from this device's demo data." action={<a className="btn btn-quiet" href="#/people">Back to clients</a>} /></div>

  const base = apptId ? `#/appt/${apptId}` : `#/people/${p.id}`
  const setTab = (t: PersonTab) => {
    if (t === tab) return
    setDir(TABS.indexOf(t) > TABS.indexOf(tab) ? 1 : -1)
    setTabState(t)
    history.replaceState(null, '', `${base}${t === 'overview' ? '' : '?' + t}`)
    const bar = barRef.current
    if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' })
  }
  const step = (d: 1 | -1) => { const i = TABS.indexOf(tab) + d; if (i >= 0 && i < TABS.length) setTab(TABS[i]) }
  const onKey = (e: KeyboardEvent) => {
    const i = TABS.indexOf(tab)
    const next = e.key === 'ArrowRight' ? TABS[(i + 1) % TABS.length] : e.key === 'ArrowLeft' ? TABS[(i + TABS.length - 1) % TABS.length] : e.key === 'Home' ? TABS[0] : e.key === 'End' ? TABS.at(-1)! : null
    if (next) { e.preventDefault(); setTab(next); tabRefs.current[next]?.focus() }
  }
  // swipe between tabs; never steals a drag that starts in a field, a button row that scrolls, or selected text
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable], .no-swipe')) return
    drag.start(e)
  }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x, vx = info.velocity.x
    if (Math.abs(dx) < Math.abs(info.offset.y)) return
    if (dx < -70 || vx < -500) step(1)
    else if (dx > 70 || vx > 500) step(-1)
  }

  // where a new remedy goes: this appointment (once it has started) / a session that just ended / between sessions
  const remedyTarget = (): { apptId?: string; label: string } => {
    if (appt && !appt.remedy && (appt.status === 'in_session' || appt.status === 'completed' || appt.status === 'checked_in')) return { apptId: appt.id, label: 'Create the remedy for this session' }
    const recent = v.past.filter((a) => a.status === 'completed' && !a.remedy && a.service === 'bach' && now - a.start < 2 * DAY).at(-1)
    if (!appt && recent) return { apptId: recent.id, label: `Create the remedy for ${dayLabel(recent.start, now).toLowerCase()}'s session` }
    return { label: v.blend ? 'Create a new remedy' : 'Create the first remedy' }
  }
  const target = remedyTarget()
  const createRemedy = () => sheets.newRemedy(p.id, target.apptId)

  return (
    <div className={'screen profile' + (apptId ? ' is-appt' : '')}>
      <header className="topbar">
        <button className="icon-btn" onClick={() => history.length > 1 ? history.back() : (location.hash = apptId ? '/' : '/people')} aria-label="Back"><ArrowLeft size={20} /></button>
        {apptId && <span className="topbar-title">Appointment</span>}
      </header>

      {/* tablet landscape and wider (owner 2026-12-01): the appointment or the person on the left, the tabs on the right */}
      {/* owner 2026-12-03: a person's page has the photo and name on top and all the data below, full width;
          an appointment keeps the card beside the tabs on wide screens */}
      <div className={'pf-split' + (appt ? '' : ' is-person')}>
      <div className="pf-side">{appt ? <ApptCard a={appt} v={v} api={sheets} onRemedy={createRemedy} /> : <PersonHead p={p} v={v} now={now} live={src.live} />}</div>
      <div className="pf-content">

      <div className="pf-tabs" ref={barRef}>
        <div className="pf-tablist" role="tablist" aria-label={`${p.first}'s details`} onKeyDown={onKey}>
          {TABS.map((t) => (
            <button key={t} ref={(el) => { tabRefs.current[t] = el }} role="tab" type="button" id={`tab-${t}`} aria-selected={tab === t} aria-controls={`panel-${t}`} tabIndex={tab === t ? 0 : -1}
              className={'pf-tab' + (tab === t ? ' is-on' : '')} onClick={() => setTab(t)}>
              {tab === t && <m.span layoutId="pf-tab-pill" className="pf-tab-pill" transition={spring} />}
              <span className="pf-tab-label">{LABEL[t]}{t === 'sessions' && v.sessions.length ? <small>{v.sessions.length}</small> : null}</span>
            </button>
          ))}
        </div>
        <div className="pf-dots" aria-hidden>{TABS.map((t) => <i key={t} className={t === tab ? 'on' : ''} />)}</div>
      </div>

      <m.div key={tab} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pf-panel"
        drag="x" dragControls={drag} dragListener={false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.22} dragDirectionLock dragSnapToOrigin onDragEnd={onDragEnd} onPointerDown={onPointerDown}
        initial={{ opacity: 0, x: dir * 36 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 38 }}>
        {tab === 'overview' && <><OverviewV6 v={v} now={now} open={setTab} onOpen={src.live ? undefined : (aid) => go(`/appt/${aid}`)} /><AboutTab p={p} now={now} live={src.live} /></>}
        {tab === 'loshu' && <><TabSummary tab="loshu" v={v} now={now} /><LoShuPanel p={p} now={now} after={<LoShuReading v={v} now={now} />} /></>}
        {tab === 'notes' && <><TabSummary tab="notes" v={v} now={now} title="Summary of all notes" /><NotesTab v={v} readOnly={src.live} /></>}
        {tab === 'remedy' && <><RemedyTab v={v} now={now} onCreate={src.live ? undefined : createRemedy} createLabel={target.label} /></>}
        {tab === 'sessions' && <><SessionsList v={v} now={now} onOpen={src.live ? undefined : (aid) => go(`/appt/${aid}`)} /></>}
      </m.div>
      <p className="swipe-hint" aria-hidden>Swipe left or right for more</p>
      </div>
      </div>
    </div>
  )
}

function PersonHead({ p, v, now, live }: { p: Person; v: PersonView; now: number; live?: boolean }) {
  const sheets = useSheets()
  const age = ageOn(p.dob, now)
  return (
    <>
      <div className="pf-head">
        <Avatar name={p.name} size={88} mood={v.latestMood} layoutId={`av-${p.id}`} />
        <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.08 }}>
          <h1>{p.name}</h1>
          <p className="muted">{[p.city, age != null ? `${age}` : '', `with you since ${fmtLong(p.joinedAt)}`].filter(Boolean).join(', ')}</p>
          <span className="pf-badges"><TypeBadge service={v.service} /><JourneyTag v={v} now={now} /><RefChip p={p} />{p.archived && <span className="tag">Archived</span>}</span>
          <LastSeen v={v} now={now} />
        </m.div>
      </div>
      <div className="ac6-quick pf-quick">
        {!live && <button type="button" className="ac6-q" onClick={() => go(`/messages/${p.id}`)}><span className="ac6-qi q-msg"><MessageSquare size={18} /></span><small>Message</small></button>}
        <a className="ac6-q" href={`tel:${p.phone.replace(/\s/g, '')}`} aria-label={`Call ${p.first}`}><span className="ac6-qi q-call"><Phone size={18} /></span><small>Call</small></a>
        <a className="ac6-q" href={waLink(p.phone, `Namaste ${p.first}, this is Jitendra Khimlani from BeWise. `)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${p.first}`}><span className="ac6-qi q-wa"><MessageCircle size={18} /></span><small>WhatsApp</small></a>
        {!live && <button type="button" className="ac6-q" onClick={() => sheets.newAppt({ personId: p.id, service: v.service })} aria-label={`Book ${p.first}`}><span className="ac6-qi q-book"><CalendarPlus size={18} /></span><small>Book</small></button>}
      </div>
      {v.next && v.next.start - now < 60 * MIN && (
        <m.button className="live-banner" onClick={() => go(`/appt/${v.next!.id}`)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="live-dot" /><span><b>{v.next.status === 'in_session' ? 'Session in progress' : v.next.status === 'checked_in' ? `${p.first} has ${v.next.mode === 'online' ? 'joined' : 'arrived'}` : `Session ${relative(v.next.start, now)}`}</b><small>Open the appointment</small></span>
          <span className="lb-cta">Open</span>
        </m.button>
      )}
    </>
  )
}

function AboutTab({ p, now, live }: { p: Person; now: number; live?: boolean }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const d = parseDob(p.dob)
  const age = ageOn(p.dob, now)
  const app = p.app
  const rows: [string, string][] = [
    ['Mobile', p.phone],
    ['City', p.city],
    ['Date of birth', d ? `${fmtLong(new Date(d.y, d.m - 1, d.d).getTime())}${age != null ? `, ${age} years` : ''}` : 'Not added yet'],
    ['BeWise app', !app?.installed ? 'Not installed' : app.lastOpen ? `Last opened ${relative(app.lastOpen, now)}` : 'Installed'],
    ['Refer to as', p.pronoun === 'she' ? 'She / her' : p.pronoun === 'he' ? 'He / him' : 'They / them'],
    ['With you since', fmtLong(p.joinedAt)],
  ]
  return (
    <details className="card pf-card pf-details">
      <summary><span>Contact and details</span><small>{p.phone}</small></summary>
      <dl className="about-list">{rows.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
      {!live && <div className="pf-archive">
        <button className="btn btn-quiet btn-block" onClick={() => { dispatch({ type: 'archive', personId: p.id, on: !p.archived }); toast(p.archived ? `${p.first} is back on the mood board` : `${p.first} archived. Find them under Clients, Archived.`) }}>
          {p.archived ? <><ArchiveRestore size={16} /> Bring back to the mood board</> : <><Archive size={16} /> Archive {p.first}</>}
        </button>
        <p className="muted small">Archiving hides {p.first} from the mood board and remedy lists. Nothing is deleted.</p>
      </div>}
    </details>
  )
}

