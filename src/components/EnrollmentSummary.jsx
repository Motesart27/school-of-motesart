const panel = {
  background: '#1b1b37', border: '1px solid #3c3c5b', borderRadius: 12, padding: 18,
}

function show(value) {
  return value === null || value === undefined || value === '' ? 'Not recorded' : String(value)
}

export default function EnrollmentSummary({ record }) {
  const assignments = Array.isArray(record.assignments) ? record.assignments : []

  return (
    <section style={panel} aria-label="Selected student enrollment">
      <h2 style={{ marginTop: 0 }}>{show(record.student_name)} · {show(record.instrument)}</h2>
      <p style={{ color: '#b8b9d0' }}>Level: {show(record.level)}</p>
      <h3>Homework for this instrument</h3>
      {assignments.length ? (
        <ul style={{ paddingLeft: 22 }}>
          {assignments.map(assignment => (
            <li key={assignment.id} style={{ marginBottom: 12 }}>
              <strong>{show(assignment.title)}</strong>
              <div style={{ color: '#b8b9d0' }}>
                Status: {show(assignment.status)} · Due: {show(assignment.due_date)}
              </div>
              {assignment.instructions && (
                <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5, marginTop: 6 }}>
                  {assignment.instructions}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : <p>No homework linked to this instrument was returned.</p>}
      <h3>Practice and games</h3>
      <p style={{ color: '#b8b9d0' }}>
        Practice: {record.practice_status === 'unavailable' ? 'No verified practice data here yet' : show(record.practice_status)}
        <br />
        Games: {record.game_status === 'unavailable' ? 'Saved results not verified yet' : show(record.game_status)}
      </p>
    </section>
  )
}
