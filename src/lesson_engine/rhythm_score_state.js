export function newRhythmScore() {
  return { points: 0, currentStreak: 0, bestStreak: 0 }
}

export function recordRhythmPoints(score, earned) {
  score.points += earned
  return score.points
}

export function recordRhythmStage(score, perfect) {
  score.currentStreak = perfect ? score.currentStreak + 1 : 0
  score.bestStreak = Math.max(score.bestStreak, score.currentStreak)
  return score.currentStreak
}

export function rhythmScoreSnapshot(score) {
  return { points: score.points, streakBest: score.bestStreak }
}
