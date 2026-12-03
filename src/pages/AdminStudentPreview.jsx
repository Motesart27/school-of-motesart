import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api.js'

const page = {
  minHeight: '100vh', padding: '24px', background: '#0f1023', color: '#f7f7fb',
  fontFamily: "'DM Sans', sans-serif",
}
const panel = {
  background: '#1b1b37', border: '1px solid #3c3c5b', borderRadius: 12, padding: 18,
}
const button = {
  background: '#145b5b', border: '1px solid #3bc2b1', borderRadius: 8,
  color: '#fff', cursor: 'pointer', padding: '10px 14px', textAlign: 'left',
}

function show(value) {
  return value === null || value === undefined || value === '' ? 'Not recorded' : String(value)
}

function Detail({ record }) {
  const assignments = Array.isArray(record.assignments) ? record.assignments : []

  return (
    <section style={panel} aria-label="Selected student enrollment">
      <h2 style={{ marginTop: 0 }}>{show(record.student_name)} · {show(record.instrument)}</h2>
      <p style={{ color: '#b8b9d0' }}>Enrollment: {show(record.status)} · Level: {show(record.level)}</p>
      <h3>Homework visible for this enrollment</h3>
      {assignments.length ? (
        <ul style={{ paddingLeft: 22 }}>
          {assignments.map(assignment => (
            <li key={assignment.id} style={{ marginBottom: 12 }}>
              <strong>{show(assignment.title)}</strong>
              <div style={{ color: '#b8b9d0' }}>
                Status: {show(assignment.status)} · Due: {show(assignment.due_date)}
              </div>
            </li>
          ))}
        </ul>
      ) : <p>No linked homework returned for this enrollment.</p>}
      <h3>Practice and games</h3>
      <p style={{ color: '#b8b9d0' }}>
        Practice: {record.practice_status === 'unavailable' ? 'Not verified in this preview' : show(record.practice_status)}
        <br />
        Games: {record.game_status === 'unavailable' ? 'Not verified in this preview' : show(record.game_status)}
      </p>
    </section>
  )
}

export default function AdminStudentPreview() {
  const navigate = useNavigate()
  const [enrollments, setEnrollments] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const visibleEnrollments = enrollments.filter(item =>
    `${item.student_name || ''} ${item.instrument || ''}`.toLowerCase().includes(search.trim().toLowerCase())
  )

  useEffect(() => {
    let active = true
    api.getAdminPreviewEnrollments()
      .then(data => {
        if (active) setEnrollments(Array.isArray(data?.enrollments) ? data.enrollments : [])
      })
      .catch(err => {
        if (active) setError(err.status === 403
          ? 'Your current account does not have permission to preview student records.'
          : err.status === 503
            ? 'Student preview is not configured for the two designated administrators yet.'
            : 'Student enrollments could not be loaded. Please try again later.')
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
    api.getAdminPreviewEnrollment(selected)
      .then(data => { if (active) setDetail(data) })
      .catch(err => {
        if (active) setError(err.status === 403
          ? 'Your current account does not have permission to preview this student.'
          : err.status === 503
            ? 'Student preview is not configured or its data source is unavailable.'
            : 'This enrollment could not be loaded.')
      })
      .finally(() => { if (active) setDetailLoading(false) })
    return () => { active = false }
  }, [selected])

  return (
    <main style={page}>
      <div style={{ maxWidth: 1080, margin: 'auto' }}>
        <button type="button" style={button} onClick={() => navigate('/admin')}>← Admin dashboard</button>
        <h1 style={{ marginBottom: 6 }}>Student visibility</h1>
        <p style={{ color: '#b8b9d0', marginTop: 0 }}>
          Read-only data preview under your admin session. This does not sign in as a student,
          start a game, submit homework, or change a practice record.
        </p>
        <p style={{ padding: 12, borderRadius: 8, background: '#34301d', color: '#f5da89' }}>
          The current student Home screen contains sample metrics. This view shows only the
          selected enrollment's returned homework; practice and game saving require separate verification.
        </p>
        {error && <p role="alert" style={{ color: '#ffb6b6' }}>{error}</p>}
        {loading ? <p role="status">Loading enrollments…</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
            <section style={panel} aria-label="Student enrollments">
              <h2 style={{ marginTop: 0 }}>Choose a learner and instrument</h2>
              <label htmlFor="enrollment-search" style={{ display: 'block', marginBottom: 6 }}>Find a learner</label>
              <input id="enrollment-search" type="search" value={search} onChange={event => setSearch(event.target.value)}
                placeholder="Name or instrument" style={{ width: '100%', boxSizing: 'border-box', padding: 10, marginBottom: 12,
                  color: '#fff', background: '#11112a', border: '1px solid #767695', borderRadius: 8 }} />
              {visibleEnrollments.length ? (
                <ul style={{ padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
                  {visibleEnrollments.map(item => (
                    <li key={item.student_instrument_id}>
                      <button type="button" style={{ ...button, width: '100%', borderColor: selected === item.student_instrument_id ? '#fff' : '#3bc2b1' }}
                        aria-pressed={selected === item.student_instrument_id}
                        onClick={() => setSelected(item.student_instrument_id)}>
                        {show(item.student_name)} · {show(item.instrument)}
                        <small style={{ display: 'block', color: '#d6f4ef', marginTop: 3 }}>{show(item.status)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p>{enrollments.length ? 'No enrollment matches that search.' : 'No enrollments were returned.'}</p>}
            </section>
            {detailLoading ? <p role="status">Loading selected enrollment…</p> : detail ? <Detail record={detail} /> : (
              <section style={panel}><p>Select an enrollment to see its linked homework.</p></section>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
