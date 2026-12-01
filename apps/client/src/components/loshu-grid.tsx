'use client'
/** @module profile @owner CLIENT · the Lo Shu grid (4 9 2 / 3 5 7 / 8 1 6); added numbers (driver, conductor) in blue. */
import { motion } from 'motion/react'
import { cx } from './ui'
import { LOSHU_LAYOUT, type LoShu } from '@/lib/loshu'

export function LoShuGrid({ ls, small = false }: { ls: LoShu; small?: boolean }) {
  return (
    <div role="table" aria-label="Lo Shu grid" className={cx('grid grid-cols-3', small ? 'w-[84px] gap-1' : 'mx-auto w-full max-w-[320px] gap-2.5')}>
      {[0, 1, 2].map((row) => <div key={row} role="row" className="contents">{LOSHU_LAYOUT.slice(row * 3, row * 3 + 3).map((n, j) => {
        const i = row * 3 + j
        const c = ls.count[n], extra = ls.added.filter((x) => x === n).length, own = c - extra
        return (
          <motion.div key={`${n}-${c}-${extra}`} role="cell" aria-label={c ? `${n}, ${c} ${c === 1 ? 'time' : 'times'}` : `${n} missing`}
            initial={small ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 24, delay: small ? 0 : i * 0.03 }}
            className={cx('grid aspect-square place-items-center text-center font-display font-semibold leading-none',
              small ? 'rounded-[7px] text-[10px]' : 'rounded-[20px] text-[26px]',
              c ? 'bg-gradient-to-b from-white to-sky-100 text-navy shadow-[inset_0_0_0_1.5px_var(--color-sky-200)]' : 'border-[1.5px] border-dashed border-sky-200 text-[#A9B3D1]')}>
            {c ? <span className={cx('break-all px-1', c > 2 && !small && 'text-[20px]')}>{String(n).repeat(own)}{extra > 0 && <i className="text-blue">{String(n).repeat(extra)}</i>}</span> : <span className={small ? '' : 'text-[20px] font-medium'}>{n}</span>}
          </motion.div>
        )
      })}</div>)}
    </div>
  )
}
