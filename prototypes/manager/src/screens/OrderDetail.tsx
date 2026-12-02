/**
 * @screens MG-05 Order · MG-06 Make remedy — simple flow (owner 2026-12-02):
 *   Start making remedy → see the remedy, products and Jitendra Khimlani's instructions → Done
 *   → choose Deliver or Hand over → mark payment (Paid / Not paid yet) — all editable later.
 * Quality check, packing and courier booking steps are removed. All blends are alcohol-free.
 * Prep data = prep sheet only: no consultation notes, reasons or intake answers. No refunds (D-16).
 */
import { AnimatePresence, motion } from 'motion/react'
import { Leaf, Package, Phone, Copy, Truck, HandHeart, Check, Pencil, Lock, IndianRupee, MessageSquareText, Tag } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { STAGE_LABEL, STAGE_TONE } from '../lib/stages'
import { firstName, inr, shortName, when } from '../lib/format'
import type { Client, Order } from '../lib/types'
import { Button, Chip, Choices, Empty, FlowBar, Screen, SectionTitle, Sheet, Surface, copyText, cx, soft, spring } from '../ui/kit'
import owlBottle from '../assets/owl-bottle.webp'

export const PAY_METHODS = ['Cash', 'UPI', 'Card', 'Online']
type Fulfil = { delivery: Order['delivery']; payment: NonNullable<Order['payment']> }

export function OrderDetail({ id }: { id: string }) {
  const o = useStore((s) => s.orders.find((x) => x.id === id))
  const c = useStore((s) => s.clients.find((x) => x.id === o?.clientId))
  if (!o || !c) return <Screen title="Order not found"><Empty title="This order is gone" body="It may have been removed in a demo reset." /></Screen>
  return (
    <Screen
      title={shortName(c.name)}
      sub={`${o.code} · ${c.city}${o.replacementOf ? ` · replaces ${o.replacementOf}` : ''}`}
      actions={<Chip tone={STAGE_TONE[o.stage]}>{o.stage === 'delivered' && o.delivery === 'studio_pickup' ? 'Handed over' : o.stage === 'delivered' ? 'Delivered' : STAGE_LABEL[o.stage]}</Chip>}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={o.stage} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          <Panel o={o} c={c} />
        </motion.div>
      </AnimatePresence>
    </Screen>
  )
}

function Panel({ o, c }: { o: Order; c: Client }) {
  const s = useStore()
  const [done, setDone] = useState(false)
  const remedy = o.items.some((i) => i.kind === 'remedy')
  if (o.stage === 'new') return (
    <>
      <WhatToMake o={o} />
      <FlowBar label={remedy ? 'Start making remedy' : 'Start packing'} icon={<Leaf size={19} />}
        onAction={() => { s.startMaking(o.id); s.toast(`Making ${firstName(c.name)}'s order`, 'info') }} />
    </>
  )
  if (o.stage === 'preparing' || o.stage === 'quality_check' || o.stage === 'packing' || o.stage === 'ready_to_dispatch') return (
    <>
      <WhatToMake o={o} />
      <FlowBar label="Done" icon={<Check size={20} strokeWidth={3} />} onAction={() => setDone(true)} />
      <FulfilSheet o={o} c={c} open={done} onClose={() => setDone(false)} mode="finish" />
    </>
  )
  return <Finished o={o} c={c} />
}

