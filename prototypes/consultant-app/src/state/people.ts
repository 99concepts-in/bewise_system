/**
 * @module   prototype/consultant-app/people source
 * @owner    CONSULTANT
 * Members for People and the member pages: the live database when signed in on the live site, otherwise the demo data.
 */
import { useIndex, useStore } from './store'
import { useLive } from './live'

export function usePeople() {
  const live = useLive()
  const { s } = useStore()
  const idx = useIndex()
  return live.status === 'ready'
    ? { live: true as const, people: live.people, person: live.person, byPerson: live.byPerson }
    : { live: false as const, people: s.people, person: idx.person, byPerson: idx.byPerson }
}
