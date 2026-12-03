/**
 * @module   prototype/consultant-app/people source
 * @owner    CONSULTANT
 * Members for People and the member pages: the live database when signed in on the live site, otherwise the demo data.
 * Owner 2026-12-03 ("add proper demo data"): when signed in, the sample clients are listed after the real members, so
 * every screen has something to show while the database is still small. `isLive(id)` tells them apart.
 */
import { useMemo } from 'react'
import { useIndex, useStore } from './store'
import { useLive } from './live'

export function usePeople() {
  const live = useLive()
  const { s } = useStore()
  const idx = useIndex()
  const merged = useMemo(() => {
    if (live.status !== 'ready') return null
    const ids = new Set(live.people.map((p) => p.id))
    return {
      ids,
      people: [...live.people, ...s.people.filter((p) => !ids.has(p.id))],
      person: new Map([...idx.person, ...live.person]),
      byPerson: new Map([...idx.byPerson, ...live.byPerson]),
    }
  }, [live.status, live.people, live.person, live.byPerson, s.people, idx.person, idx.byPerson])
  return merged
    ? { live: true as const, people: merged.people, person: merged.person, byPerson: merged.byPerson, isLive: (id: string) => merged.ids.has(id) }
    : { live: false as const, people: s.people, person: idx.person, byPerson: idx.byPerson, isLive: (_id: string) => false }
}
