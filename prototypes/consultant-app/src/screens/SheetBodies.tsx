/**
 * @screens CN-09 CN-10 CN-14 CN-15 CN-19 CN-28 — every bottom-sheet body, loaded lazily (and prefetched on idle).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Copy, Share2, ChevronLeft, Check, ArrowLeft, Zap, UserPlus, Search, ChevronRight, MapPin, MessageCircle, MessageSquare, Phone, Star, Video, BellRing, PackageCheck, CalendarPlus, ClipboardCheck, IndianRupee, Repeat, Inbox, Brain, Flower2, X, Plus, ShoppingBag, Cake, Megaphone, Pin, Minus, Send, BadgePercent, Gift } from 'lucide-react'
import { durationOf, useIndex, useStore } from '../state/store'
import { parseDob } from '../lib/loshu'
import { Avatar, Chip, Segmented, go, softSpring, spring, useToast } from '../ui/kit'
import { dayLabel, fmtDay, fmtShort, fmtTime, relative, inr } from '../lib/time'
import { freeTimes, nextDays, nextFreeAny } from '../lib/slots'
import { DAY, FLOWERS, startOfDay } from '../data/seed'
import { suggestFlowers } from '../lib/derive'
import { FlowerTile, Suggestions } from '../ui/care'
import { FlowerArt, FlowerStack } from '../ui/art'
import { TypeBadge } from '../ui/bits'
import { ProductPicker, cartList, type Cart } from '../ui/products'
import { PRODUCTS, PRODUCT_IMG } from '../data/finance'
import { BookRefs } from '../ui/knowledge'
import { useKnowledge } from '../state/knowledge'
import { bookSuggestions, citeOf, refFor } from '../lib/knowledge'
import { type Appt, type Kind, type Mode, type Person, type Service } from '../data/types'

import { DEFAULT_MEET, MAX_FLOWERS, STATUS_LABEL, feeOf, typeLabel, BOOKING_LINK, waLink } from '../lib/labels'
import type { Api, Open } from './Sheets'

const SHOP_BY_KEY = new Map(PRODUCTS.map((x) => [x.key, x]))
const REORDER_PRICE = PRODUCTS.find((x) => x.key === 'reorder')!.price

// ---------------------------------------------------------------- time picker (his timings are never fixed: any time 7 AM–10 PM, clashes blocked)
function TimePicker({ duration, value, onChange, ignoreId, startDay }: { duration: number; value: number | null; onChange: (t: number) => void; ignoreId?: string; startDay?: number }) {
  const { s, now } = useStore()
  // owner 2026-12-03: booking from a day in the calendar opens on that day (the strip reaches it)
  const reach = startDay ? Math.ceil((startDay - startOfDay(now)) / DAY) + 3 : 0
  const days = useMemo(() => nextDays(now, Math.max(15, reach)), [now, reach])
  const counts = useMemo(() => days.map((d) => freeTimes(d, duration, s.appts, now, ignoreId).filter((x) => x.free).length), [days, duration, s.appts, now, ignoreId])
  const [day, setDay] = useState(() => value ? startOfDay(value) : startDay && days.includes(startDay) ? startDay : days[Math.max(0, counts.findIndex((c) => c > 0))])
  const times = useMemo(() => freeTimes(day, duration, s.appts, now, ignoreId), [day, duration, s.appts, now, ignoreId])
  const quick = useMemo(() => nextFreeAny(duration, s.appts.filter((a) => a.id !== ignoreId), now, 3), [duration, s.appts, now, ignoreId])
  const groups: [string, number, number][] = [['Morning', 7, 12], ['Afternoon', 12, 17], ['Evening', 17, 22]]
  return (
    <div className="tp">
      {quick.length > 0 && (
        <div className="tp-quick"><span className="muted small"><Zap size={13} /> Express</span>
          {quick.map((t) => <button key={t} className={'chip' + (value === t ? ' is-on' : '')} onClick={() => { setDay(startOfDay(t)); onChange(t) }}>{dayLabel(t, now)}, {fmtTime(t)}</button>)}
        </div>
      )}
      <div className="daystrip" role="listbox" aria-label="Day">
        {days.map((d, i) => (
          <button key={d} role="option" aria-selected={d === day} disabled={counts[i] === 0} className={'day' + (d === day ? ' is-on' : '')} onClick={() => setDay(d)}>
            {d === day && <m.span layoutId="day-pill" className="day-pill" transition={spring} />}
            <span className="day-wd">{i === 0 ? 'Today' : new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(d)}</span>
            <span className="day-n">{new Date(d).getDate()}</span>
            <span className="day-c">{counts[i] ? `${counts[i]} free` : 'full'}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <m.div key={day + '-' + duration} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          {groups.map(([label, h0, h1]) => {
            const list = times.filter(({ t }) => { const h = new Date(t).getHours(); return h >= h0 && h < h1 })
            if (!list.length) return null
            return (
              <div key={label} className="tp-group">
                <h5>{label}</h5>
                <div className="slot-grid tp-grid">
                  {list.map(({ t, free }) => (
                    <button key={t} className={'slot' + (value === t ? ' is-on' : '') + (free ? '' : ' is-taken')} disabled={!free} onClick={() => onChange(t)} aria-pressed={value === t} aria-label={`${fmtTime(t)}${free ? '' : ', taken'}`}>{fmtTime(t).replace(' AM', '').replace(' PM', '')}</button>
                  ))}
                </div>
              </div>
            )
          })}
          {times.length === 0 && <p className="muted small">No times left today. Pick another day.</p>}
        </m.div>
      </AnimatePresence>
    </div>
  )
}

function SlotBody({ o, close }: { o: Extract<Open, { k: 'slots' }>; close: () => void }) {
  const { s, dispatch, now } = useStore()
  const { person } = useIndex()
  const toast = useToast()
  const appt = s.appts.find((x) => x.id === o.apptId)!
  const p = person.get(appt.personId)!
  const [pick, setPick] = useState<number | null>(null)
  return (
    <div className="slots">
      <h3 className="sheet-title">Move {p.first}'s session</h3>
      <p className="muted small">Currently {dayLabel(appt.start, now).toLowerCase()} at {fmtTime(appt.start)}. {p.first} gets the new time on WhatsApp and in the app.</p>
      <TimePicker duration={appt.durationMin} value={pick} onChange={setPick} ignoreId={appt.id} />
      <button className="btn btn-primary btn-block" disabled={pick === null} onClick={() => { if (pick === null) return; dispatch({ type: 'reschedule', apptId: appt.id, start: pick }); toast(`Moved to ${dayLabel(pick, now)}, ${fmtTime(pick)}. ${p.first} will be told.`); close() }}>
        {pick === null ? 'Pick a time' : `Move to ${dayLabel(pick, now).toLowerCase()}, ${fmtTime(pick)}`}
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- give remedy: 1 blend → 2 products → 3 review with prices
// v7 (owner 2026-12-03): "after the remedy ask which products he'd like to add" and "edit the price of each in the final
// review screen; that price goes to the manager".
type Step = 'blend' | 'products' | 'review'
function RemedyBody({ apptId, personId, close }: { apptId?: string; personId: string; close: () => void }) {
  const { s, dispatch, now } = useStore()
  const { person, byPerson } = useIndex()
  const toast = useToast()
  const a = apptId ? s.appts.find((x) => x.id === apptId) : undefined
  const p = person.get(a?.personId ?? personId)!
  const all = byPerson.get(p.id) ?? []
  const lastFlowers = [...all.filter((x) => x.remedy && x.id !== a?.id).map((x) => x.remedy!), ...(p.remedies ?? [])].sort((x, y) => x.givenAt - y.givenAt).at(-1)?.flowers
  const [picked, setPicked] = useState<string[]>((lastFlowers ?? []).slice(0, MAX_FLOWERS))
  const [q, setQ] = useState('')
  const [allOpen, setAllOpen] = useState(false)
  const [cart, setCart] = useState<Cart>({})
  const [step, setStep] = useState<Step>('blend')
  const listFee = a ? feeOf(a.service, a.kind) : REORDER_PRICE
  const [fee, setFee] = useState<number>(a?.fee ?? listFee)
  const [prices, setPrices] = useState<Record<string, number>>({})
  // v10 (owner 2026-12-04): "two buttons here, Discount and Complimentary; I'll put the amount; it goes to the Office Manager app"
  // v11 (owner 2026-12-05): "complimentary for the product or consultation he selects, not just the whole order;
  // discount also in %, but hidden; by default the price". The two are independent now.
  const [discOn, setDiscOn] = useState(false)
  const [freeOn, setFreeOn] = useState(false)
  const [off, setOff] = useState(0)
  const [pct, setPct] = useState(0)
  const [byPct, setByPct] = useState(false)
  const [unfree, setUnfree] = useState<Set<string>>(new Set()) // lines he un-ticked; every line starts free
  const [why, setWhy] = useState('')
  const history = all.filter((x) => x.id !== a?.id && x.start < (a?.start ?? now))
  const { index: kb } = useKnowledge()
  const feelWords = useMemo(() => [...(a?.troubling ?? a?.feelings ?? []), ...(p.checkin?.harder ?? [])], [a?.troubling, a?.feelings, p.checkin])
  const fromBooks = useMemo(() => bookSuggestions(kb, feelWords).map((x) => ({ flower: x.flower, why: `Your books: ${citeOf(x.hit.book, x.hit.passage)}` })), [kb, feelWords])
  const suggestions = useMemo(() => suggestFlowers(p, history, a?.troubling ?? [], [], fromBooks), [p, history.length, a?.troubling, fromBooks]) // eslint-disable-line react-hooks/exhaustive-deps
  const suggested = new Set(suggestions.map((x) => x.flower))
  const ql = q.trim().toLowerCase()
  const list = FLOWERS.filter((f) => (ql ? f.toLowerCase().includes(ql) : !suggested.has(f)))
  const full = picked.length >= MAX_FLOWERS
  const toggle = (f: string) => {
    if (picked.includes(f)) { setPicked((x) => x.filter((y) => y !== f)); return }
    if (full) { toast(`A blend holds up to ${MAX_FLOWERS} flowers. Remove one to add ${f}.`); return }
    setPicked((x) => [...x, f])
  }
  const items = cartList(cart).map((x) => { const pr = SHOP_BY_KEY.get(x.key)!; return { ...x, name: pr.name, price: prices[x.key] ?? pr.price } })
  const subtotal = fee + items.reduce((t, x) => t + x.qty * x.price, 0)
  const lines = [{ key: 'session', name: a ? typeLabel(a) : 'Remedy bottle', amount: fee }, ...items.map((x) => ({ key: x.key, name: x.name, amount: x.qty * x.price }))]
  const freeLines = freeOn ? lines.filter((l) => !unfree.has(l.key)) : []
  const allFree = freeOn && freeLines.length === lines.length
  const freeValue = freeLines.reduce((t, l) => t + l.amount, 0)
  const rest = subtotal - freeValue
  const discount = !discOn || allFree ? 0 : byPct ? Math.round((rest * pct) / 100) : Math.min(off, rest)
  const total = rest - discount
  const freeWords = freeLines.map((l) => l.name).join(', ')
  const adj = {
    complimentary: allFree || undefined,
    freeItems: !allFree && freeLines.length ? freeLines.map((l) => l.key) : undefined,
    freeValue: !allFree && freeValue ? freeValue : undefined,
    discount: discount || undefined,
    discountPct: discount && byPct ? pct : undefined,
    adjustNote: (discOn || freeOn) && why.trim() ? why.trim() : undefined,
  }
  const toggleFree = (k: string) => setUnfree((u) => { const n = new Set(u); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const give = () => {
    const refs = picked.map((f) => ({ f, h: refFor(kb, f, feelWords) })).filter((x) => x.h).map(({ f, h }) => ({ flower: f, bookId: h!.book.id, passageId: h!.passage.id, cite: citeOf(h!.book, h!.passage), text: h!.passage.text }))
    const products = items.map((x) => ({ key: x.key, qty: x.qty, price: x.price }))
    if (a) dispatch({ type: 'giveRemedy', apptId: a.id, flowers: picked, now: Date.now(), products, refs, fee, ...adj })
    else {
      dispatch({ type: 'giveRemedyBetween', personId: p.id, id: `rm${Date.now()}`, flowers: picked, now: Date.now(), refs, price: fee, ...adj })
    }
    const parts = [discount ? `after a ${inr(discount)}${adj.discountPct ? ` (${adj.discountPct}%)` : ''} discount` : '', !allFree && freeLines.length ? `with ${freeWords} complimentary` : ''].filter(Boolean)
    toast(allFree ? `Order sent for making. Complimentary for ${p.first}; the office prepares and packs it.`
      : `Order sent for making. ${inr(total)} to bill ${p.first}${parts.length ? ' ' + parts.join(', ') : ''}; the office prepares and packs it.${s.acct.autoSend && total > 0 ? ' Invoice sent on WhatsApp.' : ''}`)
    close()
  }
  const steps: { k: Step; label: string }[] = [{ k: 'blend', label: 'Remedy' }, ...(a ? [{ k: 'products' as Step, label: 'Products' }] : []), { k: 'review', label: 'Review' }]
  const setQty = (key: string, q: number) => setCart((c) => ({ ...c, [key]: Math.max(0, Math.min(20, q)) }))
  const at = steps.findIndex((x) => x.k === step)
  const root = useRef<HTMLDivElement>(null)
  const goStep = (k: Step) => { setStep(k); root.current?.closest('.sheet-body')?.scrollTo({ top: 0 }) }
  return (
    <div className="remedy" ref={root}>
      <h3 className="sheet-title">{step === 'products' ? `Products for ${p.first}?` : step === 'review' ? 'Price and quantity' : `Create remedy for ${p.first}`}</h3>
      <ol className="rm-steps" aria-label="Steps">
        {steps.map((x, i) => (
          <li key={x.k} className={i < at ? 'is-done' : i === at ? 'is-on' : ''} aria-current={i === at ? 'step' : undefined}>
            <button type="button" disabled={i > at} onClick={() => goStep(x.k)}><em>{i < at ? <Check size={12} strokeWidth={3.5} aria-hidden /> : i + 1}</em>{x.label}</button>
          </li>
        ))}
      </ol>

      {step === 'blend' && <>
        {/* v8 (owner 2026-12-03): "see the remedy suggested and then select": suggestions first, every flower one tap away */}
        <p className="muted small">{a ? `Session ${dayLabel(a.start, now).toLowerCase()}.` : 'Between sessions: a refill or a changed blend. The office prepares and sends it.'}{lastFlowers ? ' Started from the last blend; tap a flower to remove it.' : ''}</p>
        {!ql && <Suggestions first={p.first} items={suggestions} picked={picked} onToggle={toggle} full={full} limit={7}
          onAddAll={() => setPicked((x) => [...new Set([...x, ...suggestions.map((sg) => sg.flower)])].slice(0, MAX_FLOWERS))} />}
        <section className="blend-box" aria-label={`${p.first}'s blend`}>
          <div className="blend-head"><h4>In the bottle</h4><span className="blend-count" aria-live="polite">{picked.length}/{MAX_FLOWERS} flowers</span></div>
          <div className="blend">
            <AnimatePresence initial={false}>
              {picked.map((f) => (
                <m.button layout key={f} type="button" className="blend-chip" onClick={() => toggle(f)} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ duration: 0.18 }} aria-label={`Remove ${f}`}>
                  <FlowerArt name={f} decorative /><span>{f}</span><X size={14} aria-hidden />
                </m.button>
              ))}
            </AnimatePresence>
            {picked.length === 0 && <span className="muted small">Tap a suggested flower to add it.</span>}
          </div>
          <p className="dosage"><b>4 drops, 4 times a day</b> for 3 weeks, 30 ml bottle</p>
        </section>
        {!ql && <BookRefs flowers={picked.length ? picked : suggestions.slice(0, 4).map((sg) => sg.flower)} feelings={feelWords} first={p.first} />}
        {!allOpen && !ql && suggestions.length > 0
          ? <button type="button" className="btn btn-quiet btn-block rm-all-open" onClick={() => setAllOpen(true)}>Choose from all {FLOWERS.length} flowers</button>
          : <section className="all-flowers">
          <h4 className="sugg-title">{ql ? `Flowers matching “${q.trim()}”` : suggestions.length ? 'All other flowers' : 'All flowers'}</h4>
          <div className="search-wrap search-in-sheet">
            <Search size={18} aria-hidden />
            <input className="search" placeholder="Search by flower name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search flowers" />
            {q && <button type="button" className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear search"><X size={16} /></button>}
          </div>
          {list.length === 0 && <p className="muted small">No flower matches “{q.trim()}”.</p>}
          <ul className="ftile-grid">
            {list.map((f) => <li key={f}><FlowerTile name={f} on={picked.includes(f)} onToggle={toggle} full={full} /></li>)}
          </ul>
        </section>}
        <div className="sheet-fab">
          <m.button type="button" className="fab" disabled={!picked.length} onClick={() => goStep(a ? 'products' : 'review')} whileTap={{ scale: 0.97 }}>
            {picked.length ? <>Next: {a ? 'products' : 'review'} <ChevronRight size={20} aria-hidden /></> : 'Pick at least one flower'}
          </m.button>
        </div>
      </>}

      {step === 'products' && <>
        <p className="muted small">Would {p.first} like anything with the remedy? Oils, sprays and salts go in the same parcel.</p>
        <ProductPicker cart={cart} onChange={setCart} title="BeWise shop" />
        <div className="sheet-fab rm-fab2">
          <button type="button" className="btn btn-quiet" onClick={() => { setCart({}); goStep('review') }}>No products</button>
          <m.button type="button" className="fab" disabled={!cartList(cart).length} onClick={() => goStep('review')} whileTap={{ scale: 0.97 }}>
            {cartList(cart).length ? <>Next: review <ChevronRight size={20} aria-hidden /></> : 'Pick a product'}
          </m.button>
        </div>
      </>}

      {step === 'review' && <>
        <p className="muted small">Change any price or quantity. What you set here goes to the office to make the order and bill {p.first}.</p>
        <ul className="rv-list">
          <li className="rv-row rv-remedy">
            <span className="rv-img"><FlowerStack flowers={picked} size={30} max={3} /></span>
            <span className="rv-main"><b>{a ? `${typeLabel(a)} with remedy` : 'Remedy bottle'}</b><small>{picked.join(', ')}</small></span>
            <PriceInput value={fee} onChange={setFee} label={a ? 'Session price' : 'Remedy price'} list={listFee} />
          </li>
          {items.map((x) => (
            <li key={x.key} className="rv-row has-qty">
              <span className="rv-img rv-prod">{PRODUCT_IMG[x.key] ? <img src={PRODUCT_IMG[x.key]} alt="" /> : <ShoppingBag size={18} aria-hidden />}</span>
              <span className="rv-main"><b>{x.name}</b><small>{x.qty} × {inr(x.price)} = {inr(x.qty * x.price)}</small></span>
              <span className="rv-edit">
                {/* v9 (owner 2026-12-03): "edit pricing or quantity" */}
                <span className="rv-qty" role="group" aria-label={`${x.name} quantity`}>
                  <button type="button" onClick={() => setQty(x.key, x.qty - 1)} aria-label={x.qty === 1 ? `Remove ${x.name}` : `One less ${x.name}`}>{x.qty === 1 ? <X size={15} aria-hidden /> : <Minus size={15} aria-hidden />}</button>
                  <b aria-live="polite">{x.qty}</b>
                  <button type="button" onClick={() => setQty(x.key, x.qty + 1)} aria-label={`One more ${x.name}`} disabled={x.qty >= 20}><Plus size={15} aria-hidden /></button>
                </span>
                <PriceInput value={x.price} onChange={(v) => setPrices((pr) => ({ ...pr, [x.key]: v }))} label={`${x.name} price each`} list={SHOP_BY_KEY.get(x.key)!.price} />
              </span>
            </li>
          ))}
        </ul>
        {a && !items.length && <button type="button" className="prod-open" onClick={() => goStep('products')}><ShoppingBag size={18} aria-hidden /><span><b>Add products</b><small>Oils, sprays, salts. They go with the bottle.</small></span><Plus size={18} aria-hidden /></button>}
        <div className="rv-adjust" role="group" aria-label="Discount or complimentary">
          <button type="button" className={'rv-adj t-peach' + (discOn ? ' is-on' : '')} aria-pressed={discOn} onClick={() => setDiscOn((x) => !x)}><BadgePercent size={18} aria-hidden /> Discount</button>
          <button type="button" className={'rv-adj t-lilac' + (freeOn ? ' is-on' : '')} aria-pressed={freeOn} onClick={() => { setFreeOn((x) => !x); setUnfree(new Set()) }}><Gift size={18} aria-hidden /> Complimentary</button>
        </div>
        {freeOn && (
          <div className="rv-adj-body t-lilac">
            {lines.length === 1
              ? <p className="rv-adj-line"><Gift size={16} aria-hidden /> The whole order is free for {p.first}. The office still makes and packs it.</p>
              : <>
                  <p className="rv-adj-line"><Gift size={16} aria-hidden /> Tick what is free for {p.first}.</p>
                  <ul className="rv-free" aria-label="Complimentary items">
                    {lines.map((l) => {
                      const on = !unfree.has(l.key)
                      return (
                        <li key={l.key}>
                          <label className={'rv-free-item' + (on ? ' is-on' : '')}>
                            <input type="checkbox" checked={on} onChange={() => toggleFree(l.key)} aria-label={`${l.name} complimentary`} />
                            <span className="rv-free-box" aria-hidden>{on && <Check size={14} strokeWidth={3.5} />}</span>
                            <span className="rv-free-name">{l.name}</span>
                            <span className="rv-free-amt">{inr(l.amount)}</span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                  {allFree && <p className="rv-adj-hint">The whole order is free. Untick what {p.first} pays for.</p>}
                </>}
          </div>
        )}
        {discOn && !allFree && (
          <div className="rv-adj-body t-peach">
            <label className="rv-adj-amt"><span>{byPct ? 'Discount' : 'Discount amount'}{byPct && discount > 0 ? <small> {inr(discount)}</small> : null}</span>
              {byPct
                ? <span className="rv-price rv-off"><input type="number" inputMode="numeric" min={0} max={100} step={5} value={pct || ''} placeholder="0" aria-label="Discount percent" autoFocus
                    onChange={(e) => setPct(Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))))} /><span aria-hidden>%</span></span>
                : <span className="rv-price rv-off"><span aria-hidden>₹</span><input type="number" inputMode="numeric" min={0} max={rest} step={10} value={off || ''} placeholder="0" aria-label="Discount amount in rupees" autoFocus
                    onChange={(e) => setOff(Math.max(0, Math.min(rest, Math.round(Number(e.target.value) || 0))))} /></span>}
            </label>
            <button type="button" className="rv-unit" onClick={() => setByPct((x) => !x)}>{byPct ? 'Give an amount in ₹ instead' : 'Give a % instead'}</button>
          </div>
        )}
        {(discOn || freeOn) && <input className="rv-why" value={why} onChange={(e) => setWhy(e.target.value.slice(0, 120))} placeholder={freeOn ? 'Reason, e.g. family, seva, long-time client' : 'Reason (optional)'}
          aria-label={freeOn && discOn ? 'Reason for discount and complimentary' : freeOn ? 'Reason for complimentary' : 'Reason for discount'} />}
        {(discount > 0 || freeValue > 0) && <p className="rv-sub"><span>Subtotal</span><span>{inr(subtotal)}</span></p>}
        {freeValue > 0 && <p className="rv-sub is-off is-free"><span>Complimentary{!allFree ? `: ${freeWords}` : ''}</span><span>−{inr(freeValue)}</span></p>}
        {discount > 0 && <p className="rv-sub is-off"><span>Discount{byPct ? ` ${pct}%` : ''}</span><span>−{inr(discount)}</span></p>}
        <p className="rv-total"><span>Total for {p.first}</span><b>{inr(total)}</b></p>
        <p className="rv-note"><IndianRupee size={14} aria-hidden /> Goes to the office (Haresh bhai, Shivani di) to make, bill and pack.</p>
        <div className="sheet-fab">
          <m.button type="button" className="fab" onClick={give} whileTap={{ scale: 0.97 }}>
            <Send size={20} aria-hidden /> Send order for making · {total === 0 ? 'Free' : inr(total)}
          </m.button>
        </div>
      </>}
    </div>
  )
}

