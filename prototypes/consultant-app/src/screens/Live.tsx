/**
 * @screens CN-05 + CN-06 + CN-08 — the session, in three calm stages.
 * v9 (owner 2026-12-03): "When we start an appointment we should first see their form, then what emotion they're
 *   struggling with or a note, and then click Start today's session, where we can select emotions or take notes. On the
 *   side show all options: Lo Shu grid, past appointments (remedy, notes, emotions and the review they gave), their mood
 *   board. Scanning appointments have no remedy option, just notes, Lo Shu and other info. After he ends the session he
 *   sees 'Create remedy for NAME', then add products, then edit price or quantity, and send the order for making."
 *   + "Follow-up is automatic after 25 days, no need to ask; for scanning there is no fixed next visit, so don't show it."
 *   before  → their form → what they're struggling with → Start today's session (the clock starts here)
 *   during  → feelings (Bach only) + notes; side panel with Form, Lo Shu, Past sessions, Mood board
 *   after   → Create remedy for NAME (remedy → products → price and quantity → Send order for making);
 *             scanning has no remedy (owner 2026-12-03: "Scanning will not have remedy"): Session done, notes saved
 */
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { ArrowLeft, Check, ClipboardList, Droplet, Grid3x3, History, Home, Lock, MapPin, Pencil, Play, ShieldAlert, Smile, StopCircle, UserRound, Video, Star } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { Avatar, Chip, Empty, Segmented, Sheet, go, useMedia } from '../ui/kit'
import { FeelingChips, FlowerStack } from '../ui/art'
import { feelingTone } from '../ui/tone'
import { useSheets, typeLabel } from './Sheets'
import { TypeBadge } from '../ui/bits'
import { EmoFace } from '../ui/emoface'
import { LoShuPanel } from '../ui/loshu'
import { LiveRefs } from '../ui/knowledge'
import { withFeelings } from '../lib/live'
import { MoodsTab } from '../ui/persontabs'
import { personView, type PersonView } from '../lib/derive'
import { apptAmount, freeNames } from '../lib/dashdata'
import { fmtShort, relative } from '../lib/time'
import { CONCERNS, MIN } from '../data/seed'
import { pron, type Appt, type Person } from '../data/types'

/** owner 2026-12-02/03: Bach flower follow-up is always 25 days after the session, set without asking. Scanning has none. */
const FOLLOW_UP_DAYS = 25
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
// opacity only: a transform here would trap the fixed bottom button inside the stage
const rise = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.25 } }

type SideTab = 'form' | 'loshu' | 'past' | 'moods'
const SIDE_TABS: { k: SideTab; label: string; Icon: typeof ClipboardList; tone: string }[] = [
  { k: 'form', label: 'Form', Icon: ClipboardList, tone: 't-sky' },
  { k: 'loshu', label: 'Lo Shu', Icon: Grid3x3, tone: 't-lilac' },
  { k: 'past', label: 'Past sessions', Icon: History, tone: 't-pink' },
  { k: 'moods', label: 'Mood board', Icon: Smile, tone: 't-mint' },
]

