/**
 * @module   prototype/consultant-app/screens/Knowledge
 * @owner    CONSULTANT
 * Purpose:  The knowledge base (owner 2026-12-01; v7 2026-12-03: opens on the chat, books behind an icon): the books our remedy suggestions rest on. Add a book (PDF, text or pasted
 *           notes), read it, delete it; ask the books a question and get an answer with references.
 */
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { BookOpen, Camera, FileText, ImagePlus, Library, Plus, RotateCcw, Search, Send, Trash2, Upload, X } from 'lucide-react'
import { useKnowledge } from '../state/knowledge'
import { answer, cutIntoPassages, flowersIn, type Answer, type Hit } from '../lib/knowledge'
import { readBook, titleFromFile } from '../lib/readbook'
import { isImageFile, readPhotos, shrinkPhoto } from '../lib/photos'
import { BookCover, LiveRefs, PassageSheet, PassageView, RefChip } from '../ui/knowledge'
import { FlowerArt } from '../ui/art'
import { AppHeader, Segmented, Sheet, useToast } from '../ui/kit'
import type { Book, KbImage, Passage } from '../data/books'
import { fmtLong } from '../lib/time'

const EASE = [0.22, 1, 0.36, 1] as const

/** v7 (owner 2026-12-03): the knowledge base opens on the chat; adding and managing books is one icon away. */
export default function Knowledge({ initial }: { initial?: string }) {
  const { books, index } = useKnowledge()
  const [shelf, setShelf] = useState(initial === 'books')
  const [adding, setAdding] = useState(false)
  return (
    <div className="screen kb kb7">
      <AppHeader>
        <m.button type="button" className="icon-btn kb-shelf-btn" whileTap={{ scale: 0.94 }} onClick={() => setShelf(true)} aria-label={`Manage books, ${books.length} in the knowledge base`}>
          <Library size={20} aria-hidden /><span className="badge kb-count">{books.length}</span>
        </m.button>
        <m.button type="button" className="icon-btn" whileTap={{ scale: 0.94 }} onClick={() => setAdding(true)} aria-label="Add a book or photos"><Plus size={20} aria-hidden /></m.button>
      </AppHeader>
      <div className="title-row"><h1 className="page-title">Knowledge base</h1></div>
      <p className="kb7-sub">{books.length} {books.length === 1 ? 'book' : 'books'} · {index.docs.length} passages. Ask anything; every answer shows its reference.</p>
      <Ask />
      <Sheet open={shelf} onClose={() => setShelf(false)} label="Your books">{shelf && <Books onAdd={() => setAdding(true)} />}</Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} label="Add to the knowledge base">{adding && <AddBook close={() => setAdding(false)} />}</Sheet>
    </div>
  )
}

