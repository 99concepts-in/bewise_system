/**
 * @module   prototype/consultant-app/lib/knowledge
 * @owner    CONSULTANT
 * Purpose:  Search the knowledge base (owner 2026-12-01): cut books into passages, find the passages that answer a question,
 *           point each remedy suggestion to the passage it rests on, and answer questions only from the books, with references.
 *           The prototype ranks passages in the browser (BM25 with feeling synonyms). On the live site the same passages go
 *           to the server, where the AI reads the top passages and answers in its own words, still citing them.
 */
import type { Book, Passage } from '../data/books'
import { FLOWERS } from '../data/seed'

export interface Hit { book: Book; passage: Passage; score: number }
export interface Ref { bookId: string; passageId: string; flower?: string; cite: string }

const STOP = new Set('a an and are as at be been but by can do does for from has have he her him his how i if in into is it its me my no not of on or our she so some than that the their them then there these they this to too us was we what when which who why will with you your about also more most only very just should would could client clients session today feel feels felt feeling says said told tell really lot things thing much many she he her his they them since still been'.split(' '))
/** Everyday feeling words → the words books use, so "can't sleep" finds White Chestnut and "worried" finds Mimulus. */
const SYN: Record<string, string[]> = {
  anxiety: ['anxious', 'fear', 'worry', 'dread', 'nervous'], anxious: ['anxiety', 'fear', 'worry'], worry: ['anxious', 'fear', 'worried'], worried: ['worry', 'anxious'],
  fear: ['afraid', 'scared', 'terror', 'panic', 'dread'], scared: ['fear', 'afraid'], afraid: ['fear'], panic: ['terror', 'fright', 'emergency'],
  overthinking: ['thoughts', 'mind', 'round', 'busy', 'unwanted'], thoughts: ['mind', 'overthinking'], sleep: ['awake', 'sleeplessness', 'mind', 'thoughts'], sleeping: ['sleep', 'awake'],
  sadness: ['sad', 'gloom', 'low', 'discouragement', 'disheartened'], sad: ['sadness', 'gloom', 'low'], low: ['gloom', 'sadness', 'heavy'], depressed: ['gloom', 'despair', 'low'],
  loneliness: ['lonely', 'alone', 'company'], lonely: ['loneliness', 'alone'], alone: ['lonely', 'loneliness'],
  anger: ['angry', 'irritability', 'resentment', 'hatred', 'impatience'], angry: ['anger', 'irritability'], irritated: ['irritability', 'impatience', 'annoyed'], irritability: ['impatience', 'anger'],
  insecurity: ['confidence', 'insecure', 'doubt', 'inferior', 'self-esteem'], confidence: ['insecurity', 'doubt', 'fail'],
  exhaustion: ['exhausted', 'tired', 'drained', 'weariness', 'strain', 'energy'], tired: ['exhaustion', 'weariness', 'drained'], drained: ['exhaustion', 'tired'],
  grief: ['loss', 'shock', 'past', 'nostalgia', 'missing'], loss: ['grief', 'shock'], shock: ['grief', 'fright', 'news'],
  indecision: ['decide', 'choices', 'unsure', 'direction'], overwhelm: ['overwhelmed', 'responsibility', 'too', 'over-stretched'], overwhelmed: ['overwhelm', 'responsibility'],
  guilt: ['guilty', 'self-blame', 'blame', 'apologising'], hurt: ['unappreciated', 'resentment', 'bitterness', 'jealousy'], jealousy: ['envy', 'suspicion'], jealous: ['jealousy', 'envy', 'suspicion'], envious: ['envy', 'jealousy'], resent: ['resentment', 'bitterness'], unfair: ['resentment', 'bitterness'], shy: ['fear', 'quiet'], nervous: ['fear', 'anxious'], decide: ['indecision', 'choices'], confused: ['indecision', 'doubt', 'direction'], ashamed: ['shame', 'unclean'], shame: ['unclean', 'ashamed'], perfectionist: ['standards', 'rigid', 'hard'], bossy: ['dominating', 'charge'], critical: ['criticism', 'intolerance'], homesick: ['homesickness', 'past'], past: ['nostalgia', 'homesickness'], future: ['daydreaming', 'dreams'], daydream: ['daydreaming'], lazy: ['weariness', 'face'], monday: ['weariness', 'face'], hide: ['hidden', 'cheerful'], cheerful: ['hidden', 'torment'],
  hopeless: ['hopelessness', 'despair', 'given'], hopelessness: ['hopeless', 'despair'], restless: ['restlessness', 'impatience'], change: ['transition', 'move'],
  please: ['pleasing', 'no'], pain: ['illness', 'fear'], ill: ['illness'], sick: ['illness'], exams: ['fear', 'confidence', 'fail'], exam: ['fear', 'confidence', 'fail'], work: ['responsibility', 'strain'], job: ['change', 'responsibility'], husband: ['loved', 'family'], wife: ['loved', 'family'], mother: ['loved', 'family'], children: ['loved', 'family'], crying: ['sadness', 'grief'], cry: ['sadness', 'grief'], stress: ['strain', 'overwhelm', 'tense'], stressed: ['strain', 'overwhelm', 'tense'], tension: ['tense', 'strain'], nightmares: ['night', 'fear', 'dread'], divorce: ['change', 'shock', 'loss'], death: ['grief', 'loss', 'shock'], died: ['grief', 'loss', 'shock'], breakup: ['loss', 'change', 'grief'], "can't": ['cannot'], control: ['charge', 'dominating', 'losing'],
}

