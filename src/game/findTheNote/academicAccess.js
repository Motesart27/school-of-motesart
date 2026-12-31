// Find the Note: independent C-major ear training is not a class assignment.
// Arbitrary song, student, class, instrument and assignment URL overrides fail closed.
export function isIndependentNotePractice(search, hash = '') {
  if (hash) return false
  const entries = [...new URLSearchParams(search)]
  if (entries.length === 0) return true
  return entries.length === 1 &&
    entries[0][0] === 'mode' &&
    (entries[0][1] === 'academic' || entries[0][1] === 'game')
}

// Existing PR-14 review host only. Signed-out participants get the real
// Find the Note Academic C-major screen with no account, no writes, no scores.
// All class curriculum, other routes, and production continue to require auth.
export function canReviewCmajorWithoutLogin(hostname, search, hash = '') {
  if (hostname !== 'deploy-preview-14--school-of-motesart.netlify.app' || hash) return false
  const entries = [...new URLSearchParams(search)]
  return entries.length === 1 && entries[0][0] === 'mode' &&
    entries[0][1] === 'academic'
}
