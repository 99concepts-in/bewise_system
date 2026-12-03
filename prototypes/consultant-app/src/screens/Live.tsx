/**
 * @screens CN-05 + CN-06 + CN-08 — the session, in three calm stages.
 * v8 (owner 2026-12-03): "When we tap Start it is all too much data at once. First show the past summary, then he can
 *   start, where he will just take notes, but he can open any information if needed. Then he ends it, and then we ask
 *   to start preparing the remedy: the suggested remedy, select, then products, then a final review with prices."
 *   before  → past summary + one button: Start session (the clock starts here, not when the page opens)
 *   during  → timer + a big notes page; Summary, Feelings today and Profile are one tap away in sheets
 *   after   → "Prepare {name}'s remedy" (blend → products → review and prices), then a done card
 */
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { ArrowLeft, Check, ClipboardList, Droplet, Heart, Home, Lock, MapPin, Play, ShieldAlert, StopCircle, UserRound, Video, CalendarClock } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { Avatar, Chip, Empty, Segmented, Sheet, go } from '../ui/kit'
import { AdherenceCard } from '../ui/care'
import { FeelingChips, FlowerStack } from '../ui/art'
import { feelingTone } from '../ui/tone'
import { useSheets, typeLabel } from './Sheets'
import { TypeBadge } from '../ui/bits'
import { EmoFace } from '../ui/emoface'
import { personView, scanSummary, sinceLastRemedy } from '../lib/derive'
import { apptAmount } from '../lib/dashdata'
import { fmtShort, relative } from '../lib/time'
import { CONCERNS, DAY, MIN } from '../data/seed'
import { pron, type Appt, type Person } from '../data/types'

/** owner 2026-12-02: the follow-up is always 25 days after the session. */
const FOLLOW_UP_DAYS = 25
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
// opacity only: a transform here would trap the fixed bottom button inside the stage
const rise = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.25 } }

