/**
 * @module   prototype/consultant-app/ui/knowledge
 * @owner    CONSULTANT
 * Purpose:  Knowledge-base pieces used across the app (owner 2026-12-01): a book cover, a passage sheet, the reference chip,
 *           and "From your books" under remedy suggestions: each suggested flower with the passage it rests on.
 */
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { BookOpen, ChevronRight, Library, Sparkles, X } from 'lucide-react'
import { useKnowledge } from '../state/knowledge'
import { citeOf, liveHints, refFor, shortTitle, type Hit } from '../lib/knowledge'
import { FlowerArt } from './art'
import { Sheet, go } from './kit'
import type { Book, KbImage, Passage } from '../data/books'

export const imageOf = (b: Book, p: Passage): KbImage | undefined => (p.image ? b.images?.find((i) => i.id === p.image) : undefined)

const COVERS = [['#3D5BD9', '#8FB0FF'], ['#1F7A73', '#7FD8CC'], ['#8E74DB', '#D7C9FF'], ['#C2603F', '#FFC2AA'], ['#9A6B12', '#FFD98A'], ['#24345F', '#7F95D1']]
export function coverOf(b: Book) { let h = 0; for (const c of b.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COVERS[h % COVERS.length] }

export function BookCover({ b, size = 56 }: { b: Book; size?: number }) {
  const [c1, c2] = coverOf(b)
  if (b.images?.length) return <span className="kb-cover kb-cover-photo" style={{ width: size, height: size * 1.32 }} aria-hidden><img src={b.images[0].src} alt="" /></span>
  const words = shortTitle(b.title).split(' ').filter((w) => /^[A-Za-z0-9]/.test(w))
  return (
    <span className="kb-cover" style={{ width: size, height: size * 1.32, background: `linear-gradient(155deg, ${c2}, ${c1} 70%)` }} aria-hidden>
      <i />
      {size < 52
        ? <b className="kb-cover-ini" style={{ fontSize: size / 2.6 }}>{words.slice(0, 2).map((w) => w[0].toUpperCase()).join('')}</b>
        : <b style={{ fontSize: Math.max(9, size / 5.4) }}>{words.slice(0, 3).join(' ')}</b>}
    </span>
  )
}

/** One passage, with where it comes from. */
export function PassageView({ book, passage, flower }: { book: Book; passage: Passage; flower?: string }) {
  return (
    <div className="kb-passage">
      <div className="kb-p-src"><BookCover b={book} size={40} /><span><b>{book.title}</b><small>{book.author}{book.year ? `, ${book.year}` : ''}</small></span></div>
      {imageOf(book, passage) && <img className="kb-p-img" src={imageOf(book, passage)!.src} alt={imageOf(book, passage)!.caption || `Photo from ${book.title}`} />}
      <p className="kb-p-where">{passage.page ? `Page ${passage.page}` : passage.section}{passage.page && passage.section !== 'Start' ? ` · ${passage.section}` : ''}</p>
      <blockquote className="kb-p-text">{mark(passage.text, flower ? [flower] : passage.flowers)}</blockquote>
      {book.note && <p className="muted small">{book.note}.</p>}
      {passage.flowers.length > 0 && <div className="kb-p-flowers">{passage.flowers.map((f) => <span key={f} className="kb-fl"><FlowerArt name={f} decorative />{f}</span>)}</div>}
    </div>
  )
}
function mark(text: string, words: string[]) {
  if (!words.length) return text
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}

export function RefChip({ hit, n, onOpen }: { hit: Hit; n?: number; onOpen: (h: Hit) => void }) {
  return (
    <button type="button" className="kb-ref" onClick={() => onOpen(hit)} aria-label={`Reference${n ? ` ${n}` : ''}: ${citeOf(hit.book, hit.passage)}. Read it`}>
      {n ? <em>{n}</em> : <BookOpen size={13} aria-hidden />}<span>{citeOf(hit.book, hit.passage)}</span>
    </button>
  )
}

export function PassageSheet({ hit, onClose, flower }: { hit: Hit | null; onClose: () => void; flower?: string }) {
  return (
    <Sheet open={!!hit} onClose={onClose} label="Reference">
      {hit && <>
        <h3 className="sheet-title">Reference</h3>
        <PassageView book={hit.book} passage={hit.passage} flower={flower} />
        <button type="button" className="btn btn-quiet btn-block kb-open-lib" onClick={() => { onClose(); go('/knowledge') }}><Library size={16} aria-hidden /> Open the knowledge base</button>
      </>}
    </Sheet>
  )
}

/** Under remedy suggestions: why each flower, from the books. */
export function BookRefs({ flowers, feelings, first }: { flowers: string[]; feelings: string[]; first: string }) {
  const { index, books } = useKnowledge()
  const [open, setOpen] = useState<{ hit: Hit; flower: string } | null>(null)
  const rows = useMemo(() => flowers.map((f) => ({ f, hit: refFor(index, f, feelings) })).filter((r): r is { f: string; hit: Hit } => !!r.hit), [index, flowers, feelings])
  if (!books.length) return <p className="kb-none">No books in the knowledge base. <button type="button" className="link" onClick={() => go('/knowledge')}>Add a book</button> to see references here.</p>
  if (!rows.length) return null
  return (
    <section className="kb-refs" aria-label="From your books">
      <h4><BookOpen size={16} aria-hidden /> From your books</h4>
      <ul>
        {rows.map(({ f, hit }, i) => (
          <m.li key={f} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.25 }}>
            <button type="button" className="kb-ref-row" onClick={() => setOpen({ hit, flower: f })}>
              <FlowerArt name={f} decorative />
              <span><b>{f}</b><small className="kb-snip">{hit.passage.text}</small><em>{citeOf(hit.book, hit.passage)}</em></span>
              <ChevronRight size={16} aria-hidden />
            </button>
          </m.li>
        ))}
      </ul>
      <p className="sugg-foot">The reference goes with {first}'s remedy, so {first} can read why each flower was chosen.</p>
      <PassageSheet hit={open?.hit ?? null} flower={open?.flower} onClose={() => setOpen(null)} />
    </section>
  )
}

