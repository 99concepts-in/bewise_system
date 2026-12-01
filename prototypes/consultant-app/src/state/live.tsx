/**
 * @module   prototype/consultant-app/live state
 * @owner    CONSULTANT
 * Purpose:  On the live site: sign Jitendra Khimlani in (auth.login, HttpOnly session), load his real members and their
 *           sessions, and per member (when opened) blends, drops and the shared journal. Previews keep demo data.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { call, liveSite, toAppt, toDrops, toMoods, toPerson, toRemedies, type ApiAppt, type ApiClient, type ApiFormula, type ApiUser } from '../lib/live'
import type { Appt, Person } from '../data/types'

export type LiveStatus = 'off' | 'checking' | 'signin' | 'loading' | 'ready' | 'error'
interface LiveCtx {
  status: LiveStatus
  me: ApiUser | null
  people: Person[]
  person: Map<string, Person>
  byPerson: Map<string, Appt[]>
  error: string
  signIn: (login: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  reload: () => void
  loadMember: (id: string) => void
  saveDob: (id: string, dob: string) => Promise<string | null>
  /** TEMPORARY (owner 2026-12-01): look at sample data on the live site without signing in. Remove before launch. */
  sample: boolean
  showSample: () => void
  leaveSample: () => void
}
const C = createContext<LiveCtx | null>(null)
export const useLive = () => useContext(C)!
const STAFF = ['consultant', 'owner']
const SAMPLE_KEY = 'bw.consult.sample'
const sampleFlag = () => { try { return sessionStorage.getItem(SAMPLE_KEY) === '1' } catch { return false } }

export function LiveProvider({ children }: { children: ReactNode }) {
  const [sample, setSample] = useState(() => liveSite() && sampleFlag())
  const [status, setStatus] = useState<LiveStatus>(liveSite() && !sampleFlag() ? 'checking' : 'off')
  const [me, setMe] = useState<ApiUser | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [appts, setAppts] = useState<Appt[]>([])
  const [error, setError] = useState('')
  const loaded = useRef(new Set<string>())

  const load = useCallback(async () => {
    setStatus('loading'); setError('')
    const list: ApiClient[] = []
    for (let offset = 0; offset < 5000; offset += 100) {
      const r = await call<{ items: ApiClient[]; total: number }>('crm.searchClients', { limit: 100, offset })
      if (!r.ok) { setError(r.error.message); setStatus(r.status === 401 ? 'signin' : 'error'); return }
      list.push(...r.data.items)
      if (list.length >= r.data.total || !r.data.items.length) break
    }
    const now = new Date().toISOString()
    const [past, next] = await Promise.all([
      call<{ items: ApiAppt[] }>('scheduling.listAppointments', { limit: 200, order: 'desc' }),
      call<{ items: ApiAppt[] }>('scheduling.listAppointments', { limit: 200, from: now }),
    ])
    const seen = new Map<string, Appt>()
    for (const r of [past, next]) if (r.ok) for (const a of r.data.items) { const x = toAppt(a); if (x) seen.set(x.id, x) }
    loaded.current.clear()
    setPeople(list.map(toPerson).sort((a, b) => a.name.localeCompare(b.name)))
    setAppts([...seen.values()].sort((a, b) => a.start - b.start))
    setStatus('ready')
  }, [])

  const check = useCallback(async () => {
    if (!liveSite() || sampleFlag()) return
    setStatus('checking')
    const r = await call<ApiUser | null>('auth.me')
    if (!r.ok) { if (r.status === 401) { setStatus('signin'); return } setError(r.error.message); setStatus('error'); return }
    if (!r.data) { setStatus('signin'); return }
    if (!r.data.roles?.some((x) => STAFF.includes(x))) { setError('This account is not Jitendra Khimlani\'s. Sign in with the consultant account.'); setStatus('signin'); return }
    setMe(r.data); void load()
  }, [load])
  useEffect(() => { void check() }, [check])

  const signIn = useCallback(async (login: string, password: string) => {
    const r = await call<unknown>('auth.login', { login: login.trim(), password })
    if (!r.ok) return r.error.message
    await check()
    return null
  }, [check])
  const showSample = useCallback(() => { try { sessionStorage.setItem(SAMPLE_KEY, '1') } catch { /* private mode */ } setSample(true); setStatus('off') }, [])
  const leaveSample = useCallback(() => { try { sessionStorage.removeItem(SAMPLE_KEY) } catch { /* ignore */ } setSample(false); void check() }, [check])
  const signOut = useCallback(async () => { await call('auth.logout'); setMe(null); setPeople([]); setAppts([]); setStatus('signin') }, [])

  /** Blends, drops and (when the member shares it) the journal, fetched the first time a member is opened. */
  const loadMember = useCallback((id: string) => {
    if (loaded.current.has(id)) return
    loaded.current.add(id)
    void (async () => {
      const [f, d, j, a] = await Promise.all([
        call<ApiFormula[]>('remedies.listFormulaHistory', { clientId: id }),
        call<{ date: string; taken: boolean }[]>('remedies.listDrops', { clientId: id }),
        call<{ emotion: string; at: string }[]>('journal.listEntries', { clientId: id, limit: 400 }),
        call<{ items: ApiAppt[] }>('scheduling.listAppointments', { clientId: id, limit: 200, order: 'desc' }),
      ])
      setPeople((ps) => ps.map((p) => p.id !== id ? p : {
        ...p,
        remedies: f.ok ? toRemedies(f.data) : p.remedies,
        drops: d.ok && d.data.length ? toDrops(d.data) : p.drops,
        moods: j.ok ? toMoods(j.data) : p.moods,
      }))
      if (a.ok) setAppts((xs) => {
        const m = new Map(xs.map((x) => [x.id, x]))
        for (const x of a.data.items) { const y = toAppt(x, id); if (y) m.set(y.id, y) }
        return [...m.values()].sort((p, q) => p.start - q.start)
      })
    })()
  }, [])

  const saveDob = useCallback(async (id: string, dob: string) => {
    const r = await call<ApiClient>('crm.updateClientProfile', { clientId: id, dob })
    if (!r.ok) return r.error.message
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, dob } : p)))
    return null
  }, [])

  const person = useMemo(() => new Map(people.map((p) => [p.id, p])), [people])
  const byPerson = useMemo(() => {
    const m = new Map<string, Appt[]>()
    for (const a of appts) { const l = m.get(a.personId); if (l) l.push(a); else m.set(a.personId, [a]) }
    return m
  }, [appts])
  const value = useMemo<LiveCtx>(() => ({ status, me, people, person, byPerson, error, signIn, signOut, reload: () => void load(), loadMember, saveDob, sample, showSample, leaveSample }),
    [status, me, people, person, byPerson, error, signIn, signOut, load, loadMember, saveDob, sample, showSample, leaveSample])
  return <C.Provider value={value}>{children}</C.Provider>
}
