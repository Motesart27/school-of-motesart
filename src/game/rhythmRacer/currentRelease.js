export const rhythmPlayerUrl = '/games/rhythm-racer/progressive-notation-v0.9.1.html'

// The standalone player has no authenticated assignment or evidence contract.
export function canOpenRhythmGame(search, hash = '') {
  if (hash) return false
  const entries = [...new URLSearchParams(search)]
  return entries.length === 0 ||
    (entries.length === 1 && entries[0][0] === 'mode' && entries[0][1] === 'game')
}
