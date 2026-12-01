/**
 * @module   prototype/consultant-app/ui/overview
 * @owner    CONSULTANT
 * Purpose:  The Overview tab, redesigned to be read at a glance (owner 2026-12-01: "too much text, hard to read"):
 *           one focus line for the session, four picture tiles (feelings, remedy, journey, Lo Shu), the week's moods,
 *           and the last sessions as small cards. Details live in their own tabs, one tap away.
 */
import { m } from 'motion/react'
import { AlertCircle, ChevronRight, Compass, Droplet, Grid3x3, Heart, Star } from 'lucide-react'
import { FeelingChips, FlowerStack } from './art'
import { MoodFace } from './kit'
import { TypeBadge } from './bits'
import { LoShuGrid } from './loshu'
import { journeyTag, recency, wellnessSummary, feelingWord } from '../lib/journey'
import { adherence, type PersonView } from '../lib/derive'
import { loShu } from '../lib/loshu'
import { moodStats, MOOD_LABEL, type PersonTab } from '../lib/summaries'
import { fmtShort, fmtWeekday } from '../lib/time'
import { DAY, startOfDay } from '../data/seed'

const EASE = [0.22, 1, 0.36, 1] as const
const tile = (i: number) => ({ initial: { opacity: 0, y: 12, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.4, ease: EASE, delay: 0.06 + i * 0.06 } })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function OverviewV6({ v, now, open, onOpen }: { v: PersonView; now: number; open: (t: PersonTab) => void; onOpen?: (id: string) => void }) {
  const p = v.p
  const s = wellnessSummary(v, now)
  const j = journeyTag(v, now)
  const r = recency(v.last?.start, now)
  const ls = loShu(p.dob)
  const ad = adherence(p, now)
  const ms = moodStats(v, now, 14)
  const feelings = s.emotions.length ? s.emotions.map(cap) : ms.counts.slice(0, 3).map(([mood]) => MOOD_LABEL[mood])
  const done = v.past.filter((a) => a.status === 'completed')
  const today = startOfDay(now)
  const week = Array.from({ length: 7 }, (_, i) => today - (6 - i) * DAY).map((d) => ({ d, mood: p.moods.find((x) => x.day === d)?.mood }))
  const recent = [...done].reverse().slice(0, 3)
  const blend = v.blend?.remedy
  return (
    <div className="ov">
      {/* 1. the one thing to keep in mind */}
      <m.section className="ov-focus" {...tile(0)} aria-label="Focus for this session">
        <small>Focus for the session</small>
        <p className="ov-focus-line">{s.focus[0]}</p>
        {s.focus[1] && <p className="ov-focus-2">{s.focus[1]}</p>}
        {s.flag && <button type="button" className="ov-flag" onClick={() => open('remedy')}><AlertCircle size={15} aria-hidden /> {s.flag}</button>}
      </m.section>

      {/* 2. four picture tiles */}
      <div className="ov-grid">
        <m.button type="button" className="ov-tile t-feel" onClick={() => open('moods')} {...tile(1)}>
          <span className="ov-t-head"><Heart size={15} aria-hidden /> Feelings<ChevronRight size={15} aria-hidden /></span>
          {feelings.length ? <FeelingChips items={feelings} max={3} size="sm" /> : <span className="ov-t-empty">Nothing noted yet</span>}
          <small>{s.emotions.length ? 'From the last sessions' : ms.logged ? 'From the journal' : ''}</small>
        </m.button>
        <m.button type="button" className="ov-tile t-rem" onClick={() => open('remedy')} {...tile(2)}>
          <span className="ov-t-head"><Droplet size={15} aria-hidden /> Remedy<ChevronRight size={15} aria-hidden /></span>
          {blend ? <>
            <FlowerStack flowers={blend.flowers} size={30} max={4} />
            <b className="ov-t-big">{v.daysLeft !== undefined && v.daysLeft >= 0 ? `${v.daysLeft} days left` : 'Finished'}</b>
            <small>{ad ? `Drops: ${Math.round(ad.pct * 100)}% of days` : 'Drops not logged yet'}</small>
          </> : <span className="ov-t-empty">No remedy yet</span>}
        </m.button>
        <m.button type="button" className="ov-tile t-jour" onClick={() => open('sessions')} {...tile(3)}>
          <span className="ov-t-head"><Compass size={15} aria-hidden /> Journey<ChevronRight size={15} aria-hidden /></span>
          <b className="ov-t-big">{done.length} {done.length === 1 ? 'session' : 'sessions'}</b>
          {j && <span className={`journey j-${j.tag.toLowerCase()}`}>{j.tag}</span>}
          <small>{r ? <><i className={`ov-dot ${r.tone}`} aria-hidden /> Last {r.label}</> : 'First visit'}{v.avgRating ? <> · <Star size={11} aria-hidden /> {v.avgRating.toFixed(1)}</> : null}</small>
        </m.button>
        <m.button type="button" className="ov-tile t-ls" onClick={() => open('loshu')} {...tile(4)}>
          <span className="ov-t-head"><Grid3x3 size={15} aria-hidden /> Lo Shu<ChevronRight size={15} aria-hidden /></span>
          {ls ? <>
            <span aria-hidden><LoShuGrid ls={ls} small /></span>
            <small>Driver {ls.driver} · Conductor {ls.conductor}</small>
          </> : <span className="ov-t-empty">No date of birth yet</span>}
        </m.button>
      </div>

      {/* 3. the week, as faces */}
      {p.moods.length > 0 && (
        <m.section className="card pf-card ov-week" {...tile(5)} aria-label={`${p.first}'s week`}>
          <h2>{p.first}'s week</h2>
          <div className="mood-week">
            {week.map(({ d, mood }) => <div key={d} className="mw-day">{mood ? <MoodFace mood={mood} size={36} /> : <span className="mw-empty" role="img" aria-label="No entry" />}<small>{fmtWeekday(d).slice(0, 2)}</small></div>)}
          </div>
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
