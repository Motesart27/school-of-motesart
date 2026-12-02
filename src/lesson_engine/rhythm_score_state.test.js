import test from 'node:test'
import assert from 'node:assert/strict'
import { newRhythmScore, recordRhythmPoints, recordRhythmStage, rhythmScoreSnapshot } from './rhythm_score_state.js'

test('scheduled final-stage save sees the final score and best streak', async () => {
  const score = newRhythmScore()
  recordRhythmPoints(score, 100)
  recordRhythmStage(score, true)

  // finishStage schedules endSession after the last tap and stage update.
  const saved = new Promise(resolve => setTimeout(() => resolve(rhythmScoreSnapshot(score)), 0))
  recordRhythmPoints(score, 80)
  recordRhythmStage(score, true)

  assert.deepEqual(await saved, { points: 180, streakBest: 2 })
})

test('best streak survives a miss and new session starts at zero', () => {
  const score = newRhythmScore()
  recordRhythmStage(score, true)
  recordRhythmStage(score, true)
  recordRhythmStage(score, false)
  assert.deepEqual(rhythmScoreSnapshot(score), { points: 0, streakBest: 2 })
  assert.deepEqual(rhythmScoreSnapshot(newRhythmScore()), { points: 0, streakBest: 0 })
})
