import { useState } from 'react'
import { db } from '../supabase.js'
import { asset } from '../../utils/format.js'
import { href } from '../../utils/router.js'

const Card = ({ title, children }) => (
  <div className="a-auth">
    <div className="a-card">
      <img src={asset('images/logo.svg')} alt="" />
      <p className="kicker">Pipebloom Creations</p>
      <h1>{title}</h1>
      {children}
    </div>
  </div>
)

export function AuthScreen({ notice, clearNotice }) {
  const [forgot, setForgot] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError(''); clearNotice()
    const address = email.trim()
    if (forgot) {
      const { error } = await db.auth.resetPasswordForEmail(address, { redirectTo: window.location.origin + import.meta.env.BASE_URL })
      if (error) setError(error.status === 429 ? 'Too many requests. Please wait a while and try again.' : error.message)
      else setSent(true)
    } else {
      const { error } = await db.auth.signInWithPassword({ email: address, password })
      if (error) setError(error.status === 400 ? 'Wrong email or password.' : error.message)
    }
    setBusy(false)
  }

  return (
    <Card title={forgot ? 'Reset password' : 'Admin login'}>
      <form onSubmit={submit}>
        <label>Email<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {!forgot && <label>Password<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
        {(error || notice) && <p className="a-msg error" role="alert">{error || notice}</p>}
        {sent && <p className="a-msg" role="status">If that address has an account, a reset link is on its way.</p>}
        <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : forgot ? 'Email me a reset link' : 'Login'}</button>
      </form>
      <button className="text-btn" onClick={() => { setForgot(!forgot); setError(''); setSent(false) }}>{forgot ? 'Back to login' : 'Forgot password?'}</button>
      <a className="muted" href={href('/')}>← Back to the shop</a>
    </Card>
  )
}

export function ResetPassword({ onDone }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (a.length < 10) return setError('Use at least 10 characters.')
    if (a !== b) return setError('The two passwords do not match.')
    const { error } = await db.auth.updateUser({ password: a })
    if (error) setError(error.message)
    else onDone()
  }
  return (
    <Card title="Choose a new password">
      <form onSubmit={submit}>
        <label>New password<input type="password" required autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></label>
        <label>Repeat it<input type="password" required autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label>
        {error && <p className="a-msg error" role="alert">{error}</p>}
        <button className="btn block">Save password</button>
      </form>
    </Card>
  )
}
