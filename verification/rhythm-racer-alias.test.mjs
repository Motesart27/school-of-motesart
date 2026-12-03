import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { verifyPhoneAlias } from '../scripts/som_game_alias_sync.mjs'

const fixture = new URL('../ops/rhythm-racer-phone-preview/', import.meta.url)
const read = path => readFile(new URL(path.endsWith('.js') ? path.slice(1) : 'index.html', fixture))

test('current phone preview directs Game and homework context to the canonical player', async () => {
  await verifyPhoneAlias(read)
})

test('old player at the saved review bookmark fails even when the homepage is current', async () => {
  const readStale = path => path === '/review/rhythm-racer'
    ? Buffer.from('<!doctype html><title>Rhythm Racer phone preview dad7774</title>')
    : read(path)
  await assert.rejects(() => verifyPhoneAlias(readStale), /unexpected phone-preview page/)
})

test('an alternate script fails even when the hosted pages match', async () => {
  const changedScript = path => path.endsWith('.js') ? Buffer.from('void 0') : read(path)
  await assert.rejects(() => verifyPhoneAlias(changedScript), /redirect script changed/)
})
