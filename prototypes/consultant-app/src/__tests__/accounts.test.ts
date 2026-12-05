/** Accounts (owner 2026-12-04): one ledger behind every report, periods, invoices and the WhatsApp message. */
import { describe, expect, it } from 'vitest'
import { DAY, makeSeed } from '../data/seed'
import { byProduct, csvOf, invoiceMessage, invoicesOf, ledgerOf, ordersOf, periodOf, previousOf, series, bucketsOf, summary } from '../lib/accounts'

const NOW = new Date(2026, 11, 4, 15, 0).getTime()
const seed = makeSeed(NOW)
const ledger = ledgerOf(seed.appts, seed.people, NOW)
const invoices = invoicesOf(ordersOf(seed.appts, seed.people), {}, NOW)
const first = ledger[0].day

describe('accounts', () => {
  it('a running month is compared with the same days of the month before', () => {
    const p = periodOf('month', NOW, NOW, first)
    expect(p.label).toBe('December 2026')
    const prev = previousOf(p, NOW, first)!
    expect(new Date(prev.from)).toEqual(new Date(2026, 10, 1))
    expect(new Date(prev.to)).toEqual(new Date(2026, 10, 5)) // 1-4 Nov
    const done = previousOf(periodOf('month', new Date(2026, 9, 10).getTime(), NOW, first), NOW, first)!
    expect(new Date(done.to)).toEqual(new Date(2026, 9, 1)) // a finished month: all of September
    expect(previousOf(periodOf('all', NOW, NOW, first), NOW, first)).toBeNull()
  })

  it('day, month and year totals agree with each other', () => {
    const year = periodOf('year', NOW, NOW, first)
    const months = series(ledger, bucketsOf(year))
    expect(months).toHaveLength(12)
    const total = summary(ledger, seed.appts, invoices, year).sales
    expect(months.reduce((t, m) => t + m.sales, 0)).toBe(total)
    const month = periodOf('month', NOW, NOW, first)
    const days = series(ledger, bucketsOf(month))
    expect(days).toHaveLength(31)
    expect(days.reduce((t, d) => t + d.sales, 0)).toBe(summary(ledger, seed.appts, invoices, month).sales)
    expect(byProduct(ledger, month).rows.reduce((t, r) => t + r.sales, 0)).toBe(summary(ledger, seed.appts, invoices, month).sales)
  })

  it('invoices: numbered by month, complimentary is free, a stored payment wins', () => {
    for (const i of invoices) expect(i.no).toMatch(/^BW-\d{4}-\d{3}$/)
    expect(new Set(invoices.map((i) => i.no)).size).toBe(invoices.length)
    for (const i of invoices.filter((x) => x.complimentary)) { expect(i.status).toBe('free'); expect(i.total).toBe(0) }
    const due = invoices.find((i) => i.status === 'due')!
    expect(due).toBeTruthy()
    const paid = invoicesOf(ordersOf(seed.appts, seed.people), { [due.id]: { paidAt: NOW, method: 'cash' } }, NOW).find((i) => i.id === due.id)!
    expect(paid).toMatchObject({ status: 'paid', method: 'cash' })
  })

  it('the WhatsApp message lists the lines, the total and a UPI pay link', () => {
    const inv = invoices.find((i) => i.status === 'due')!
    const msg = invoiceMessage(inv, 'Asha', 'bewise@okaxis')
    expect(msg).toContain('Namaste Asha')
    expect(msg).toContain(inv.no)
    expect(msg).toContain(`am=${inv.total}`)
    expect(msg).toMatch(/upi:\/\/pay\?pa=bewise%40okaxis/)
    expect(invoiceMessage(inv, 'Asha', undefined)).not.toContain('upi://')
  })

  it('CSV quotes commas and quotes', () => {
    expect(csvOf(['A', 'B'], [['x, y', 'say "hi"']])).toBe('A,B\n"x, y","say ""hi"""')
  })

  it('the ledger covers more than a year, so year-on-year works', () => {
    expect(NOW - first).toBeGreaterThan(365 * DAY)
  })

  it('some lines complimentary and a % discount: invoice, ledger and message agree (owner 2026-12-05)', () => {
    const a = { ...seed.appts.find((x) => x.status === 'completed' && !x.discount && !x.complimentary)!, fee: 1000,
      products: [{ key: 'sleep_oil', qty: 1, price: 600, at: NOW }], freeItems: ['sleep_oil'], freeValue: 600, discount: 100, discountPct: 10 }
    const [o] = ordersOf([a], [])
    expect(o).toMatchObject({ subtotal: 1600, freeValue: 600, discount: 100, discountPct: 10, total: 900, complimentary: false })
    expect(o.lines[1].free).toBe(true)
    const mine = ledgerOf([a], [], NOW).filter((l) => l.id.includes(a.id))
    expect(mine.reduce((t, l) => t + l.net, 0)).toBe(900)
    const [inv] = invoicesOf([o], {}, NOW)
    const msg = invoiceMessage(inv, 'Asha', 'bewise@okaxis')
    expect(msg).toContain('complimentary 🙏')
    expect(msg).toContain('Discount (10%): −₹100')
  })
})

