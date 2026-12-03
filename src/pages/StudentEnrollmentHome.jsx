import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import EnrollmentSummary from '../components/EnrollmentSummary.jsx'

const button = {
  border: '1px solid #3bc2b1', background: '#145b5b', color: '#fff',
  padding: '10px 14px', borderRadius: 8, cursor: 'pointer', textAlign: 'left',
}

export default function StudentEnrollmentHome({ homework = false, parent = false }) {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const isParent = parent || String(user?.role || '').toLowerCase() === 'parent'
  const [enrollments, setEnrollments] = useState([])
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.getMyEnrollments()
      .then(data => {
        if (!active) return
        const list = Array.isArray(data?.enrollments) ? data.enrollments : []
        setEnrollments(list)
        if (list.length === 1) setSelected(list[0].student_instrument_id)
      })
      .catch(err => {
        if (active) setError(err.status === 403
          ? 'This account has no verified student enrollment. Please contact the school.'
          : 'Your enrollment could not be loaded. Please try again later.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selected) return
    let active = true
    setDetail(null)
    setError('')
    setDetailLoading(true)
    api.getMyEnrollment(selected)
      .then(data => { if (active) setDetail(data) })
      .catch(err => {
        if (active) setError(err.status === 403
          ? 'This enrollment is not linked to your account.'
          : 'The selected enrollment could not be loaded.')
      })
      .finally(() => { if (active) setDetailLoading(false) })
    return () => { active = false }
  }, [selected])

  return (
    <main style={{ minHeight: '100vh', background: '#0f1023', color: '#f7f7fb', padding: 24,
      fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: 920, margin: 'auto' }}>
        <img src="/SOM_logo.png" alt="School of Motesart" style={{ width: 48, height: 48, objectFit: 'contain' }} />
        <h1>{homework ? 'Your homework' : isParent ? 'Family music home' : 'Your music home'}</h1>
        <p style={{ color: '#b8b9d0' }}>Choose an instrument to see homework linked to your account.</p>
        <nav aria-label="Student pages" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          <button type="button" style={button} onClick={() => navigate(isParent ? '/parent' : '/student')}>Home</button>
          <button type="button" style={button} onClick={() => navigate('/homework')}>Homework</button>
          <button type="button" style={button} onClick={() => navigate('/games')}>Games</button>
          <button type="button" style={button} onClick={() => { logout(); navigate('/', { replace: true }) }}>Sign out</button>
        </nav>
        {error && <p role="alert" style={{ color: '#ffb6b6' }}>{error}</p>}
        {loading ? <p role="status">Loading your instruments…</p> : (
          <>
            {enrollments.length > 1 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                {enrollments.map(item => (
                  <button key={item.student_instrument_id} type="button"
                    aria-pressed={selected === item.student_instrument_id}
                    style={{ ...button, borderColor: selected === item.student_instrument_id ? '#fff' : '#3bc2b1' }}
                    onClick={() => setSelected(item.student_instrument_id)}>
                    {item.student_name || 'Student'} · {item.instrument || 'Instrument'}
                  </button>
                ))}
              </div>
            )}
            {enrollments.length === 0 && !error && <p>No linked instruments were returned for this account.</p>}
            {detailLoading ? <p role="status">Loading homework…</p> : detail && <EnrollmentSummary record={detail} />}
            <p style={{ color: '#b8b9d0', marginTop: 18 }}>
              Game and practice results will appear here only after saving to this instrument is verified.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
