import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'
import { COLORS, FONTS, GRADIENTS, ANIMATIONS, SHARED, logoStyles } from '../styles/theme.js'

const LOGO = logoStyles(138, 165)

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
  ${ANIMATIONS}
  *{box-sizing:border-box;}
  .reg-wyl-opt:hover{background:rgba(217,70,239,0.07);}
  .reg-wyl-opt.sel{background:rgba(217,70,239,0.12);color:#d946ef;}
  .reg-wyl-opt.sel .reg-radio{border-color:#d946ef;background:#d946ef;}
  .reg-role-card:hover{border-color:rgba(217,70,239,0.4);background:rgba(217,70,239,0.05);}
  .reg-chip:hover{border-color:rgba(217,70,239,0.4);color:#d946ef;}
  .reg-avatar-card:hover{border-color:rgba(217,70,239,0.4);}
  input::placeholder{color:rgba(255,255,255,0.25);}
  select option{background:#1c2333;color:#fff;}
  .reg-input{outline:none;}
  .reg-input:focus-visible{border-color:#d946ef !important;box-shadow:0 0 0 3px rgba(217,70,239,0.35);}
  .reg-input[aria-invalid="true"]{border-color:#f87171 !important;}
  .reg-input[aria-invalid="true"]:focus-visible{box-shadow:0 0 0 3px rgba(248,113,113,0.35);}
  .reg-choice{position:relative;}
  .reg-choice input{position:absolute;top:0;left:0;width:1px;height:1px;margin:0;opacity:0;pointer-events:none;}
  .reg-choice:has(input:focus-visible),.reg-pill:focus-visible,.reg-btn:focus-visible{outline:2px solid #fff;outline-offset:2px;}
  @supports not selector(:has(*)){.reg-choice:focus-within{outline:2px solid #fff;outline-offset:2px;}}
  @media (pointer:coarse){.reg-pill,.reg-chip,.reg-wyl-opt{min-height:44px;}}
`

const ROLES = [
  { icon: '🎹', name: 'Student',    desc: 'Learn & practice music' },
  { icon: '👨‍👩‍👧', name: 'Parent',     desc: 'Monitor your child' },
  { icon: null, img: '/Motesart Avatar 1.PNG', name: 'Teacher', desc: 'Manage students' },
  { icon: '⭐',  name: 'Ambassador', desc: 'Grow the community' },
]

const AVATARS = [
  { emoji: '👩🏾', name: 'Zara',   role: 'The Performer' },
  { emoji: '👨🏽', name: 'Marco',  role: 'The Rockstar' },
  { emoji: '👩🏻', name: 'Mia',    role: 'The Scholar' },
  { emoji: '👨🏿', name: 'Dre',    role: 'The Maestro' },
  { emoji: '👧🏽', name: 'Luna',   role: 'The Dreamer' },
  { emoji: '👦🏻', name: 'Kai',    role: 'The Explorer' },
  { emoji: '👩🏼', name: 'Sofia',  role: 'The Composer' },
  { emoji: '👨🏾', name: 'Miles',  role: 'The Mentor' },
  { emoji: '🧑🏽', name: 'River',  role: 'The Freestyler' },
  { emoji: '👩🏿', name: 'Nova',   role: 'The Producer' },
  { emoji: '👨🏻', name: 'Victor', role: 'The Veteran' },
  { emoji: '👩🏽', name: 'Reina',  role: 'The Director' },
]

const WYL_QUESTIONS = [
  { q: 'You want to learn a new song. You:', opts: [
    { label: 'Watch someone play it on video', type: 'visual' },
    { label: 'Listen to it on repeat until you know it', type: 'auditory' },
    { label: 'Read through the sheet music first', type: 'readwrite' },
    { label: 'Jump in and figure it out by playing', type: 'kinesthetic' },
  ]},
  { q: 'When you make a mistake, you prefer to:', opts: [
    { label: 'See a diagram of correct finger placement', type: 'visual' },
    { label: 'Hear the correct version played back', type: 'auditory' },
    { label: 'Write down what went wrong', type: 'readwrite' },
    { label: 'Repeat the passage until it feels right', type: 'kinesthetic' },
  ]},
  { q: 'Your teacher shows a new rhythm. You learn it best by:', opts: [
    { label: 'Watching them tap it out', type: 'visual' },
    { label: 'Hearing them count it aloud', type: 'auditory' },
    { label: 'Reading the notation on the page', type: 'readwrite' },
    { label: 'Clapping or tapping it yourself', type: 'kinesthetic' },
  ]},
  { q: 'To remember a chord progression, you:', opts: [
    { label: 'Picture the keys on the keyboard', type: 'visual' },
    { label: 'Hum the notes to yourself', type: 'auditory' },
    { label: 'Write out the chord names', type: 'readwrite' },
    { label: 'Practice until it\'s muscle memory', type: 'kinesthetic' },
  ]},
  { q: 'The best way for you to improve is:', opts: [
    { label: 'Watching video tutorials', type: 'visual' },
    { label: 'Listening to great musicians', type: 'auditory' },
    { label: 'Reading music theory books', type: 'readwrite' },
    { label: 'Playing for as many hours as possible', type: 'kinesthetic' },
  ]},
  { q: 'When you hear a song you like, you first notice:', opts: [
    { label: 'The performance visuals or music video', type: 'visual' },
    { label: 'The melody or harmony', type: 'auditory' },
    { label: 'The lyrics and their meaning', type: 'readwrite' },
    { label: 'The beat and rhythm you want to move to', type: 'kinesthetic' },
  ]},
  { q: 'Preparing for a performance, you:', opts: [
    { label: 'Visualize yourself on stage', type: 'visual' },
    { label: 'Play recordings of the piece repeatedly', type: 'auditory' },
    { label: 'Go through your annotated score', type: 'readwrite' },
    { label: 'Run through it physically as many times as possible', type: 'kinesthetic' },
  ]},
  { q: 'In a group class, you prefer the teacher to:', opts: [
    { label: 'Show visual diagrams on the board', type: 'visual' },
    { label: 'Demonstrate on an instrument', type: 'auditory' },
    { label: 'Hand out written notes', type: 'readwrite' },
    { label: 'Let students try it themselves first', type: 'kinesthetic' },
  ]},
  { q: 'You remember music best when:', opts: [
    { label: 'You can picture the notes on the staff', type: 'visual' },
    { label: 'You\'ve heard it many times', type: 'auditory' },
    { label: 'You\'ve read about the theory behind it', type: 'readwrite' },
    { label: 'You\'ve played it with your hands', type: 'kinesthetic' },
  ]},
  { q: 'When stuck on a piece, you:', opts: [
    { label: 'Look up YouTube tutorials', type: 'visual' },
    { label: 'Call someone and ask them to explain it', type: 'auditory' },
    { label: 'Search for written explanations online', type: 'readwrite' },
    { label: 'Keep experimenting until something works', type: 'kinesthetic' },
  ]},
]

function scoreWYL(answers) {
  const counts = { visual: 0, auditory: 0, readwrite: 0, kinesthetic: 0 }
  answers.forEach(a => { if (a) counts[a]++ })
  const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1
  const scores = {}
  Object.keys(counts).forEach(k => { scores[k] = Math.round((counts[k] / total) * 100) })
  const dominant = Object.keys(counts).reduce((a, b) => counts[a] >= counts[b] ? a : b)
  return { ...scores, dominant, answered: answers.filter(Boolean).length }
}

const WYL_LABEL = { visual: 'Visual', auditory: 'Auditory', readwrite: 'Read/Write', kinesthetic: 'Kinesthetic' }
const DURATIONS = ['Less than 6 months', '6 months–2 years', '2+ years']
const READINGS  = ['Not at all', 'With some difficulty', 'Comfortably']
const GOALS     = ['Just for fun', 'Play for friends/family', 'Perform or take exams']
const STEPS     = ['Profile', 'Role', 'Music', 'WYL', 'Assessment', 'Avatar', 'Confirm']
const INSTRUMENTS = ['Piano','Guitar','Violin','Voice','Drums','Bass','Cello','Flute','Trumpet','Saxophone']

// Same shape the backend accepts for an email address.
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const PROFILE_FIELDS = ['firstName', 'lastName', 'email', 'password']
// Remembers, for this tab only, that this visitor's account already exists,
// so a reload mid-setup does not send them back to create it a second time.
const RESUME_KEY = 'som_reg_account'

function profileProblems({ firstName, lastName, email, password }) {
  const problems = {}
  if (!firstName.trim()) problems.firstName = 'Enter your first name.'
  if (!lastName.trim())  problems.lastName  = 'Enter your last name.'
  if (!email.trim()) problems.email = 'Enter your email address.'
  else if (!EMAIL_RE.test(email.trim())) problems.email = 'Enter a full email address, like name@example.com.'
  if (!password) problems.password = 'Create a password.'
  else if (password.length < 6) problems.password = 'Use at least 6 characters.'
  return problems
}

// Which profile field a refusal from the server is about, if any.
function fieldForRefusal(err) {
  if (!(err?.status >= 400 && err?.status < 500) || err.status === 429) return null
  const msg = String(err?.message || '')
  if (/password/i.test(msg)) return 'password'
  if (err.status === 404 || err.status === 409 || /email|account|student record|enroll/i.test(msg)) return 'email'
  if (/name/i.test(msg)) return 'firstName'
  return null
}

export default function RegistrationPage() {
  const navigate = useNavigate()
  const { user, login, updateUser } = useAuth()
  // The account this visitor created on step 1. Every later step needs it.
  const [account, setAccount] = useState(() => {
    try {
      const id = sessionStorage.getItem(RESUME_KEY)
      return id && user?.id === id ? { id } : null
    } catch { return null }
  })
  const [step, setStep] = useState(() => (account ? 1 : 0))
  const [role, setRole] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [exp, setExp] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [genre, setGenre] = useState('')
  const [song, setSong] = useState('')
  const [instrument, setInstrument] = useState('')
  const [wylAnswers, setWylAnswers] = useState(Array(10).fill(null))
  const [assessmentDuration, setAssessmentDuration] = useState(null)
  const [assessmentReading, setAssessmentReading] = useState(null)
  const [assessmentGoal, setAssessmentGoal] = useState(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [wylSaved, setWylSaved] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submitting = useRef(false)
  const fieldRefs = useRef({})
  const alertRef = useRef(null)
  const titleRef = useRef(null)
  const focusNext = useRef(null)
  const lastView = useRef(null)

  const wyl = scoreWYL(wylAnswers)

  // Step 1 is the only open step until the account exists. After that it is
  // closed (the account cannot be created twice) and steps 2–7 are open.
  const firstOpen = account ? 1 : 0
  const lastOpen  = account ? 6 : 0
  const canVisit  = (i) => i >= firstOpen && i <= lastOpen
  const view      = canVisit(step) ? step : firstOpen
  const goTo = (i) => {
    const next = Math.max(firstOpen, Math.min(lastOpen, i))
    setError(''); setSaveError(''); setStep(next)
  }
  const go = (dir) => goTo(view + dir)
  const setWylAnswer = (qIdx, type) => {
    setWylSaved(false)
    setWylAnswers(prev => { const next = [...prev]; next[qIdx] = type; return next })
  }
  const setProfileField = (key, setter) => (e) => {
    setter(e.target.value)
    if (fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: undefined }))
  }

  // Keyboard and screen-reader focus: to the first field with a problem, to a
  // message that needs reading, or to the heading of a step just opened.
  useEffect(() => {
    const target = focusNext.current
    if (target) {
      focusNext.current = null
      const el = target === 'alert' ? alertRef.current : fieldRefs.current[target]
      if (el) el.focus()
    } else if (lastView.current !== null && lastView.current !== view && titleRef.current) {
      titleRef.current.focus()
    }
    lastView.current = view
  })

  // Step 1: check the form, then create the account. Nothing past this step
  // opens unless the server confirms the account exists.
  const createAccount = async (e) => {
    e.preventDefault()
    if (submitting.current || account) return
    const problems = profileProblems({ firstName, lastName, email, password })
    const firstProblem = PROFILE_FIELDS.find(k => problems[k])
    if (firstProblem) {
      focusNext.current = firstProblem
      setError(''); setFieldErrors(problems)
      return
    }
    submitting.current = true
    setError(''); setFieldErrors({}); setIsSubmitting(true)
    try {
      const res = await api.register({
        name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim(),
        password,
      })
      const userData = res?.user || res
      const token = res?.token || userData?.token || null
      if (!token || !userData?.id) throw new Error('unconfirmed')
      login(userData, token)
      try { sessionStorage.setItem(RESUME_KEY, userData.id) } catch { /* resume is a convenience only */ }
      setPassword('')
      setAccount({ id: userData.id })
      setStep(1)
    } catch (err) {
      const field = fieldForRefusal(err)
      if (field) {
        focusNext.current = field
        setFieldErrors({ [field]: err.message })
      } else {
        const status = err?.status
        focusNext.current = 'alert'
        setError(
          status >= 400 && status < 500 && typeof err?.message === 'string' ? err.message
          : status >= 500 ? 'We couldn’t create your account just now. Please try again.'
          : err?.message === 'unconfirmed' ? 'The server did not confirm your account. Please try again.'
          : 'We couldn’t reach the school’s server, so your account was not created. Check your connection and try again.'
        )
      }
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  // Last step: save the Way You Learn answers the visitor gave. If the save
  // does not succeed they stay here and are told so; no dashboard.
  const finish = async () => {
    if (submitting.current || !account) return
    submitting.current = true
    setError(''); setSaveError(''); setIsSubmitting(true)
    try {
      if (wyl.answered > 0 && !wylSaved) {
        const res = await api.updateWYL(account.id, {
          visual: wyl.visual, auditory: wyl.auditory,
          readwrite: wyl.readwrite, kinesthetic: wyl.kinesthetic,
          dominant: wyl.dominant,
        })
        // The server can answer 200 without having stored anything.
        if (res?.status !== 'ok') throw new Error('not saved')
        setWylSaved(true)
      }
      if (avatar !== null) updateUser({ avatar: AVATARS[avatar].name })
      try { sessionStorage.removeItem(RESUME_KEY) } catch { /* nothing to clear */ }
      navigate('/dashboard')
    } catch (err) {
      focusNext.current = 'alert'
      setSaveError('Your Way You Learn answers were not saved.')
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  const invalid = (key) => fieldErrors[key]
    ? { 'aria-invalid': 'true', 'aria-describedby': `reg-${key}-error` }
    : {}
  const fullName = `${firstName} ${lastName}`.trim() || user?.name || ''
  const musicSummary = [instrument, exp, genre, song].filter(Boolean).join(' · ')
  const assessmentSummary = [
    DURATIONS[assessmentDuration], READINGS[assessmentReading], GOALS[assessmentGoal],
  ].filter(Boolean).join(' · ')

  const pillState = (i) => i < view ? 'done' : i === view ? 'active' : 'upcoming'
  const dotState  = (i) => i < view ? 'done' : i === view ? 'active' : 'inactive'

  return (
    <div style={S.page}>
      <style>{css}</style>

      <div style={S.topLabel}>School of Motesart — Registration</div>

      <div style={S.stepNav} role="group" aria-label="Registration steps">
        {STEPS.map((s, i) => (
          <button
            type="button"
            key={s}
            className="reg-pill"
            onClick={() => goTo(i)}
            disabled={!canVisit(i)}
            aria-current={i === view ? 'step' : undefined}
            style={{
              ...S.stepPill,
              ...(pillState(i) === 'active' ? S.stepPillActive : {}),
              ...(pillState(i) === 'done'   ? S.stepPillDone  : {}),
              ...(canVisit(i) ? {} : S.stepPillLocked),
            }}
          >
            {i + 1} · {s}
          </button>
        ))}
      </div>

      <div style={S.card}>
        {/* Logo */}
        <div style={S.logoWrapper}>
          <div style={LOGO.logoGlow} />
          <div style={LOGO.laserRing1} />
          <div style={LOGO.laserRing2} />
          <div style={LOGO.logoCircle}>
            <img src="/SOM_logo.png" alt="School of Motesart" style={LOGO.logoImg} />
          </div>
        </div>

        <div style={S.cardTitle}>School of <span style={S.cardAccent}>Motesart</span></div>

        <div style={S.stepIndicator}>Step {view + 1} of 7</div>

        <div style={S.progressDots}>
          {Array.from({length: 7}).map((_, i) => (
            <div key={i} style={{
              ...S.dot,
              ...(dotState(i) === 'active' ? S.dotActive  : {}),
              ...(dotState(i) === 'done'   ? S.dotDone    : {}),
              ...(dotState(i) === 'inactive' ? S.dotInactive : {}),
            }} />
          ))}
        </div>

        {/* STEP 0 — Profile. Submitting this form creates the account. */}
        {view === 0 && (
          <form style={S.stepBody} onSubmit={createAccount} noValidate>
            <h2 ref={titleRef} tabIndex={-1} style={S.stepTitle}>Set up your profile</h2>
            <div style={S.stepSub}>Tell us a bit about yourself</div>
            <div style={S.confidenceAnchor}>Takes less than 2 minutes — we'll personalize your learning style.</div>
            <div style={S.fieldRow}>
              <div style={S.field}>
                <label htmlFor="reg-firstName" style={S.label}>First Name *</label>
                <input id="reg-firstName" className="reg-input" style={S.input} placeholder="John" autoComplete="given-name" required
                  ref={el => { fieldRefs.current.firstName = el }} {...invalid('firstName')}
                  value={firstName} onChange={setProfileField('firstName', setFirstName)} />
                {fieldErrors.firstName && <p id="reg-firstName-error" style={S.fieldError}>{fieldErrors.firstName}</p>}
              </div>
              <div style={S.field}>
                <label htmlFor="reg-lastName" style={S.label}>Last Name *</label>
                <input id="reg-lastName" className="reg-input" style={S.input} placeholder="Doe" autoComplete="family-name" required
                  ref={el => { fieldRefs.current.lastName = el }} {...invalid('lastName')}
                  value={lastName} onChange={setProfileField('lastName', setLastName)} />
                {fieldErrors.lastName && <p id="reg-lastName-error" style={S.fieldError}>{fieldErrors.lastName}</p>}
              </div>
            </div>
            <div style={S.field}>
              <label htmlFor="reg-email" style={S.label}>Email *</label>
              <input id="reg-email" className="reg-input" style={S.input} type="email" placeholder="you@email.com" autoComplete="email" required
                ref={el => { fieldRefs.current.email = el }} {...invalid('email')}
                value={email} onChange={setProfileField('email', setEmail)} />
              {fieldErrors.email && <p id="reg-email-error" style={S.fieldError}>{fieldErrors.email}</p>}
            </div>
            <div style={S.field}>
              <label htmlFor="reg-password" style={S.label}>Password *</label>
              <input id="reg-password" className="reg-input" style={S.input} type="password" placeholder="Create a password (min 6 chars)" autoComplete="new-password" required
                ref={el => { fieldRefs.current.password = el }} {...invalid('password')}
                value={password} onChange={setProfileField('password', setPassword)} />
              {fieldErrors.password && <p id="reg-password-error" style={S.fieldError}>{fieldErrors.password}</p>}
            </div>
            {error && <p ref={alertRef} tabIndex={-1} role="alert" style={S.error}>{error}</p>}
            <button type="submit" className="reg-btn" style={{...S.btnPrimary, opacity: isSubmitting ? 0.6 : 1}} disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create account →'}
            </button>
          </form>
        )}

        {/* STEP 1 — Role */}
        {view === 1 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} id="reg-role-title" style={S.stepTitle}>Choose your role</h2>
            <div style={S.stepSub}>How will you use School of Motesart?</div>
            <div style={S.roleGrid} role="radiogroup" aria-labelledby="reg-role-title">
              {ROLES.map(r => (
                <label
                  key={r.name}
                  className="reg-role-card reg-choice"
                  style={{
                    ...S.roleCard,
                    ...(role === r.name ? S.roleCardSel : {}),
                  }}
                >
                  <input type="radio" name="reg-role" checked={role === r.name} onChange={() => setRole(r.name)} />
                  <span aria-hidden="true" style={{ fontSize: 22, marginBottom: 6, width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', margin: '0 auto 6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {r.img ? <img src={r.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : r.icon}
                  </span>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#fff' }}>{r.name}</span>
                  <span style={{ display: 'block', fontSize: 10, color: COLORS.textSecondary, marginTop: 2 }}>{r.desc}</span>
                </label>
              ))}
            </div>
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={{...S.btnPrimary, flex: 1}} onClick={() => go(1)}>Continue →</button>
            </div>
          </div>
        )}

        {/* STEP 2 — Music */}
        {view === 2 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} style={S.stepTitle}>Your music journey</h2>
            <div style={S.stepSub}>Help T.A.M.i personalize your experience</div>
            <div style={S.field}>
              <label htmlFor="reg-genre" style={S.label}>Favorite Genre</label>
              <input id="reg-genre" className="reg-input" style={S.input} placeholder="e.g. R&B, Classical, Pop" value={genre} onChange={e => setGenre(e.target.value)} />
            </div>
            <div style={S.field}>
              <label htmlFor="reg-song" style={S.label}>Favorite Song</label>
              <input id="reg-song" className="reg-input" style={S.input} placeholder="e.g. Moonlight Sonata" value={song} onChange={e => setSong(e.target.value)} />
            </div>
            <div style={S.field}>
              <label htmlFor="reg-instrument" style={S.label}>Primary Instrument</label>
              <select id="reg-instrument" className="reg-input" style={S.input} value={instrument} onChange={e => setInstrument(e.target.value)}>
                <option value="">Choose an instrument</option>
                {INSTRUMENTS.map(i => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div style={S.field}>
              <div id="reg-exp-label" style={S.label}>Experience Level</div>
              <div style={S.chips} role="radiogroup" aria-labelledby="reg-exp-label">
                {['Beginner','Intermediate','Advanced'].map(e => (
                  <label key={e} className="reg-chip reg-choice" style={{...S.chip, ...(exp === e ? S.chipSel : {})}}>
                    <input type="radio" name="reg-exp" checked={exp === e} onChange={() => setExp(e)} />
                    {e}
                  </label>
                ))}
              </div>
            </div>
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={S.btnSecondary} onClick={() => go(-1)}>← Back</button>
              <button type="button" className="reg-btn" style={{...S.btnPrimary, flex: 1}} onClick={() => go(1)}>Continue →</button>
            </div>
          </div>
        )}

        {/* STEP 3 — WYL */}
        {view === 3 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} style={S.stepTitle}>Way You Learn</h2>
            <div style={S.stepSub}>Helps T.A.M.i teach the way that works best for you</div>
            <div style={S.wylProgressBar}>
              {WYL_QUESTIONS.map((_, i) => (
                <div key={i} style={{...S.wylTick, ...(wylAnswers[i] ? S.wylTickDone : {})}} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: COLORS.accent, marginBottom: 12, fontWeight: 600 }}>
              {wyl.answered} / 10 answered
              {wyl.answered > 0 && wyl.dominant && ` · ${WYL_LABEL[wyl.dominant]} leaning`}
            </div>
            <div style={S.wylScroll}>
              {WYL_QUESTIONS.map((q, qi) => (
                <div key={qi} role="radiogroup" aria-labelledby={`reg-wyl-q${qi}`} style={{...S.wylQ, ...(wylAnswers[qi] ? S.wylQAnswered : {})}}>
                  <div id={`reg-wyl-q${qi}`} style={{ fontSize: 12, fontWeight: 600, color: '#fff', marginBottom: 8, lineHeight: 1.5 }}>
                    {qi + 1}. {q.q}
                  </div>
                  {q.opts.map((o, oi) => (
                    <label
                      key={oi}
                      className={`reg-wyl-opt reg-choice ${wylAnswers[qi] === o.type ? 'sel' : ''}`}
                      style={S.wylOpt}
                    >
                      <input type="radio" name={`reg-wyl-${qi}`} checked={wylAnswers[qi] === o.type} onChange={() => setWylAnswer(qi, o.type)} />
                      <span className="reg-radio" aria-hidden="true" style={{
                        ...S.radio,
                        ...(wylAnswers[qi] === o.type ? S.radioSel : {}),
                      }} />
                      {o.label}
                    </label>
                  ))}
                </div>
              ))}
            </div>
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={S.btnSecondary} onClick={() => go(-1)}>← Back</button>
              <button type="button" className="reg-btn" style={{...S.btnPrimary, flex: 1}} onClick={() => go(1)}>Continue →</button>
            </div>
          </div>
        )}

        {/* STEP 4 — Assessment */}
        {view === 4 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} style={S.stepTitle}>Music Assessment</h2>
            <div style={S.stepSub}>Helps T.A.M.i set your starting point</div>
            <div style={{ marginBottom: 14 }}>
              <div id="reg-duration-label" style={S.assessLabel}>How long have you been learning {instrument || 'your instrument'}?</div>
              <div style={S.chips} role="radiogroup" aria-labelledby="reg-duration-label">
                {DURATIONS.map((d, i) => (
                  <label key={d} className="reg-chip reg-choice" style={{...S.chip, ...(assessmentDuration === i ? S.chipSel : {})}}>
                    <input type="radio" name="reg-duration" checked={assessmentDuration === i} onChange={() => setAssessmentDuration(i)} />
                    {d}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div id="reg-reading-label" style={S.assessLabel}>Can you read sheet music?</div>
              <div style={S.chips} role="radiogroup" aria-labelledby="reg-reading-label">
                {READINGS.map((r, i) => (
                  <label key={r} className="reg-chip reg-choice" style={{...S.chip, ...(assessmentReading === i ? S.chipSel : {})}}>
                    <input type="radio" name="reg-reading" checked={assessmentReading === i} onChange={() => setAssessmentReading(i)} />
                    {r}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div id="reg-goal-label" style={S.assessLabel}>What is your goal?</div>
              <div style={S.chips} role="radiogroup" aria-labelledby="reg-goal-label">
                {GOALS.map((g, i) => (
                  <label key={g} className="reg-chip reg-choice" style={{...S.chip, ...(assessmentGoal === i ? S.chipSel : {})}}>
                    <input type="radio" name="reg-goal" checked={assessmentGoal === i} onChange={() => setAssessmentGoal(i)} />
                    {g}
                  </label>
                ))}
              </div>
            </div>
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={S.btnSecondary} onClick={() => go(-1)}>← Back</button>
              <button type="button" className="reg-btn" style={{...S.btnPrimary, flex: 1}} onClick={() => go(1)}>Continue →</button>
            </div>
          </div>
        )}

        {/* STEP 5 — Avatar */}
        {view === 5 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} id="reg-avatar-title" style={S.stepTitle}>Choose your avatar</h2>
            <div style={S.stepSub}>Pick a character that represents you</div>
            <div style={S.avatarGrid} role="radiogroup" aria-labelledby="reg-avatar-title">
              {AVATARS.map((a, i) => (
                <label
                  key={a.name}
                  className="reg-avatar-card reg-choice"
                  style={{...S.avatarCard, ...(avatar === i ? S.avatarCardSel : {})}}
                >
                  <input type="radio" name="reg-avatar" checked={avatar === i} onChange={() => setAvatar(i)} />
                  {avatar === i && <span style={S.avatarCheck} aria-hidden="true">✓</span>}
                  <span style={{ display: 'block', fontSize: 36, marginBottom: 6 }} aria-hidden="true">{a.emoji}</span>
                  <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#fff' }}>{a.name}</span>
                  <span style={{ display: 'block', fontSize: 9, color: COLORS.textSecondary, marginTop: 2 }}>{a.role}</span>
                </label>
              ))}
            </div>
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={S.btnSecondary} onClick={() => go(-1)}>← Back</button>
              <button type="button" className="reg-btn" style={{...S.btnPrimary, flex: 1}} onClick={() => go(1)}>Continue →</button>
            </div>
          </div>
        )}

        {/* STEP 6 — Confirm. Shows only what the visitor entered or chose. */}
        {view === 6 && (
          <div style={S.stepBody}>
            <h2 ref={titleRef} tabIndex={-1} style={S.stepTitle}>Confirm your profile</h2>
            <div style={S.stepSub}>Make sure everything looks right</div>
            <div style={S.confirmCard}>
              {avatar !== null && <div style={{ fontSize: 32 }}>{AVATARS[avatar].emoji}</div>}
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>{fullName || 'Your Name'}</div>
                <div style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>{email || user?.email || 'your@email.com'}</div>
                {role && <div style={S.roleBadge}>{role}</div>}
              </div>
            </div>
            <div style={S.detailCard}>
              <div style={S.detailCardTitle}>🎵 Music Profile</div>
              <div style={{ color: COLORS.textSecondary, fontSize: 12 }}>{musicSummary || 'Not answered (optional)'}</div>
            </div>
            <div style={S.detailCard}>
              <div style={S.detailCardTitle}>🧠 Way You Learn</div>
              {wyl.answered > 0
                ? <div style={{ fontSize: 12 }}><span style={{ color: COLORS.accent }}>{WYL_LABEL[wyl.dominant]}</span> <span style={{ color: COLORS.textSecondary }}>learner · {wyl.answered}/10 answered</span></div>
                : <div style={{ fontSize: 12, color: COLORS.textSecondary }}>Not completed (optional)</div>
              }
            </div>
            <div style={S.detailCard}>
              <div style={S.detailCardTitle}>🎯 Assessment</div>
              <div style={{ color: COLORS.textSecondary, fontSize: 12 }}>{assessmentSummary || 'Not answered (optional)'}</div>
            </div>
            {saveError && (
              <div ref={alertRef} tabIndex={-1} role="alert" style={S.saveAlert}>
                <strong style={{ display: 'block', color: '#fff' }}>{saveError}</strong>
                You are still on this step and your answers are still here. Check your connection, then try again.
              </div>
            )}
            <div style={S.btnRow}>
              <button type="button" className="reg-btn" style={S.btnSecondary} onClick={() => go(-1)}>← Back</button>
              <button
                type="button"
                className="reg-btn"
                style={{...S.btnPrimary, flex: 1, opacity: isSubmitting ? 0.6 : 1}}
                onClick={finish}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving…' : saveError ? 'Try again →' : 'Finish Setup →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const S = {
  page: {
    minHeight: '100vh',
    background: GRADIENTS.page,
    fontFamily: FONTS.body,
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '28px 16px 60px',
    position: 'relative', overflow: 'hidden',
  },
  topLabel: {
    fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
    color: COLORS.textMuted, marginBottom: 16, fontFamily: FONTS.body,
  },
  stepNav: {
    display: 'flex', gap: 6, marginBottom: 24,
    flexWrap: 'wrap', justifyContent: 'center',
    width: '100%', maxWidth: 680,
  },
  stepPill: {
    fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase',
    padding: '6px 14px', borderRadius: 20,
    border: `1px solid ${COLORS.cardBorder}`,
    background: 'rgba(255,255,255,0.04)',
    color: COLORS.textMuted,
    fontFamily: FONTS.body, fontWeight: 500,
    cursor: 'pointer', transition: 'all .2s',
  },
  stepPillActive: {
    borderColor: 'rgba(217,70,239,0.5)',
    background: 'rgba(217,70,239,0.1)',
    color: COLORS.accent,
  },
  stepPillDone: {
    borderColor: 'rgba(217,70,239,0.25)',
    background: 'rgba(217,70,239,0.05)',
    color: 'rgba(217,70,239,0.6)',
  },
  stepPillLocked: { cursor: 'not-allowed', opacity: 0.55 },
  card: {
    background: COLORS.cardBg,
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: 20,
    padding: '36px 40px 28px',
    width: '100%', maxWidth: 680,
    backdropFilter: 'blur(20px)',
    boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
  },
  logoWrapper: { ...LOGO.logoWrapper, marginBottom: 10 },
  cardTitle: {
    fontFamily: FONTS.display, fontSize: 20, fontWeight: 700,
    color: '#fff', margin: '0 0 2px', textAlign: 'center',
  },
  cardAccent: { color: COLORS.accent },
  stepIndicator: {
    fontSize: 10, letterSpacing: '0.12em', color: COLORS.accent,
    textTransform: 'uppercase', marginBottom: 10, marginTop: 4,
  },
  progressDots: { display: 'flex', gap: 5, marginBottom: 18, justifyContent: 'center' },
  dot:         { height: 4, borderRadius: 3, background: 'rgba(255,255,255,0.1)', width: 14 },
  dotActive:   { width: 24, background: COLORS.accent },
  dotDone:     { width: 14, background: COLORS.accent, opacity: 0.4 },
  dotInactive: { width: 14, background: 'rgba(255,255,255,0.1)' },
  stepBody:    { width: '100%' },
  stepTitle:   { fontSize: 22, fontWeight: 800, color: '#fff', marginBottom: 3, fontFamily: FONTS.display, outline: 'none' },
  stepSub:     { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  confidenceAnchor: {
    fontSize: 11, color: COLORS.textMuted,
    background: 'rgba(217,70,239,0.07)',
    border: '1px solid rgba(217,70,239,0.15)',
    borderRadius: 8, padding: '8px 12px',
    marginBottom: 16, lineHeight: 1.5,
  },
  field:    { marginBottom: 12, width: '100%' },
  fieldRow: { display: 'flex', gap: 8, width: '100%' },
  label:    { display: 'block', fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 5 },
  input: {
    width: '100%', background: 'rgba(255,255,255,0.07)',
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: 10, padding: '12px 14px',
    color: '#fff', fontSize: 14, fontFamily: FONTS.body,
    boxSizing: 'border-box', minHeight: 44,
  },
  fieldError: { color: COLORS.error, fontSize: 12, margin: '5px 0 0', lineHeight: 1.4 },
  saveAlert: {
    background: 'rgba(248,113,113,0.1)',
    border: '1px solid rgba(248,113,113,0.4)',
    borderRadius: 10, padding: '10px 12px', marginTop: 4,
    color: '#fecaca', fontSize: 12, lineHeight: 1.5, width: '100%', outline: 'none',
  },
  btnPrimary: {
    background: GRADIENTS.primary,
    color: '#fff', border: 'none', borderRadius: 12,
    padding: '13px 0', fontSize: 15, fontWeight: 700,
    fontFamily: FONTS.body, cursor: 'pointer', width: '100%',
  },
  btnSecondary: {
    background: 'rgba(255,255,255,0.06)',
    color: COLORS.textSecondary,
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: 12, padding: '13px 0',
    fontSize: 15, fontWeight: 600,
    fontFamily: FONTS.body, cursor: 'pointer', flex: 1,
  },
  btnRow:  { display: 'flex', gap: 8, marginTop: 14, width: '100%' },
  error:   { color: COLORS.error, fontSize: 12, margin: '8px 0 0', textAlign: 'center' },
  chips:   { display: 'flex', flexWrap: 'wrap', gap: 6 },
  chip: {
    background: 'rgba(255,255,255,0.06)',
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: 8, padding: '8px 14px',
    fontSize: 12, cursor: 'pointer', color: COLORS.textSecondary,
    transition: 'all .15s',
    display: 'inline-flex', alignItems: 'center',
  },
  chipSel: {
    borderColor: COLORS.accent,
    background: 'rgba(217,70,239,0.12)',
    color: COLORS.accent,
  },
  roleGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14, width: '100%' },
  roleCard: {
    background: 'rgba(255,255,255,0.05)',
    border: `1.5px solid ${COLORS.cardBorder}`,
    borderRadius: 12, padding: '14px 12px',
    cursor: 'pointer', textAlign: 'center', transition: 'all .2s',
  },
  roleCardSel: {
    borderColor: COLORS.accent,
    background: 'rgba(217,70,239,0.1)',
  },
  wylProgressBar: { display: 'flex', gap: 3, marginBottom: 8, flexWrap: 'wrap' },
  wylTick:     { width: 18, height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.1)', transition: 'background .2s' },
  wylTickDone: { background: COLORS.accent },
  wylScroll:   { maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 },
  wylQ: {
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 10, padding: '10px 12px',
    border: `1px solid ${COLORS.cardBorder}`,
  },
  wylQAnswered: { borderColor: 'rgba(217,70,239,0.3)' },
  wylOpt: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '9px 10px', borderRadius: 7,
    fontSize: 12, color: COLORS.textSecondary,
    marginBottom: 2, cursor: 'pointer', transition: 'all .15s',
  },
  radio: {
    width: 12, height: 12, borderRadius: '50%',
    border: `2px solid ${COLORS.cardBorder}`,
    flexShrink: 0, transition: 'all .15s',
  },
  radioSel: { borderColor: COLORS.accent, background: COLORS.accent },
  assessLabel: { fontSize: 12, fontWeight: 500, color: '#fff', marginBottom: 8 },
  avatarGrid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 14, width: '100%' },
  avatarCard: {
    background: 'rgba(255,255,255,0.05)',
    border: `2px solid ${COLORS.cardBorder}`,
    borderRadius: 14, padding: '16px 10px 12px',
    textAlign: 'center', cursor: 'pointer',
    position: 'relative', transition: 'all .2s',
  },
  avatarCardSel: {
    borderColor: COLORS.accent,
    background: 'rgba(217,70,239,0.08)',
    boxShadow: `0 0 16px rgba(217,70,239,0.2)`,
  },
  avatarCheck: {
    position: 'absolute', top: 6, right: 8,
    fontSize: 9, color: COLORS.accent, fontWeight: 700,
  },
  confirmCard: {
    background: 'rgba(255,255,255,0.06)',
    borderRadius: 12, padding: '14px',
    marginBottom: 10, display: 'flex', gap: 12, alignItems: 'center', width: '100%',
  },
  detailCard: {
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 10, padding: '10px 12px',
    marginBottom: 8, width: '100%',
  },
  detailCardTitle: { fontSize: 11, fontWeight: 700, color: '#fff', marginBottom: 4 },
  roleBadge: {
    display: 'inline-block',
    background: 'rgba(217,70,239,0.15)',
    color: COLORS.accent, fontSize: 9,
    padding: '2px 8px', borderRadius: 20, marginTop: 4,
  },
}
