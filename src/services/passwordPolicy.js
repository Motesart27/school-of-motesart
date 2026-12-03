// The server decides the rule: GET /auth/providers and POST
// /auth/reset-password/validate report it. This is the fallback used until
// its answer arrives — 8 characters, the length on the approved
// "Choose a new password" screen. Staff profiles need 15; the server says so.
export const DEFAULT_MIN_LENGTH = 8
export const MAX_PASSWORD_BYTES = 72

export function passwordProblem(value, minLength = DEFAULT_MIN_LENGTH) {
  if (!value.trim() || Array.from(value).length < minLength) {
    return `Use at least ${minLength} characters.`
  }
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    return 'That password is too long. Try a shorter one.'
  }
  return ''
}