/** the notes pad grows with what he writes, so the book hints stay just under the line he is typing */
const grow = (el: HTMLTextAreaElement | null) => { if (!el) return; el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px` }

export default function Live({ id }: { id: string }) {
  const { s, dispatch, now } = useStore()
  const { person, byPerson } = useIndex()
  const sheets = useSheets()
  const wide = useMedia('(min-width: 1100px)')
  const a = s.appts.find((x) => x.id === id)
  const p = a ? person.get(a.personId) : undefined
  const history = useMemo(() => (a ? (byPerson.get(a.personId) ?? []).filter((x) => x.id !== a.id && x.start < a.start) : []), [a, byPerson])
  const v = useMemo(() => p && personView(p, history, now), [p, history, now])
  const [ending, setEnding] = useState(false)
  const [side, setSide] = useState<SideTab>('form')
  const [sheetTab, setSheetTab] = useState<SideTab | null>(null)
  const [tick, setTick] = useState(Date.now())
  const during = a?.status === 'in_session'
  useEffect(() => { if (!during) return; const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t) }, [during])
  // a session started before v9 has no start stamp: stamp it now so the clock does not count from the booked time
  const unstamped = during && a && !a.startedAt ? a.id : null
  useEffect(() => { if (unstamped) dispatch({ type: 'start', apptId: unstamped, now: Date.now() }) }, [unstamped, dispatch])

  if (!a || !p || !v) return <div className="screen"><Empty img="owl-read" title="Session not found" body="It may have been moved or removed." action={<button className="btn btn-quiet" onClick={() => go('/sessions')}>Back to sessions</button>} /></div>

  const stage: 'before' | 'during' | 'after' = during ? 'during' : a.status === 'completed' || a.status === 'no_show' ? 'after' : 'before'
  const scanning = a.service === 'scanning'
  const { obj, poss } = pron(p)
  const today = a.troubling ?? []
  const toggle = (c: string) => {
    const next = today.includes(c) ? today.filter((x) => x !== c) : [...today, c]
    dispatch({ type: 'setTroubling', apptId: a.id, troubling: next })
    dispatch({ type: 'setNote', apptId: a.id, note: withFeelings(a.privateNote ?? '', next) })
  }
  const startedAt = a.startedAt ?? tick
  const elapsed = Math.max(0, tick - startedAt)
  const mm = Math.floor(elapsed / MIN), ss = Math.floor((elapsed % MIN) / 1000)
  const over = mm >= a.durationMin
  const took = a.endedAt && a.startedAt ? Math.max(1, Math.round((a.endedAt - a.startedAt) / MIN)) : undefined
  const back = () => go(stage === 'after' ? '/' : `/people/${p.id}`)
  const panel = (tab: SideTab, onTab: (t: SideTab) => void) => <SidePanel tab={tab} onTab={onTab} a={a} p={p} v={v} history={history} now={now} />
  const video = a.mode === 'online' && (a.meetingUrl
    ? <a className="lv-tool t-butter" href={a.meetingUrl} target="_blank" rel="noreferrer"><Video size={17} aria-hidden /> Open video</a>
    : <button type="button" className="lv-tool t-butter" onClick={() => sheets.session(a.id)}><Video size={17} aria-hidden /> Add video link</button>)

  return (
    <div className={`screen live lv lv-${stage}` + (stage === 'during' && wide ? ' lv-wide' : '')}>
      <header className="live-top">
        <button className="icon-btn" onClick={back} aria-label={stage === 'after' ? 'Back to Today' : 'Back to profile'}><ArrowLeft size={20} /></button>
        <div className="live-who"><b>{stage === 'before' ? 'Before the session' : p.name}</b><small>{typeLabel(a)}, {a.durationMin} min</small></div>
        {stage === 'during' && <span className={'timer' + (over ? ' over' : '')} role="timer" aria-label={`${mm} minutes in`}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span>}
        {stage === 'after' && <span className="lv-ended"><Check size={14} strokeWidth={3} aria-hidden /> {a.status === 'no_show' ? "Didn't come" : took ? `${took} min` : 'Ended'}</span>}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {/* ---------------------------------------------------------------- 1. before: their form, then what troubles them */}
        {stage === 'before' && (
          <m.div key="before" className="lv-stage" {...rise} exit={{ opacity: 0 }}>
            <div className="lv-hero">
              <Avatar name={p.name} size={72} />
              <div className="lv-hero-main">
                <h1>{p.name}</h1>
                <span className="lv-hero-meta"><TypeBadge service={a.service} kind={a.kind} big /><span className="pill">{a.mode === 'online' ? <><Video size={13} aria-hidden /> Online</> : <><MapPin size={13} aria-hidden /> In person</>}</span></span>
              </div>
            </div>
            <FormCard a={a} p={p} step={1} />
            <Struggles a={a} p={p} history={history} now={now} step={2} />
            <div className="live-foot">
              <m.button className="fab lv-start" whileTap={{ scale: 0.97 }} onClick={() => dispatch({ type: 'start', apptId: a.id, now: Date.now() })}><Play size={20} aria-hidden /> Start today's session</m.button>
            </div>
          </m.div>
        )}

        {/* ---------------------------------------------------------------- 2. during: feelings + notes; everything else on the side */}
        {stage === 'during' && (
          <m.div key="during" className="lv-stage" {...rise} exit={{ opacity: 0 }}>
            <div className="lv-during">
              <div className="lv-main">
                {!wide
                  ? <nav className="lv-tools" aria-label={`About ${p.first}`}>
                      {SIDE_TABS.map(({ k, label, Icon, tone }) => <button key={k} type="button" className={`lv-tool ${tone}`} onClick={() => setSheetTab(k)}><Icon size={17} aria-hidden /> {label}</button>)}
                      {video}
                    </nav>
                  : video && <div className="lv-tools">{video}</div>}
                {a.safety && <p className="safety-note"><ShieldAlert size={18} aria-hidden /><span><b>Safety answer in the form.</b> {wide ? 'See Form on the side.' : 'Open Form to read it.'}</span></p>}
                {!scanning && (
                  <section className="lv-feel" aria-labelledby="lv-feel-h">
                    <h2 id="lv-feel-h">What's troubling {obj} today?<small>{today.length ? `${today.length} chosen. They shape the remedy.` : 'Tap all that apply. They shape the remedy.'}</small></h2>
                    <div className="chips-wrap lv-feel-chips">
                      {CONCERNS.map((c) => {
                        const before = history.filter((x) => x.status === 'completed').at(-1)?.troubling?.includes(c)
                        return <Chip key={c} tone={feelingTone(c)} active={today.includes(c)} onClick={() => toggle(c)}><span className="chip-face" aria-hidden><EmoFace word={c} size={24} /></span>{c}{before && !today.includes(c) ? <span className="chip-hint">last time</span> : null}</Chip>
                      })}
                    </div>
                  </section>
                )}
                <section className="lv-notes-card">
                  <label className="lv-notes-head" htmlFor="lv-notes"><Lock size={15} aria-hidden /> {scanning ? 'Scanning notes' : 'Notes'} <small>Only you can see these</small></label>
                  <textarea id="lv-notes" className="lv-notes" ref={grow} placeholder={scanning ? `What you noticed in ${p.first}'s scan, and what you suggested…` : `What ${p.first} shares today…`} value={a.privateNote ?? ''} onChange={(e) => { dispatch({ type: 'setNote', apptId: a.id, note: e.target.value }); grow(e.target) }} />
                  {!scanning && <LiveRefs text={a.privateNote ?? ''} />}
                  <p className="muted small saved">{a.privateNote ? 'Saved' : 'Saves as you type'}</p>
                </section>
              </div>
              {wide && <aside className="lv-side" aria-label={`About ${p.first}`}>{panel(side, setSide)}</aside>}
            </div>
            {/* owner 2026-12-05: "make the End session button subtle and non-intrusive" */}
            <div className="live-foot lv-end-foot">
              <m.button className="lv-end" whileTap={{ scale: 0.96 }} onClick={() => setEnding(true)}><StopCircle size={16} aria-hidden /> End session</m.button>
            </div>
          </m.div>
        )}

        {/* ---------------------------------------------------------------- 3. after: create the remedy, then the order is sent */}
        {stage === 'after' && (
          <m.div key="after" className="lv-stage" {...rise}>
            {a.status === 'no_show' ? (
              <section className="lv-done tile-peach"><h1>Marked as not attended</h1><p>{p.first} gets a kind message to book again.</p></section>
            ) : scanning ? (
              <section className="lv-done tile-mint"><span className="lv-done-ic"><Check size={26} strokeWidth={3} aria-hidden /></span><h1>Session done</h1><p>{took ? `${took} min. ` : ''}Your scanning notes are saved on {p.first}'s profile.</p></section>
            ) : a.remedy ? (
              <section className="lv-done tile-mint">
                <span className="lv-done-ic"><Check size={26} strokeWidth={3} aria-hidden /></span>
                <h1>Order sent for making</h1>
                <span className="lv-done-blend"><FlowerStack flowers={a.remedy.flowers} size={36} max={7} /></span>
                <p>{a.remedy.flowers.join(', ')}</p>
                <p className="lv-done-total">{a.complimentary ? <><b>Complimentary</b>, nothing to bill</> : <><b>{inr(apptAmount(a))}</b> to bill{a.discount ? ` after a ${inr(a.discount)}${a.discountPct ? ` (${a.discountPct}%)` : ''} discount` : ''}{a.freeItems?.length ? `${a.discount ? ',' : ''} with ${freeNames(a).join(', ')} complimentary` : ''}</>}{a.products?.length && !a.freeItems?.length ? `, with ${a.products.reduce((t, x) => t + x.qty, 0)} ${a.products.length === 1 && a.products[0].qty === 1 ? 'product' : 'products'}` : ''}. The office prepares and packs it.</p>
              </section>
            ) : (
              <section className="lv-next">
                <span className="lv-next-flowers" aria-hidden><img src="./img/bach/mimulus.webp" alt="" /><img src="./img/bach/walnut.webp" alt="" /><img src="./img/bach/olive.webp" alt="" /></span>
                <p className="lv-next-k"><Check size={15} strokeWidth={3} aria-hidden /> Session done{took ? ` in ${took} min` : ''}. Follow-up in {FOLLOW_UP_DAYS} days.</p>
                <h1>Create remedy for {p.first}?</h1>
                <ol className="lv-steps">
                  <li><em>1</em><span><b>Choose the remedy</b><small>Suggested for {p.first} first</small></span></li>
                  <li><em>2</em><span><b>Add products</b><small>Oils, sprays and salts, if {p.first} would like</small></span></li>
                  <li><em>3</em><span><b>Price and quantity</b><small>Change any of them</small></span></li>
                  <li><em>4</em><span><b>Send order for making</b><small>The office prepares, bills and packs it</small></span></li>
                </ol>
              </section>
            )}
            {a.privateNote && <details className="card lv-notes-read"><summary>Your notes from today</summary><p>{a.privateNote}</p></details>}
            <div className="live-foot">
              <div className="lv-after-acts">
                {a.status === 'completed' && !scanning && !a.remedy
                  ? <>
                      <button className="btn btn-quiet" onClick={() => go('/')}>Not now</button>
                      <m.button className="fab" whileTap={{ scale: 0.97 }} onClick={() => sheets.remedy(a.id)} aria-label={`Create remedy for ${p.first}`}><Droplet size={20} aria-hidden /> Create remedy<span className="lv-fab-name">&nbsp;for {p.first}</span></m.button>
                    </>
                  : <>
                      <button className="btn btn-quiet" onClick={() => go(`/people/${p.id}${scanning ? '?notes' : ''}`)}><UserRound size={18} aria-hidden /> Profile</button>
                      <m.button className="fab" whileTap={{ scale: 0.97 }} onClick={() => go('/')}><Home size={20} aria-hidden /> Back to Today</m.button>
                    </>}
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <Sheet open={sheetTab !== null} onClose={() => setSheetTab(null)} label={`About ${p.first}`}>
        {sheetTab && panel(sheetTab, setSheetTab)}
      </Sheet>
      <Sheet open={ending} onClose={() => setEnding(false)} label="End session">
        <EndBody first={p.first} poss={poss} scanning={scanning} onCancel={() => setEnding(false)} onEnd={(outcome, summary) => {
          dispatch({ type: 'endSession', apptId: a.id, outcome, followUpWeeks: outcome === 'completed' && !scanning ? FOLLOW_UP_DAYS / 7 : undefined, shareSummary: summary, now: Date.now() })
          setEnding(false)
        }} />
      </Sheet>
    </div>
  )
}