/* ───────── what to make: remedy · products · instructions from Jitendra Khimlani ───────── */
function WhatToMake({ o }: { o: Order }) {
  const products = o.items.filter((i) => i.kind === 'product')
  const total = o.prep?.flowers.reduce((a, f) => a + f.drops, 0) ?? 0
  return (
    <div className="space-y-5">
      {o.prep && (
        <section>
          <SectionTitle action={<Chip tone="sage">Alcohol-free</Chip>}>Remedy</SectionTitle>
          <Surface pad={false} className="overflow-hidden">
            <div className="flex items-baseline justify-between px-5 pt-4 pb-2">
              <h3 className="text-[16px] font-bold text-ink">{o.prep.blend} · {o.prep.bottleMl} ml bottle</h3>
              <span className="text-[13px] font-semibold text-ink-2 tnum">{total} drops</span>
            </div>
            <ul className="divide-y divide-[var(--line)]">
              {o.prep.flowers.map((f, i) => (
                <motion.li key={f.name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: i * 0.04 }} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid size-9 place-items-center rounded-full bg-sage-soft text-sage"><Leaf size={16} /></span>
                  <span className="flex-1 text-[16px] font-semibold text-ink">{f.name}</span>
                  <span className="text-[15px] font-bold text-ink tnum">{f.drops} drops</span>
                </motion.li>
              ))}
            </ul>
          </Surface>
        </section>
      )}
      {products.length > 0 && (
        <section>
          <SectionTitle>Products</SectionTitle>
          <Surface pad={false} className="divide-y divide-[var(--line)] overflow-hidden">
            {products.map((i) => (
              <div key={i.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="grid size-9 place-items-center rounded-full bg-gold-soft text-gold"><Package size={16} /></span>
                <span className="flex-1 text-[15.5px] font-semibold text-ink">{i.name}</span>
                <span className="text-[15px] font-bold text-ink tnum">× {i.qty}</span>
              </div>
            ))}
          </Surface>
        </section>
      )}
      {o.prep && (
        <section>
          <SectionTitle>Instructions from Jitendra Khimlani</SectionTitle>
          <Surface className="space-y-3">
            <p className="flex gap-3 text-[15.5px] leading-relaxed text-ink"><MessageSquareText size={19} className="mt-0.5 shrink-0 text-accent" />{o.prep.instructions}</p>
            <div className="flex gap-3 rounded-2xl bg-accent-soft/60 px-4 py-3">
              <Tag size={17} className="mt-0.5 shrink-0 text-accent" />
              <span><span className="block text-[12.5px] font-semibold text-ink-2">Write on the label</span><span className="text-[15px] font-semibold text-ink">{o.prep.label}</span></span>
            </div>
          </Surface>
          <p className="mt-2 flex items-center gap-2 px-2 text-[12.5px] text-ink-2"><Lock size={13} /> Session notes stay private with Jitendra Khimlani.</p>
        </section>
      )}
    </div>
  )
}

/* ───────── after Done: how it reaches them + payment (editable) ───────── */
function Finished({ o, c }: { o: Order; c: Client }) {
  const s = useStore()
  const [edit, setEdit] = useState(false)
  const handover = o.delivery === 'studio_pickup'
  const paid = o.payment?.status === 'paid'
  return (
    <div className="space-y-3">
      <Surface className="flex items-center gap-4">
        <img src={owlBottle} alt="" className="size-14 rounded-full" />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-bold text-ink">{o.stage === 'dispatched' ? 'Out for delivery' : handover ? 'Handed over' : 'Delivered'}</span>
          <span className="block text-[13.5px] text-ink-2">{when(o.history.at(-1)!.at)}</span>
        </span>
      </Surface>
      <Surface pad={false} className="divide-y divide-[var(--line)] overflow-hidden">
        <FactRow icon={handover ? <HandHeart size={18} /> : <Truck size={18} />} label="How it reaches them" value={handover ? 'Hand over at the center' : 'Deliver'} onEdit={() => setEdit(true)} />
        <FactRow icon={<IndianRupee size={18} />} label="Payment" onEdit={() => setEdit(true)}
          value={<span className={paid ? 'text-ok' : 'text-warn'}>{paid ? `Paid${o.payment?.method ? ` · ${o.payment.method}` : ''}` : 'Not paid yet'}{o.totalPaise ? ` · ${inr(o.totalPaise)}` : ''}</span>} />
      </Surface>
      <ContactCard c={c} />
      {o.stage === 'dispatched' && <FlowBar label="Mark delivered" icon={<Check size={20} strokeWidth={3} />} onAction={() => { s.delivered(o.id); s.toast(`Delivered to ${firstName(c.name)}`) }} />}
      <FulfilSheet o={o} c={c} open={edit} onClose={() => setEdit(false)} mode="edit" />
    </div>
  )
}

function FactRow({ icon, label, value, onEdit }: { icon: ReactNode; label: string; value: ReactNode; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-[12.5px] font-semibold text-ink-2">{label}</span><span className="block text-[15.5px] font-bold text-ink">{value}</span></span>
      <button onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-2 text-[13.5px] font-semibold text-accent"><Pencil size={14} />Edit</button>
    </div>
  )
}

