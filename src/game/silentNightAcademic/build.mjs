import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {spokenDegrees} from './spokenDegrees.mjs'

const read=path=>readFile(new URL(path,import.meta.url),'utf8')
const {title,key,phrases,weeklyPractice} = JSON.parse(await read('./lesson.json'))
const score=JSON.parse(await read('./score.json'))
if (score.ticksPerQuarter!==4 || score.meter.join('/')!=='6/8' || score.phrases.length!==phrases.length) throw Error('Invalid score meter or coverage')
for (const [i,p] of score.phrases.entries()) {
  if (p.degrees.join(',')!==phrases[i].degrees.join(',') || p.barDurations.flat().length!==p.degrees.length ||
      p.barDurations.some(bar=>bar.reduce((a,b)=>a+b,0)!==score.ticksPerBar)) throw Error('Score differs from lesson at phrase '+p.number)
}
const rhythmSource={label:'Mutopia, Stille Nacht (12 bars)',url:score.publisherPdf,durations:score.phrases.map(p=>p.barDurations.flat())}
const cues={}
for(const name of ['listen','turn','correct','retry']) cues[name]=(await readFile(new URL('../../../public/games/academic/cues/'+name+'.mp3',import.meta.url))).toString('base64')
const data={title,key,phrases,weeklyPractice,spokenDegrees,rhythmSource,cues}
const template=await read('./frame.html')
const core=(await read('./assessment.mjs')).replaceAll('export function ','function ')
const js=await read('./player.js')
const html=template.replace('/*ACADEMIC_DATA*/',()=> 'const lesson = '+JSON.stringify(data).replaceAll('<','\\u003c')+';').replace('/*ACADEMIC_CORE*/',()=>core).replace('/*ACADEMIC_PLAYER*/',()=>js)
const output = new URL('../../../public/games/academic/silent-night.html', import.meta.url)
if (process.argv.includes('--check')) {
  if (await readFile(output, 'utf8') !== html) throw new Error('Published Academic player differs from its curriculum source')
} else {
  await writeFile(fileURLToPath(output), html)
}
