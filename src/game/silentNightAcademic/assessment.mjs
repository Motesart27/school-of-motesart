// Pitch is an ordered response. Timing is an independent measure of tap onsets.
function align(expected, actual, pairCost) {
  const rows = Array.from({length: expected.length + 1}, () => [])
  rows[0][0] = {cost: 0}
  for (let i = 0; i <= expected.length; i++) {
    for (let j = 0; j <= actual.length; j++) {
      if (!i && !j) continue
      const choices = []
      if (i && j) choices.push({cost: rows[i-1][j-1].cost + pairCost(i-1,j-1), op: 'pair'})
      if (i) choices.push({cost: rows[i-1][j].cost + 1, op: 'miss'})
      if (j) choices.push({cost: rows[i][j-1].cost + 1, op: 'extra'})
      rows[i][j] = choices.reduce((a,b) => a.cost <= b.cost ? a : b)
    }
  }
  const path = []
  let i = expected.length, j = actual.length
  while (i || j) {
    const op = rows[i][j].op
    path.push({i: op === 'extra' ? null : i - 1, j: op === 'miss' ? null : j - 1})
    if (op !== 'extra') i--
    if (op !== 'miss') j--
  }
  return path.reverse()
}

export function gradePitches(target, response) {
  return align(target, response, (i,j) => target[i] === response[j] ? 0 : 1.05).map(({i,j}) => ({
    slot: i === null ? null : i + 1, expected: target[i] ?? null, actual: response[j] ?? null,
    status: i === null ? 'extra' : j === null ? 'missed' : target[i] === response[j] ? 'correct' : 'wrong'
  }))
}

export function gradeOnsets(targetSeconds, taps) {
  if (!targetSeconds.length) throw new Error('No authored attacks')
  const tolerances = targetSeconds.map((t,i) => Math.min(.14,
    i ? (t-targetSeconds[i-1])*.44 : Infinity,
    i+1 < targetSeconds.length ? (targetSeconds[i+1]-t)*.44 : Infinity))
  const cost = (i,j) => {
    const difference = Math.abs(taps[j]-targetSeconds[i])
    return difference <= tolerances[i] ? difference/tolerances[i]*.25 :
      difference <= Math.max(.30,tolerances[i]*2) ? .7+difference : Infinity
  }
  return align(targetSeconds,taps,cost).map(({i,j}) => {
    const delta = i === null || j === null ? null : taps[j] - targetSeconds[i]
    return {slot: i === null ? null : i+1, target: targetSeconds[i] ?? null,
      tapped: taps[j] ?? null, delta, status: i === null ? 'extra' : j === null ? 'missed' :
        Math.abs(delta) <= tolerances[i] ? 'correct' : delta < 0 ? 'early' : 'late'}
  })
}

export function gradeTimedTurn(target, response) {
  const lead = response.filter(t=>t>=-.30 && t<0)
  const rows = gradeOnsets(target,response.filter(t=>t>=0))
  if (!lead.length) return rows
  const first = rows.find(row=>row.slot===1)
  // A late count-in tap cannot earn credit. If no downbeat response occurred,
  // show the attempted early entrance in place of a misleading generic miss.
  if (first.status==='missed') {
    const time=lead.pop()
    Object.assign(first,{status:'early',tapped:time,delta:time})
  }
  return [...lead.map(t=>({slot:null,status:'before',tapped:t})),...rows]
}
