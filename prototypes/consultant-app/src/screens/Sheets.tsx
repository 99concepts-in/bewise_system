/**
 * Sheets: one provider, lazily loaded bodies (SheetBodies.tsx) so the first screen paints with less JavaScript.
 */
import { createContext, Suspense, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from '../state/store'
import { Sheet, go } from '../ui/kit'
import { lazyWithPreload } from '../ui/lazy'
export * from '../lib/labels'
import type { Service } from '../data/types'


export type Open =
  | { k: 'slots'; mode: 'reschedule'; apptId: string }
  | { k: 'new'; personId?: string; requestId?: string; service?: Service; day?: number }
  | { k: 'remedy'; apptId?: string; personId: string }
  | { k: 'notices' }
  | { k: 'add'; then: 'profile' | 'express' }
  | { k: 'share' }
  | { k: 'calendar'; day?: number }
  | null

export interface Api {
  session: (id: string) => void
  reschedule: (apptId: string) => void
  book: (personId: string) => void
  remedy: (apptId: string) => void
  /** new remedy: for a session (apptId) or between sessions */
  newRemedy: (personId: string, apptId?: string) => void
  notices: () => void
  addPerson: (then?: 'profile' | 'express') => void
  /** New appointment by Jitendra Khimlani or the team — any time of day; `express` jumps straight to the next free times */
  newAppt: (o?: { personId?: string; requestId?: string; service?: Service; day?: number }) => void
  assign: (requestId: string) => void
  express: (personId?: string) => void
  share: () => void
  /** the calendar, optionally opened on a day */
  calendar: (day?: number) => void
}
const C = createContext<Api | null>(null)
export const useSheets = () => useContext(C)!

export function SheetsProvider({ children }: { children: ReactNode }) {
  const { s } = useStore()
  const appts = useRef(s.appts)
  appts.current = s.appts
  const [open, setOpen] = useState<Open>(null)
  const close = useCallback(() => setOpen(null), [])
  const api = useMemo<Api>(() => ({
    session: (id) => { setOpen(null); go(`/appt/${id}`) }, // appointments open as a full screen with sliding tabs (owner 2026-11-25)
    reschedule: (apptId) => setOpen({ k: 'slots', mode: 'reschedule', apptId }),
    book: (personId) => setOpen({ k: 'new', personId }),
    remedy: (apptId) => setOpen({ k: 'remedy', apptId, personId: appts.current.find((a) => a.id === apptId)?.personId ?? '' }),
    newRemedy: (personId, apptId) => setOpen({ k: 'remedy', apptId, personId }),
    notices: () => setOpen({ k: 'notices' }),
    addPerson: (then = 'profile') => setOpen({ k: 'add', then }),
    express: (personId) => setOpen({ k: 'new', personId }),
    newAppt: (o = {}) => setOpen({ k: 'new', ...o }),
    assign: (requestId) => setOpen({ k: 'new', requestId }),
    share: () => setOpen({ k: 'share' }),
    calendar: (day?: number) => setOpen({ k: 'calendar', day }),
  }), [])
  return (
    <C.Provider value={api}>
      {children}
      {KINDS.map((k) => (
        <Sheet key={k} open={open?.k === k} onClose={close} label={SHEET_LABEL[k]}>
          {open?.k === k && <Suspense fallback={<div className="sheet-loading" aria-busy="true" />}><SheetBody open={open} close={close} api={api} /></Suspense>}
        </Sheet>
      ))}
    </C.Provider>
  )
}

type Kind_ = NonNullable<Open>['k']
const KINDS: Kind_[] = ['slots', 'remedy', 'notices', 'add', 'new', 'share', 'calendar']
const SHEET_LABEL: Record<Kind_, string> = {
  slots: 'Pick a time', remedy: 'Create remedy', notices: 'Updates',
  add: 'Add a client', new: 'New appointment', share: 'Share your booking link', calendar: 'Calendar',
}
export const SheetBody = lazyWithPreload(() => import('./SheetBodies'))