// ---------------------------------------------------------------- side panel: everything about them, one tab at a time
function SidePanel({ tab, onTab, a, p, v, history, now }: { tab: SideTab; onTab: (t: SideTab) => void; a: Appt; p: Person; v: PersonView; history: Appt[]; now: number }) {
  return (
    <div className="lv-panel">
      <div className="lv-ptabs" role="tablist" aria-label={`About ${p.first}`}>
        {SIDE_TABS.map(({ k, label, Icon, tone }) => (
          <button key={k} type="button" role="tab" id={`lvt-${k}`} aria-selected={tab === k} aria-controls="lv-pbody" className={`lv-ptab ${tone}` + (tab === k ? ' is-on' : '')} onClick={() => onTab(k)}><Icon size={16} aria-hidden /> {label}</button>
        ))}
      </div>
      <div className="lv-pbody" id="lv-pbody" role="tabpanel" aria-labelledby={`lvt-${tab}`}>
        {tab === 'form' && <><FormCard a={a} p={p} /><Struggles a={a} p={p} history={history} now={now} /></>}
        {tab === 'loshu' && <LoShuPanel p={p} now={now} />}
        {tab === 'past' && <PastSessions history={history} p={p} now={now} />}
        {tab === 'moods' && <MoodsTab v={v} now={now} />}
        <button type="button" className="btn btn-quiet btn-block lv-profile" onClick={() => go(`/people/${p.id}`)}><UserRound size={18} aria-hidden /> Open full profile</button>
      </div>
    </div>
  )
}

