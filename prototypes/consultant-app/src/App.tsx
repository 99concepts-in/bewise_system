import { Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { LazyMotion, MotionConfig, m } from 'motion/react'
import { Home, IndianRupee, LayoutDashboard, Megaphone, MessageSquare, Users, Library } from 'lucide-react'
import { StoreProvider, useStore } from './state/store'
import { ToastProvider, go, spring, useRoute } from './ui/kit'
import { SheetsProvider } from './screens/Sheets'
import { LiveProvider, useLive } from './state/live'
import { KnowledgeProvider } from './state/knowledge'
import { LiveError, LiveWait, SignIn } from './screens/SignIn'
import Today from './screens/Today'
import { SheetBody } from './screens/Sheets'
import { lazyWithPreload } from './ui/lazy'
import type { Bucket } from './lib/derive'

// Today ships in the first bundle; everything else is split and prefetched while idle, so taps stay instant.
const Sessions = lazyWithPreload(() => import('./screens/Sessions'))
const People = lazyWithPreload(() => import('./screens/People'))
const Profile = lazyWithPreload(() => import('./screens/Profile'))
const Live = lazyWithPreload(() => import('./screens/Live'))
const Messages = lazyWithPreload(() => import('./screens/Messages'))
const Dashboard = lazyWithPreload(() => import('./screens/Dashboard'))
const Finance = lazyWithPreload(() => import('./screens/Finance'))
const Marketing = lazyWithPreload(() => import('./screens/Marketing'))
const Knowledge = lazyWithPreload(() => import('./screens/Knowledge'))
const ActivityAll = lazyWithPreload(() => import('./screens/Activity'))
const loadFeatures = () => import('./motionFeatures').then((r) => r.default)

function prefetchAll() {
  const run = () => { loadFeatures(); SheetBody.preload(); [People, Messages, Dashboard, Finance, Marketing, Profile, Live, Sessions, Knowledge].forEach((c) => c.preload()) }
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  if (ric) ric(run, { timeout: 1500 }); else setTimeout(run, 300)
}

// Owner 2026-11-20: Today · People (mood board) · Messages · Dashboard · Finance · (2026-11-25) Marketing
const TABS = [
  { path: '/', key: '', label: 'Today', Icon: Home },
  // owner 2026-12-02: Dashboard second
  { path: '/dashboard', key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { path: '/people', key: 'people', label: 'Clients', Icon: Users },
  { path: '/messages', key: 'messages', label: 'Messages', Icon: MessageSquare },
  { path: '/marketing', key: 'marketing', label: 'Marketing', Icon: Megaphone },
  // owner 2026-12-01: on tablets and computers the knowledge base has its own place in the menu (phones: the icon on Today)
  { path: '/knowledge', key: 'knowledge', label: 'Knowledge', Icon: Library, wideOnly: true },
  // owner 2026-12-03: Finance last
  { path: '/finance', key: 'finance', label: 'Finance', Icon: IndianRupee },
]
const TAB_OF: Record<string, string> = { sessions: '', session: '', appt: '', growth: 'dashboard', activity: 'dashboard' }

function useUnread() {
  const { s } = useStore()
  return s.threads.reduce((n, t) => n + t.messages.filter((x) => x.from === 'client' && x.at > t.readAt).length, 0)
}

/** Live site: sign in first, then members load from the database. Previews go straight to the app (demo data). */
function Gate() {
  const live = useLive()
  if (live.status === 'checking') return <LiveWait text="Connecting…" />
  if (live.status === 'loading') return <LiveWait text="Loading your clients…" />
  if (live.status === 'signin') return <SignIn />
  if (live.status === 'error') return <LiveError />
  return <Shell />
}

function Shell() {
  const { parts, q } = useRoute()
  const live = useLive()
  const top = parts[0] ?? ''
  const key = parts.join('/') || 'today'
  const scrolls = useRef(new Map<string, number>())
  const prev = useRef(key)

  // remember scroll per screen; restore when coming back (e.g. profile → people)
  useLayoutEffect(() => {
    scrolls.current.set(prev.current, scrollY)
    prev.current = key
  }, [key])
  useEffect(() => {
    const y = scrolls.current.get(key) ?? 0
    requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }))
  }, [key])

  useEffect(prefetchAll, [])

  let screen
  if (top === 'session' && parts[1]) screen = <Live id={parts[1]} />
  else if (top === 'sessions') screen = <Sessions />
  else if (top === 'people' && parts[1]) screen = <Profile key={parts[1]} id={parts[1]} tab={q || undefined} />
  else if (top === 'appt' && parts[1]) screen = <Profile key={'a' + parts[1]} apptId={parts[1]} tab={q || undefined} />
  else if (top === 'people') screen = <People initialBucket={(q || undefined) as Bucket | undefined} />
  else if (top === 'growth') screen = <Dashboard /> // the Growth page moved into the Dashboard (owner 2026-12-02)
  else if (top === 'messages') screen = <Messages pid={parts[1]} />
  else if (top === 'dashboard') screen = <Dashboard metric={parts[1]} />
  else if (top === 'finance') screen = <Finance />
  else if (top === 'marketing') screen = <Marketing />
  else if (top === 'activity') screen = <ActivityAll />
  else if (top === 'knowledge') screen = <Knowledge initial={q || undefined} />
  else screen = <Today />
  const activeTab = TAB_OF[top] ?? top
  const unread = useUnread()

  return (
    <div className={'app' + (top === 'session' ? ' is-focus' : '')}>
      <a className="skip" href="#main">Skip to content</a>
      {/* v8 (owner 2026-12-03: "menu items in a contrast colour, WOW"): navy bar, rail and sidebar; each item has its own colour; the current one is a lit chip */}
      <nav className="nav" aria-label="Main">
        <img className="nav-logo" src="./brand/bewise-logo-horizontal-white.svg" alt="BeWise" width={132} height={36} />
        <img className="nav-mark" src="./brand/bewise-mark-white.svg" alt="" width={40} height={40} aria-hidden />
        {TABS.map(({ path, key: k, label, Icon, wideOnly }) => {
          const on = activeTab === k
          const n = k === 'messages' ? unread : 0
          return (
            <button key={path} className={`nav-btn nav-k-${k || 'today'}` + (on ? ' is-on' : '') + (wideOnly ? ' nav-wide-only' : '')} onClick={() => go(path)} aria-current={on ? 'page' : undefined} aria-label={n ? `${label}, ${n} unread` : undefined}>
              {on && <m.span layoutId="nav-dot" className="nav-dot" transition={spring} />}
              <span className="nav-ic" aria-hidden><Icon size={22} strokeWidth={on ? 2.2 : 1.75} /></span>
              <span className="nav-label">{label}</span>
              {n > 0 && <span className="nav-badge" aria-hidden>{n}</span>}
            </button>
          )
        })}
      </nav>
      <main id="main" className={'main' + (top === '' || top === 'messages' || top === 'appt' || top === 'knowledge' || top === 'dashboard' || (top === 'people' && parts[1]) ? ' main-wide' : '')}>
        {/* Enter-only transition: the new screen never waits for the old one to leave (instant, and nothing can stall it). */}
        {/* live site, phase 1 (2026-12-01): People and member pages are live; the other screens still show sample data */}
        {live.status === 'ready' && top !== 'people' && <p className="sample-banner" role="note">Sample data on this screen. Your real clients are in <a href="#/people">Clients</a>.</p>}
        {live.sample && <p className="sample-banner" role="note">You're looking at sample data, not real clients. <button type="button" className="link" onClick={live.leaveSample}>Sign in</button></p>}
        <m.div key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
          <Suspense fallback={<ScreenSkeleton />}>{screen}</Suspense>
        </m.div>
      </main>
    </div>
  )
}

function ScreenSkeleton() {
  return (
    <div className="screen skel" aria-busy="true" aria-label="Loading">
      <span className="skel-line w40" /><span className="skel-block" /><span className="skel-block short" /><span className="skel-block" />
    </div>
  )
}

export default function App() {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <StoreProvider>
          <ToastProvider>
            <LiveProvider>
            <KnowledgeProvider>
              <SheetsProvider>
                <Gate />
              </SheetsProvider>
            </KnowledgeProvider>
            </LiveProvider>
          </ToastProvider>
        </StoreProvider>
      </MotionConfig>
    </LazyMotion>
  )
}
