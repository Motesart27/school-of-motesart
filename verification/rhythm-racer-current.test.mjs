import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isIndependentNotePractice, canPlayPreviewWithoutLogin } from '../src/game/findTheNote/academicAccess.js'
import { pickGameNotes } from '../src/game/findTheNote/gameNotes.js'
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


test('new users get the open game, never another student’s song', () => {
  for (const q of ['', '?mode=game', '?mode=academic'])
    assert.equal(isIndependentNotePractice(q), true, q)
  for (const q of [
    '?assignment_id=lesson', '?mode=academic&key=C%23', '?studentId=example',
    '?mode=academic&mode=game', '?mode=academic&concept=other',
    '?key=D', '?mode=anything', '?mode=academic&song=silent-night-c',
    '?song=silent-night-c&mode=academic', '?mode=game&song=silent-night-c',
    '?mode=academic&song=silent-night-c&assignment_id=other-student',
    '?mode=academic&song=silent-night-c&key=C%23',
    '?mode=academic&song=unknown', '?song=silent-night-c',
    '?mode=academic&mode=academic&song=silent-night-c'
  ]) assert.equal(isIndependentNotePractice(q), false, q)
  assert.equal(isIndependentNotePractice('?mode=academic', '#assignment'), false)
})

test('approved Silent Night melody stays in assigned curriculum source, not new-user controls', () => {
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
  assert.ok(game.includes("const academicSong = ''"))
  assert.ok(game.includes('useState(() => [0])'))
  assert.ok(game.includes('else setAcademicMystery([0])'))
  assert.ok(game.includes('const hasCurriculum = isHomeworkSession && !previewOnly'))
  assert.ok(game.includes("useState(hasCurriculum ? 'academic' : 'game')"))
  assert.ok(game.includes('{hasCurriculum && <div className="gp-mode-row">'))
  assert.ok(game.includes("if (previewOnly || sessionLogged || mode === 'academic') return"))
  assert.ok(!game.includes('setAcademicSong('))
  assert.ok(!game.includes("searchParams.get('song')"))
  assert.ok(!game.includes('<option value={SILENT_NIGHT_SONG}>'))
  assert.ok(!game.includes('href="/academic-practice#pitch"'))
})

test('anonymous tester gets only the unsaved simple game on exact preview host', () => {
  const host = 'deploy-preview-14--school-of-motesart.netlify.app'
  assert.equal(canPlayPreviewWithoutLogin(host, ''), true)
  for (const open of ['?mode=game', '?mode=academic'])
    assert.equal(canPlayPreviewWithoutLogin(host, open), true, open)
  for (const query of [
    '?mode=academic&song=silent-night-c',
    '?mode=academic&assignment_id=rec00000000000001',
    '?mode=academic&key=C%23', '?mode=academic&studentId=example',
    '?mode=academic&mode=academic', '?mode=academic&song=unknown',
    '?song=silent-night-c', '?mode=anything'
  ]) assert.equal(canPlayPreviewWithoutLogin(host, query), false, query)
  for (const impostor of [
    'school-of-motesart.netlify.app', 'deploy-preview-15--school-of-motesart.netlify.app',
    'deploy-preview-14--school-of-motesart.netlify.app.evil.test', 'localhost',
  ]) assert.equal(canPlayPreviewWithoutLogin(impostor, '?mode=academic'), false, impostor)
  assert.equal(canPlayPreviewWithoutLogin(host, '?mode=academic', '#assignment'), false)
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const game = readFileSync(new URL('../src/pages/GamePage.jsx', import.meta.url), 'utf8')
  const login = readFileSync(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('canPlayPreviewWithoutLogin(window.location.hostname, search, hash)'))
  assert.ok(app.includes('<Route path="/game" element={<FindTheNoteRoute />} />'))
  assert.ok(app.includes('<ProtectedRoute><GamePage /></ProtectedRoute>'))
  assert.ok(game.includes("if (previewOnly || sessionLogged || mode === 'academic') return"))
  assert.ok(game.includes('[data-netlify-deploy-id], iframe[title="Netlify Drawer"] { pointer-events: none !important; }'))
  assert.ok(login.includes('Play Find the Note'))
  assert.ok(!login.includes('Review Find the Note · Silent Night'))
})

test('game notes start on the C scale and get more random with each correct answer', () => {
  assert.deepEqual(pickGameNotes(1, 0), [0])
  assert.deepEqual(pickGameNotes(3, 0), [0, 1, 2])
  const highest = (length, step) => Math.max(...Array.from({ length: 400 }, () => pickGameNotes(length, step)).flat())
  assert.deepEqual([0, 1, 2, 3].map(step => highest(1, step)), [0, 3, 7, 7])
  for (let i = 0; i < 200; i++) {
    const run = pickGameNotes(3, 1)
    assert.equal(new Set(run).size, 3)
    assert.ok(run.every(note => note >= 0 && note <= 5))
    const mixed = pickGameNotes(5, 2)
    assert.equal(new Set(mixed).size, 5)
    assert.ok(mixed.every(note => note >= 0 && note <= 7))
  }
  assert.notDeepEqual(pickGameNotes(1, 3, [4]), [4])
  assert.deepEqual(pickGameNotes(3, 3, [], () => 0), [0, 0, 0])
  assert.equal(pickGameNotes(12, 3).length, 12)
})

test('new Find the Note beginners get one obvious red action, reliable rapid taps, and same-note replay', () => {
  const game = readFileSync(new URL('../src/pages/GamePage.jsx', import.meta.url), 'utf8')
  assert.ok(game.includes('const answerRef = useRef([])'))
  assert.ok(game.includes('const next = [...answerRef.current'))
  assert.ok(game.includes('answerRef.current = next'))
  assert.ok(game.includes('data-testid="start-arrow"'))
  assert.ok(game.includes('data-testid="keyboard-cue"'))
  assert.ok(game.includes('data-testid="note-result"'))
  assert.ok(game.includes("title:allCorrect ? 'CORRECT!' : 'TRY AGAIN'"))
  assert.ok(game.includes("title:noteWasRight ? 'CORRECT NOTE!' : 'KEEP LISTENING'"))
  assert.ok(game.includes('const correctNotes = next.filter'))
  assert.ok(game.includes('setReplaySameNotes(!allCorrect)'))
  assert.ok(game.includes('const advancing = pendingNextRef.current'))
  assert.ok(game.includes("const expected = mode === 'game' ? currentMysteryRef.current : academicTarget"))
  assert.ok(game.includes('pendingNextRef.current = allCorrect'))
  assert.ok(game.includes('currentMysteryRef.current = [...target]'))
  assert.ok(game.includes("roundPhaseRef.current = 'complete'"))
  assert.ok(game.includes("roundPhaseRef.current = 'answering'"))
  assert.ok(!game.includes("setTimeout(() => doLevelUp(level), 1600)"))
  assert.ok(!game.includes("transform: pressed===i"))
  assert.ok(game.includes('gp-answer-slot'))
  assert.ok(game.includes('gp-keyboard-cue-slot'))
  assert.ok(game.includes('position:fixed;z-index:30'))
  assert.ok(game.includes("replaySameNotes || heard ? 'Replay notes' : 'Find Note'"))
  assert.ok(game.includes('@media(prefers-reduced-motion:reduce)'))
  assert.ok(game.includes("if (previewOnly || sessionLogged || mode === 'academic') return"))
  assert.ok(game.includes("const academicSong = ''"))
})