const SLEEP = ['Very poor', 'Poor', 'Okay', 'Good', 'Very good']
const yn = (b: boolean | undefined) => (b === undefined ? 'Not answered' : b ? 'Yes' : 'No')

function Dots({ n, label }: { n?: number; label: string }) {
  if (!n) return <span className="muted">Not answered</span>
  return <span className="lv-dots" role="img" aria-label={`${label} ${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}<b aria-hidden>{n}/5</b></span>
}

/** The client's intake form, as answered in the BeWise app when booking. */
function FormCard({ a, p, step }: { a: Appt; p: Person; step?: number }) {
  const f = a.intake
  const flag = f?.selfHarm && f.selfHarm !== 'No'
  return (
    <section className="lv-card lv-form" aria-label={`${p.first}'s form`}>
      <h2 className="lv-card-h">{step && <em>{step}</em>}<span>{p.first}'s form<small>Filled in the BeWise app when booking</small></span></h2>
      {!f ? <p className="lv-plain">{a.kind === 'first' ? `${p.first} hasn't filled the form yet. Ask the questions in the session.` : `No new form for this visit. ${p.first}'s earlier answers are on the profile.`}</p> : (
        <dl className="lv-qa">
          <div><dt>Sleep</dt><dd>{f.sleep ? SLEEP[f.sleep - 1] : 'Not answered'}{f.hours ? `, ${f.hours} hours a night` : ''}{f.wakes ? ', wakes at night' : ''}</dd></div>
          <div><dt>Energy</dt><dd><Dots n={f.energy} label="Energy" /></dd></div>
          <div><dt>Stress</dt><dd><Dots n={f.stress} label="Stress" /></dd></div>
          <div><dt>Changing in life</dt><dd>{f.life?.length ? f.life.join(', ') : 'Not answered'}</dd></div>
          <div><dt>Physical discomfort</dt><dd>{f.body?.length ? f.body.join(', ') : 'None'}</dd></div>
          <div><dt>Doctor or therapist</dt><dd>{yn(f.doctor)}</dd></div>
          <div><dt>Medicines</dt><dd>{f.medicines ?? 'None'}</dd></div>
          <div><dt>Allergies</dt><dd>{f.allergies ?? 'None'}</dd></div>
          {f.pregnant && <div><dt>Pregnant or breastfeeding</dt><dd>Yes</dd></div>}
          <div className={flag ? 'is-flag' : ''}><dt>Thoughts of self-harm</dt><dd>{flag ? <><ShieldAlert size={15} aria-hidden /> {f.selfHarm}. Talk about this gently first.</> : f.selfHarm ?? 'Not answered'}</dd></div>
        </dl>
      )}
    </section>
  )
}

