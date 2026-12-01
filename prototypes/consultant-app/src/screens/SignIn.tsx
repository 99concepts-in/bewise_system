/**
 * @screens CN-01 Sign in (live site only): Jitendra Khimlani's staff account (auth.login, email or username + password).
 * Previews never show this; they run on demo data.
 */
import { useState } from 'react'
import { m } from 'motion/react'
import { Lock } from 'lucide-react'
import { Logo } from '../ui/art'
import { useLive } from '../state/live'

export function SignIn() {
  const live = useLive()
  const [login, setLogin] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!login.trim() || !pw) { setErr('Enter your email or username and your password.'); return }
    setBusy(true); setErr('')
    const r = await live.signIn(login, pw)
    setBusy(false)
    if (r) setErr(r)
  }
  return (
    <main className="signin">
      <m.form className="signin-card" onSubmit={submit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
        <Logo height={30} />
        <h1>Namaste, Jitendra Khimlani</h1>
        <p className="muted">Sign in to see your members.</p>
        <label className="field"><span>Email or username</span>
          <input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoCapitalize="off" inputMode="email" autoFocus />
        </label>
        <label className="field"><span>Password</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        </label>
        {(err || live.error) && <p className="err" role="alert">{err || live.error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}><Lock size={16} aria-hidden /> {busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted small">Forgot the password? The owner can reset it in the owner tools.</p>
        {/* TEMPORARY (owner 2026-12-01): remove before launch */}
        <button type="button" className="btn btn-quiet btn-block" onClick={live.showSample}>See sample data (no sign-in)</button>
      </m.form>
    </main>
  )
}

export function LiveWait({ text }: { text: string }) {
  return <main className="signin"><div className="signin-card" aria-busy="true"><Logo height={30} /><p className="muted">{text}</p><span className="live-spinner" aria-hidden /></div></main>
}

export function LiveError() {
  const live = useLive()
  return (
    <main className="signin"><div className="signin-card" role="alert">
      <Logo height={30} />
      <h1>Couldn't load your members</h1>
      <p className="muted">{live.error || 'Something went wrong.'}</p>
      <button className="btn btn-primary btn-block" onClick={live.reload}>Try again</button>
    </div></main>
  )
}
