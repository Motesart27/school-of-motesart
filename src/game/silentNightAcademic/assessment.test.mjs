import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gradePitches, gradeOnsets, gradeTimedTurn} from './assessment.mjs'
const pitches = ['5','6','5','3']
const times = [0,.625,5/6,1.25]
const status = rows => rows.map(r=>r.status)
test('repeated pitches need exact identity, count and order', () => {
  assert.deepEqual(status(gradePitches(pitches,pitches)), Array(4).fill('correct'))
  assert.deepEqual(status(gradePitches(pitches,['5','5','3'])), ['correct','missed','correct','correct'])
  assert.deepEqual(status(gradePitches(pitches,['5','6','1','5','3'])), ['correct','correct','extra','correct','correct'])
  assert.deepEqual(status(gradePitches(['1′'],['1'])), ['wrong'])
  assert.deepEqual(status(gradePitches(['1','2'],['2','1'])).includes('correct') && status(gradePitches(['1','2'],['2','1'])).length===2,false)
  assert.deepEqual(status(gradePitches(['5','7'],[])), ['missed','missed'])
})
test('correction position, missed note, extras and clearly early/late attacks', () => {
  assert.deepEqual(status(gradeOnsets(times,times)), Array(4).fill('correct'))
  assert.deepEqual(status(gradeOnsets(times,[0,5/6,1.25])), ['correct','missed','correct','correct'])
  assert.deepEqual(status(gradeOnsets(times,[0,.18,...times.slice(1)])), ['correct','extra','correct','correct','correct'])
  assert.deepEqual(status(gradeOnsets([0,1,2],[0,.80,2.21])), ['correct','early','late'])
  assert.deepEqual(status(gradeOnsets(times,[])),Array(4).fill('missed'))
})

test('early first tap is observed, cannot score, and does not spoil an exact response', () => {
  assert.deepEqual(status(gradeTimedTurn([0,1],[-.12,1])), ['early','correct'])
  assert.deepEqual(status(gradeTimedTurn([0,1],[-.12,0,1])), ['before','correct','correct'])
  assert.deepEqual(status(gradeTimedTurn([0,1],[-.72,1])), ['missed','correct'])
})
