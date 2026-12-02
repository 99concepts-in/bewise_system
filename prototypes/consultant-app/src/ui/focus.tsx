/**
 * @module   prototype/consultant-app/ui/focus
 * @owner    CONSULTANT
 * Purpose:  Today in focus (owner 2026-12-01/02): how many clients come today, their names, today's sale. Sits on Today,
 *           in its own small file so the first screen stays light.
 */
import { useMemo } from 'react'
import { m } from 'motion/react'
import { Check, IndianRupee } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { Avatar, CountUp, go } from './kit'
import { todaySales } from '../data/finance'
import { inr } from '../lib/time'
import { startOfDay } from '../data/seed'

const EASE = [0.22, 1, 0.36, 1] as const

export function TodayFocus({ onSale, onCount }: { onSale?: () => void; onCount?: () => void }) {
  const { s, now } = useStore()
  const { person } = useIndex()
  const today = startOfDay(now)
  const fin = (st: string) => st === 'completed' || st === 'no_show'
  // owner 2026-12-02: finished appointments go to the end, faded (not struck through)
  const todays = s.appts.filter((a) => startOfDay(a.start) === today && a.status !== 'awaiting_payment')
    .sort((x, y) => Number(fin(x.status)) - Number(fin(y.status)))
  const sales = useMemo(() => todaySales(s.appts, s.people, now), [s.appts, s.people, now])
  return (
    <m.section className="focus" aria-label="Today in focus" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="focus-top">
        <button type="button" className="focus-n" onClick={onCount ?? (() => go('/'))}>
          <b><CountUp to={todays.length} /></b><span>{todays.length === 1 ? 'client' : 'clients'} today</span>
        </button>
        <button type="button" className="focus-sale" onClick={onSale ?? (() => go('/finance'))} aria-label={`Today's sale ${inr(sales.total)}. See where it came from`}>
          <IndianRupee size={16} aria-hidden /><b><CountUp to={sales.total} format={(n) => inr(Math.round(n)).slice(1)} /></b><span>today's sale</span>
        </button>
      </div>
      <ul className="focus-names">
        {todays.map((a, i) => {
          const p = person.get(a.personId)!
          const done = a.status === 'completed' || a.status === 'no_show'
          return (
            <m.li key={a.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.06, type: 'spring', stiffness: 400, damping: 26 }}>
              <button type="button" className={'focus-name' + (done ? ' done' : '')} onClick={() => go(`/appt/${a.id}`)}><span className="fn-av"><Avatar name={p.name} size={24} />{done && <span className="fn-tick" aria-label="Done"><Check size={10} strokeWidth={3.5} aria-hidden /></span>}</span><span>{p.name}</span></button>
            </m.li>
          )
        })}
        {todays.length === 0 && <li className="muted small">No one booked today.</li>}
      </ul>
    </m.section>
  )
}

