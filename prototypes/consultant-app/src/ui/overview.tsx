/**
 * @module   prototype/consultant-app/ui/overview
 * @owner    CONSULTANT
 * Purpose:  The Overview tab, redesigned to be read at a glance (owner 2026-12-01: "too much text, hard to read"):
 *           one focus line for the session, four picture tiles (feelings, remedy, journey, Lo Shu), the week's moods,
 *           and the last sessions as small cards. Details live in their own tabs, one tap away.
 */
import { m } from 'motion/react'
import { ChevronRight, Compass, Droplet, Grid3x3, Heart, Star } from 'lucide-react'
import { FeelingChips, FlowerStack } from './art'
import { MoodFace } from './kit'
import { TypeBadge } from './bits'
import { journeyTag, recency, feelingWord } from '../lib/journey'
import { adherence, type PersonView } from '../lib/derive'
import { loShu } from '../lib/loshu'
import { moodStats, MOOD_LABEL, type PersonTab } from '../lib/summaries'
import { fmtShort, fmtWeekday } from '../lib/time'

const EASE = [0.22, 1, 0.36, 1] as const
const tile = (i: number) => ({ initial: { opacity: 0, y: 12, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.4, ease: EASE, delay: 0.06 + i * 0.06 } })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function OverviewV6({ v, now, open, onOpen }: { v: PersonView; now: number; open: (t: PersonTab) => void; onOpen?: (id: string) => void }) {
  const p = v.p
  const j = journeyTag(v, now)
  const r = recency(v.last?.start, now)
  const ls = loShu(p.dob)
  const ad = adherence(p, now)
  const ms = moodStats(v, now, 14)
  const board = moodStats(v, now, 28)
  // most picked: every troubling emotion noted across sessions (and what they picked when booking), else the journal
  const tally = new Map<string, number>()
  for (const a of v.sessions) for (const f of [...(a.troubling ?? []), ...(a.feelings ?? [])]) tally.set(cap(feelingWord(f)), (tally.get(cap(feelingWord(f))) ?? 0) + 1)
  const top = tally.size ? [...tally.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k) : ms.counts.slice(0, 3).map(([mood]) => MOOD_LABEL[mood])
  const routine = !v.blend ? { text: 'No remedy yet', tone: 't-mute' }
    : !ad || ad.logged === 0 ? { text: 'Not ticking drops in the app', tone: 't-mute' }
    : ad.last7Missed >= 3 || ad.pct < 0.6 ? { text: 'Not taking the remedy regularly', tone: 't-warn' }
    : { text: 'Taking the remedy regularly', tone: 't-ok' }
  const done = v.past.filter((a) => a.status === 'completed')
  const recent = [...done].reverse().slice(0, 3)
  const blend = v.blend?.remedy
  // v7: what helps him most before a session: how they feel right now
  const nowFeel = [...(v.next?.feelings ?? []), ...(p.checkin?.harder ?? [])].map((f) => cap(feelingWord(f))).filter((f, i, a) => a.indexOf(f) === i).slice(0, 4)
  const lastMood = p.moods.at(-1)
  return (
    <div className="ov">
      {(nowFeel.length > 0 || lastMood) && (
        <m.section className="ov-now" {...tile(0)} aria-label="Right now">
          {lastMood && <span className="ov-now-face"><MoodFace mood={lastMood.mood} size={56} /></span>}
          <span className="ov-now-main">
            <small>Right now</small>
            <b>{lastMood ? `Feeling ${MOOD_LABEL[lastMood.mood].toLowerCase()}` : `${p.first} is coming with`}<span className="ov-now-when">{lastMood ? `, ${recency(lastMood.day, now)?.label ?? ''}` : ''}</span></b>
            {nowFeel.length > 0 && <FeelingChips items={nowFeel} max={4} size="sm" />}
          </span>
        </m.section>
      )}
      {/* owner 2026-12-02: just pointers. Remedy routine, most picked emotions, Lo Shu driver, appointments done; each opens its tab */}
      <m.section className="ov-points" {...tile(0)} aria-label="At a glance">
        <h2>At a glance</h2>
        <ul>
          <li><button type="button" className={`ovp ${routine.tone}`} onClick={() => open('remedy')}>
            <span className="ovp-ic" aria-hidden><Droplet size={18} /></span>
            <span className="ovp-main"><small>Remedy</small><b>{routine.text}</b>{blend && <span className="ovp-sub"><FlowerStack flowers={blend.flowers} size={22} max={5} />{v.daysLeft !== undefined && v.daysLeft >= 0 ? `${v.daysLeft} days left` : 'Blend finished'}</span>}</span>
            <ChevronRight size={18} aria-hidden className="ovp-go" />
          </button></li>
          <li><button type="button" className="ovp" onClick={() => open('moods')}>
            <span className="ovp-ic" aria-hidden><Heart size={18} /></span>
            <span className="ovp-main"><small>Most picked emotions</small>{top.length ? <FeelingChips items={top} max={3} size="sm" /> : <b>Nothing noted yet</b>}</span>
            <ChevronRight size={18} aria-hidden className="ovp-go" />
          </button></li>
          <li><button type="button" className="ovp" onClick={() => open('loshu')}>
            <span className="ovp-ic" aria-hidden><Grid3x3 size={18} /></span>
            <span className="ovp-main"><small>Lo Shu</small>{ls ? <b className="ovp-nums"><span><em>{ls.driver}</em> Driver</span><span><em>{ls.conductor}</em> Conductor</span></b> : <b>No date of birth yet</b>}</span>
            <ChevronRight size={18} aria-hidden className="ovp-go" />
          </button></li>
          <li><button type="button" className="ovp" onClick={() => open('sessions')}>
            <span className="ovp-ic" aria-hidden><Compass size={18} /></span>
            <span className="ovp-main"><small>Appointments</small><b><em className="ovp-big">{done.length}</em> done so far</b><span className="ovp-sub">{j && <span className={`journey j-${j.tag.toLowerCase()}`}>{j.tag}</span>}{r ? `Last ${r.label}` : 'First visit'}</span></span>
            <ChevronRight size={18} aria-hidden className="ovp-go" />
          </button></li>
        </ul>
      </m.section>

      {/* 3. owner 2026-12-02: the person's mood board, 4 weeks, with how often each feeling came up */}
      {board.logged > 0 && (
        <m.section className="card pf-card ov-board" {...tile(5)} aria-label={`${p.first}'s mood board`}>
          <div className="ovb-head"><h2>{p.first}'s mood board</h2><button type="button" className="link" onClick={() => open('moods')}>Moods <ChevronRight size={14} aria-hidden /></button></div>
          <div className="mcal" role="list" aria-label="Feelings, last 4 weeks">
            {board.days.slice(0, 7).map((d) => <small key={'h' + d.day} className="mcal-h" aria-hidden>{fmtWeekday(d.day).slice(0, 2)}</small>)}
            {board.days.map((d) => (
              <span key={d.day} role="listitem" className={'mcal-d' + (d.mood ? '' : ' is-blank')} aria-label={`${fmtShort(d.day)}: ${d.mood ? MOOD_LABEL[d.mood] : 'no entry'}`}>
                {d.mood ? <MoodFace mood={d.mood} size={32} /> : <i />}
                <small>{new Date(d.day).getDate()}</small>
              </span>
            ))}
          </div>
          <ul className="ovb-top">
            {board.counts.slice(0, 4).map(([mood, n]) => <li key={mood}><MoodFace mood={mood} size={24} /><span>{MOOD_LABEL[mood]}</span><b>{n}</b></li>)}
          </ul>
        </m.section>
      )}

      {/* 4. last sessions as small cards */}
      {recent.length > 0 && (
        <section className="ov-recent" aria-label="Last sessions">
          <div className="block-head"><h2>Last sessions</h2>{done.length > 3 && <button type="button" className="link" onClick={() => open('sessions')}>All {done.length} <ChevronRight size={14} aria-hidden /></button>}</div>
          <ul>
            {recent.map((a, i) => (
              <m.li key={a.id} {...tile(6 + i)}>
                <button type="button" className="ov-sess" onClick={onOpen ? () => onOpen(a.id) : undefined}>
                  <span className="ov-sess-top"><b>{fmtShort(a.start)}</b><TypeBadge service={a.service} kind={a.kind} />{a.rating ? <span className="mini-rating"><Star size={12} aria-hidden />{a.rating}</span> : null}</span>
                  {a.troubling?.length ? <FeelingChips items={a.troubling.map((x) => cap(feelingWord(x)))} max={3} size="sm" /> : null}
                  {a.remedy && <span className="ov-sess-blend"><FlowerStack flowers={a.remedy.flowers} size={22} max={5} /><small>{a.remedy.flowers.length} flowers</small></span>}
                  {a.benefits?.length ? <small className="ov-felt">Felt after: {a.benefits.slice(0, 2).join(', ').toLowerCase()}</small> : null}
                </button>
              </m.li>
            ))}
          </ul>
        </section>
      )}
      <p className="tagline ov-foot">Summaries describe, they don't diagnose. Verify with {p.first}.</p>
    </div>
  )
}
