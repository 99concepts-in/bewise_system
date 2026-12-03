/**
 * @module   prototype/consultant-app/ui/apptcard
 * @owner    CONSULTANT
 * Purpose:  The appointment at the top of the appointment view (owner 2026-11-25; 2026-12-01 no clock times, less text):
 *           status band, who, three facts (day, mode, fee), the client's note, video link,
 *           the client's note, and one clear next step (Check in → Start → Open → Give remedy → Book the next one).
 */
import { useEffect, useRef, useState } from 'react'
import { m } from 'motion/react'
import { CalendarClock, CalendarDays, CalendarPlus, ChevronRight, IndianRupee, Droplet, MapPin, MessageCircle, MessageSquare, Phone, Play, ShoppingBag, UserCheck, Video } from 'lucide-react'
import { useStore } from '../state/store'
import { Avatar, Sheet, go, softSpring, useToast } from './kit'
import { ProductsBody } from './products'
import { PRODUCTS } from '../data/finance'
import { TypeBadge } from './bits'
import { JourneyTag } from './console'
import { RefChip } from './ref'
import { DEFAULT_MEET, STATUS_LABEL, feeOf, linkMessage, waLink } from '../lib/labels'
import { dayLabel, inr } from '../lib/time'
import { MIN } from '../data/seed'
import type { PersonView } from '../lib/derive'
import type { Appt } from '../data/types'
import type { Api } from '../screens/Sheets'

