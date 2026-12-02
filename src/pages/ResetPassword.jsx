import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api.js'
import { A } from './authStyles.js'

import { DEFAULT_MIN_LENGTH, passwordProblem } from '../services/passwordPolicy.js'

// Capture a directly opened email link once. The token stays in memory and
// the current history entry is cleaned before the app renders.
let initialToken = ''
if (window.location.pathname.replace(/\/$/, '') === '/reset-password') {
  const url = new URL(window.location.href)
  const fragment = new URLSearchParams(url.hash.slice(1))
  initialToken = fragment.get('token') || url.searchParams.get('token') || ''
  if (fragment.has('token') || url.searchParams.has('token')) {
    fragment.delete('token')
    url.searchParams.delete('token')
    url.hash = fragment.toString()
    window.history.replaceState(window.history.state, '', url)
  }
}

// Screen 4 of the approved sign-in set. Opened from the emailed link
// (/reset-password#token=…). The link is checked before anything is typed,
// so an expired or used link says so straight away.
export default function ResetPassword() {
  const navigate = useNavigate()
  const [token] = useState(initialToken)
  useEffect(() => { initialToken = '' }, [])

  // 'checking' | 'ready' | 'expired' | 'unavailable'
  const [phase, setPhase] = useState(token ? 'checking' : 'expired')
  const [password, setPassword] = useState('')
  // Shown by default, as on the approved screen: there is no "type it twice"
  // field, so seeing it is how the person catches a typo.
  const [showPassword, setShowPassword] = useState(true)
  // The server says how long this profile's password must be: 8 for students
  // and parents, 15 for staff.
  const [minLength, setMinLength] = useState(DEFAULT_MIN_LENGTH)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let cancelled = false
    api.validateResetToken(token)
      .then(data => {
        if (cancelled) return
        if (Number.isInteger(data?.min_length) && data.min_length > 0) setMinLength(data.min_length)
        setPhase(data?.valid ? 'ready' : 'expired')
      })
      .catch(() => { if (!cancelled) setPhase('unavailable') })
    return () => { cancelled = true }
  }, [token])

  const problem = passwordProblem(password, minLength)
  const longEnough = !problem
  const tooShort = Array.from(password).length < minLength

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!longEnough || saving) return
    setError('')
    setSaving(true)
    try {
      const data = await api.resetPassword(token, password)
      navigate('/login', { replace: true, state: { notice: data?.message || 'Password updated. You can sign in now.' } })
    } catch (err) {
      if (err?.status === 400 && /expired|already used/i.test(err.message || '')) {
        setPhase('expired')
      } else if (err?.status === 400 || err?.status === 429) {
        setError(err.message)
      } else {
        setError("We couldn't save your new password. Please try again.")
      }
    } finally {
      setSaving(false)
    }
  }

  const logo = (
    <div style={A.logoCircle}>
      <img src="/SOM_logo.png" alt="School of Motesart" style={A.logoImg} />
    </div>
  )

  if (phase === 'checking') {
    return (
      <div style={A.page}>
        <div style={A.card}>
          {logo}
          <p role="status" style={{ ...A.body, textAlign: 'center', marginBottom: 0 }}>Checking your link…</p>
        </div>
      </div>
    )
  }

  if (phase === 'expired' || phase === 'unavailable') {
    return (
      <div style={A.page}>
        <div style={A.card}>
          {logo}
          <h1 style={{ ...A.title, textAlign: 'center' }}>
            {phase === 'expired' ? 'This link has expired' : "We couldn't check your link"}
          </h1>
          <p style={{ ...A.body, textAlign: 'center' }}>
            {phase === 'expired'
              ? 'Reset links expire and work once. Ask for a new one and use it right away.'
              : "The school's server didn't answer. Wait a moment, then open the link from your email again."}
          </p>
          <Link to="/forgot-password" style={A.btn}>Send a new link</Link>
          <Link to="/login" style={{ ...A.backLink, alignSelf: 'center', marginTop: 6 }}>Back to sign in</Link>
        </div>
      </div>
    )
  }

  return (
    <div style={A.page}>
      <div style={A.card}>
        {logo}
        <h1 style={{ ...A.title, textAlign: 'center' }}>Choose a new password</h1>
        <p style={{ ...A.body, textAlign: 'center' }}>Pick something you'll remember.</p>

        <form onSubmit={handleSubmit} style={S.form}>
          <label htmlFor="new-password" style={A.label}>New password</label>
          <div style={A.passwordWrap}>
            <input
              id="new-password"
              name="new-password"
              type={showPassword ? 'text' : 'password'}
              style={A.passwordInput}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby="new-password-rule"
            />
            <button
              type="button"
              style={A.showBtn}
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <div id="new-password-rule" style={{ ...S.rule, color: longEnough ? '#86efac' : 'rgba(255,255,255,0.74)' }}>
            {longEnough ? (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            ) : (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="8" /></svg>
            )}
            <span>{tooShort || !problem ? `At least ${minLength} characters` : problem}</span>
          </div>

          {error && <p role="alert" style={A.error}>{error}</p>}

          <button type="submit" disabled={!longEnough || saving} style={{ ...A.btn, ...(!longEnough || saving ? A.btnDisabled : {}) }}>
            {saving ? 'Saving…' : 'Save new password'}
          </button>
        </form>

        <p style={{ ...A.note, textAlign: 'center', marginTop: 14 }}>Next, you'll sign in with your new password.</p>
      </div>
    </div>
  )
}

const S = {
  form: { display: 'flex', flexDirection: 'column' },
  rule: { display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0 22px', fontSize: 14, lineHeight: '20px' },
}
