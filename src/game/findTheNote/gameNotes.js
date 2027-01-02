// Find the Note · Game Mode note picker.
// Level N asks for N notes. Every level opens on the C scale, then each correct
// answer makes the notes more random until they can be anywhere in the scale.
//   step 0: the scale in order from C (C, C D, C D E ...)
//   step 1: mixed nonconsecutive notes from an expanding C-major range
//   step 2: mixed notes from the full C-major octave
//   step 3: full-octave patterns, including ordinary repeated notes where useful
const SCALE_SIZE = 8

function pickMixed(length, poolSize, random) {
  const pool = Array.from({ length: poolSize }, (_, i) => i)
  return Array.from({ length }, () => {
    // More than eight notes cannot all be different, so long patterns may repeat.
    const at = Math.floor(random() * pool.length)
    return length <= SCALE_SIZE ? pool.splice(at, 1)[0] : pool[at]
  })
}

function pickOnce(length, step, random) {
  if (length > SCALE_SIZE) return pickMixed(length, SCALE_SIZE, random)
  // Preserve a beginner's first C-major pattern, then stop repeating
  // predictable ascending neighbouring notes after each correct answer.
  if (step <= 0) return Array.from({ length }, (_, i) => i)
  if (step === 1) return pickMixed(length, Math.min(SCALE_SIZE, length + 3), random)
  if (step === 2) return pickMixed(length, SCALE_SIZE, random)
  return Array.from({ length }, () => Math.floor(random() * SCALE_SIZE))
}

export function pickGameNotes(length, step, previous = [], random = Math.random) {
  let notes
  for (let attempt = 0; attempt < 10; attempt++) {
    notes = pickOnce(length, step, random)
    if (notes.join() !== previous.join()) break
  }
  return notes
}
