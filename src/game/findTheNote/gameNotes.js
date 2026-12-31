// Find the Note · Game Mode note picker.
// Level N asks for N notes. Every level opens on the C scale, then each correct
// answer makes the notes more random until they can be anywhere in the scale.
//   step 0: the scale in order from C (C, C D, C D E ...)
//   step 1: level 1 = a note near C; higher levels = neighbours in scale order
//   step 2: notes mixed up, still in the lower part of the scale
//   step 3: any notes from C to high C, in any order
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
  const range = Math.min(SCALE_SIZE, length + step * 2)
  if (step <= 0) return Array.from({ length }, (_, i) => i)
  if (step === 1) {
    const start = Math.floor(random() * (range - length + 1))
    return Array.from({ length }, (_, i) => start + i)
  }
  return pickMixed(length, step === 2 ? range : SCALE_SIZE, random)
}

export function pickGameNotes(length, step, previous = [], random = Math.random) {
  let notes
  for (let attempt = 0; attempt < 10; attempt++) {
    notes = pickOnce(length, step, random)
    if (notes.join() !== previous.join()) break
  }
  return notes
}
