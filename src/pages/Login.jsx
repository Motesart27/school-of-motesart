import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import api from '../services/api.js'

const loginStyles = `
  @keyframes laserSpin {
    0% { transform: translate(-50%, -50%) rotate(0deg); }
    100% { transform: translate(-50%, -50%) rotate(360deg); }
  }
  @keyframes glowPulse {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 0.8; }
  }
`

const extractUser = (data) => ({
  id: data.user?.id || data.id,
  email: data.user?.email || data.email,
  role: data.user?.role || data.role,
  name: data.user?.name || data.name || '',
})

// Google Identity Services is loaded only when the backend says Google
// sign-in is switched on. No npm dependency.
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let googleScriptPromise = null
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const el = document.createElement('script')
      el.src = GOOGLE_SCRIPT_SRC
      el.async = true
      el.defer = true
      el.onload = () => resolve()
      el.onerror = () => { googleScriptPromise = null; reject(new Error('Google sign-in could not load')) }
      document.head.appendChild(el)
    })
  }
  return googleScriptPromise
}

// Role accents from the SOM design system: teal student, blue parent, gold teacher.
const ROLE_ACCENT = {
  student: { text: '#5eead4', bg: 'rgba(20,184,166,0.12)', chip: 'rgba(20,184,166,0.25)', border: 'rgba(94,234,212,0.55)' },
  parent:  { text: '#93c5fd', bg: 'rgba(59,130,246,0.12)', chip: 'rgba(59,130,246,0.25)', border: 'rgba(147,197,253,0.55)' },
  teacher: { text: '#fcd34d', bg: 'rgba(245,158,11,0.12)', chip: 'rgba(245,158,11,0.25)', border: 'rgba(252,211,77,0.55)' },
  other:   { text: '#f0abfc', bg: 'rgba(168,85,247,0.12)', chip: 'rgba(168,85,247,0.25)', border: 'rgba(240,171,252,0.55)' },
}
const roleLabel = (role) => {
  const r = String(role || 'student')
  return r.charAt(0).toUpperCase() + r.slice(1)
}

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // e.g. "Password updated. You can sign in now." handed over by the reset page.
  const [notice] = useState(() => location.state?.notice || '')
  // What the backend says this page may offer. Nothing is shown until it
  // answers, so a feature that is not switched on is never a dead end.
  const [providers, setProviders] = useState({ google: null, passwordReset: false })
  // Set when one email carries several profiles and the person must pick.
  const [profileChoice, setProfileChoice] = useState(null)
  const googleBtnRef = useRef(null)
  const googleHandlerRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    let retryTimer = null
    const load = (attempt) => {
      api.authProviders()
        .then(data => {
          if (cancelled) return
          setProviders({
            google: data?.google?.enabled && data.google.client_id ? data.google.client_id : null,
            passwordReset: !!data?.password_reset?.enabled,
          })
        })
        .catch(err => {
          // 404 = a backend without these routes. Anything else may be a
          // cold start, so try once more.
          if (cancelled || err?.status === 404 || attempt > 0) return
          retryTimer = setTimeout(() => load(1), 5000)
        })
    }
    load(0)
    return () => { cancelled = true; if (retryTimer) clearTimeout(retryTimer) }
  }, [])

  const finishSignIn = (data, fallbackEmail) => {
    const token = data?.token || data?.access_token || data?.data?.token
    if (!token) {
      setLoginError('Login failed — invalid response format')
      return
    }
    const userData = data?.user || data?.data?.user || extractUser(data) || { email: fallbackEmail }
    const studentData = data?.student || data?.data?.student || null
    login(userData, token, studentData)
    navigate('/dashboard', { replace: true })
  }

  // Runs one sign-in call. If the backend answers "which profile?", shows the
  // picker and remembers how to repeat the same call for the chosen profile.
  const attemptSignIn = async (call, fallbackEmail, userId) => {
    setLoginError('')
    setLoginLoading(true)
    try {
      finishSignIn(await call(userId), fallbackEmail)
    } catch (err) {
      const profiles = err?.body?.profiles
      if (err?.status === 409 && err?.body?.code === 'profile_selection_required' && Array.isArray(profiles) && profiles.length) {
        setProfileChoice({ profiles, call, fallbackEmail })
      } else {
        setProfileChoice(null)
        setLoginError(err?.message || 'Login failed. Check your credentials and try again.')
      }
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogin = (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const emailVal = (form.querySelector('input[name="email"]')?.value || loginEmail).trim()
    const passVal = form.querySelector('input[name="password"]')?.value || loginPassword
    attemptSignIn((userId) => api.login(emailVal, passVal, userId), emailVal)
  }

  const chooseProfile = (profileId) => {
    if (!profileChoice) return
    attemptSignIn(profileChoice.call, profileChoice.fallbackEmail, profileId)
  }

  googleHandlerRef.current = (credential) => {
    if (!credential) return
    attemptSignIn((userId) => api.googleSignIn(credential, userId), '')
  }

  // Google renders its own official button into the slot.
  useEffect(() => {
    if (!providers.google || profileChoice) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        const slot = googleBtnRef.current
        if (cancelled || !slot || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: providers.google,
          callback: (resp) => googleHandlerRef.current?.(resp?.credential),
        })
        slot.innerHTML = ''
        window.google.accounts.id.renderButton(slot, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.max(200, Math.min(400, Math.floor(slot.getBoundingClientRect().width) || 320)),
        })
      })
      .catch(() => { if (!cancelled) setProviders(p => ({ ...p, google: null })) })
    return () => { cancelled = true }
  }, [providers.google, profileChoice])

  if (profileChoice) {
    return (
      <>
        <style>{loginStyles}</style>
        <div style={S.page}>
          <div style={S.card}>
            <h1 style={S.pickTitle}>Who's signing in?</h1>
            <p style={S.pickSub}>This email has more than one profile. Tap yours.</p>
            <div style={S.pickList}>
              {profileChoice.profiles.map(profile => {
                const accent = ROLE_ACCENT[profile.role] || ROLE_ACCENT.other
                return (
                  <button
                    key={profile.id}
                    type="button"
                    disabled={loginLoading}
                    onClick={() => chooseProfile(profile.id)}
                    style={{ ...S.pickBtn, border: `1px solid ${accent.border}`, background: accent.bg, opacity: loginLoading ? 0.6 : 1 }}
                  >
                    <span style={{ ...S.pickAvatar, background: accent.chip, color: accent.text }}>
                      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-3.6 4.5-5.4 8-5.4s6.5 1.8 8 5.4" /></svg>
                    </span>
                    <span style={S.pickText}>
                      <span style={S.pickName}>{profile.name}</span>
                      <span style={{ ...S.pickRole, color: accent.text }}>{roleLabel(profile.role)}</span>
                    </span>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                )
              })}
            </div>
            <button type="button" onClick={() => setProfileChoice(null)} style={S.linkBtn}>
              Not you? Back to sign in
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <style>{loginStyles}</style>
      <div style={S.page}>
        <div style={S.card}>

          <div style={S.logoWrapper}>
            <div style={S.logoGlow} />
            <div style={S.laserRing1} />
            <div style={S.laserRing2} />
            <div style={S.logoCircle}>
              <img src="/SOM_logo.png" alt="School of Motesart" style={S.logoImg} />
            </div>
          </div>
          <h1 style={S.logoTitle}>School of <span style={S.logoAccent}>Motesart</span></h1>
          <p style={S.logoSub}>FIND THE NOTE · MASTER YOUR EAR</p>

          <div style={S.tabs}>
            <button style={{ ...S.tabBtn, ...S.tabActive }}>
              Sign In
            </button>
            <a href="/register" style={{ ...S.tabBtn, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              Register
            </a>
          </div>

          {notice && <p role="status" style={S.notice}>{notice}</p>}

          {providers.google && (
            <>
              <div ref={googleBtnRef} style={S.googleSlot} />
              <div style={S.divider}>
                <span style={S.dividerLine} />
                <span>or use your email</span>
                <span style={S.dividerLine} />
              </div>
            </>
          )}

          <form onSubmit={handleLogin} style={S.form}>
            <div style={S.field}>
              <label htmlFor="signin-email" style={S.label}>Email</label>
              <input
                id="signin-email"
                name="email"
                style={S.input}
                type="email"
                placeholder="you@example.com"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div style={S.field}>
              <label htmlFor="signin-password" style={S.label}>Password</label>
              <div style={S.passwordWrap}>
                <input
                  id="signin-password"
                  name="password"
                  style={S.passwordInput}
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  onKeyDown={e => { if(e.key === '-') e.stopPropagation() }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  style={S.showBtn}
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            {providers.passwordReset && (
              <div style={S.forgotRow}>
                <Link to="/forgot-password" state={{ email: loginEmail.trim() }} style={S.forgotLink}>Forgot password?</Link>
              </div>
            )}
            {loginError && (
              <div role="alert" style={S.errorBox}>
                <p style={S.error}>{loginError}</p>
                {providers.passwordReset && (
                  <Link to="/forgot-password" state={{ email: loginEmail.trim() }} style={S.forgotLink}>Forgot password?</Link>
                )}
              </div>
            )}
            <button style={S.btn} type="submit" disabled={loginLoading}>
              {loginLoading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p style={S.helperText}>
            Don't have an account?{' '}
            <a href="/register" style={S.helperLink}>Register here</a>
          </p>

          <div style={S.footer}>
            <span>School of Motesart</span>
            <button
              style={S.wakeBtn}
              type="button"
              onClick={() => api.wake().then(() => alert('Server is awake!')).catch(() => alert('Server may be starting up...'))}
            >
              Wake up servers
            </button>
          </div>

        </div>
      </div>
    </>
  )
}

const S = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', fontFamily: "'DM Sans',sans-serif", padding: 16 },
  card: { background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', borderRadius: 20, padding: '40px 36px', width: '100%', maxWidth: 420, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  logoWrapper: { position: 'relative', width: 180, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoGlow: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.32) 0%, rgba(139,92,246,0.1) 40%, transparent 70%)', filter: 'blur(14px)', pointerEvents: 'none', animation: 'glowPulse 4s ease-in-out infinite', zIndex: 1 },
  laserRing1: { position: 'absolute', top: '50%', left: '50%', width: 158, height: 158, borderRadius: '50%', border: '2px solid transparent', borderTop: '2px solid #d946ef', borderRight: '2px solid #a855f7', animation: 'laserSpin 3s linear infinite', filter: 'drop-shadow(0 0 8px rgba(217,70,239,0.65))', zIndex: 5, pointerEvents: 'none' },
  laserRing2: { position: 'absolute', top: '50%', left: '50%', width: 170, height: 170, borderRadius: '50%', border: '1.5px solid transparent', borderBottom: '1.5px solid #06b6d4', borderLeft: '1.5px solid #7c3aed', animation: 'laserSpin 5s linear infinite reverse', filter: 'drop-shadow(0 0 6px rgba(6,182,212,0.45))', opacity: 0.8, zIndex: 5, pointerEvents: 'none' },
  logoCircle: { width: 140, height: 140, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative', zIndex: 10, boxShadow: '0 0 30px rgba(168,85,247,0.25)' },
  logoImg: { width: 130, height: 130, objectFit: 'contain' },
  logoTitle: { textAlign: 'center', fontSize: 26, fontWeight: 700, color: '#fff', margin: '0 0 4px', fontFamily: "'Outfit',sans-serif" },
  logoAccent: { color: '#d946ef', textShadow: '0 0 20px rgba(217,70,239,0.45)' },
  logoSub: { textAlign: 'center', fontSize: 11, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', margin: '0 0 24px' },
  tabs: { display: 'flex', marginBottom: 24, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', width: '100%' },
  tabBtn: { flex: 1, padding: '10px 0', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  tabActive: { background: 'linear-gradient(135deg,#d946ef,#a855f7)', color: '#fff' },
  form: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
  input: { padding: '12px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.07)', color: '#fff', fontSize: 15, outline: 'none', fontFamily: "'DM Sans',sans-serif" },
  btn: { padding: '13px 0', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#d946ef,#a855f7)', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 4, fontFamily: "'DM Sans',sans-serif" },
  error: { color: '#fca5a5', fontSize: 14, lineHeight: '20px', margin: 0, textAlign: 'center' },
  errorBox: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  notice: { color: '#86efac', fontSize: 14, lineHeight: '20px', margin: '0 0 14px', textAlign: 'center', width: '100%' },
  helperText: { textAlign: 'center', fontSize: 13, color: 'rgba(255,255,255,0.78)', margin: '12px 0 0' },
  helperLink: { color: '#f0abfc', textDecoration: 'underline' },
  divider: { display: 'flex', alignItems: 'center', gap: 10, margin: '13px 0', color: 'rgba(255,255,255,0.72)', fontSize: 13, width: '100%' },
  dividerLine: { flex: 1, height: 1, background: 'rgba(255,255,255,0.16)' },
  googleSlot: { width: '100%', minHeight: 44, display: 'flex', justifyContent: 'center' },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: { fontSize: 13, lineHeight: '20px', fontWeight: 600, color: 'rgba(255,255,255,0.86)' },
  passwordWrap: { display: 'flex', alignItems: 'center', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.07)' },
  passwordInput: { flex: 1, minWidth: 0, padding: '12px 14px', border: 'none', background: 'transparent', color: '#fff', fontSize: 15, outline: 'none', fontFamily: "'DM Sans',sans-serif" },
  showBtn: { width: 68, minHeight: 44, border: 'none', borderLeft: '1px solid rgba(255,255,255,0.16)', background: 'transparent', color: '#f0abfc', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  forgotRow: { display: 'flex', justifyContent: 'flex-end', marginTop: -8 },
  forgotLink: { minHeight: 44, display: 'inline-flex', alignItems: 'center', color: '#f0abfc', fontSize: 14, fontWeight: 600 },
  pickTitle: { margin: '0 0 10px', textAlign: 'center', fontSize: 26, lineHeight: '32px', fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" },
  pickSub: { margin: '0 0 22px', textAlign: 'center', fontSize: 16, lineHeight: '24px', color: 'rgba(255,255,255,0.86)' },
  pickList: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
  pickBtn: { minHeight: 84, padding: '0 16px', borderRadius: 14, color: '#fff', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  pickAvatar: { flex: 'none', width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  pickText: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 },
  pickName: { fontSize: 18, lineHeight: '24px', fontWeight: 700 },
  pickRole: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
  linkBtn: { minHeight: 44, marginTop: 12, border: 'none', background: 'transparent', color: '#f0abfc', fontSize: 14, fontWeight: 600, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, color: 'rgba(255,255,255,0.72)', fontSize: 12, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 16, width: '100%' },
  wakeBtn: { padding: '6px 16px', background: 'linear-gradient(135deg,#d946ef,#a855f7)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
}