export function ApptCard({ a, v, api, onRemedy }: { a: Appt; v: PersonView; api: Api; onRemedy: () => void }) {
  const { dispatch, now } = useStore()
  const toast = useToast()
  const p = v.p
  const [link, setLink] = useState(a.meetingUrl ?? '')
  const [shop, setShop] = useState(false)
  const latest = useRef({ link, saved: a.meetingUrl ?? '' })
  latest.current.link = link
  useEffect(() => () => { const { link: l, saved } = latest.current; if (l.trim() !== saved) dispatch({ type: 'setLink', apptId: a.id, url: l }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const saveLink = (value = link) => { if (value.trim() !== (a.meetingUrl ?? '')) { dispatch({ type: 'setLink', apptId: a.id, url: value }); latest.current.saved = value.trim(); toast(value.trim() ? 'Link saved. It shows in the client\'s app.' : 'Link removed') } }

  const upcoming = a.status === 'confirmed' || a.status === 'awaiting_payment' || a.status === 'checked_in'
  const soon = a.start - now < 30 * MIN
  const when = dayLabel(a.start, now).toLowerCase()

  // owner 2026-11-25: any appointment can be started at any moment; check-in stays optional
  let primary: JSX.Element | null = null
  if (upcoming) primary = <>
    <button className="btn btn-primary" onClick={() => go(`/session/${a.id}`)}><Play size={16} /> Start session{soon ? '' : ` now`}</button>
    {a.status === 'confirmed' && <button className="btn btn-quiet" onClick={() => { dispatch({ type: 'checkIn', apptId: a.id }); toast(`${p.first} ${a.mode === 'online' ? 'has joined' : 'has arrived'}. Start when you're ready.`) }}><UserCheck size={16} /> Check in</button>}
  </>
  else if (a.status === 'in_session') primary = <button className="btn btn-primary" onClick={() => go(`/session/${a.id}`)}><Play size={16} /> Open the live session</button>
  else if (a.status === 'completed' && a.service === 'bach' && !a.remedy) primary = <button className="btn btn-primary" onClick={onRemedy}><Droplet size={16} /> Create remedy</button>
  else if (a.status === 'completed' || a.status === 'no_show') primary = <>
    <button className="btn btn-primary" onClick={() => api.newAppt({ personId: p.id, service: a.service })}><CalendarPlus size={16} /> Book the next one</button>
    {a.status === 'completed' && <button className="btn btn-quiet" onClick={() => setShop(true)}><ShoppingBag size={16} /> Add products</button>}
  </>

  const fee = feeOf(a.service, a.kind)
  const [showLink, setShowLink] = useState(!!a.meetingUrl || (a.mode === 'online' && soon))
  const quick: { k: string; label: string; icon: JSX.Element; on?: () => void; href?: string; ext?: boolean }[] = [
    ...(upcoming ? [{ k: 'move', label: 'Move', icon: <CalendarClock size={18} />, on: () => api.reschedule(a.id) }] : []),
    { k: 'msg', label: 'Message', icon: <MessageSquare size={18} />, on: () => go(`/messages/${p.id}`) },
    { k: 'call', label: 'Call', icon: <Phone size={18} />, href: `tel:${p.phone.replace(/\s/g, '')}` },
    { k: 'wa', label: 'WhatsApp', icon: <MessageCircle size={18} />, href: waLink(p.phone, `Namaste ${p.first}, this is Jitendra Khimlani from BeWise. `), ext: true },
  ]

  return (
    <m.section className="appt-card ac6" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={softSpring} aria-label="Appointment">
      <div className={`ac6-band s-${a.status}`}>
        <span className="ac6-status"><i aria-hidden />{STATUS_LABEL[a.status]}</span>
        <TypeBadge service={a.service} kind={a.kind} />
      </div>
      <button type="button" className="ac-who" onClick={() => go(`/people/${p.id}`)}>
        <Avatar name={p.name} size={56} mood={v.latestMood} layoutId={`av-${p.id}`} />
        <span className="ac-name"><b>{p.name}</b><small>{p.city}</small></span>
        <span className="ac-profile">Profile <ChevronRight size={15} /></span>
      </button>
      <div className="ac-badges"><JourneyTag v={v} now={now} /><RefChip p={p} /></div>
      <ul className="ac6-facts">
        <li><CalendarDays size={18} aria-hidden /><b>{dayLabel(a.start, now)}</b></li>
        <li>{a.mode === 'online' ? <Video size={18} aria-hidden /> : <MapPin size={18} aria-hidden />}<b>{a.mode === 'online' ? 'Online' : 'In person'}</b></li>
        {a.status !== 'no_show' && <li><IndianRupee size={18} aria-hidden /><b>{inr(fee).slice(1)}</b>{a.service === 'bach' && <small>with remedy</small>}</li>}
      </ul>
      {a.note && <p className="ac6-note"><span>{a.note}</span><cite>{p.first}'s note</cite></p>}
      {a.assignedBy && upcoming && <p className="muted small ac-assigned">Booked by {a.assignedBy}</p>}

      {a.mode === 'online' && upcoming && (showLink ? (
        <div className="ac-link">
          <div className="link-edit">
            <Video size={16} aria-hidden />
            <input value={link} onChange={(e) => setLink(e.target.value)} onBlur={() => saveLink()} onKeyDown={(e) => { if (e.key === 'Enter') saveLink() }} placeholder="Paste a Google Meet or Zoom link" aria-label="Video link" inputMode="url" />
            {!link && <button className="link" onClick={() => { setLink(DEFAULT_MEET); saveLink(DEFAULT_MEET) }}>Use my room</button>}
          </div>
          {link && <a className="btn btn-quiet btn-sm" href={waLink(p.phone, linkMessage(p.first, when, link))} target="_blank" rel="noreferrer" onClick={() => saveLink()}><MessageCircle size={15} /> Share link on WhatsApp</a>}
        </div>
      ) : <button type="button" className="link ac6-addlink" onClick={() => setShowLink(true)}><Video size={15} aria-hidden /> Add the video link</button>)}

      {a.products?.length ? <p className="ac6-sold"><ShoppingBag size={14} aria-hidden /> {a.products.map((x) => `${PRODUCTS.find((pr) => pr.key === x.key)?.name ?? x.key} × ${x.qty}`).join(', ')}</p> : null}
      {primary && <div className="ac-primary">{primary}</div>}
      <div className="ac6-quick">
        {quick.map((q) => q.href
          ? <a key={q.k} className="ac6-q" href={q.href} {...(q.ext ? { target: '_blank', rel: 'noreferrer' } : {})}><span className={`ac6-qi q-${q.k}`}>{q.icon}</span><small>{q.label}</small></a>
          : <button key={q.k} type="button" className="ac6-q" onClick={q.on}><span className={`ac6-qi q-${q.k}`}>{q.icon}</span><small>{q.label}</small></button>)}
      </div>
      <Sheet open={shop} onClose={() => setShop(false)} label="Add products">{shop && <ProductsBody apptId={a.id} close={() => setShop(false)} />}</Sheet>
    </m.section>
  )
}