// ---------------------------------------------------------------- books
function Books({ onAdd }: { onAdd: () => void }) {
  const { books, remove, restoreStarters, hiddenStarters } = useKnowledge()
  const toast = useToast()
  const [open, setOpen] = useState<Book | null>(null)
  const [del, setDel] = useState<Book | null>(null)
  return (
    <section aria-label="Books" className="kb-shelf">
      <h3 className="sheet-title">Your books <span className="count-pill">{books.length}</span></h3>
      <p className="muted small">Remedy suggestions and answers use these books, and show the passage they come from.</p>
      <button type="button" className="kb-add" onClick={onAdd}><span className="kb-add-ic"><Plus size={22} aria-hidden /></span><span><b>Add a book or photos</b><small>PDF, text file, photos of pages or charts, or your notes</small></span></button>
      <ul className="kb-books">
        <AnimatePresence initial={false}>
          {books.map((b, i) => (
            <m.li key={b.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30, height: 0 }} transition={{ duration: 0.3, ease: EASE, delay: Math.min(i, 6) * 0.04 }}>
              <div className="kb-book">
                <button type="button" className="kb-book-hit" onClick={() => setOpen(b)}>
                  <BookCover b={b} />
                  <span className="kb-book-main">
                    <b>{b.title}</b>
                    <small>{b.author}{b.year ? `, ${b.year}` : ''}</small>
                    <span className="kb-book-tags"><span className={`kb-tag k-${b.kind}`}>{b.kind === 'starter' ? 'Starter' : b.kind === 'notes' ? 'Your notes' : b.kind === 'photos' ? `${b.images?.length ?? 0} ${b.images?.length === 1 ? 'photo' : 'photos'}` : 'Added by you'}</span><span className="kb-tag">{b.passages.length} passages</span></span>
                  </span>
                </button>
                <button type="button" className="icon-btn sm kb-del" onClick={() => setDel(b)} aria-label={`Delete ${b.title}`}><Trash2 size={16} /></button>
              </div>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {books.length === 0 && <p className="muted kb-empty">No books yet. Add one so suggestions have something to rest on.</p>}
      {hiddenStarters > 0 && <button type="button" className="link kb-restore" onClick={() => { restoreStarters(); toast('Starter books are back') }}><RotateCcw size={14} aria-hidden /> Bring back the {hiddenStarters} starter {hiddenStarters === 1 ? 'book' : 'books'}</button>}

      <Sheet open={!!open} onClose={() => setOpen(null)} label="Book">{open && <BookBody b={open} />}</Sheet>
      <Sheet open={!!del} onClose={() => setDel(null)} label="Delete book">
        {del && <div className="kb-confirm">
          <h3 className="sheet-title">Delete “{del.title}”?</h3>
          <p className="muted">Its {del.passages.length} passages leave the knowledge base. Suggestions and answers stop using them. References already sent with a remedy stay as they are.</p>
          <div className="kb-confirm-btns">
            <button type="button" className="btn btn-quiet" onClick={() => setDel(null)}>Keep it</button>
            <button type="button" className="btn btn-danger" onClick={() => { remove(del.id); toast(`Deleted “${del.title}”`); setDel(null) }}><Trash2 size={16} aria-hidden /> Delete</button>
          </div>
        </div>}
      </Sheet>
    </section>
  )
}

function BookBody({ b }: { b: Book }) {
  const [q, setQ] = useState('')
  const [photo, setPhoto] = useState<KbImage | null>(null)
  const ql = q.trim().toLowerCase()
  const list = ql ? b.passages.filter((p) => (p.text + ' ' + p.section).toLowerCase().includes(ql)) : b.passages
  return (
    <div className="kb-bookbody">
      <div className="kb-bb-head"><BookCover b={b} size={64} /><span><h3 className="sheet-title">{b.title}</h3><small className="muted">{b.author}{b.year ? `, ${b.year}` : ''} · added {fmtLong(b.addedAt)}</small>{b.note && <small className="muted">{b.note}</small>}</span></div>
      <div className="search-wrap search-in-sheet"><Search size={18} aria-hidden /><input className="search" placeholder="Search this book" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search this book" />{q && <button type="button" className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear search"><X size={16} /></button>}</div>
      {!!b.images?.length && !ql && (
        <ul className="kb-photos" aria-label="Photos">
          {b.images.map((im, i) => <li key={im.id}><button type="button" onClick={() => setPhoto(im)} aria-label={`Photo ${i + 1}${im.caption ? `: ${im.caption}` : ''}. View it larger`}><img src={im.src} alt="" loading="lazy" /></button></li>)}
        </ul>
      )}
      <ul className="kb-plist">
        {list.slice(0, 80).map((p) => <li key={p.id}><PassageView book={b} passage={p} /></li>)}
      </ul>
      {list.length === 0 && <p className="muted small">Nothing in this book matches “{q.trim()}”.</p>}
      {list.length > 80 && <p className="muted small">Showing 80 of {list.length}. Search to narrow it down.</p>}
      <Sheet open={!!photo} onClose={() => setPhoto(null)} label="Photo">
        {photo && <figure className="kb-photo-big"><img src={photo.src} alt={photo.caption || `Photo from ${b.title}`} />{photo.caption && <figcaption>{photo.caption}</figcaption>}</figure>}
      </Sheet>
    </div>
  )
}

type AddMode = 'file' | 'photos' | 'paste'
interface Pick { id: string; img: KbImage; name: string }

/** Photos → passages: what was read in each photo plus his caption, each passage pointing back to its photo. */
function photoPassages(id: string, title: string, picks: Pick[], texts: string[], caption: string): Passage[] {
  const out: Passage[] = []
  picks.forEach((pk, i) => {
    const said = [caption.trim(), texts[i]?.trim()].filter(Boolean).join('\n\n')
    const cut = said.length >= 40 ? cutIntoPassages(`${id}-${i + 1}`, [said], false) : []
    if (cut.length) cut.forEach((p) => out.push({ ...p, section: `Photo ${i + 1}`, page: undefined, image: pk.id }))
    else out.push({ id: `${id}-${i + 1}-1`, section: `Photo ${i + 1}`, text: said || `${title}, photo ${i + 1}.`, flowers: flowersIn(said), image: pk.id })
  })
  return out
}

function AddBook({ close }: { close: () => void }) {
  const { add } = useKnowledge()
  const toast = useToast()
  const [mode, setMode] = useState<AddMode>('file')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [picks, setPicks] = useState<Pick[]>([])
  const [readText, setReadText] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const photoIn = useRef<HTMLInputElement>(null)
  const pick = (f: File | undefined) => {
    if (!f) return
    if (isImageFile(f)) { setMode('photos'); void addPhotos([f]); return }
    setFile(f); setErr(''); if (!title) setTitle(titleFromFile(f.name))
  }
  const addPhotos = async (files: File[]) => {
    const imgs = files.filter(isImageFile).slice(0, 20 - picks.length)
    if (!imgs.length) return
    setErr(''); setBusy('Preparing the photos…')
    try {
      const next: Pick[] = []
      for (const f of imgs) { const id = `im${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; next.push({ id, img: await shrinkPhoto(f, id), name: f.name }) }
      setPicks((x) => [...x, ...next])
      if (!title) setTitle(imgs.length > 1 ? 'Photos' : titleFromFile(imgs[0].name.replace(/\.(jpe?g|png|webp|heic|gif)$/i, '')) || 'Photo')
    } catch { setErr("Couldn't open one of the photos. Try a JPG or PNG.") }
    setBusy(null)
  }
  const ready = !!title.trim() && (mode === 'file' ? !!file : mode === 'photos' ? picks.length > 0 : text.trim().length > 40)
  const save = async () => {
    if (!ready || busy) return
    setErr('')
    try {
      const id = `bk${Date.now()}`
      if (mode === 'photos') {
        let texts: string[] = picks.map(() => '')
        if (readText) {
          setBusy('Reading the text in the photos…')
          texts = await readPhotos(picks.map((p) => p.img.src), (d, t) => setBusy(`Reading the text in photo ${d} of ${t}…`))
        }
        const images = picks.map((p) => ({ ...p.img, caption: text.trim() || undefined }))
        const passages = photoPassages(id, title.trim(), picks, texts, text)
        const words = texts.filter((t) => t.length > 20).length
        await add({ id, title: title.trim(), author: author.trim() || 'Your photos', kind: 'photos', addedAt: Date.now(), passages, images })
        toast(`Added “${title.trim()}”: ${picks.length} ${picks.length === 1 ? 'photo' : 'photos'}${readText ? (words ? `, text read from ${words}` : ', no text found') : ''}`)
        close(); return
      }
      let pages = [text], paged = false
      if (mode === 'file' && file) {
        setBusy('Reading the book…')
        const r = await readBook(file, (d, t) => setBusy(`Reading page ${d} of ${t}…`))
        pages = r.pages; paged = r.paged
      }
      const passages = cutIntoPassages(id, pages, paged)
      if (!passages.length) { setErr(mode === 'file' ? "Couldn't find text in this file. If it is a scanned book, add its pages as photos instead." : 'Add a little more text.'); setBusy(null); return }
      const flowers = new Set(passages.flatMap((p) => p.flowers)).size
      await add({ id, title: title.trim(), author: author.trim() || 'Unknown author', kind: mode === 'paste' ? 'notes' : 'upload', addedAt: Date.now(), passages, file: file?.name })
      toast(`Added “${title.trim()}”: ${passages.length} passages${flowers ? `, ${flowers} flowers` : ''}`)
      close()
    } catch {
      setErr("Couldn't read this file. Try a PDF with selectable text, or a .txt file.")
      setBusy(null)
    }
  }
  return (
    <div className="kb-addbody">
      <h3 className="sheet-title">Add to the knowledge base</h3>
      <p className="muted small">Suggestions and answers will use it, and show where they come from.</p>
      <Segmented id="kb-add-mode" value={mode} onChange={(v) => { setMode(v); setErr('') }} options={[{ value: 'file', label: 'Book file' }, { value: 'photos', label: 'Photos' }, { value: 'paste', label: 'Text' }]} />
      {mode === 'file' && (
        <button type="button" className={'kb-drop' + (file ? ' has-file' : '')} onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
          {file ? <><FileText size={26} aria-hidden /><b>{file.name}</b><small>{(file.size / 1024 / 1024).toFixed(1)} MB · tap to change</small></> : <><Upload size={26} aria-hidden /><b>Choose a book</b><small>PDF, TXT or Markdown</small></>}
        </button>
      )}
      {mode === 'photos' && (
        <>
          <div className="kb-photo-pick" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addPhotos([...e.dataTransfer.files]) }}>
            {picks.map((pk, i) => (
              <m.div key={pk.id} className="kb-photo-tile" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                <img src={pk.img.src} alt={`Photo ${i + 1}`} />
                <button type="button" className="kb-photo-x" onClick={() => setPicks((x) => x.filter((y) => y.id !== pk.id))} aria-label={`Remove photo ${i + 1}`}><X size={14} aria-hidden /></button>
              </m.div>
            ))}
            {picks.length < 20 && (
              <button type="button" className="kb-photo-add" onClick={() => photoIn.current?.click()}>
                {picks.length ? <ImagePlus size={22} aria-hidden /> : <Camera size={26} aria-hidden />}
                <b>{picks.length ? 'Add more' : 'Take or choose photos'}</b>
                {!picks.length && <small>Book pages, charts, handwritten notes</small>}
              </button>
            )}
          </div>
          <label className="toggle-row kb-read"><input type="checkbox" checked={readText} onChange={(e) => setReadText(e.target.checked)} /><span>Read the text in the photos <small>So they can be searched and shown as references. Takes a few seconds per photo.</small></span></label>
          <label className="kb-field"><span>What's in them <small className="muted">(optional)</small></span><textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Bach flower chart: fear group. Or a few words about the photo." /></label>
        </>
      )}
      {mode === 'paste' && <label className="kb-field"><span>Text</span><textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a chapter, your notes, or a case study. Blank lines separate passages." /></label>}
      <input ref={input} type="file" accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown,image/*" hidden onChange={(e) => pick(e.target.files?.[0])} aria-label="Book file" data-testid="kb-file" />
      <input ref={photoIn} type="file" accept="image/*" multiple hidden onChange={(e) => { void addPhotos([...(e.target.files ?? [])]); e.target.value = '' }} aria-label="Photos" data-testid="kb-photos" />
      <label className="kb-field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={mode === 'photos' ? 'e.g. Bach flower chart' : 'e.g. Bach Flower Therapy'} /></label>
      <label className="kb-field"><span>{mode === 'photos' ? 'Source' : 'Author'}</span><input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder={mode === 'photos' ? 'Book or where the photo is from (optional)' : 'Who wrote it'} /></label>
      {err && <p className="kb-err" role="alert">{err}</p>}
      <p className="muted small kb-rights">Add books and photos you own or have the right to use. They stay private to BeWise.</p>
      <div className="sheet-fab">
        <m.button type="button" className="fab" disabled={!ready || !!busy} onClick={save} whileTap={{ scale: 0.97 }}>
          {mode === 'photos' ? <ImagePlus size={20} aria-hidden /> : <BookOpen size={20} aria-hidden />} {busy ?? (mode === 'photos' ? `Add ${picks.length || ''} ${picks.length === 1 ? 'photo' : 'photos'}`.replace('  ', ' ') : 'Add to the knowledge base')}
        </m.button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- ask your knowledge base
interface Turn { id: number; q: string; a: Answer }
const HERO_FLOWERS = ['Mimulus', 'Wild Rose', 'Chicory', 'Gorse', 'Impatiens']
const STARTERS = ["Someone who can't say no", 'Fear of something known or unknown?', 'Flowers for grief and shock', "Can't sleep, thoughts going round", 'How many flowers in one blend?']

function Ask() {
  const { index, books } = useKnowledge()
  const [turns, setTurns] = useState<Turn[]>([])
  const [q, setQ] = useState('')
  const [thinking, setThinking] = useState(false)
  const [open, setOpen] = useState<Hit | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const seq = useRef(0)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [turns.length, thinking])
  const ask = (text: string) => {
    const t = text.trim(); if (!t || thinking) return
    setQ(''); setThinking(true)
    setTimeout(() => { setTurns((x) => [...x, { id: ++seq.current, q: t, a: answer(index, t) }]); setThinking(false) }, 450)
  }
  return (
    <section className="kb-ask" aria-label="Ask your knowledge base">
      {turns.length === 0 && (
        <div className="kb-ask-hello">
          <div className="kb7-hero" aria-hidden>{HERO_FLOWERS.map((f, i) => <m.span key={f} initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.05 + i * 0.07, type: 'spring', stiffness: 300, damping: 20 }}><FlowerArt name={f} decorative /></m.span>)}</div>
          <p><b>What would you like to know?</b> Answers come only from your knowledge base ({books.length} {books.length === 1 ? 'book' : 'books'}), with the reference for each part.</p>
          <div className="kb-starters">{STARTERS.map((s) => <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
        </div>
      )}
      <div className="kb-turns" aria-live="polite">
        {turns.map((t) => (
          <div key={t.id} className="kb-turn">
            <m.p className="bubble b-me kb-q" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{t.q}</m.p>
            <m.div className="kb-a" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
              <p className="kb-a-lead">{t.a.lead}</p>
              {t.a.flowers.length > 0 && <div className="kb-p-flowers">{t.a.flowers.map((f) => <span key={f} className="kb-fl"><FlowerArt name={f} decorative />{f}</span>)}</div>}
              {t.a.parts.map((p) => <p key={p.n} className="kb-a-part">{p.text} <sup>{p.n}</sup></p>)}
              {t.a.refs.length > 0 && <div className="kb-a-refs"><small>References</small>{t.a.refs.map((r) => <RefChip key={r.n} n={r.n} hit={r.hit} onOpen={setOpen} />)}</div>}
            </m.div>
          </div>
        ))}
        {thinking && <div className="kb-a kb-typing" aria-label="Looking in your knowledge base"><i /><i /><i /></div>}
        <div ref={endRef} />
      </div>
      <div className="kb-dock">
        <form className="composer kb-composer" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
          <textarea rows={1} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} placeholder="Ask your knowledge base…" aria-label="Your question" />
          <button className="send" type="submit" disabled={!q.trim() || thinking} aria-label="Ask"><Send size={18} /></button>
        </form>
        {!thinking && <LiveRefs text={q} refs={1} className="kb-live-dock" />}
      </div>
      {turns.length > 0 && <p className="muted small kb-note">Answers quote your knowledge base only. Your judgement decides.</p>}
      <PassageSheet hit={open} onClose={() => setOpen(null)} />
    </section>
  )
}