/** Small entry used on Today and the Dashboard. */
export function KnowledgeEntry() {
  const { books, index } = useKnowledge()
  return (
    <button type="button" className="kb-entry" onClick={() => go('/knowledge')}>
      <span className="kb-entry-ic"><Library size={20} aria-hidden /></span>
      <span><b>Knowledge base</b><small>{books.length} books · {index.docs.length} passages · ask your knowledge base</small></span>
      <ChevronRight size={18} aria-hidden />
    </button>
  )
}

/** Live hints while typing (owner 2026-12-05: "as we type… live references from the books and remedy suggestions; it
 *  should subtly pop below the typing pad"). Follows the last sentence or two, waits for a pause in typing, and stays
 *  quiet when nothing in the books fits. Tap a flower or a reference to read the passage. */
export function LiveRefs({ text, refs = 2, className }: { text: string; refs?: number; className?: string }) {
  const { index } = useKnowledge()
  const [q, setQ] = useState(text)
  useEffect(() => { const t = setTimeout(() => setQ(text), 500); return () => clearTimeout(t) }, [text])
  const hint = useMemo(() => (q.trim() ? liveHints(index, q, { refs }) : null), [index, q, refs])
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState<{ hit: Hit; flower?: string } | null>(null)
  const key = hint ? hint.hits.map((h) => h.passage.id).join() + hint.flowers.map((f) => f.flower).join() : ''
  return (
    <>
      <AnimatePresence initial={false}>
        {hint && !hidden && (
          <m.div key="live" className={'kb-live' + (className ? ' ' + className : '')} role="region" aria-label="From your books, as you type"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            <div className="kb-live-h"><Sparkles size={13} aria-hidden /><span>From your books</span>
              <button type="button" className="kb-live-x" onClick={() => setHidden(true)} aria-label="Hide book hints"><X size={14} aria-hidden /></button>
            </div>
            <m.div key={key} className="kb-live-body" initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              {hint.flowers.length > 0 && (
                <div className="kb-live-fl" aria-label="Remedy ideas">
                  {hint.flowers.map(({ flower, hit }) => <button key={flower} type="button" className="kb-live-chip" onClick={() => setOpen({ hit, flower })} aria-label={`${flower}: why, from ${citeOf(hit.book, hit.passage)}`}><FlowerArt name={flower} decorative />{flower}</button>)}
                </div>
              )}
              <ul className="kb-live-refs">
                {hint.hits.map((h) => {
                  const img = imageOf(h.book, h.passage)
                  return (
                    <li key={h.passage.id}><button type="button" className="kb-live-ref" onClick={() => setOpen({ hit: h })}>
                      {img ? <img src={img.src} alt="" /> : <BookOpen size={14} aria-hidden />}
                      <span><em>{citeOf(h.book, h.passage)}</em><small>{h.passage.text}</small></span>
                    </button></li>
                  )
                })}
              </ul>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
      {hint && hidden && <button type="button" className="kb-live-show" onClick={() => setHidden(false)}><Sparkles size={13} aria-hidden /> Book hints</button>}
      <PassageSheet hit={open?.hit ?? null} flower={open?.flower} onClose={() => setOpen(null)} />
    </>
  )
}
