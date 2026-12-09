import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isIndependentNotePractice, canReviewSilentNightWithoutLogin } from '../src/game/findTheNote/academicAccess.js'
import { canOpenRhythmGame, rhythmPlayerUrl } from '../src/game/rhythmRacer/currentRelease.js'

import { rhythmHomeworkCards, rhythmHomeworkCardForRoute } from '../src/game/rhythmRacer/homeworkCards.js'

test('the archived Progressive Notation v0.9 remains available byte-for-byte', () => {
  const source = readFileSync(new URL('../public/games/rhythm-racer/archive/progressive-notation-v0.9.html', import.meta.url))
  assert.equal(source.length, 325044)
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '84067a64d6b53879d85f66e457c2e64f7dd36ebb99cde5ec77d1636760c36f28')
})

test('plain Game launches are admitted', () => {
  for (const search of ['', '?mode=game']) assert.equal(canOpenRhythmGame(search), true)
})

test('homework, Academic mode and ambiguous requests never enter standalone Game play', () => {
  for (const search of ['?assignment_id=1', '?concept=beat', '?mode=academic', '?level=1',
    '?mode=game&assignment_id=1', '?assignment_id=', '?mode=game&mode=academic', '?lesson=x']) {
    assert.equal(canOpenRhythmGame(search), false, search)
  }
  assert.equal(canOpenRhythmGame('', '#assignment_id=1'), false)
})

test('only a complete known Homework card route restores its published practice cue', () => {
  for (const card of rhythmHomeworkCards) {
    assert.equal(rhythmHomeworkCardForRoute(card.route), card)
    assert.equal(rhythmHomeworkCardForRoute('/review' + card.route), card)
    const params = new URL(card.route, 'https://example.test').searchParams
    const reordered = new URLSearchParams([
      ['assignment_id', card.id], ['concept', card.concept], ['level', params.get('level')],
    ])
    assert.equal(rhythmHomeworkCardForRoute('/review/rhythm-racer?' + reordered), card)
    assert.equal(rhythmHomeworkCardForRoute(card.route + '&assignment_id=' + card.id), undefined)
    assert.equal(rhythmHomeworkCardForRoute(card.route + '#homework'), undefined)
    assert.equal(rhythmHomeworkCardForRoute(card.route + '&extra=1'), undefined)
  }
  assert.equal(rhythmHomeworkCardForRoute('/rhythm-racer?assignment_id=gate4_rhythm'), undefined)
})

test('the school edition and legacy bookmark open guided practice and retain the original Game', () => {
  const source = readFileSync(new URL('../public' + rhythmPlayerUrl, import.meta.url))
  assert.equal(createHash('sha256').update(source).digest('hex'), '4e29ee4a319bd73a077edda05289ddf1481339cf1610163b16cd039b3b96d1c2')
  assert.ok(source.toString().includes("window.location.assign('/games/academic/silent-night.html#rhythm')"))
  assert.ok(source.toString().includes("window.parent.postMessage({type: 'som:open-academic', lane: 'rhythm'}"))
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')
  assert.ok(redirects.startsWith('/games/rhythm-racer/progressive-notation-v0.9.html  ' + rhythmPlayerUrl + '  302!'))
})

test('a free Academic model cannot replace a student assignment or a different key', () => {
  for (const q of ['', '?mode=game', '?mode=academic']) assert.equal(isIndependentNotePractice(q), true)
  for (const q of ['?assignment_id=lesson', '?mode=academic&key=C%23', '?studentId=example',
    '?mode=academic&mode=game', '?mode=academic&concept=other', '?key=D', '?mode=anything']) {
    assert.equal(isIndependentNotePractice(q), false, q)
  }
  assert.equal(isIndependentNotePractice('?mode=academic', '#assignment'), false)
  for (const q of ['?mode=academic&song=silent-night-c',
                   '?song=silent-night-c&mode=academic']) {
    assert.equal(isIndependentNotePractice(q), true, q)
  }
  for (const q of ['?mode=game&song=silent-night-c',
                   '?mode=academic&song=silent-night-c&assignment_id=other-student',
                   '?mode=academic&song=silent-night-c&key=C%23',
                   '?mode=academic&song=unknown', '?song=silent-night-c',
                   '?mode=academic&mode=academic&song=silent-night-c']) {
    assert.equal(isIndependentNotePractice(q), false, q)
  }
})

