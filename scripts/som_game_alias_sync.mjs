import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'

const legacy = 'https://rhythm-racer-phone-preview-dad7774--school-of-motesart.netlify.app'
const canonical = 'https://school-of-motesart.netlify.app/rhythm-racer'
const scriptPath = '/open-current-rhythm-racer.js'
const originals = new URL('../ops/rhythm-racer-phone-preview/', import.meta.url)

async function getLive(path) {
  const response = await fetch(legacy + path, {
    redirect: 'error',
    headers: { 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(25_000),
  })
  assert.equal(response.status, 200, 'Unexpected status on ' + path)
  return Buffer.from(await response.arrayBuffer())
}

export async function verifyPhoneAlias(read = getLive) {
  const page = await readFile(new URL('index.html', originals))
  const script = await readFile(new URL(scriptPath.slice(1), originals))
  for (const path of ['/', '/review/rhythm-racer']) {
    assert.ok((await read(path)).equals(page), 'Retired or unexpected phone-preview page at ' + path)
  }
  assert.ok((await read(scriptPath)).equals(script), 'Phone-preview redirect script changed')
  assert.ok(page.includes('href="' + canonical + '"'), 'Fallback link targets the wrong game')
  assert.ok(page.includes('src="' + scriptPath + '"'), 'Redirect script is missing from the fallback page')

  // Exercise the local, version-controlled copy after comparing the hosted bytes.
  for (const [search, target] of [
    ['', canonical],
    ['?assignment_id=gate5_rhythm&concept=R_PULSE_HALF&level=2',
      canonical + '?assignment_id=gate5_rhythm&concept=R_PULSE_HALF&level=2'],
    ['?unrecognized=1', canonical + '?mode=academic'],
  ]) {
    const link = {}
    let destination
    runInNewContext(script.toString(), {
      URL, URLSearchParams,
      document: { querySelector: () => link },
      window: { location: { search, hash: '', replace: url => { destination = url } } },
    }, { timeout: 1000 })
    assert.equal(destination, target, 'Phone-preview launch has an unexpected destination')
    assert.equal(link.href, target, 'Manual launch differs from automatic navigation')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await verifyPhoneAlias()
  console.log('Verified phone-preview homepage, review bookmark, redirect script and canonical launch.')
}
