import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../services/api.js'
import { A } from './authStyles.js'

// Screens 2 and 3 of the approved sign-in set: ask for the email, then tell
// the person what to do next. The backend answers the same way whether or
// not the email has an account, and so does this page.
export default function ForgotPassword() {
  const location = useLocation()
  const [email, setEmail] = useState(() => location.state?.email || '')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [sentAgain, setSentAgain] = useState(false)
  const [error, setError] = useState('')
  // null = still asking the backend, true/false = its answer.
  const [available, setAvailable] = useState(null)
  // How long the emailed link works. The server says; 30 is its default.
  const [linkMinutes, setLinkMinutes] = useState(30)

  useEffect(() => {
    let cancelled = false
    api.authProviders()
      .then(data => {
        if (cancelled) return
        const minutes = data?.password_reset?.link_minutes
        if (Number.isInteger(minutes) && minutes > 0) setLinkMinutes(minutes)
        setAvailable(!!data?.password_reset?.enabled)
      })
      // 404 = a backend without reset routes. Any other failure may just be a
      // slow start: let the person try, and report honestly if sending fails.
      .catch(err => { if (!cancelled) setAvailable(err?.status !== 404) })
    return () => { cancelled = true }
  }, [])

  const send = async () => {
    setError('')
    setSending(true)
    try {
      await api.forgotPassword(email.trim())
      return true
    } catch (err) {
      setError(
        err?.status === 400 || err?.status === 429
          ? err.message
          : "We couldn't reach the school's server. Please try again in a moment."
      )
      return false
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (await send()) setSent(true)
  }

  const handleSendAgain = async () => {
    setSentAgain(false)
    if (await send()) setSentAgain(true)
  }

  if (sent) {
    return (
      <div style={A.page}>
        <div style={A.card}>
          <div style={A.iconCircle}>
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
          </div>
          <h1 style={{ ...A.title, textAlign: 'center' }}>Check your email</h1>
          <p style={{ ...A.body, textAlign: 'center' }}>If that email has an account, a reset link is on its way.</p>

          <ol style={S.steps}>
            <li style={S.step}><span style={S.stepNum}>1</span><span>Open the email from School of Motesart</span></li>
            <li style={S.step}><span style={S.stepNum}>2</span><span>Tap "Reset password"</span></li>
            <li style={S.step}><span style={S.stepNum}>3</span><span>Choose a new password</span></li>
          </ol>

          <p style={{ ...A.note, marginBottom: 22 }}>The link works for {linkMinutes} minutes. Can't find it? Look in spam.</p>

          {error && <p role="alert" style={A.error}>{error}</p>}
          {sentAgain && <p role="status" style={{ ...A.error, ...A.ok }}>Sent again.</p>}

          <Link to="/login" style={A.btn}>Back to sign in</Link>
          <button type="button" onClick={handleSendAgain} disabled={sending} style={{ ...A.secondaryBtn, ...(sending ? A.btnDisabled : {}) }}>
            {sending ? 'Sending…' : 'Send it again'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={A.page}>
      <div style={A.card}>
        <Link to="/login" style={A.backLink}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
          Back to sign in
        </Link>

        <h1 style={{ ...A.title, marginTop: 12 }}>Forgot your password?</h1>

        {available === false ? (
          <p style={{ ...A.body, marginBottom: 0 }}>
            Resetting by email isn't switched on yet. Ask your teacher to reset your password for you.
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={S.form}>
            <p style={A.body}>No problem. Type your email and we'll send you a link to make a new one.</p>

            <label htmlFor="forgot-email" style={A.label}>Email</label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              style={{ ...A.input, marginBottom: 8 }}
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <p style={{ ...A.note, marginBottom: 20 }}>Student account? Use the email your family signed up with.</p>

            {error && <p role="alert" style={A.error}>{error}</p>}

            <button type="submit" disabled={sending || available === null} style={{ ...A.btn, ...(sending || available === null ? A.btnDisabled : {}) }}>
              {sending ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

const S = {
  form: { display: 'flex', flexDirection: 'column' },
  steps: { listStyle: 'none', margin: '0 0 14px', padding: 0, display: 'flex', flexDirection: 'column', gap: 12 },
  step: { display: 'flex', alignItems: 'center', gap: 12, fontSize: 16, lineHeight: '22px', color: '#fff' },
  stepNum: { flex: 'none', width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700 },
}