test('Silent Night uses exactly the approved chart melody inside Find the Note Academic, not another game', () => {
  const lesson = JSON.parse(readFileSync(new URL('../src/game/silentNightAcademic/lesson.json', import.meta.url), 'utf8'))
  const source = lesson.findTheNoteAcademic
  assert.equal(source.engine, 'FindTheNote')
  assert.equal(source.mode, 'academic')
  assert.equal(source.exerciseId, 'silent-night-c')
  assert.equal(source.conceptId, 'T_SCALE_DEGREES_MAJOR')
  assert.equal(source.sourcePdfSha256,
    '62d06ac01904ece8f5a03f261cbcb9ec2992b5a7f3dc05bd3d2a5c712bb0b854')
  assert.equal(source.sourceMelodyNotes, 46)
  assert.equal(source.weeklyMinutes, 10)
  assert.deepEqual(source.partLengths, [[4,4],[3,3],[5,4],[5,4],[5,2],[6,1]])
  const notes = lesson.phrases.flatMap(part => part.degrees)
  assert.equal(notes.length, 46)
  assert.deepEqual(notes.slice(0,8), ['5','6','5','3','5','6','5','3'])
  assert.deepEqual(notes.slice(-7), ['1′','5','3','5','4','2','1'])
  const game = readFileSync(new URL('../src/pages/GamePage.jsx', import.meta.url), 'utf8')
  assert.ok(game.includes("import silentNightLesson from '../game/silentNightAcademic/lesson.json'"))
  assert.ok(game.includes('const academicTarget = activeSongPart ? activeSongPart.noteIndices : academicMystery'))
  assert.ok(game.includes('playTone(NOTE_FREQS[ni], 0.5)'))
  assert.ok(game.includes('songMode={isSongAcademic}'))
  assert.ok(game.includes("if (previewOnly || sessionLogged || mode === 'academic') return"))
  assert.ok(!game.includes('href="/academic-practice#pitch"'))
})

test('anonymous review is limited to the PR-14 Find the Note Academic melody, not a student account or Game Mode', () => {
  const host = 'deploy-preview-14--school-of-motesart.netlify.app'
  for (const search of [
    '?mode=academic&song=silent-night-c',
    '?song=silent-night-c&mode=academic',
  ]) assert.equal(canReviewSilentNightWithoutLogin(host, search), true, search)
  for (const search of [
    '', '?mode=game', '?mode=academic', '?song=silent-night-c',
    '?mode=game&song=silent-night-c',
    '?mode=academic&song=silent-night-c&assignment_id=rec00000000000001',
    '?mode=academic&song=silent-night-c&key=C%23',
    '?mode=academic&song=unknown',
    '?mode=academic&mode=academic&song=silent-night-c',
    '?mode=academic&song=silent-night-c#homework',
  ]) assert.equal(canReviewSilentNightWithoutLogin(host, search), false, search)
  for (const productionOrImpostor of [
    'school-of-motesart.netlify.app', 'deploy-preview-15--school-of-motesart.netlify.app',
    'school-of-motesart.netlify.app.evil.test', 'localhost',
  ]) assert.equal(canReviewSilentNightWithoutLogin(productionOrImpostor,
      '?mode=academic&song=silent-night-c'), false, productionOrImpostor)
  assert.equal(canReviewSilentNightWithoutLogin(host,
      '?mode=academic&song=silent-night-c', '#assignment'), false)
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const game = readFileSync(new URL('../src/pages/GamePage.jsx', import.meta.url), 'utf8')
  const login = readFileSync(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('canReviewSilentNightWithoutLogin(window.location.hostname, search, hash)'))
  assert.ok(app.includes('<Route path="/game" element={<FindTheNoteRoute />} />'))
  assert.ok(game.includes('if (previewOnly || sessionLogged || mode === \'academic\') return'))
  assert.ok(game.includes('disabled={previewOnly || isHomeworkSession'))
  assert.ok(login.includes('Review Find the Note · Silent Night in C'))
})
