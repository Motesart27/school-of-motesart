// Student identity, assigned key, and exercise settings require the assignment service.
export function isIndependentNotePractice(search, hash = '') {
  if (hash) return false
  const entries = [...new URLSearchParams(search)]
  if (entries.length === 0) return true
  const [[name, value]] = entries
  return entries.length === 1 && name === 'mode' && (value === 'academic' || value === 'game')
}