function ContactCard({ c }: { c: Client }) {
  const s = useStore()
  return (
    <Surface className="flex items-center gap-3">
      <Phone size={18} className="shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-ink">{c.name}</span><span className="block text-[13.5px] text-ink-2 tnum select-all">{c.phone}</span></span>
      <button aria-label="Copy number" onClick={() => copyText(c.phone, (ok) => s.toast(ok ? 'Number copied' : 'Copy blocked — select the number instead', ok ? 'good' : 'bad'))} className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink"><Copy size={16} /></button>
    </Surface>
  )
}

/** One sheet for "Done" and for editing later: Deliver / Hand over + Paid / Not paid yet. */
export function FulfilSheet({ o, c, open, onClose, mode }: { o: Order; c: Client; open: boolean; onClose: () => void; mode: 'finish' | 'edit' | 'payment' }) {
  const s = useStore()
  const [f, setF] = useState<Fulfil>(() => ({ delivery: o.delivery, payment: o.payment ?? { status: 'paid', method: o.totalPaise ? 'Online' : 'Cash' } }))
  const save = () => {
    if (mode === 'finish') { s.finishMaking(o.id, f); s.toast(f.delivery === 'studio_pickup' ? `Ready · hand over to ${firstName(c.name)}` : `Sent for delivery to ${firstName(c.name)}`) }
    else { s.editFulfilment(o.id, f); s.toast('Saved') }
    onClose()
  }
  const choice = (val: Order['delivery'], icon: ReactNode, title: string, sub: string) => {
    const on = f.delivery === val
    return (
      <motion.button whileTap={{ scale: 0.97 }} transition={spring} onClick={() => setF({ ...f, delivery: val })} role="radio" aria-checked={on}
        className={cx('flex flex-col items-start gap-3 rounded-[24px] p-4 text-left transition-shadow', on ? 'bg-surface shadow-lift ring-2 ring-[var(--cta-from)]' : 'bg-surface shadow-soft')}>
        <span className={cx('grid size-11 place-items-center rounded-full transition-colors', on ? 'bg-[var(--cta-from)] text-[var(--cta-fg)]' : 'bg-surface-2 text-ink-2')}>{icon}</span>
        <span><span className="block text-[16px] font-bold text-ink">{title}</span><span className="block text-[12.5px] text-ink-2">{sub}</span></span>
      </motion.button>
    )
  }
  return (
    <Sheet open={open} onClose={onClose} title={mode === 'finish' ? 'Remedy is ready' : mode === 'payment' ? 'Payment' : 'Edit delivery and payment'}
      footer={<Button kind="primary" full onClick={save}>{mode === 'finish' ? 'Save' : 'Save changes'}</Button>}>
      <div className="space-y-5">
        {mode !== 'payment' && (
          <div>
            <h3 className="mb-2.5 px-1 text-[15px] font-bold text-ink">How does it reach {firstName(c.name)}?</h3>
            <div className="grid grid-cols-2 gap-3" role="radiogroup">
              {choice('courier', <Truck size={20} />, 'Deliver', 'Send it to their address')}
              {choice('studio_pickup', <HandHeart size={20} />, 'Hand over', 'They collect it at the center')}
            </div>
          </div>
        )}
        <div>
          <h3 className="mb-2.5 px-1 text-[15px] font-bold text-ink">Payment{o.totalPaise ? ` · ${inr(o.totalPaise)}` : ''}</h3>
          <Choices id={'pay-' + o.id} value={f.payment.status} onChange={(v) => setF({ ...f, payment: { status: v, method: v === 'paid' ? f.payment.method ?? 'Cash' : undefined } })}
            options={[{ value: 'paid', label: 'Paid' }, { value: 'pending', label: 'Not paid yet' }]} />
          <AnimatePresence initial={false}>
            {f.payment.status === 'paid' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={soft} className="overflow-hidden">
                <p className="mt-4 mb-2 px-1 text-[13px] font-semibold text-ink-2">Paid by</p>
                <Choices id={'paym-' + o.id} value={f.payment.method} onChange={(v) => setF({ ...f, payment: { status: 'paid', method: v } })} options={PAY_METHODS.map((m) => ({ value: m, label: m }))} />
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-3 px-1 text-[12.5px] text-ink-2">You can change this later from the order.</p>
        </div>
      </div>
    </Sheet>
  )
}
