const $ = id => document.getElementById(id)
const scale = {'1':['C4',60],'2':['D4',62],'3':['E4',64],'4':['F4',65],'5':['G4',67],'6':['A4',69],'7':['B4',71],'1′':['C5',72],'2′':['D5',74],'3′':['E5',76],'4′':['F5',77]}
const quarter = 60/lesson.weeklyPractice.tempo.bpm
const eighth = quarter/2
const sixteenth = quarter/4
const prompts = lesson.weeklyPractice.bassPrompts
const byHash = () => ({bass:'bass',pitch:'pitch',melody:'pitch',rhythm:'rhythm',pulse:'pulse'}[location.hash.slice(1)] || 'pitch')
let mode = byHash(), phrase = 0, start = 0, size = 4, bassIndex = 0, rhythmSpan = 1
let phase = 'ready', context = null, frame = 0, generation = 0, round = null
const decoded = new Map()
let response = [], rows = [], currentCue = '', actionKeys = [], lastFeedback = null
const observations = {pitch:null,rhythm:null}
const titles = {bass:'Find the Note · Bass',pitch:'Find the Note · Melody',rhythm:'Rhythm Racer · Song rhythm',pulse:'Rhythm Racer · Two-pulse warm-up'}
const timing = () => mode === 'rhythm' || mode === 'pulse'
function el(tag,text,cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n }
function btn(label,fn,cls) {const b=el('button',label,cls);b.type='button';b.onclick=fn;return b}
function say(title,description) {$('phase').textContent=title;$('instruction').textContent=description}
function noteLabel(degree) {return degree+' ('+scale[degree][0]+')'}
function bassLabel(degree) {return degree+' ('+(degree==='5'?'G':'B')+')'}
function label(degree){return mode==='bass'?bassLabel(degree):noteLabel(degree)}
function supportedPhrase(i) {return !!lesson.rhythmSource?.durations[i]}
function rhythmAvailable() {return mode!=='rhythm' || supportedPhrase(phrase)}
function chosen() {
  if (mode==='bass') return {degrees:[String(prompts[bassIndex])],lengths:[1], offset:0, timed:false, beat:quarter}
  if (mode==='pulse') return {degrees:['5','5'],lengths:[6,6],offset:0,timed:true,beat:3*eighth}
  const sequence=lesson.phrases[phrase].degrees
  const authored=lesson.rhythmSource?.durations[phrase]
  if(mode==='rhythm' && authored){
    let ticks=0,split=0
    while(ticks<12){ticks+=authored[split++]}
    const first=rhythmSpan===2?split:0
    const end=rhythmSpan===1?split:authored.length
    return {degrees:sequence.slice(first,end),lengths:authored.slice(first,end),offset:first,timed:true,beat:3*eighth}
  }
  const end=Math.min(start+size,sequence.length)
  return {degrees:sequence.slice(start,end), lengths:authored?authored.slice(start,end):sequence.slice(start,end).map(()=>1.3),
    offset:start,timed:!!authored,beat:3*eighth}
}
function timeline() {
  const p=chosen(); let cursor=0
  const times=p.lengths.map(d=>{const t=cursor;cursor+=d*(p.timed?sixteenth:quarter);return t})
  return {...p,times,duration:cursor}
}
function stopAudio() {
  generation++; cancelAnimationFrame(frame)
  if(context){const old=context;context=null;old.onstatechange=null;if(old.state!=='closed')old.close().catch(()=>{})}
  round=null;currentCue='';$('demo-degree').textContent=''
}
function reset(repaint=true) {stopAudio();phase='ready';response=[];rows=[];lastFeedback=null;if(repaint)paint()}
function selectControl(name,items,value,change) {
  const wrap=el('label',name);const field=el('select');field.setAttribute('aria-label',name)
  items.forEach(([key,title])=>{const o=el('option',title);o.value=key;field.append(o)})
  field.value=String(value)
  field.onchange=()=>{change(Number(field.value));reset()}; wrap.append(field);return wrap
}
function paintSettings(){
  const settings=$('settings');settings.replaceChildren()
  if(mode==='bass'||mode==='pulse')return
  const list=lesson.phrases.map((p,i)=>[i,'Phrase '+p.id]).filter(([i])=>mode!=='rhythm'||supportedPhrase(i))
  if(!list.length)return
  if(mode==='rhythm'){
    settings.append(selectControl('Phrase',list,phrase,i=>{phrase=i;rhythmSpan=1}),selectControl('Practice passage',
      [[1,'First bar'],[2,'Second bar'],[0,'Both bars']],rhythmSpan,n=>{rhythmSpan=n}));return
  }
  const n=lesson.phrases[phrase].degrees.length
  const starts=Array.from({length:Math.ceil(n/size)},(_,i)=>[i*size,'Notes '+(i*size+1)+'–'+Math.min(n,(i+1)*size)])
  settings.append(selectControl('Phrase',list,phrase,i=>{phrase=i;start=0}),
    selectControl('Notes at a time',[[1,'One'],[2,'Two'],[4,'Four']],size,i=>{size=i;start=Math.floor(start/i)*i}),
    selectControl('Passage',starts,start,i=>{start=i}))
}
function headings(){
  $('activity').textContent=titles[mode]
  const goals={bass:'Listen to the bass note, play it on your piano, then choose the degree you played.',
    pitch:'Listen to the model. Copy its notes in order on the screen keys. Take as much time as you need.',
    rhythm:'Listen to the melody. On your turn, tap once at the start of each note. Let the longer notes ring between taps.',
    pulse:'Listen to two big beats in 6/8. After the count-in, tap on each big beat.'}
  $('goal').textContent=goals[mode]
  const src=$('source-note');src.replaceChildren()
  if(mode==='rhythm' && lesson.rhythmSource){
    const l=el('a',lesson.rhythmSource.label);l.href=lesson.rhythmSource.url;l.target='_blank';l.rel='noopener noreferrer'
    src.append('6/8 · two big beats per bar. Reference timing from ',l,'. The numbers and pitches follow the lesson chart.')
  }else if(mode==='pitch'&&!supportedPhrase(phrase))src.textContent='Pitch-order exercise. These notes are demonstrated at an even study pace.'
  else if(mode==='rhythm')src.textContent='This chart has no written durations for this phrase.'
  else if(mode==='pulse')src.textContent='Each dotted-quarter beat is 48 BPM at the lesson’s quarter-note setting of 72 BPM.'
  else if(mode==='bass')src.textContent='Prompt '+(bassIndex+1)+' of '+prompts.length+' · bass 5 = G, bass 7 = B.'
  document.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.mode===mode)))
}
function paintKeys(){
  const inputs=$('inputs');inputs.hidden=!['count','response'].includes(phase);inputs.replaceChildren();actionKeys=[]
  if(timing()){
    const pad=btn('Tap the rhythm',()=>{},'tap')
    pad.setAttribute('aria-label','Tap the rhythm')
    pad.setAttribute('aria-disabled',String(!['response','count'].includes(phase)))
    pad.onpointerdown=e=>{if(e.button!==0)return;pad.focus({preventScroll:true});tap(e.timeStamp)}
    pad.onclick=e=>{if(e.detail===0)tap(e.timeStamp)}
    pad.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)tap(e.timeStamp)}}
    pad.onkeyup=e=>{if(e.key===' '||e.key==='Enter')e.preventDefault()}
    inputs.append(pad);return
  }
  const keys=el('div',undefined,'keys')
  for(const degree of mode==='bass'?['5','7']:Object.keys(scale)){
    const b=btn(degree,()=>enterPitch(degree));b.setAttribute('aria-label',label(degree))
    b.append(el('span',mode==='bass'?(degree==='5'?'G':'B'):scale[degree][0]))
    b.disabled=phase!=='response';keys.append(b);actionKeys.push(b)
  }
  inputs.append(keys)
}
function paintActions(){
  const a=$('actions');a.replaceChildren()
  if(phase==='ready'||phase==='feedback') {
    if(rhythmAvailable())a.append(btn(phase==='feedback'?'Hear the model again':'Listen to the model',startDemo,'primary'))
    if(phase==='feedback'){
      if(lastFeedback?.ok)a.append(btn(mode==='bass' && bassIndex===prompts.length-1?'Return to first bass prompt':'Next practice',nextPractice))
      else if(mode==='rhythm'&&rhythmSpan===0)a.append(btn('Try one bar',()=>{rhythmSpan=lastFeedback?.first>lesson.rhythmSource.durations[phrase].findIndex((_,i,arr)=>arr.slice(0,i+1).reduce((x,y)=>x+y,0)===12)+1?2:1;reset()}))
      else if(mode==='pitch'&&size>1)a.append(btn('Try fewer notes',()=>{if(lastFeedback?.first)start=lastFeedback.first-1+start;size=size===4?2:1;start=Math.floor(start/size)*size;reset()}))
    }
  }else if(phase==='response'&&!timing()){
    a.append(btn('Check my notes',finish,'primary'),btn('Clear my notes',()=>{response=[];entry()}))
  }
  if(['demo','count','response'].includes(phase))a.append(btn('Start again',()=>reset()))
}
function entry(){
  $('entry').textContent=phase==='response'?
    (timing()?'Taps received: '+response.length:'Your notes: '+(response.length?response.map(label).join(' · '):'—')):''
}
function paint(){
  headings();paintSettings();paintKeys();paintActions();entry();$('result').replaceChildren()
  if(phase==='ready')say(rhythmAvailable()?'Listen first':'Song rhythm pending',rhythmAvailable()?
    'Choose Listen to the model. The screen will tell you when to play.':'Your teacher can add a timing model for this phrase. You can practice its pitches now.')
  paintSummary()
}
function audibleTime(stamp=performance.now()){
  if(!context)return 0
  const ts=context.getOutputTimestamp?.()
  if(ts && ts.performanceTime>0 && Math.abs(performance.now()-ts.performanceTime)<600)
    return ts.contextTime+(stamp-ts.performanceTime)/1000
  return context.currentTime + (stamp-performance.now())/1000
}
function tone(startAt,duration,frequency,kind='triangle',volume=.20){
  const osc=context.createOscillator(),gain=context.createGain()
  osc.type=kind;osc.frequency.value=frequency;osc.connect(gain);gain.connect(context.destination)
  gain.gain.setValueAtTime(0,startAt);gain.gain.linearRampToValueAtTime(volume,startAt+.012)
  gain.gain.setValueAtTime(volume,startAt+Math.max(.016,duration-.045))
  gain.gain.linearRampToValueAtTime(0,startAt+duration)
  osc.start(startAt);osc.stop(startAt+duration+.008)
}
function frequency(degree){const midi=mode==='bass'?(degree==='5'?43:47):scale[degree][1];return 440*2**((midi-69)/12)}
async function audioBuffer(ctx,name,encoded){
  if(!decoded.has(name)){
    const raw=atob(encoded.includes(',')?encoded.slice(encoded.indexOf(',')+1):encoded)
    const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
    decoded.set(name,await ctx.decodeAudioData(bytes.buffer))
  }
  return decoded.get(name)
}
function speak(name,when){
  if(!$('spoken').checked || !decoded.has(name))return 0
  const clip=context.createBufferSource();clip.buffer=decoded.get(name);clip.connect(context.destination)
  clip.start(when);return clip.buffer.duration
}
async function startDemo(){
  reset(false);const token=generation
  phase='demo';paint();say('Listen','Hear the model first. Your turn follows.')
  try{
    const AudioEngine=window.AudioContext||window.webkitAudioContext
    if(!AudioEngine)throw new Error('Web Audio unavailable')
    const ctx=new AudioEngine();context=ctx;await ctx.resume()
    if(token!==generation)return
    if(ctx.state!=='running')throw new Error('Audio paused')
    ctx.onstatechange=()=>{if(context===ctx&&ctx.state!=='running')interrupted()}
    if($('spoken').checked){
      const clips=Object.entries(lesson.cues)
      if(mode==='bass')clips.push(['bass'+prompts[bassIndex],lesson.spokenDegrees[prompts[bassIndex]]])
      await Promise.all(clips.map(([name,data])=>audioBuffer(ctx,name,data)))
    }
    if(token!==generation)return
    let begin=ctx.currentTime+.08
    const listenLength=speak('listen',begin);if(listenLength)begin+=listenLength+.12
    if(mode==='bass'){const length=speak('bass'+prompts[bassIndex],begin);if(length)begin+=length+.12}
    const p=timeline(),demoEnd=begin+p.duration
    p.times.forEach((t,i)=>tone(begin+t,Math.max(.045,p.lengths[i]*(p.timed?sixteenth:quarter)*.94),
      mode==='pulse'?(i?490:660):frequency(p.degrees[i])))
    round={p,begin,demoEnd,turnReady:demoEnd}
    if(timing()){
      const countStart=demoEnd+.22
      const responseStart=countStart+2*p.beat
      Object.assign(round,{countStart,responseStart,responseEnd:responseStart+p.duration+.18})
      for(let i=0;i<2;i++)tone(countStart+i*p.beat,.085,i?570:825,'sine',.13)
      const turnLength=decoded.get('turn')?.duration||0
      if(turnLength)speak('turn',responseStart-turnLength-.09)
      tone(responseStart,.055,990,'sine',.12)
    }else speak('turn',demoEnd)
    watch()
  }catch(error){if(token===generation){reset();say('Audio unavailable','Allow audio, then select Listen to the model again. This attempt was not scored.')}}
}
function interrupted(){reset();say('Practice paused','Listen again when you are ready. This interrupted attempt was not scored.')}
function changePhase(p,title,message){
  phase=p
  $('inputs').hidden=!['count','response'].includes(phase)
  const pad=$('inputs').querySelector('.tap')
  if(timing()&&pad){pad.setAttribute('aria-disabled','false');if(p==='count')pad.focus({preventScroll:true})}
  else paintKeys()
  paintActions();entry();say(title,message)
}
function watch(){
  if(!round||!context)return
  const t=audibleTime()
  if(phase==='demo'&&t>=round.begin&&t<round.demoEnd){
    let i=0;while(i+1<round.p.times.length&&round.p.times[i+1]<=t-round.begin)i++
    const text=mode==='pulse'?'Beat '+(i+1):'Model · '+(i+1)+' · '+label(round.p.degrees[i])
    if(text!==currentCue){currentCue=text;$('demo-degree').textContent=text}
  }
  if(t>=round.demoEnd&&phase==='demo')$('demo-degree').textContent=''
  if(t>=round.turnReady&&phase==='demo'){
    $('demo-degree').textContent=''
    if(!timing()){changePhase('response','Your turn · play','Copy the notes in order, then choose Check my notes.');actionKeys[0]?.focus({preventScroll:true});return}
    changePhase('count','Get ready','Listen to two count-in clicks. Play on the next downbeat.')
  }
  if(phase==='count'){
    $('demo-degree').textContent=t>=round.countStart+round.p.beat?'2 · next is your turn':t>=round.countStart?'1':''
    if(t>=round.responseStart){$('demo-degree').textContent='';changePhase('response','Your turn · tap','Tap each note onset. Feedback appears when the phrase ends.')}
  }
  if(phase==='response'&&timing()&&t>=round.responseEnd){finish();return}
  frame=requestAnimationFrame(watch)
}
function enterPitch(degree){
  if(phase!=='response'||timing()||!context)return
  if(response.length>=round.p.degrees.length+8)return
  response.push(degree);tone(context.currentTime+.01,.2,frequency(degree));entry()
}
function tap(stamp){
  if(!round||!context||!timing()||!['count','response'].includes(phase))return
  const t=audibleTime(stamp);if(t<round.responseStart-.30||t>=round.responseEnd||response.length>=80)return
  response.push(t-round.responseStart);entry()
}
function finish(){
  if(phase!=='response'||!round)return
  const p=round.p
  rows=timing()?gradeTimedTurn(p.times,response):gradePitches(p.degrees,response)
  const good=rows.filter(r=>r.status==='correct').length,ok=rows.every(r=>r.status==='correct'||r.status==='before')
  const first=rows.find(r=>r.slot&&r.status!=='correct')?.slot || null
  const progress={mode,title:titles[mode], good,total:p.degrees.length,ok,first,
    extras:rows.filter(r=>r.status==='extra').length, location:mode==='bass'?'prompt '+(bassIndex+1):mode==='pulse'?'two-pulse warm-up':'phrase '+(phrase+1)+', notes '+(p.offset+1)+'–'+(p.offset+p.degrees.length)}
  observations[timing()?'rhythm':'pitch']=progress;lastFeedback=progress
  const completed=rows
  cancelAnimationFrame(frame);round=null;$('demo-degree').textContent='';phase='feedback';paint()
  if(context)speak(ok?'correct':'retry',context.currentTime+.03)
  const yes=timing()?'On time':'Right'
  say(ok?(timing()?'Correct · on time':'Correct · right notes'):'Try again',
    ok?(timing()?'You matched every note onset.':'You matched the model in order.') :
    good+' of '+p.degrees.length+' '+(timing()?'note onsets matched.':'notes matched.')+' Review each response, then listen again.')
  const ul=el('ul',undefined,'slotlist')
  for(const r of completed){
    const correct=r.status==='correct',prefix=r.slot?'Note '+r.slot+' · ':''
    let text=''
    if(timing()){
      if(r.status==='before')text='Before your turn · a count-in tap was observed. The response below starts on the beat.'
      else if(r.status==='extra')text='Extra tap at '+r.tapped.toFixed(2)+' s · listen for the next note.'
      else if(r.status==='missed')text='Missed · tap when this note begins.'
      else if(correct)text=yes
      else if(r.status==='early'&&r.tapped<0)text='Early · you started before your turn. Wait for the downbeat after the two clicks.'
      else text=(r.status==='early'?'Early':'Late')+' by '+Math.round(Math.abs(r.delta)*1000)+' ms · '+(r.status==='early'?'wait a little longer.':'tap a little sooner.')
      if(r.slot&&mode!=='pulse')text+=' · '+label(p.degrees[r.slot-1])
    } else if(r.status==='extra')text='Extra · '+label(r.actual)
    else if(r.status==='missed')text='Missed · the model played '+label(r.expected)+'.'
    else if(correct)text='Right · '+label(r.expected)
    else text='Wrong note · you chose '+label(r.actual)+'; the model played '+label(r.expected)+'.'
    ul.append(el('li',prefix+text,correct?'positive':r.status==='before'?'small':'negative'))
  }
  $('result').append(ul)
  if(timing())$('result').append(el('p','Timing feedback measures when you tapped. A tap cannot show how long you held a piano note.','small'))
  paintSummary()
}
function nextPractice(){
  if(mode==='bass')bassIndex=(bassIndex+1)%prompts.length
  else if(mode==='rhythm'){
    if(rhythmSpan===1)rhythmSpan=2
    else {phrase=(phrase+1)%lesson.phrases.length;rhythmSpan=rhythmSpan===2?1:0}
  }else if(mode!=='pulse'){
    start+=size
    if(start>=lesson.phrases[phrase].degrees.length){
      const valid=lesson.phrases.map((_,i)=>i).filter(i=>mode!=='rhythm'||supportedPhrase(i))
      phrase=valid[(valid.indexOf(phrase)+1)%valid.length];start=0
    }
  }
  reset()
}
function paintSummary(){
  const summary=$('summary');summary.replaceChildren()
  for(const [type,title] of [['pitch','Pitch'],['rhythm','Rhythm']]){
    const o=observations[type];summary.append(el('p',o?title+' · '+o.title+', '+o.location+' · '+o.good+'/'+o.total+' matched'+(o.extras?' · '+o.extras+' extra':'')+'.':title+' · no attempt checked this session.'))
  }
  const a=observations.pitch,b=observations.rhythm
  if(a&&!a.ok)summary.append(el('p','Next: repeat the pitch model with one or two notes at a time.'))
  else if(b&&!b.ok)summary.append(el('p','Next: listen to the spacing between taps, then retry the same rhythm.'))
  else if(a&&b)summary.append(el('p','Next: put the notes and their timing together on your piano.'))
  summary.append(el('p','These observations cover your screen keys and taps during this practice session.','small'))
}
function switchMode(newMode){mode=newMode;if(mode==='rhythm'&&!supportedPhrase(phrase)){phrase=lesson.phrases.findIndex((_,i)=>supportedPhrase(i));if(phrase<0)phrase=0;start=0}reset()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(location.hash==='#'+b.dataset.mode)switchMode(b.dataset.mode);else location.hash=b.dataset.mode})
$('spoken').addEventListener('change',()=>{
  if(['demo','count','response','feedback'].includes(phase))reset()
})
window.addEventListener('hashchange',()=>switchMode(byHash()))
window.addEventListener('pagehide',()=>{stopAudio();phase='ready'})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['demo','count','response'].includes(phase))interrupted()})
window.addEventListener('pageshow',()=>{if(phase==='ready')paint()})
window.addEventListener('message',event=>{
  if(window.parent===window || event.source!==window.parent || event.data?.type!=='som:academic-navigation')return
  const next=event.data.mode
  if(next==='pause'){reset();return}
  if(['bass','pitch','rhythm','melody','pulse'].includes(next)){
    switchMode(next==='melody'?'pitch':next)
  }
})
switchMode(mode)
if(window.parent!==window)window.parent.postMessage({type:'som:academic-ready'},'*')
