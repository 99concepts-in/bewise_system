/**
 * @screens MG-27 Me hub. Reports, Money, Purchases and Production removed from the manager account (owner 2026-12-02).
 */
import { motion } from 'motion/react'
import { CalendarDays, Users, Sparkles, Boxes, Bell, RotateCcw, Moon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useStore, isLow } from '../lib/store'
import type { RouteName } from '../lib/types'
import { Button, Screen, SectionTitle, Sheet, Surface, Segmented, cx, spring } from '../ui/kit'

export function Me() {
  const s = useStore()
  const [reset, setReset] = useState(false)
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => (document.documentElement.dataset.theme as 'light' | 'dark') ?? 'system')
  const tiles: { name: RouteName; label: string; sub: string; icon: ReactNode; tone: string }[] = [
    { name: 'appointments', label: 'Appointments', sub: `${s.appointments.filter((a) => a.status !== 'completed').length} still today`, icon: <CalendarDays size={21} />, tone: 'bg-sage-soft text-sage' },
    { name: 'clients', label: 'Clients', sub: `${s.clients.length} people`, icon: <Users size={21} />, tone: 'bg-accent-soft text-accent' },
    { name: 'products', label: 'Products', sub: `${s.products.filter((p) => p.status === 'active').length} in the shop`, icon: <Sparkles size={21} />, tone: 'bg-gold-soft text-gold' },
    { name: 'stock', label: 'Stock', sub: `${s.stock.filter(isLow).length} running low`, icon: <Boxes size={21} />, tone: 'bg-warn-soft text-warn' },
  ]
  const applyTheme = (t: typeof theme) => {
    setTheme(t)
    if (t === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = t
    try { localStorage.setItem('bewise-ops-theme', t) } catch { /* storage blocked */ }
  }
  return (
    <Screen back={false} title={<><span className="block">Haresh Moorjani</span><span className="block text-ink-3">Office manager</span></>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t, i) => (
          <motion.button key={t.name} onClick={() => s.setRoot(t.name)} whileTap={{ scale: 0.96 }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.03 }}
            className="flex flex-col items-start gap-4 rounded-[26px] bg-surface p-4 text-left shadow-soft">
            <span className={cx('grid size-11 place-items-center rounded-full', t.tone)}>{t.icon}</span>
            <span><span className="block text-[16px] font-bold text-ink">{t.label}</span><span className="block text-[13px] text-ink-2">{t.sub}</span></span>
          </motion.button>
        ))}
      </div>
      <SectionTitle>Settings</SectionTitle>
      <Surface className="space-y-4">
        <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-[15px] font-semibold text-ink"><Moon size={18} /> Appearance</span></div>
        <Segmented id="theme" value={theme} onChange={applyTheme} options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        <div className="flex gap-3 border-t border-[var(--line)] pt-4">
          <Button className="flex-1 whitespace-nowrap px-3" icon={<Bell size={17} />} onClick={() => s.setRoot('notifications')}>Notifications</Button>
          <Button className="flex-1 whitespace-nowrap px-3" icon={<RotateCcw size={17} />} onClick={() => setReset(true)}>Reset demo</Button>
        </div>
      </Surface>
      <p className="mt-4 px-2 text-[12.5px] text-ink-2">Prototype with sample data. Shiprocket, WhatsApp and payments are simulated until the real accounts are connected.</p>
      <Sheet open={reset} onClose={() => setReset(false)} title="Reset demo data?"
        footer={<Button kind="danger" full onClick={() => { s.reset(); setReset(false) }}>Reset everything</Button>}>
        <p className="text-[15px] text-ink-2">Orders, appointments, stock and products go back to the starting sample. This only affects this browser.</p>
      </Sheet>
    </Screen>
  )
}