export function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[’']/g, "'").split(/[^a-z'-]+/).map((w) => w.replace(/^['-]+|['-]+$/g, '')).filter((w) => w.length > 1 && !STOP.has(w)).map(stem)
}
function stem(w: string) {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2)
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}
/** synonyms keyed by the stemmed word, so "worried", "nightmares" and "crying" find theirs */
let SYN_STEM: Map<string, string[]> | null = null
const synOf = () => SYN_STEM ??= new Map(Object.entries(SYN).map(([k, v]) => [stem(k.toLowerCase()), v]))
function expand(q: string[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const t of q) {
    out.set(t, Math.max(out.get(t) ?? 0, 1))
    for (const s of synOf().get(t) ?? []) for (const st of tokens(s)) out.set(st, Math.max(out.get(st) ?? 0, 0.6))
  }
  return out
}

export interface KbIndex { books: Book[]; docs: { book: Book; passage: Passage; tf: Map<string, number>; len: number }[]; df: Map<string, number>; avg: number }
export function buildIndex(books: Book[]): KbIndex {
  const docs = books.flatMap((book) => book.passages.map((passage) => {
    const tf = new Map<string, number>()
    const toks = tokens(passage.section + ' ' + passage.text)
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1)
    return { book, passage, tf, len: toks.length }
  }))
  const df = new Map<string, number>()
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1)
  return { books, docs, df, avg: docs.reduce((t, d) => t + d.len, 0) / Math.max(1, docs.length) }
}

/** BM25 over passages; a flower filter keeps passages about that flower. */
export function search(ix: KbIndex, query: string, opts: { flower?: string; limit?: number } = {}): Hit[] {
  const q = expand(tokens(query))
  const N = ix.docs.length
  const hits: Hit[] = []
  for (const d of ix.docs) {
    if (opts.flower && !d.passage.flowers.includes(opts.flower)) continue
    let score = 0
    for (const [t, w] of q) {
      const f = d.tf.get(t); if (!f) continue
      const n = ix.df.get(t) ?? 0
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
      score += w * idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.len / ix.avg))
    }
    // a flower named in the question is a strong signal
    for (const fl of d.passage.flowers) if (query.toLowerCase().includes(fl.toLowerCase())) score += 4
    if (opts.flower) score += 0.5
    if (score > 0) hits.push({ book: d.book, passage: d.passage, score })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 5)
}

export const citeOf = (b: Book, p: Passage) => `${shortTitle(b.title)}${p.page ? `, p. ${p.page}` : `, ${p.section}`}`
export const shortTitle = (t: string) => t.replace(/ and Other Remedies$/, '').replace(/^The /, '')

/** The passage a suggested flower rests on, best matching the feelings that led to it. */
export function refFor(ix: KbIndex, flower: string, feelings: string[] = []): Hit | null {
  return search(ix, `${flower} ${feelings.join(' ')}`, { flower, limit: 1 })[0] ?? null
}

