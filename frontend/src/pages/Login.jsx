import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api'
import { getTheme } from '../theme'

// The 3D scene is loaded on demand so it never slows down the rest of the app.
const HeroScene = lazy(() => import('../components/HeroScene'))

export default function Login() {
  const nav = useNavigate()

  // The landing page is always night mode. This only changes what is shown here:
  // the user's saved Day/Night choice is not touched and comes back after leaving this page.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark')
    return () => document.documentElement.setAttribute('data-theme', getTheme())
  }, [])

  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      const { data } = await api.post(`/auth/${mode === 'login' ? 'login' : 'signup'}`, { email, password })
      localStorage.setItem('token', data.token)
      nav(data.hasProfile ? '/' : '/profile')
    } catch (err) {
      setError(errMsg(err))
    } finally { setBusy(false) }
  }

  const fillDemo = () => { setMode('login'); setEmail('demo@dealflow.com'); setPassword('demo12345') }

  return (
    <div className="landing">
      <Suspense fallback={<div className="scene" aria-hidden="true" />}>
        <HeroScene />
      </Suspense>
      <div className="landing-overlay" />
      <div className="hero">
      <div>
        <h1>Find the business that has <span>what you need.</span></h1>
        <p className="lead">DealFlow matches businesses by what they need and what they offer, and shows you exactly why.</p>
        <div className="feat"><i>🎯</i> Smart matches scored out of 100</div>
        <div className="feat"><i>🔍</i> Every score is explained, no black box</div>
        <div className="feat"><i>🔒</i> Hashed passwords, minimal data shared</div>
      </div>
      <form onSubmit={submit} className="card">
        <h2 style={{ marginBottom: 0 }}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@business.com" /></label>
        <label>Password<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
        {error && <div className="error">{error}</div>}
        <button disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>
        <div className="demo">Try it: <button type="button" className="link" onClick={fillDemo}>fill demo login</button></div>
      </form>
      </div>
    </div>
  )
}
