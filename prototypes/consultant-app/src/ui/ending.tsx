/**
 * @module   prototype/consultant-app/ui/ending
 * @owner    CONSULTANT
 * Purpose:  Remedies about to end, with the automatic WhatsApp reminder (owner 2026-12-01). v7 (2026-12-03): lives on the
 *           Dashboard now that Today shows only today's numbers, people, activity and revenue.
 */
import { useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { CalendarCheck, CalendarPlus, Check, Droplet, Hourglass, MessageCircle, Send } from 'lucide-react'
import { useStore } from '../state/store'
import { Avatar, go, useToast } from './kit'
import { useSheets } from '../screens/Sheets'
import { endingText } from '../lib/marketing'
import type { PersonView } from '../lib/derive'

const EASE = [0.22, 1, 0.36, 1] as const

export function EndingSoon({ week, next }: { week: PersonView[]; next: PersonView[] }) {
  const { s, dispatch, now } = useStore()
  const sheets = useSheets()
  const toast = useToast()
  const [tab, setTab] = useState<'week' | 'next'>('week')
  const [all, setAll] = useState(false)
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
      <div className="block-head"><h2><span className="sec-ic c-teal" aria-hidden><Hourglass size={16} /></span>Remedy about to end</h2>{pending > 1 && <button className="link link-ic" onClick={() => remind(list)}><Send size={15} aria-hidden /> Remind all {pending}</button>}</div>
      <div className="card d7-end">
      <div className="mini-seg" role="tablist">
        <button role="tab" aria-selected={tab === 'week'} className={tab === 'week' ? 'on' : ''} onClick={() => setTab('week')}>Within a week <em>{week.length}</em></button>
        <button role="tab" aria-selected={tab === 'next'} className={tab === 'next' ? 'on' : ''} onClick={() => setTab('next')}>In 1–2 weeks <em>{next.length}</em></button>
      </div>
      <ul className="end-cards">
        <AnimatePresence initial={false}>
          {(all ? list : list.slice(0, 5)).map((v, i) => {
            const done = reminded(v.p.id)
            return (
              <m.li key={v.p.id} className="end-card" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
                <button className="end-who" onClick={() => go(`/people/${v.p.id}?remedy`)}>
                  <Avatar name={v.p.name} size={40} />
                  <span className="row-main"><b>{v.p.name}</b><small className={v.daysLeft! <= 2 ? 'warn' : ''}><Droplet size={12} aria-hidden /> {v.daysLeft === 0 ? 'Ends today' : v.daysLeft === 1 ? 'Ends tomorrow' : `Ends in ${v.daysLeft} days`}</small></span>
                </button>
                <div className="end-acts">
                  {done
                    ? <span className="end-sent"><Check size={14} strokeWidth={3} aria-hidden /> Reminded</span>
                    : <m.button className="btn btn-sm end-wa" whileTap={{ scale: 0.95 }} onClick={() => remind([v])} aria-label={`WhatsApp reminder to ${v.p.first}`}><MessageCircle size={16} aria-hidden /><span className="end-wa-t">Remind</span></m.button>}
                  {!v.next
                    ? <button className="icon-btn sm" aria-label={`Book ${v.p.first}`} onClick={() => sheets.newAppt({ personId: v.p.id, service: 'bach' })}><CalendarPlus size={15} /></button>
                    : <span className="icon-btn sm end-booked" role="img" aria-label={`${v.p.first} already has a session booked`} title="Session booked"><CalendarCheck size={15} /></span>}
                </div>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {list.length > 5 && <button type="button" className="link d7-more" onClick={() => setAll((x) => !x)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
      {list.length === 0 && <p className="muted small">No one in this group.</p>}
      <p className="muted small end-foot">The reminder goes from the BeWise WhatsApp number with their real number of days left and a link to reorder or book a follow-up.</p>
      </div>
    </section>
  )
}