function PriceInput({ value, onChange, label, list }: { value: number; onChange: (v: number) => void; label: string; list: number }) {
  return (
    <label className={'rv-price' + (value !== list ? ' is-changed' : '')}>
      <span aria-hidden>₹</span>
      <input type="number" inputMode="numeric" min={0} step={10} value={Number.isFinite(value) ? value : ''} aria-label={`${label}, list price ${inr(list)}`}
        onChange={(e) => onChange(Math.max(0, Math.round(Number(e.target.value) || 0)))} />
    </label>
  )
}

// ---------------------------------------------------------------- notices
const NOTICE_ICON = { booked: CalendarPlus, rescheduled: Repeat, feedback: Star, delivered: PackageCheck, payment: IndianRupee, checkin: ClipboardCheck, request: Inbox, message: MessageSquare }
function NoticesBody({ close }: { close: () => void }) {
  const { s, dispatch, now } = useStore()
  const unread = s.notices.filter((n) => n.at > s.readUpTo && !n.seen).length
  return (
    <div className="notices">
      <div className="sheet-title-row"><h3 className="sheet-title">Updates</h3>
        {unread > 0 && <button className="link" onClick={() => dispatch({ type: 'readAll', now })}>Mark all read</button>}</div>
      {s.notices.length === 0 && <p className="muted">You're up to date.</p>}
      <ul>
        {s.notices.map((n, i) => {
          const Icon = NOTICE_ICON[n.kind] ?? BellRing
          return (
            <m.li key={n.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03, ...spring }}>
              <button onClick={() => { if (n.personId) { close(); go(`/people/${n.personId}`) } }} className={n.at > s.readUpTo && !n.seen ? 'unread' : ''}>
                <span className={`n-ic n-${n.kind}`}><Icon size={16} /></span>
                <span className="n-text">{n.text}<small>{relative(n.at, now)}</small></span>
              </button>
            </m.li>
          )
        })}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- add a person
const CITY_OPTIONS = ['Vadodara', 'Ahmedabad', 'Surat', 'Anand', 'Rajkot', 'Mumbai', 'Pune']
function AddPersonBody({ then, close, api }: { then: 'profile' | 'express'; close: () => void; api: Api }) {
  const { s, dispatch } = useStore()
  const toast = useToast()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('Vadodara')
  const [pronoun, setPronoun] = useState<Person['pronoun']>('they')
  const [dob, setDob] = useState('')
  const [touched, setTouched] = useState(false)
  const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
  const nameErr = name.trim().length < 2 ? 'Enter their name.' : null
  const phoneErr = !/^[6-9]\d{9}$/.test(digits) ? 'Enter a 10-digit mobile number.' : null
  const dup = !phoneErr ? s.people.find((p) => p.phone.replace(/\D/g, '').endsWith(digits)) : undefined
  const dobErr = dob && (!parseDob(dob) || dob > new Date().toISOString().slice(0, 10)) ? 'Check the date of birth.' : null

  const save = (next: 'profile' | 'express') => {
    setTouched(true)
    if (nameErr || phoneErr || dup || dobErr) return
    const clean = name.trim().replace(/\s+/g, ' ')
    const person: Person = {
      id: `n${Date.now()}`, name: clean.replace(/\b\w/g, (c) => c.toUpperCase()), first: clean.split(' ')[0].replace(/^\w/, (c) => c.toUpperCase()),
      pronoun, city: city.trim() || 'Vadodara', phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`, joinedAt: Date.now(), moods: [], ...(dob ? { dob } : {}),
    }
    dispatch({ type: 'addPerson', person })
    if (next === 'express') { api.express(person.id) } else { toast(`${person.first} added`); close(); go(`/people/${person.id}`) }
  }

  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); save(then) }} noValidate>
      <h3 className="sheet-title">Add a client</h3>
      <p className="muted small">They'll get a WhatsApp invite to fill their intake before the first session.</p>
      <label className="field"><span>Full name</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Priya Shah" autoComplete="name" aria-invalid={touched && !!nameErr} />
        {touched && nameErr && <small className="err">{nameErr}</small>}
      </label>
      <label className="field"><span>Mobile number</span>
        <div className="phone"><b>+91</b><input inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={() => setTouched(true)} placeholder="98765 43210" autoComplete="tel-national" aria-invalid={touched && (!!phoneErr || !!dup)} /></div>
        {touched && phoneErr && <small className="err">{phoneErr}</small>}
        {dup && <small className="err">Already registered as {dup.name}. <button type="button" className="link" onClick={() => { close(); go(`/people/${dup.id}`) }}>Open profile</button></small>}
      </label>
      <div className="field"><span>City</span>
        <div className="chips-wrap tight">{CITY_OPTIONS.map((c) => <Chip key={c} active={city === c} onClick={() => setCity(c)}>{c}</Chip>)}</div>
        <input value={CITY_OPTIONS.includes(city) ? '' : city} onChange={(e) => setCity(e.target.value)} placeholder="Another city" aria-label="Another city" />
      </div>
      <label className="field"><span>Date of birth <small className="muted">(optional, for the Lo Shu grid)</small></span>
        <input type="date" value={dob} max={new Date().toISOString().slice(0, 10)} min="1920-01-01" onChange={(e) => setDob(e.target.value)} aria-invalid={!!dobErr} />
        {dobErr && <small className="err">{dobErr}</small>}
      </label>
      <div className="field"><span>How to refer to them</span>
        <Segmented id="pronoun" value={pronoun} onChange={setPronoun} options={[{ value: 'she', label: 'She' }, { value: 'he', label: 'He' }, { value: 'they', label: 'They' }]} />
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-quiet" onClick={() => save('profile')}><UserPlus size={16} /> Save</button>
        <button type="button" className="btn btn-primary" onClick={() => save('express')}><Zap size={16} /> Save and book</button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------- greet & confirm (payment link follows automatically)
function greetingFor(p: Person, start: number, service: Service, kind: Kind, mode: Mode, url: string | undefined, now: number) {
  const when = `${dayLabel(start, now) === 'Today' || dayLabel(start, now) === 'Tomorrow' ? dayLabel(start, now).toLowerCase() + ', ' + fmtShort(start) : fmtDay(start)} at ${fmtTime(start)}`
  const what = service === 'scanning' ? 'Scanning session' : kind === 'first' ? 'first Bach flower consultation' : 'Bach flower follow-up'
  return [
    `Namaste ${p.first} 🙏`,
    `This is Jitendra Khimlani from BeWise. Your ${what} is fixed for ${when}, ${mode === 'online' ? 'online' : 'at the center in Alkapuri, Vadodara'}.`,
    mode === 'online' ? (url ? `Join here: ${url}` : 'The video link comes with your reminder.') : '',
    service === 'bach' && kind === 'first' ? 'Before we meet, please fill the short intake form in the BeWise app.' : 'Looking forward to seeing you.',
  ].filter(Boolean).join('\n\n')
}

interface Draft { p: Person; start: number; service: Service; kind: Kind; mode: Mode; url?: string; requestId?: string }
function ConfirmBooking({ d, onBack, close }: { d: Draft; onBack: () => void; close: () => void }) {
  const { dispatch, now } = useStore()
  const { p, start, service, kind, mode, url, requestId } = d
  const [msg, setMsg] = useState(() => greetingFor(p, start, service, kind, mode, url, now))
  const [stage, setStage] = useState<'review' | 'sending' | 'done'>('review')
  // owner 2026-12-01: assigning a time sends the WhatsApp message (from the BeWise number in the live app; here it also opens
  // WhatsApp with the greeting ready, so it goes out from this phone straight away). Same for every role.
  const wa = waLink(p.phone, msg)
  const send = () => {
    dispatch({ type: 'book', personId: p.id, start, service, kind, mode, meetingUrl: url, id: `b${Date.now()}`, now: Date.now(), greeting: msg, by: 'Jitendra Khimlani', requestId })
    try { window.open(wa, '_blank', 'noopener') } catch { /* popup blocked: the link on the next screen still works */ }
    setStage('sending')
    setTimeout(() => setStage('done'), 1500)
  }
  const steps = [
    { label: `WhatsApp message with the time sent to ${p.first}`, on: stage !== 'review' },
    { label: `${p.first} sees it in the BeWise app`, on: stage !== 'review' },
    ...(mode === 'online' ? [{ label: url ? 'Video link shared with the time' : 'Video link to add before the session', on: stage !== 'review' && !!url }] : []),
    { label: stage === 'done' ? 'Payment link sent automatically' : 'Sending the payment link automatically', on: stage === 'done' },
  ]
  if (stage !== 'review') return (
    <div className="confirm-done">
      <m.div className="done-badge" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={softSpring}><Check size={40} strokeWidth={2.6} aria-hidden /></m.div>
      <h3 className="sheet-title">{p.first} is booked</h3>
      <ol className="done-steps">
        {steps.map((st, i) => (
          <m.li key={i} className={st.on ? 'on' : ''} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: 0.1 + i * 0.12 }}>
            <span className="ds-dot">{st.on ? <Check size={13} strokeWidth={3} /> : <span className="ds-spin" />}</span>{st.label}
          </m.li>
        ))}
      </ol>
      <a className="btn btn-quiet btn-block wa-btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden /> Open the WhatsApp message again</a>
      <p className="muted small">BeWise sends the payment link and the reminders.</p>
      <button className="btn btn-primary btn-block" onClick={close}>Done</button>
    </div>
  )
  return (
    <div className="confirm">
      <button className="link back-link" onClick={onBack}><ArrowLeft size={15} /> Change</button>
      <h3 className="sheet-title">Greet and confirm</h3>
      <div className="confirm-summary">
        <Avatar name={p.name} size={44} />
        <span><b>{p.name}</b><TypeBadge service={service} kind={kind} /><small>{dayLabel(start, now)} at {fmtTime(start)}, {mode === 'online' ? 'online' : 'in person'}</small></span>
        <span className="confirm-fee">{inr(feeOf(service, kind))}</span>
      </div>
      <label className="field"><span>Your greeting on WhatsApp</span>
        <textarea className="wa-bubble" value={msg} onChange={(e) => setMsg(e.target.value)} rows={7} />
      </label>
      <p className="auto-note"><IndianRupee size={14} /> After you confirm, {p.first} sees the time in the BeWise app too, and BeWise sends the payment link automatically.</p>
      <button className="btn btn-primary btn-block" disabled={msg.trim().length < 5} onClick={send}><MessageCircle size={16} /> Confirm and send on WhatsApp</button>
    </div>
  )
}

// ---------------------------------------------------------------- new appointment (Jitendra Khimlani or the team): type → person → online/link → any time → greet
function NewApptBody({ o, close, api }: { o: Extract<Open, { k: 'new' }>; close: () => void; api: Api }) {
  const { s, now } = useStore()
  const { person, byPerson } = useIndex()
  const req = o.requestId ? s.requests.find((r) => r.id === o.requestId) : undefined
  const [service, setService] = useState<Service | undefined>(req?.service ?? o.service)
  const [pid, setPid] = useState<string | undefined>(req?.personId ?? o.personId)
  const [q, setQ] = useState('')
  const p = pid ? person.get(pid) : undefined
  const returning = p ? (byPerson.get(p.id) ?? []).some((a) => a.status === 'completed' && a.service === (service ?? 'bach')) : false
  const kind: Kind = req?.kind ?? (returning ? 'followup' : 'first')
  const [mode, setMode] = useState<Mode>(req?.mode ?? 'in_person') // owner 2026-12-05: in person by default
  const [url, setUrl] = useState(DEFAULT_MEET)
  const [start, setStart] = useState<number | null>(null)
  const [confirm, setConfirm] = useState(false)
  const duration = durationOf(service ?? 'bach', kind)

  if (confirm && p && service && start !== null) return <ConfirmBooking d={{ p, start, service, kind, mode, url: mode === 'online' ? url.trim() || undefined : undefined, requestId: req?.id }} onBack={() => setConfirm(false)} close={close} />

  const head = req && p && (
    <div className="req-head">
      <span><b>{p.first} asked {relative(req.at, now)}</b><small>Prefers: {req.preferred}</small>{req.note && <em>“{req.note}”</em>}</span>
      <a className="btn btn-quiet btn-sm" href={`tel:${p.phone.replace(/\s/g, '')}`}><Phone size={15} /> Call</a>
    </div>
  )

  if (!service) return (
    <div className="na">
      <h3 className="sheet-title">New appointment</h3>
      <p className="muted small">What is it for?</p>
      <div className="svc-pick">
        <button className="svc svc-bach" onClick={() => setService('bach')}><Flower2 size={26} /><b>Bach flower remedy</b><small>Consultation, then a remedy</small></button>
        <button className="svc svc-scanning" onClick={() => setService('scanning')}><Brain size={26} /><b>Scanning</b><small>Intuitive session, your notes only</small></button>
      </div>
    </div>
  )

  if (!p) {
    const ql = q.trim().toLowerCase()
    const matches = ql ? s.people.filter((x) => x.name.toLowerCase().includes(ql) || x.phone.replace(/\s/g, '').includes(ql.replace(/\s/g, ''))).slice(0, 6) : []
    return (
      <div className="na">
        <button className="link back-link" onClick={() => setService(undefined)}><ArrowLeft size={15} /> <TypeBadge service={service} /></button>
        <h3 className="sheet-title">Who is it for?</h3>
        <div className="search-wrap"><Search size={18} aria-hidden /><input className="search" autoFocus placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search clients" /></div>
        <ul className="pick-list">
          {matches.map((x) => (
            <li key={x.id}><button className="row" onClick={() => setPid(x.id)}><Avatar name={x.name} size={38} /><span className="row-main"><b>{x.name}</b><small>{x.city}, {x.phone}</small></span><ChevronRight size={16} /></button></li>
          ))}
          {ql && matches.length === 0 && <li className="muted small pad">No one matches “{q}”.</li>}
        </ul>
        <button className="btn btn-quiet btn-block" onClick={() => api.addPerson('express')}><UserPlus size={16} /> Add someone new</button>
      </div>
    )
  }

  return (
    <div className="na">
      {!req && <button className="link back-link" onClick={() => (o.personId ? setService(undefined) : setPid(undefined))}><ArrowLeft size={15} /> Change</button>}
      <h3 className="sheet-title">{req ? `Assign a time for ${p.first}` : `Book ${p.first}`}</h3>
      {head}
      <div className="na-type"><TypeBadge service={service} kind={kind} big /><span className="muted small">{duration} min, {inr(feeOf(service, kind))}</span></div>
      <Segmented id="na-mode" value={mode} onChange={setMode} options={[{ value: 'in_person', label: 'In person' }, { value: 'online', label: 'Online' }]} />
      {mode === 'online' && (
        <label className="field"><span>Video link (sent to {p.first} on WhatsApp and in the app)</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a Google Meet or Zoom link" inputMode="url" />
        </label>
      )}
      <TimePicker duration={duration} value={start} onChange={setStart} startDay={o.day} />
      <button className="btn btn-primary btn-block" disabled={start === null} onClick={() => setConfirm(true)}>
        {start === null ? 'Pick a time' : `Continue with ${dayLabel(start, now).toLowerCase()}, ${fmtTime(start)}`}
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- share booking link (+ QR for workshops)
const SHARE_MSGS: Record<'new' | 'followup' | 'workshop', { label: string; text: string }> = {
  new: { label: 'New client', text: 'Namaste 🙏 You can book a calm, one-to-one consultation with me here. Pick any time that suits you:' },
  followup: { label: 'Follow-up', text: 'Namaste 🙏 Time for our follow-up. Choose a time that works for you here:' },
  workshop: { label: 'Workshop', text: 'Thank you for joining the workshop today 🙏 If you would like a personal session with me, book here:' },
}
function ShareBody() {
  const { s, now } = useStore()
  const toast = useToast()
  const [kind, setKind] = useState<keyof typeof SHARE_MSGS>('new')
  const [qr, setQr] = useState<string | null>(null)
  const msg = `${SHARE_MSGS[kind].text}\n${BOOKING_LINK}`
  useEffect(() => {
    let live = true
    import('qrcode').then((Q) => Q.toDataURL(BOOKING_LINK, { margin: 1, width: 360, color: { dark: '#17214A', light: '#FFFFFF' } })).then((u) => { if (live) setQr(u) }).catch(() => {})
    return () => { live = false }
  }, [])
  const m0 = new Date(now); m0.setDate(1); m0.setHours(0, 0, 0, 0)
  const firsts = s.appts.filter((a) => a.kind === 'first' && a.start >= m0.getTime()).length
  const copy = async (text = BOOKING_LINK, done = 'Link copied') => {
    try { await navigator.clipboard.writeText(text); toast(done) }
    catch { toast('Copy not allowed here. Long-press the text to copy.') }
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  return (
    <div className="share">
      <h3 className="sheet-title">Your booking link</h3>
      <p className="muted small">Anyone with this link sees your free times and can book with you. {firsts} first consultations booked this month.</p>
      <div className="link-box"><span>{BOOKING_LINK.replace('https://', '')}</span><button className="btn btn-primary btn-sm" onClick={() => copy()}><Copy size={15} /> Copy</button></div>
      <div className="chips-wrap tight">{(Object.keys(SHARE_MSGS) as (keyof typeof SHARE_MSGS)[]).map((k) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{SHARE_MSGS[k].label}</Chip>)}</div>
      <p className="wa-bubble wa-preview">{msg}</p>
      <div className="form-actions">
        <a className="btn btn-quiet" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
        {canShare
          ? <button className="btn btn-primary" onClick={() => navigator.share({ title: 'Book with Jitendra Khimlani', text: SHARE_MSGS[kind].text, url: BOOKING_LINK }).catch(() => {})}><Share2 size={16} /> Share</button>
          : <button className="btn btn-primary" onClick={() => copy(msg, 'Message copied')}><Copy size={16} /> Copy message</button>}
      </div>
      <div className="qr">
        {qr ? <m.img src={qr} width={180} height={180} alt="QR code for your booking link" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={softSpring} /> : <span className="qr-ph" />}
        <div><b>QR code</b><p className="muted small">Show it at workshops or keep it at the center desk. People scan and book.</p>
          {qr && <a className="link" href={qr} download="jitendra-khimlani-booking-qr.png">Download QR</a>}</div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- calendar (month view of all appointments)
// owner 2026-12-03: "a calendar where he can see the number of appointments on upcoming days, select a day, view its
// appointments and events, and book a new appointment there"
function CalendarBody({ api, initial }: { api: Api; initial?: number }) {
  const { s, dispatch, now } = useStore()
  const { person } = useIndex()
  const toast = useToast()
  const today = startOfDay(now)
  const [sel, setSel] = useState(initial ?? today)
  const [month, setMonth] = useState(() => { const d = new Date(initial ?? now); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime() })
  const [dir, setDir] = useState(0)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')
  const byDay = useMemo(() => {
    const mp = new Map<number, Appt[]>()
    for (const a of s.appts) { if (a.status === 'no_show') continue; const d = startOfDay(a.start); const l = mp.get(d); if (l) l.push(a); else mp.set(d, [a]) }
    for (const l of mp.values()) l.sort((x, y) => x.start - y.start)
    return mp
  }, [s.appts])
  // birthdays by month-day and his own entries by day, worked out once (the grid asks for ~56 days)
  type Ev = { id: string; title: string; time?: string; kind: 'talk' | 'personal' | 'birthday'; own: boolean; personId?: string }
  const bdays = useMemo(() => {
    const mp = new Map<string, Ev[]>()
    for (const p of s.people) {
      if (p.archived || !p.dob) continue
      const k = `${Number(p.dob.slice(5, 7))}-${Number(p.dob.slice(8, 10))}`
      const l = mp.get(k) ?? []; l.push({ id: 'b' + p.id, title: `${p.first}'s birthday`, kind: 'birthday', own: false, personId: p.id }); mp.set(k, l)
    }
    return mp
  }, [s.people])
  const ownByDay = useMemo(() => {
    const mp = new Map<number, Ev[]>()
    for (const e of s.events ?? []) { const l = mp.get(e.day) ?? []; l.push({ id: e.id, title: e.title, time: e.time, kind: e.kind, own: true }); mp.set(e.day, l) }
    return mp
  }, [s.events])
  const eventsOn = (d: number): Ev[] => { const dt = new Date(d); return [...(ownByDay.get(d) ?? []), ...(bdays.get(`${dt.getMonth() + 1}-${dt.getDate()}`) ?? [])] }
  const md = new Date(month)
  const lead = (md.getDay() + 6) % 7
  const daysIn = new Date(md.getFullYear(), md.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => i - lead + 1)
  const shift = (n: number) => { const d = new Date(month); d.setMonth(d.getMonth() + n); setDir(n); setMonth(d.getTime()) }
  const strip = Array.from({ length: 14 }, (_, i) => today + i * DAY)
  const pick = (d: number) => { setSel(d); setAdding(false); const m0 = new Date(d); m0.setDate(1); m0.setHours(0, 0, 0, 0); if (m0.getTime() !== month) { setDir(m0.getTime() > month ? 1 : -1); setMonth(m0.getTime()) } }
  const list = byDay.get(sel) ?? []
  const evs = eventsOn(sel)
  const dayName = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(sel)
  const addEvent = () => {
    if (!title.trim()) return
    dispatch({ type: 'addEvent', event: { id: `ev${Date.now()}`, day: sel, time: time || undefined, title: title.trim(), kind: 'personal' } })
    toast(`Added to ${dayLabel(sel, now).toLowerCase()}`)
    setTitle(''); setTime(''); setAdding(false)
  }
  return (
    <div className="cal cal8">
      <h3 className="sheet-title">Calendar</h3>
      <div className="cal8-strip" role="listbox" aria-label="Next 14 days">
        {strip.map((d) => {
          const n = (byDay.get(d) ?? []).filter((a) => a.status !== 'completed' || d === today).length
          const ev = eventsOn(d).length
          return (
            <button key={d} type="button" role="option" aria-selected={d === sel} className={'cal8-day' + (d === sel ? ' is-sel' : '') + (d === today ? ' is-today' : '')} onClick={() => pick(d)}
              aria-label={`${dayLabel(d, now)}: ${n} ${n === 1 ? 'appointment' : 'appointments'}${ev ? `, ${ev} ${ev === 1 ? 'event' : 'events'}` : ''}`}>
              <small>{d === today ? 'Today' : new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(d)}</small>
              <b>{new Date(d).getDate()}</b>
              <span className={'cal8-n' + (n ? '' : ' is-zero')}>{n}</span>
              {ev > 0 && <i className="cal8-ev" aria-hidden />}
            </button>
          )
        })}
      </div>

      <section className="cal8-day-panel" aria-label={dayName}>
        <div className="cal8-dh">
          <h4>{dayName}</h4>
          <span className="muted small">{list.length} {list.length === 1 ? 'appointment' : 'appointments'}{evs.length ? `, ${evs.length} ${evs.length === 1 ? 'event' : 'events'}` : ''}</span>
        </div>
        {list.length === 0 && evs.length === 0 && <p className="muted small cal8-empty">Nothing on this day yet.</p>}
        {list.length > 0 && (
          <ul className="cal8-list">
            {list.map((a) => {
              const p = person.get(a.personId)!
              return (
                <li key={a.id}><button type="button" className="cal8-row" onClick={() => api.session(a.id)}>
                  <span className="cal8-time">{fmtTime(a.start)}</span>
                  <Avatar name={p.name} size={38} />
                  <span className="cal8-main"><b>{p.name}</b><small>{typeLabel(a)}{a.status !== 'confirmed' ? ` · ${STATUS_LABEL[a.status].toLowerCase()}` : ''}</small></span>
                  <span className="mode-ic" aria-label={a.mode === 'online' ? 'Online' : 'In person'}>{a.mode === 'online' ? <Video size={15} /> : <MapPin size={15} />}</span>
                </button></li>
              )
            })}
          </ul>
        )}
        {evs.length > 0 && (
          <ul className="cal8-list">
            {evs.map((e) => (
              <li key={e.id} className={`cal8-evrow ev-${e.kind}`}>
                <span className="cal8-time">{e.time ?? 'All day'}</span>
                <span className="cal8-evic" aria-hidden>{e.kind === 'birthday' ? <Cake size={18} /> : e.kind === 'talk' ? <Megaphone size={18} /> : <Pin size={18} />}</span>
                <span className="cal8-main"><b>{e.title}</b><small>{e.kind === 'birthday' ? 'Send a wish on WhatsApp' : e.kind === 'talk' ? 'Talk or workshop' : 'Your note'}</small></span>
                {e.kind === 'birthday' && e.personId
                  ? <a className="icon-btn sm wa-ic" href={waLink(person.get(e.personId)!.phone, `Happy birthday ${person.get(e.personId)!.first} 🌸 Wishing you a calm and joyful year ahead. Jitendra Khimlani, BeWise`)} target="_blank" rel="noreferrer" aria-label={`Wish ${person.get(e.personId)!.first} on WhatsApp`}><MessageCircle size={16} /></a>
                  : e.own && <button type="button" className="icon-btn sm" onClick={() => dispatch({ type: 'removeEvent', id: e.id })} aria-label={`Remove ${e.title}`}><X size={16} /></button>}
              </li>
            ))}
          </ul>
        )}
        {adding ? (
          <div className="cal8-add">
            <label className="field"><span>What is it?</span><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Workshop, talk, a day off…" onKeyDown={(e) => { if (e.key === 'Enter') addEvent() }} /></label>
            <label className="field"><span>Time (optional)</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
            <div className="form-actions"><button type="button" className="btn btn-quiet" onClick={() => setAdding(false)}>Cancel</button><button type="button" className="btn btn-primary" disabled={!title.trim()} onClick={addEvent}>Add event</button></div>
          </div>
        ) : (
          <div className="cal8-acts">
            {sel >= today && <button type="button" className="btn btn-primary" onClick={() => api.newAppt({ day: sel })}><CalendarPlus size={17} aria-hidden /> Book on {sel === today ? 'today' : dayLabel(sel, now)}</button>}
            <button type="button" className="btn btn-quiet" onClick={() => setAdding(true)}><Plus size={17} aria-hidden /> Add event</button>
          </div>
        )}
      </section>

      <div className="cal-head">
        <button className="icon-btn sm" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
        <h4 className="cal8-month">{new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(month)}</h4>
        <button className="icon-btn sm" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18} /></button>
      </div>
      <div className="cal-wd">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => <span key={i}>{w}</span>)}</div>
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <m.div key={month} className="cal-grid" initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }} transition={{ duration: 0.18 }}>
          {cells.map((n, i) => {
            if (n < 1 || n > daysIn) return <span key={i} />
            const d = new Date(md.getFullYear(), md.getMonth(), n).getTime()
            const l = byDay.get(d) ?? []
            const ev = eventsOn(d).length
            return (
              <button key={i} className={'cal-d' + (d === sel ? ' is-sel' : '') + (d === today ? ' is-today' : '') + (d < today ? ' is-past' : '')} onClick={() => pick(d)} aria-label={`${n}: ${l.length} appointments${ev ? `, ${ev} events` : ''}`} aria-pressed={d === sel}>
                <span className="cal-n">{n}</span>
                {l.length > 0 && <span className="cal-bar">{l.length}</span>}
                {ev > 0 && <i className="cal8-ev" aria-hidden />}
              </button>
            )
          })}
        </m.div>
      </AnimatePresence>
    </div>
  )
}


/** One lazily loaded entry point for every sheet body. */
export default function SheetBody({ open, close, api }: { open: NonNullable<Open>; close: () => void; api: Api }) {
  switch (open.k) {
    case 'slots': return <SlotBody o={open} close={close} />
    case 'remedy': return <RemedyBody apptId={open.apptId} personId={open.personId} close={close} />
    case 'notices': return <NoticesBody close={close} />
    case 'add': return <AddPersonBody then={open.then} close={close} api={api} />
    case 'new': return <NewApptBody key={(open.requestId ?? '') + (open.personId ?? '') + (open.service ?? '') + (open.day ?? '')} o={open} close={close} api={api} />
    case 'share': return <ShareBody />
    case 'calendar': return <CalendarBody api={api} initial={open.day} />
  }
}