export default function Live({ id }: { id: string }) {
  const { s, dispatch, now } = useStore()
  const { person, byPerson } = useIndex()
  const sheets = useSheets()
  const a = s.appts.find((x) => x.id === id)
  const p = a ? person.get(a.personId) : undefined
  const history = useMemo(() => (a ? (byPerson.get(a.personId) ?? []).filter((x) => x.id !== a.id && x.start < a.start) : []), [a, byPerson])
  const v = useMemo(() => p && personView(p, history, now), [p, history, now])
  const [ending, setEnding] = useState(false)
  const [info, setInfo] = useState<null | 'summary' | 'feelings'>(null)
  const [tick, setTick] = useState(Date.now())
  const during = a?.status === 'in_session'
  useEffect(() => { if (!during) return; const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t) }, [during])

  if (!a || !p || !v) return <div className="screen"><Empty img="owl-read" title="Session not found" body="It may have been moved or removed." action={<button className="btn btn-quiet" onClick={() => go('/sessions')}>Back to sessions</button>} /></div>

  const stage: 'before' | 'during' | 'after' = during ? 'during' : a.status === 'completed' || a.status === 'no_show' ? 'after' : 'before'
  const scanning = a.service === 'scanning'
  const { obj, poss } = pron(p)
  const today = a.troubling ?? []
  const toggle = (c: string) => dispatch({ type: 'setTroubling', apptId: a.id, troubling: today.includes(c) ? today.filter((x) => x !== c) : [...today, c] })
  const startedAt = a.startedAt ?? a.start
  const elapsed = Math.max(0, tick - startedAt)
  const mm = Math.floor(elapsed / MIN), ss = Math.floor((elapsed % MIN) / 1000)
  const over = mm >= a.durationMin
  const took = a.endedAt && a.startedAt ? Math.max(1, Math.round((a.endedAt - a.startedAt) / MIN)) : undefined
  const back = () => go(stage === 'after' ? '/' : `/people/${p.id}`)

  return (
    <div className={`screen live lv lv-${stage}`}>
      <header className="live-top">
        <button className="icon-btn" onClick={back} aria-label={stage === 'after' ? 'Back to Today' : 'Back to profile'}><ArrowLeft size={20} /></button>
        <div className="live-who"><b>{stage === 'before' ? 'Before the session' : p.name}</b><small>{typeLabel(a)}, {a.durationMin} min</small></div>
        {stage === 'during' && <span className={'timer' + (over ? ' over' : '')} role="timer" aria-label={`${mm} minutes in`}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span>}
        {stage === 'after' && <span className="lv-ended"><Check size={14} strokeWidth={3} aria-hidden /> {a.status === 'no_show' ? "Didn't come" : took ? `${took} min` : 'Ended'}</span>}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {/* ---------------------------------------------------------------- 1. before: the past, in one card */}
        {stage === 'before' && (
          <m.div key="before" className="lv-stage" {...rise} exit={{ opacity: 0 }}>
            <div className="lv-hero">
              <Avatar name={p.name} size={72} />
              <div className="lv-hero-main">
                <h1>{p.name}</h1>
                <span className="lv-hero-meta"><TypeBadge service={a.service} kind={a.kind} big /><span className="pill">{a.mode === 'online' ? <><Video size={13} aria-hidden /> Online</> : <><MapPin size={13} aria-hidden /> In person</>}</span></span>
              </div>
            </div>
            <Summary a={a} p={p} history={history} now={now} />
            <div className="live-foot">
              <m.button className="fab lv-start" whileTap={{ scale: 0.97 }} onClick={() => dispatch({ type: 'start', apptId: a.id, now: Date.now() })}><Play size={20} aria-hidden /> Start session</m.button>
            </div>
          </m.div>
        )}

        {/* ---------------------------------------------------------------- 2. during: just notes; the rest one tap away */}
        {stage === 'during' && (
          <m.div key="during" className="lv-stage" {...rise} exit={{ opacity: 0 }}>
            <nav className="lv-tools" aria-label="Information">
              <button type="button" className="lv-tool t-sky" onClick={() => setInfo('summary')}><ClipboardList size={17} aria-hidden /> Summary</button>
              {!scanning && <button type="button" className="lv-tool t-pink" onClick={() => setInfo('feelings')}><Heart size={17} aria-hidden /> Feelings today{today.length ? <em>{today.length}</em> : null}</button>}
              {a.mode === 'online' && (a.meetingUrl
                ? <a className="lv-tool t-mint" href={a.meetingUrl} target="_blank" rel="noreferrer"><Video size={17} aria-hidden /> Open video</a>
                : <button type="button" className="lv-tool t-mint" onClick={() => sheets.session(a.id)}><Video size={17} aria-hidden /> Add video link</button>)}
              <button type="button" className="lv-tool t-lilac" onClick={() => go(`/people/${p.id}`)}><UserRound size={17} aria-hidden /> Profile</button>
            </nav>
            {a.safety && <p className="safety-note"><ShieldAlert size={18} aria-hidden /><span><b>Safety answer in the intake.</b> Open Summary to read it.</span></p>}
            <section className="lv-notes-card">
              <label className="lv-notes-head" htmlFor="lv-notes"><Lock size={15} aria-hidden /> {scanning ? 'Scanning notes' : 'Notes'} <small>Only you can see these</small></label>
              <textarea id="lv-notes" className="lv-notes" autoFocus placeholder={scanning ? `What you noticed in ${p.first}'s scan, and what you suggested…` : `What ${p.first} shares today…`} value={a.privateNote ?? ''} onChange={(e) => dispatch({ type: 'setNote', apptId: a.id, note: e.target.value })} />
              <p className="muted small saved">{a.privateNote ? 'Saved' : 'Saves as you type'}</p>
            </section>
            <div className="live-foot">
              <m.button className="fab" whileTap={{ scale: 0.97 }} onClick={() => setEnding(true)}><StopCircle size={20} aria-hidden /> End session</m.button>
            </div>
          </m.div>
        )}

        {/* ---------------------------------------------------------------- 3. after: prepare the remedy, then done */}
        {stage === 'after' && (
          <m.div key="after" className="lv-stage" {...rise}>
            {a.status === 'no_show' ? (
              <section className="lv-done tile-peach"><h1>Marked as not attended</h1><p>{p.first} gets a kind message to book again.</p></section>
            ) : scanning ? (
              <section className="lv-done tile-mint"><span className="lv-done-ic"><Check size={26} strokeWidth={3} aria-hidden /></span><h1>Session done</h1><p>Your scanning notes are saved on {p.first}'s profile.</p></section>
            ) : a.remedy ? (
              <section className="lv-done tile-mint">
                <span className="lv-done-ic"><Check size={26} strokeWidth={3} aria-hidden /></span>
                <h1>Remedy given</h1>
                <span className="lv-done-blend"><FlowerStack flowers={a.remedy.flowers} size={36} max={7} /></span>
                <p>{a.remedy.flowers.join(', ')}</p>
                <p className="lv-done-total"><b>{inr(apptAmount(a))}</b> sent to the office to bill and pack{a.products?.length ? `, with ${a.products.reduce((t, x) => t + x.qty, 0)} ${a.products.length === 1 && a.products[0].qty === 1 ? 'product' : 'products'}` : ''}.</p>
              </section>
            ) : (
              <section className="lv-next">
                <span className="lv-next-flowers" aria-hidden><img src="./img/bach/mimulus.webp" alt="" /><img src="./img/bach/walnut.webp" alt="" /><img src="./img/bach/olive.webp" alt="" /></span>
                <h1>Prepare {p.first}'s remedy</h1>
                <p>Session done{took ? ` in ${took} min` : ''}. Three short steps:</p>
                <ol className="lv-steps">
                  <li><em>1</em><span><b>Choose flowers</b><small>Suggested for {p.first} first</small></span></li>
                  <li><em>2</em><span><b>Add products</b><small>Oils, sprays and salts, if {p.first} would like</small></span></li>
                  <li><em>3</em><span><b>Review prices</b><small>Change any price; it goes to the office</small></span></li>
                </ol>
              </section>
            )}
            {a.privateNote && <details className="card lv-notes-read"><summary>Your notes from today</summary><p>{a.privateNote}</p></details>}
            <div className="live-foot">
              {a.status === 'completed' && !scanning && !a.remedy
                ? <m.button className="fab" whileTap={{ scale: 0.97 }} onClick={() => sheets.remedy(a.id)}><Droplet size={20} aria-hidden /> Prepare remedy</m.button>
                : <div className="lv-after-acts">
                    <button className="btn btn-quiet" onClick={() => go(`/people/${p.id}${scanning ? '?notes' : ''}`)}><UserRound size={18} aria-hidden /> Profile</button>
                    <m.button className="fab" whileTap={{ scale: 0.97 }} onClick={() => go('/')}><Home size={20} aria-hidden /> Back to Today</m.button>
                  </div>}
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <Sheet open={info === 'summary'} onClose={() => setInfo(null)} label="Summary">
        <h3 className="sheet-title">{p.first} before today</h3>
        <Summary a={a} p={p} history={history} now={now} />
      </Sheet>
      <Sheet open={info === 'feelings'} onClose={() => setInfo(null)} label="Feelings today">
        <h3 className="sheet-title">What's troubling {obj} today?</h3>
        <p className="muted small">Tap all that apply. They shape the flowers suggested for the remedy.</p>
        <div className="chips-wrap lv-feel-chips">
          {CONCERNS.map((c) => {
            const before = history.filter((x) => x.status === 'completed').at(-1)?.troubling?.includes(c)
            return <Chip key={c} tone={feelingTone(c)} active={today.includes(c)} onClick={() => toggle(c)}><span className="chip-face" aria-hidden><EmoFace word={c} size={24} /></span>{c}{before && !today.includes(c) ? <span className="chip-hint">last time</span> : null}</Chip>
          })}
        </div>
        <button className="btn btn-primary btn-block" onClick={() => setInfo(null)}>Done</button>
      </Sheet>
      <Sheet open={ending} onClose={() => setEnding(false)} label="End session">
        <EndBody first={p.first} poss={poss} scanning={scanning} onCancel={() => setEnding(false)} onEnd={(outcome, weeks, summary) => {
          dispatch({ type: 'endSession', apptId: a.id, outcome, followUpWeeks: weeks, shareSummary: summary, now: Date.now() })
          setEnding(false)
        }} />
      </Sheet>
    </div>
  )
}

/** The past in one card: what they picked, their note, last time, the current blend and how they are taking it. */
function Summary({ a, p, history, now }: { a: Appt; p: Person; history: Appt[]; now: number }) {
  const v = personView(p, history, now)
  const last = history.filter((x) => x.status === 'completed').at(-1)
  const scanning = a.service === 'scanning'
  const scan = scanning ? scanSummary(history, p.notes) : null
  const lines = sinceLastRemedy(v, now)
  const first = !last && !scan
  return (
    <section className="lv-sum" aria-label="Past summary">
      {a.safety && <p className="safety-note"><ShieldAlert size={18} aria-hidden /><span><b>Safety answer in the intake.</b> Read it before you begin.</span></p>}
      {(a.feelings?.length || a.note) && (
        <div className="lv-sum-row r-pink">
          <span className="lv-sum-k">Booked feeling</span>
          {a.feelings?.length ? <FeelingChips items={a.feelings} max={4} size="sm" /> : null}
          {a.note && <blockquote className="lv-quote">“{a.note}”</blockquote>}
        </div>
      )}
      <div className="lv-sum-row r-sky">
        <span className="lv-sum-k">{scanning ? 'Scanning so far' : 'Last time'}</span>
        {scan ? (
          <ul className="lv-lines">
            <li>{scan.count} {scan.count === 1 ? 'session' : 'sessions'}. Comes up most: {scan.themes.map(([t]) => t.toLowerCase()).join(', ') || 'nothing repeated yet'}.</li>
            <li>{fmtShort(scan.last.start)}: {scan.lastLine}</li>
            {scan.advice && <li>To follow up: {scan.advice}</li>}
          </ul>
        ) : last ? (
          <ul className="lv-lines">{(lines ?? [`Last session ${relative(last.start, now)}${last.troubling ? `: ${last.troubling.join(', ').toLowerCase()}` : ''}.`]).slice(0, 3).map((l, i) => <li key={i}>{l}</li>)}</ul>
        ) : <p className="lv-plain">First visit. {p.first}'s intake answers show here.</p>}
      </div>
      {!scanning && v.blend?.remedy && (
        <div className="lv-sum-row r-mint">
          <span className="lv-sum-k">Current remedy</span>
          <span className="lv-blend"><FlowerStack flowers={v.blend.remedy.flowers} size={30} max={5} /><span><b>{v.blend.remedy.flowers.join(', ')}</b><small>since {fmtShort(v.blend.remedy.givenAt)}</small></span></span>
          <AdherenceCard p={p} now={now} compact />
        </div>
      )}
      {first && !a.feelings?.length && !a.note && <p className="muted small">Nothing from before yet. Take your notes in the session.</p>}
    </section>
  )
}

function EndBody({ first, poss, scanning, onEnd, onCancel }: { first: string; poss: string; scanning: boolean; onEnd: (o: 'completed' | 'no_show', weeks: number | undefined, summary?: string) => void; onCancel: () => void }) {
  const [outcome, setOutcome] = useState<'completed' | 'no_show'>('completed')
  const weeks = FOLLOW_UP_DAYS / 7
  const [share, setShare] = useState(false)
  const [summary, setSummary] = useState('')
  return (
    <div className="end">
      <h3 className="sheet-title">End session with {first}</h3>
      <Segmented id="outcome" value={outcome} onChange={setOutcome} options={[{ value: 'completed', label: 'Completed' }, { value: 'no_show', label: `${first} didn't come` }]} />
      {outcome === 'completed' && <>
        <div className="field"><span>Follow-up in</span>
          {/* owner 2026-12-02: one follow-up only, 25 days after the session */}
          <p className="fu-fixed"><CalendarClock size={16} aria-hidden /> 25 days <small>{fmtShort(Date.now() + FOLLOW_UP_DAYS * DAY)}</small></p>
        </div>
        <label className="toggle-row"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /><span>Share a short summary with {first} <small>Optional. Kind and simple, never your private notes.</small></span></label>
        {share && <textarea className="notes" rows={3} placeholder={`For ${first}: what we talked about and ${poss} next small step…`} value={summary} onChange={(e) => setSummary(e.target.value)} />}
      </>}
      <div className="form-actions">
        <button className="btn btn-quiet" onClick={onCancel}>Keep going</button>
        <button className="btn btn-primary" onClick={() => onEnd(outcome, outcome === 'completed' ? weeks : undefined, share && summary.trim() ? summary.trim() : undefined)}>
          {outcome === 'completed' ? (scanning ? 'End and save notes' : 'End session') : 'Mark as not attended'}
        </button>
      </div>
    </div>
  )
}
