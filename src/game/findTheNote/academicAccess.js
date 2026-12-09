// Student identity, assigned key, and exercise settings require the assignment service.
// A known, source-verified song can be opened for ungraded Academic practice.
// No assignment ID, user ID, key override, or other arbitrary selector is permitted.
export function isIndependentNotePractice(search, hash = '') {
  if (hash) return false
  const entries = [...new URLSearchParams(search)]
  if (entries.length === 0) return true
  if (entries.length === 1) {
    const [[name, value]] = entries
    return name === 'mode' && (value === 'academic' || value === 'game')
  }
  if (entries.length !== 2) return false
  const params = new URLSearchParams(search)
  return params.getAll('mode').length === 1 && params.get('mode') === 'academic' &&
    params.getAll('song').length === 1 && params.get('song') === 'silent-night-c'
}

// Review-only access to a known, ungraded song in the EXISTING Find the Note
// Academic screen. A named Netlify PR preview is not an authenticated session.
// Production, arbitrary hosts, assignment IDs and other routes always deny.
export function canReviewSilentNightWithoutLogin(hostname, search, hash = '') {
  if (hostname !== 'deploy-preview-14--school-of-motesart.netlify.app' || hash) return false
  const params = new URLSearchParams(search)
  return [...params].length === 2 &&
    params.getAll('mode').length === 1 &&
    params.get('mode') === 'academic' &&
    params.getAll('song').length === 1 &&
    params.get('song') === 'silent-night-c'
}
