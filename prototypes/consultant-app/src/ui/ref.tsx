/**
 * @module   prototype/consultant-app/ui/ref
 * @owner    CONSULTANT
 * Purpose:  The client's reference (owner 2026-12-01: "show reference everywhere in client cards, tappable"):
 *           who referred them or where they heard about BeWise. Tap → the referrer's profile and everyone from the same reference.
 */
import { useState } from 'react'
import { m } from 'motion/react'
import { AtSign, ChevronRight, Globe, Megaphone, Sparkles, UserRound, Users } from 'lucide-react'
import { Avatar, Sheet, go } from './kit'
import { usePeople } from '../state/people'
import type { Person } from '../data/types'

const SOURCES: Record<string, typeof Globe> = { Instagram: AtSign, Google: Globe, 'A workshop': Megaphone, 'Jitendra Khimlani': Sparkles }
export const refLabel = (ref: string) => (SOURCES[ref] ? (ref === 'Jitendra Khimlani' ? 'Knows you' : ref) : `Ref: ${ref}`)

export function RefChip({ p, small }: { p: Person; small?: boolean }) {
  const [open, setOpen] = useState(false)
  if (!p.ref) return null
  const Icon = SOURCES[p.ref] ?? UserRound
  return (
    <>
      <button type="button" className={'ref-chip' + (small ? ' sm' : '')} onClick={(e) => { e.stopPropagation(); setOpen(true) }} aria-label={`Reference: ${p.ref}. Open`}>
        <Icon size={small ? 11 : 13} aria-hidden /><span>{refLabel(p.ref)}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Reference">
        {open && <RefBody p={p} close={() => setOpen(false)} />}
      </Sheet>
    </>
  )
}

function RefBody({ p, close }: { p: Person; close: () => void }) {
  const { people } = usePeople()
  const ref = p.ref!
  const referrer = SOURCES[ref] ? undefined : people.find((x) => x.name === ref)
  const same = people.filter((x) => x.ref === ref && x.id !== p.id)
  const referred = people.filter((x) => x.ref === p.name)
  const open = (id: string) => { close(); go(`/people/${id}`) }
  return (
    <div className="ref-sheet">
      <p className="eyebrow">Reference</p>
      <h3 className="sheet-title">{SOURCES[ref] ? (ref === 'Jitendra Khimlani' ? `${p.first} knows you personally` : `${p.first} found BeWise on ${ref}`) : `${p.first} was referred by ${ref}`}</h3>
      {referrer && (
        <m.button type="button" className="ref-row ref-main" onClick={() => open(referrer.id)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <Avatar name={referrer.name} size={44} /><span><b>{referrer.name}</b><small>Open {referrer.first}'s profile</small></span><ChevronRight size={18} aria-hidden />
        </m.button>
      )}
      {same.length > 0 && <>
        <h4 className="ref-h"><Users size={15} aria-hidden /> {SOURCES[ref] ? `Also from ${ref === 'Jitendra Khimlani' ? 'your circle' : ref}` : `Also referred by ${ref.split(' ')[0]}`} <span className="muted">{same.length}</span></h4>
        <ul className="ref-list">{same.slice(0, 30).map((x, i) => (
          <m.li key={x.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
            <button type="button" className="ref-row" onClick={() => open(x.id)}><Avatar name={x.name} size={34} /><span><b>{x.name}</b><small>{x.city}</small></span><ChevronRight size={16} aria-hidden /></button>
          </m.li>
        ))}</ul>
      </>}
      {referred.length > 0 && <>
        <h4 className="ref-h"><Sparkles size={15} aria-hidden /> {p.first} referred <span className="muted">{referred.length}</span></h4>
        <ul className="ref-list">{referred.map((x) => <li key={x.id}><button type="button" className="ref-row" onClick={() => open(x.id)}><Avatar name={x.name} size={34} /><span><b>{x.name}</b><small>{x.city}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>
      </>}
    </div>
  )
}
