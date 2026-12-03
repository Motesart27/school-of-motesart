/* ── Placeholder data — replaced by API when wired ── */
export const rhythmHomeworkCards = [
  { id:'gate4_rhythm', title:'Gate 4 Rhythm — Whole Note Pulse', type:'Homework', concept:'R_PULSE_WHOLE', route:'/rhythm-racer?concept=R_PULSE_WHOLE&assignment_id=gate4_rhythm&level=1', status:'In Progress', statusCls:'ip', countdown:'2 days left', cpCls:'cp-amber', progress:0, overdue:false,
    desc:'Listen to the count-in. Tap the first beat of each four-beat measure and count through the remaining three beats.' },
  { id:'gate5_rhythm', title:'Gate 5 Rhythm — Half Notes', type:'Homework', concept:'R_PULSE_HALF', route:'/rhythm-racer?concept=R_PULSE_HALF&assignment_id=gate5_rhythm&level=2', status:'Pending', statusCls:'pn', countdown:'4 days left', cpCls:'cp-teal', progress:0, overdue:false,
    desc:'Tap the half-note pattern on beats 1 and 3 while keeping the space between them steady.' },
  { id:'gate6_rhythm', title:'Gate 6 Rhythm — Quarter Notes', type:'Homework', concept:'R_PULSE_QUARTER', route:'/rhythm-racer?concept=R_PULSE_QUARTER&assignment_id=gate6_rhythm&level=3', status:'Pending', statusCls:'pn', countdown:'This week', cpCls:'cp-teal', progress:0, overdue:false,
    desc:'Tap every beat in the measure and keep the pulse even from count-in through the final stage.' },
]

function homeworkQuery(path) {
  const match = /^\/(?:review\/)?rhythm-racer\?([^#]*)$/.exec(path)
  if (!match) return null
  const query = new URLSearchParams(match[1])
  query.sort()
  return query.toString()
}

export function rhythmHomeworkCardForRoute(path) {
  const query = homeworkQuery(path)
  return rhythmHomeworkCards.find(card => homeworkQuery(card.route) === query)
}