/** The knowledge base adds to the suggestions: flowers that the books tie to today's feelings, with the passage. */
export function bookSuggestions(ix: KbIndex, feelings: string[], limit = 6): { flower: string; hit: Hit }[] {
  if (!feelings.length) return []
  const out = new Map<string, Hit>()
  for (const f of feelings) for (const h of search(ix, f, { limit: 4 })) for (const fl of h.passage.flowers) if (FLOWERS.includes(fl) && fl !== 'Rescue Remedy' && !out.has(fl) && h.score > 1.2) out.set(fl, h)
  return [...out.entries()].slice(0, limit).map(([flower, hit]) => ({ flower, hit }))
}

/** Answer only from the books: the best passages, each with its reference, and the flowers they point to. */
export interface Answer { lead: string; parts: { text: string; n: number }[]; refs: { n: number; hit: Hit }[]; flowers: string[] }
export function answer(ix: KbIndex, question: string): Answer {
  const hits = search(ix, question, { limit: 4 }).filter((h, i, all) => i === 0 || h.score >= all[0].score * 0.35).slice(0, 3)
  if (!hits.length) return { lead: "I couldn't find this in your knowledge base. Try other words, or add a book that covers it.", parts: [], refs: [], flowers: [] }
  const refs = hits.map((hit, i) => ({ n: i + 1, hit }))
  const flowers = [...new Set(hits.flatMap((h) => h.passage.flowers))].filter((f) => f !== 'Rescue Remedy').slice(0, 5)
  const lead = flowers.length ? `Your knowledge base points to ${list(flowers)}.` : 'Here is what your knowledge base says.'
  return { lead, parts: refs.map(({ n, hit }) => ({ n, text: hit.passage.text })), refs, flowers }
}
const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`

// ---------------------------------------------------------------- adding a book: cut the text into passages
export function flowersIn(text: string): string[] {
  const t = text.toLowerCase()
  return FLOWERS.filter((f) => new RegExp(`\\b${f.toLowerCase().replace(/ /g, '\\s+')}\\b`).test(t))
}
/** Pages (or one long text) → passages of about 500–900 characters, split at paragraph or sentence ends. */
export function cutIntoPassages(bookId: string, pages: string[], paged: boolean): Passage[] {
  const out: Passage[] = []
  let section = 'Start'
  pages.forEach((page, pi) => {
    const paras = page.replace(/\r/g, '').split(/\n\s*\n|(?<=[.!?])\s{2,}/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)
    let buf = ''
    const flush = () => {
      const text = buf.trim(); buf = ''
      if (text.length < 40) return
      out.push({ id: `${bookId}-${out.length + 1}`, section, page: paged ? pi + 1 : undefined, text, flowers: flowersIn(text) })
    }
    for (const para of paras) {
      if (para.length < 70 && !/[.!?]$/.test(para) && /^[A-Z0-9]/.test(para)) { flush(); section = para.slice(0, 60); continue } // a heading
      if (buf.length + para.length > 900) flush()
      if (para.length > 900) { for (const s of para.match(/[^.!?]+[.!?]+\s*/g) ?? [para]) { if (buf.length + s.length > 900) flush(); buf += s } }
      else buf += (buf ? ' ' : '') + para
    }
    flush()
  })
  return out
}

// ---------------------------------------------------------------- live hints while typing (owner 2026-12-05)
/** As he types (session notes, or a question to the knowledge base): the passages that fit what he is writing now,
 *  and the flowers they point to. Reads the last couple of sentences, so the hints follow the conversation. */
export interface LiveHint { query: string; hits: Hit[]; flowers: { flower: string; hit: Hit }[] }
export function liveHints(ix: KbIndex, text: string, opts: { refs?: number; flowers?: number } = {}): LiveHint | null {
  const recent = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).slice(-2).join(' ').slice(-220)
  const q = tokens(recent).filter((t) => t.length > 2)
  if (!q.length) return null
  const hits = search(ix, recent, { limit: 6 })
  if (!hits.length || hits[0].score < 1.4) return null
  const good = hits.filter((h) => h.score >= hits[0].score * 0.4)
  const flowers = new Map<string, Hit>()
  for (const h of good) for (const f of h.passage.flowers) if (f !== 'Rescue Remedy' && FLOWERS.includes(f) && !flowers.has(f)) flowers.set(f, h)
  const seen = new Set<string>()
  const refs = good.filter((h) => !seen.has(h.passage.id) && seen.add(h.passage.id)).slice(0, opts.refs ?? 2)
  return { query: recent, hits: refs, flowers: [...flowers.entries()].slice(0, opts.flowers ?? 4).map(([flower, hit]) => ({ flower, hit })) }
}
