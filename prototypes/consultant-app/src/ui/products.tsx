/**
 * @module   prototype/consultant-app/ui/products
 * @owner    CONSULTANT
 * Purpose:  Add shop products to a session (owner 2026-12-01: "with remedy he should be able to add products also after
 *           appointment"). Used inside the remedy sheet and on its own after the session. They count in today's revenue.
 */
import { useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Minus, Plus, ShoppingBag } from 'lucide-react'
import { useIndex, useStore } from '../state/store'
import { useToast } from './kit'
import { PRODUCTS, PRODUCT_IMG } from '../data/finance'
import { inr } from '../lib/time'

const SHOP = PRODUCTS.filter((p) => p.source === 'shop')
export type Cart = Record<string, number>
export const cartList = (c: Cart) => Object.entries(c).filter(([, q]) => q > 0).map(([key, qty]) => ({ key, qty }))
export const cartTotal = (c: Cart) => cartList(c).reduce((t, x) => t + x.qty * (SHOP.find((p) => p.key === x.key)?.price ?? 0), 0)

export function ProductPicker({ cart, onChange, title = 'Add products' }: { cart: Cart; onChange: (c: Cart) => void; title?: string }) {
  const set = (key: string, d: number) => onChange({ ...cart, [key]: Math.max(0, Math.min(9, (cart[key] ?? 0) + d)) })
  const total = cartTotal(cart)
  return (
    <section className="prod" aria-label={title}>
      <div className="prod-head"><h4><ShoppingBag size={16} aria-hidden /> {title}</h4>
        <AnimatePresence>{total > 0 && <m.span className="prod-total" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} aria-live="polite">{inr(total)}</m.span>}</AnimatePresence>
      </div>
      <ul className="prod-list">
        {SHOP.map((p) => {
          const q = cart[p.key] ?? 0
          return (
            <li key={p.key} className={'prod-row' + (q ? ' is-on' : '')}>
              <span className="prod-img" aria-hidden>{PRODUCT_IMG[p.key] && <img src={PRODUCT_IMG[p.key]} alt="" loading="lazy" />}</span>
              <span className="prod-name"><b>{p.name}</b><small>{inr(p.price)}</small></span>
              {q === 0
                ? <button type="button" className="prod-add" onClick={() => set(p.key, 1)} aria-label={`Add ${p.name}`}><Plus size={16} aria-hidden /> Add</button>
                : <span className="prod-qty">
                    <button type="button" onClick={() => set(p.key, -1)} aria-label={`One less ${p.name}`}><Minus size={15} /></button>
                    <m.b key={q} initial={{ scale: 0.6 }} animate={{ scale: 1 }} aria-label={`${q} ${p.name}`}>{q}</m.b>
                    <button type="button" onClick={() => set(p.key, 1)} aria-label={`One more ${p.name}`}><Plus size={15} /></button>
                  </span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** After the session: products only. */
export function ProductsBody({ apptId, close }: { apptId: string; close: () => void }) {
  const { s, dispatch } = useStore()
  const { person } = useIndex()
  const toast = useToast()
  const a = s.appts.find((x) => x.id === apptId)!
  const p = person.get(a.personId)!
  const [cart, setCart] = useState<Cart>({})
  const list = cartList(cart)
  const had = a.products ?? []
  const save = () => {
    dispatch({ type: 'addProducts', apptId, products: list, now: Date.now() })
    toast(`Added ${list.reduce((t, x) => t + x.qty, 0)} ${list.length === 1 && list[0].qty === 1 ? 'product' : 'products'} for ${p.first}, ${inr(cartTotal(cart))}`)
    close()
  }
  return (
    <div className="remedy">
      <h3 className="sheet-title">Products for {p.first}</h3>
      <p className="muted small">They go with {p.first}'s remedy and show in today's revenue.</p>
      {had.length > 0 && <p className="prod-had">Already added: {had.map((x) => `${PRODUCTS.find((pr) => pr.key === x.key)?.name ?? x.key} × ${x.qty}`).join(', ')}</p>}
      <ProductPicker cart={cart} onChange={setCart} title="Shop" />
      <div className="sheet-fab">
        <m.button type="button" className="fab" disabled={!list.length} onClick={save} whileTap={{ scale: 0.97 }}>
          <ShoppingBag size={20} aria-hidden /> {list.length ? `Add · ${inr(cartTotal(cart))}` : 'Pick a product'}
        </m.button>
      </div>
    </div>
  )
}