/** What they picked when booking, and their note in their own words. */
function Struggles({ a, p, history, now, step }: { a: Appt; p: Person; history: Appt[]; now: number; step?: number }) {
  const last = history.filter((x) => x.status === 'completed').at(-1)
  return (
    <section className="lv-card lv-struggle" aria-label="Struggling with">
      <h2 className="lv-card-h">{step && <em>{step}</em>}<span>Struggling with</span></h2>
      {a.feelings?.length ? <FeelingChips items={a.feelings} max={6} /> : <p className="lv-plain">{p.first} didn't pick a feeling when booking.</p>}
      {a.note
        ? <blockquote className="lv-quote">“{a.note}”<small>{p.first}'s note</small></blockquote>
        : <p className="muted small">No note from {p.first}.</p>}
      {last && <p className="lv-last"><b>Last time</b>, {relative(last.start, now)}: {last.troubling?.length ? last.troubling.join(', ').toLowerCase() : typeLabel(last).toLowerCase()}{last.remedy ? `. Remedy: ${last.remedy.flowers.join(', ')}` : ''}.</p>}
    </section>
  )
}

/** Every earlier visit: their emotions, the remedy, his notes and the review they gave. */
/** Past sessions (owner 2026-12-05: "I should be able to open past sessions on click and edit notes or anything in it"). */
function PastSessions({ history, p, now }: { history: Appt[]; p: Person; now: number }) {
  const { s } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const list = history.filter((x) => x.status === 'completed' || x.status === 'no_show').slice().reverse()
  const open = openId ? s.appts.find((x) => x.id === openId) : undefined
  if (!list.length) return <section className="lv-card"><p className="lv-plain">This is {p.first}'s first session.</p></section>
  return (
    <>
      <ul className="lv-past">
        {list.map((x) => (
          <li key={x.id} className="lv-card lv-past-item">
            <button type="button" className="lv-past-hit" onClick={() => setOpenId(x.id)} aria-label={`Open the session of ${fmtShort(x.start)} to read or edit`}>
              <div className="lv-past-top"><b>{fmtShort(x.start)}</b><span>{typeLabel(x)}, {relative(x.start, now)}</span><span className="lv-past-edit" aria-hidden><Pencil size={14} /> Edit</span></div>
              {x.status === 'no_show' ? <p className="muted small">Didn't come.</p> : <>
                {(x.troubling?.length || x.feelings?.length) ? <div className="lv-past-row"><small>Emotions</small><FeelingChips items={x.troubling?.length ? x.troubling : x.feelings!} max={5} size="sm" /></div> : null}
                {x.remedy && <div className="lv-past-row"><small>Remedy</small><span className="lv-blend"><FlowerStack flowers={x.remedy.flowers} size={26} max={4} /><b>{x.remedy.flowers.join(', ')}</b></span></div>}
                {x.privateNote && <div className="lv-past-row"><small><Lock size={11} aria-hidden /> Notes</small><p>{x.privateNote}</p></div>}
                <div className="lv-past-row"><small>Their review</small>
                  {(x.rating || x.feedback || x.benefits?.length) ? <>
                    <p className="lv-review">{x.rating ? <span className="lv-stars" role="img" aria-label={`${x.rating} of 5 stars`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} className={i < x.rating! ? 'on' : ''} aria-hidden />)}</span> : null}{x.feedback ? <span>“{x.feedback}”</span> : null}</p>
                    {x.benefits?.length ? <span className="lv-benefits">{x.benefits.map((b) => <span key={b} className="tag tag-sage">{b}</span>)}</span> : null}
                  </> : <p className="muted small">No review yet.</p>}
                </div>
              </>}
            </button>
          </li>
        ))}
      </ul>
      <Sheet open={!!open} onClose={() => setOpenId(null)} label="Past session">
        {open && <PastSessionEdit x={open} p={p} now={now} done={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}

/** One past session, editable: emotions, private notes and the summary shared with the client. Saves as he types. */
export function PastSessionEdit({ x, p, now, done }: { x: Appt; p: Person; now: number; done: () => void }) {
  const { dispatch } = useStore()
  const scanning = x.service === 'scanning'
  const troubling = x.troubling?.length ? x.troubling : x.feelings ?? []
  const toggle = (c: string) => {
    const next = troubling.includes(c) ? troubling.filter((t) => t !== c) : [...troubling, c]
    dispatch({ type: 'setTroubling', apptId: x.id, troubling: next })
    dispatch({ type: 'setNote', apptId: x.id, note: withFeelings(x.privateNote ?? '', next) })
  }
  return (
    <div className="lv-pedit">
      <h3 className="sheet-title">{fmtShort(x.start)} {new Date(x.start).getFullYear()}</h3>
      <p className="muted small lv-pedit-sub">{typeLabel(x)} with {p.first}, {relative(x.start, now)}{x.status === 'no_show' ? `. ${p.first} didn't come.` : ''}</p>
      {!scanning && x.status !== 'no_show' && (
        <section aria-labelledby="pe-feel"><h4 id="pe-feel" className="lv-pedit-h">Emotions</h4>
          <div className="chips-wrap lv-feel-chips">
            {CONCERNS.map((c) => <Chip key={c} tone={feelingTone(c)} active={troubling.includes(c)} onClick={() => toggle(c)}><span className="chip-face" aria-hidden><EmoFace word={c} size={22} /></span>{c}</Chip>)}
          </div>
        </section>
      )}
      <section className="lv-notes-card lv-pedit-notes">
        <label className="lv-notes-head" htmlFor="pe-notes"><Lock size={15} aria-hidden /> {scanning ? 'Scanning notes' : 'Notes'} <small>Only you can see these</small></label>
        <textarea id="pe-notes" className="lv-notes" ref={grow} value={x.privateNote ?? ''} placeholder="Add your notes from this session…" onChange={(e) => { dispatch({ type: 'setNote', apptId: x.id, note: e.target.value }); grow(e.target) }} />
        {!scanning && <LiveRefs text={x.privateNote ?? ''} />}
      </section>
      {x.status !== 'no_show' && (
        <label className="kb-field lv-pedit-sum"><span>Summary shared with {p.first} <small className="muted">(they see this)</small></span>
          <textarea rows={3} value={x.sharedSummary ?? ''} placeholder={`Optional. What you talked about and ${p.first}'s next small step.`} onChange={(e) => dispatch({ type: 'setSummary', apptId: x.id, summary: e.target.value })} />
        </label>
      )}
      {x.remedy && <div className="lv-pedit-rem"><small>Remedy</small><span className="lv-blend"><FlowerStack flowers={x.remedy.flowers} size={26} max={5} /><b>{x.remedy.flowers.join(', ')}</b></span><small className="muted">Already sent for making. Change it with a new remedy from {p.first}'s profile.</small></div>}
      <p className="muted small">Changes save as you type.</p>
      <button type="button" className="btn btn-primary btn-block" onClick={done}><Check size={18} aria-hidden /> Done</button>
    </div>
  )
}

function EndBody({ first, poss, scanning, onEnd, onCancel }: { first: string; poss: string; scanning: boolean; onEnd: (o: 'completed' | 'no_show', summary?: string) => void; onCancel: () => void }) {
  const [outcome, setOutcome] = useState<'completed' | 'no_show'>('completed')
  const [share, setShare] = useState(false)
  const [summary, setSummary] = useState('')
  return (
    <div className="end">
      <h3 className="sheet-title">End session with {first}</h3>
      <Segmented id="outcome" value={outcome} onChange={setOutcome} options={[{ value: 'completed', label: 'Completed' }, { value: 'no_show', label: `${first} didn't come` }]} />
      {outcome === 'completed' && <>
        <label className="toggle-row"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /><span>Share a short summary with {first} <small>Optional. Kind and simple, never your private notes.</small></span></label>
        {share && <textarea className="notes" rows={3} placeholder={`For ${first}: what we talked about and ${poss} next small step…`} value={summary} onChange={(e) => setSummary(e.target.value)} />}
      </>}
      <div className="form-actions">
        <button className="btn btn-quiet" onClick={onCancel}>Keep going</button>
        <button className="btn btn-primary" onClick={() => onEnd(outcome, share && summary.trim() ? summary.trim() : undefined)}>
          {outcome === 'completed' ? (scanning ? 'End and save notes' : 'End session') : 'Mark as not attended'}
        </button>
      </div>
    </div>
  )
}
