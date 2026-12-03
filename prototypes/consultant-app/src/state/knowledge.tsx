/**
 * @module   prototype/consultant-app/state/knowledge
 * @owner    CONSULTANT
 * Purpose:  The knowledge base's books (owner 2026-12-01): the starter books plus the ones Jitendra Khimlani adds, and the
 *           search index everything else reads (the library, Ask your knowledge base, references on remedy suggestions).
 *           Prototype: added books stay on this device (IndexedDB, books can be large); deleted starter books are remembered
 *           in localStorage. Live: books are stored on the server so every device and the AI use the same library.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Book } from '../data/books'
import { buildIndex, type KbIndex } from '../lib/knowledge'

const DB = 'bewise-kb', STORE = 'books', HIDDEN = 'bewise.kb.hidden'

function db(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' })
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  return new Promise((ok, no) => { const r = run(d.transaction(STORE, mode).objectStore(STORE)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
const readHidden = (): string[] => { try { return JSON.parse(localStorage.getItem(HIDDEN) || '[]') } catch { return [] } }
const writeHidden = (ids: string[]) => { try { localStorage.setItem(HIDDEN, JSON.stringify(ids)) } catch { /* ignore */ } }

interface Kb { books: Book[]; index: KbIndex; ready: boolean; add: (b: Book) => Promise<void>; remove: (id: string) => Promise<void>; restoreStarters: () => void; hiddenStarters: number }
const Ctx = createContext<Kb | null>(null)

export function KnowledgeProvider({ children }: { children: ReactNode }) {
  const [added, setAdded] = useState<Book[]>([])
  const [hidden, setHidden] = useState<string[]>(readHidden)
  const [ready, setReady] = useState(false)
  // the starter books load after the first screen (keeps the first load light)
  const [STARTER_BOOKS, setStarters] = useState<Book[]>([])
  useEffect(() => { let alive = true; import('../data/books').then((m) => { if (alive) setStarters(m.STARTER_BOOKS) }).catch(() => {}); return () => { alive = false } }, [])
  useEffect(() => {
    let alive = true
    tx<Book[]>('readonly', (s) => s.getAll() as IDBRequest<Book[]>).then((b) => { if (alive) setAdded(b.sort((x, y) => y.addedAt - x.addedAt)) }).catch(() => {}).finally(() => alive && setReady(true))
    return () => { alive = false }
  }, [])
  const books = useMemo(() => [...added, ...STARTER_BOOKS.filter((b) => !hidden.includes(b.id))], [added, hidden, STARTER_BOOKS])
  const index = useMemo(() => buildIndex(books), [books])
  const add = useCallback(async (b: Book) => {
    setAdded((x) => [b, ...x.filter((y) => y.id !== b.id)])
    try { await tx('readwrite', (s) => s.put(b)) } catch { /* kept for this visit only */ }
  }, [])
  const remove = useCallback(async (id: string) => {
    if (STARTER_BOOKS.some((b) => b.id === id)) { setHidden((h) => { const n = [...new Set([...h, id])]; writeHidden(n); return n }); return }
    setAdded((x) => x.filter((y) => y.id !== id))
    try { await tx('readwrite', (s) => s.delete(id)) } catch { /* ignore */ }
  }, [STARTER_BOOKS])
  const restoreStarters = useCallback(() => { setHidden([]); writeHidden([]) }, [])
  const value = useMemo(() => ({ books, index, ready, add, remove, restoreStarters, hiddenStarters: hidden.length }), [books, index, ready, add, remove, restoreStarters, hidden.length])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useKnowledge(): Kb {
  const k = useContext(Ctx)
  if (!k) throw new Error('useKnowledge outside KnowledgeProvider')
  return k
}
