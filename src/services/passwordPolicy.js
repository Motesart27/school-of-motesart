export const minimumPasswordLength = 15

export function passwordProblem(value) {
  if (!value.trim() || Array.from(value).length < minimumPasswordLength) {
    return 'Use at least 15 characters.'
  }
  if (new TextEncoder().encode(value).length > 72) {
    return 'Use at most 72 bytes. Some characters use more than one byte.'
  }
  return ''
}
