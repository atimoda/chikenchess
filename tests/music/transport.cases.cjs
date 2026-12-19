const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs, strudel } = require('../helpers/music.cjs')
const { voiceSpecs } = loadTs('lib/music/runtime.ts')
const creative = loadTs('lib/music/creative.ts')

test('team mixer routes each side independently and quartz lock overrides prepared fine pitch', () => {
  const { TeamMixer, createTeamMixes, resolveDeckClock } = loadTs('lib/music/team-mixer.ts')
  const node = () => ({ connections: [], type: '', frequency: { value: 0, setTargetAtTime(value) { this.value = value } }, Q: {}, gain: { value: 0, setTargetAtTime(value) { this.value = value } }, connect(to) { this.connections.push(to) }, disconnect() { this.connections = [] } })
  const destination = node(), analyser = node()
  const mixer = new TeamMixer({ currentTime: 5, destination, createBiquadFilter: node, createGain: node }, analyser)
  const whiteOrbit = node(), blackOrbit = node()
  whiteOrbit.connect(destination)
  mixer.connect(whiteOrbit, 'w'); mixer.connect(blackOrbit, 'b')
  assert.deepEqual(whiteOrbit.connections, [mixer.sides.w.bass])
  assert.deepEqual(blackOrbit.connections, [mixer.sides.b.bass])
  const values = createTeamMixes(); values.w.bass = -9; values.w.gain = .4; values.w.filter = -.5; values.b.filter = .505
  mixer.update(values)
  assert.equal(mixer.sides.w.bass.gain.value, -9)
  assert.equal(mixer.sides.b.bass.gain.value, 0)
  assert.equal(mixer.sides.w.output.gain.value, .4)
  assert.equal(mixer.sides.w.filter.type, 'lowpass')
  assert.equal(mixer.sides.w.filter.frequency.value, 632)
  assert.equal(mixer.sides.b.filter.type, 'highpass')
  assert.equal(mixer.sides.b.filter.frequency.value, 632)
  values.w.filter = 0
  mixer.update(values)
  assert.equal(mixer.sides.w.filter.type, 'allpass')
  assert.deepEqual(mixer.sides.w.output.connections, [destination, analyser])
  assert.deepEqual(resolveDeckClock(120, 118, 5, false), { bpm: 126, tuning: 1.05 })
  assert.deepEqual(resolveDeckClock(120, 118, 5, true), { bpm: 118, tuning: 1 })
  assert.deepEqual(resolveDeckClock(120, 118, -8, true), { bpm: 118, tuning: 1 })
  mixer.update(values, 0)
  assert.equal(mixer.sides.w.output.gain.value, 0)
  assert.equal(mixer.sides.b.output.gain.value, 0)
  mixer.update(values, 0.5)
  assert.equal(mixer.sides.w.output.gain.value, .2)
  assert.equal(mixer.sides.b.output.gain.value, .5)
  mixer.dispose()
  assert.equal(mixer.sides.w.output.connections.length, 0)
})

test('fine pitch changes synth tuning and sample speed consistently across both teams', () => {
  const kit = creative.createDusseldorfSession()
  const snapshot = creative.creativeSnapshot(kit, true)
  snapshot.pieces = snapshot.pieces.map(p => ({ ...p, active: true }))
  const normal = voiceSpecs(snapshot, null), shifted = voiceSpecs({ ...snapshot, tuning: 1.05 }, null)
  for (let i = 0; i < normal.length; i++) {
    if (normal[i].unpitched) assert.ok(Math.abs(shifted[i].controls.speed / normal[i].controls.speed - 1.05) < 1e-8)
    else {
      assert.equal(shifted[i].pianoRolls.length, normal[i].pianoRolls.length)
      for (let bank = 0; bank < normal[i].pianoRolls.length; bank++) {
        const before = normal[i].pianoRolls[bank], after = shifted[i].pianoRolls[bank]
        assert.equal(after.bars, before.bars)
        assert.equal(after.notes.length, before.notes.length)
        for (let note = 0; note < before.notes.length; note++) {
          assert.ok(Math.abs(after.notes[note].degree - before.notes[note].degree - 12 * Math.log2(1.05)) < 1e-8)
          assert.deepEqual({ ...after.notes[note], degree: before.notes[note].degree }, before.notes[note])
        }
      }
    }
  }
})

test('timed reaction snapshots hold both entry and return without freezing unrelated base edits', () => {
  const { reactionsSchema, reactionEntries, applyReactions }=loadTs('lib/music/reactions.ts')
  const config=reactionsSchema.parse({rules:[{id:'q',trigger:'queenCapture',enabled:true,quantize:true,target:'both',duration:1,actions:[{type:'bpm',value:10}]}]})
  const idle={ply:0,states:[],events:[]}, hit={ply:1,states:[],events:[{trigger:'queenCapture',color:'w',ply:1}]}
  const base=creative.creativeSnapshot(creative.createDusseldorfSession(),true)
  const before=reactionEntries(config,idle), active=reactionEntries(config,hit)
  assert.equal(applyReactions(base,config,hit,before).snapshot.bpm,base.bpm)
  assert.equal(applyReactions(base,config,hit,active).snapshot.bpm,base.bpm*1.1)
  assert.equal(applyReactions({...base,bpm:100},config,{...hit,ply:2},active).snapshot.bpm,110.00000000000001)
  const expired=reactionEntries(config,{...hit,ply:2})
  assert.equal(applyReactions(base,config,{...hit,ply:2},expired).snapshot.bpm,base.bpm)
  assert.equal(creative.parseCreativeSession(JSON.stringify({...creative.createCreativeSession(),reactions:config})).reactions.rules[0].quantize,true)
  const old=JSON.parse(JSON.stringify(config));delete old.rules[0].quantize
  assert.equal(reactionsSchema.parse(old).rules[0].quantize,false)
})

test('audio tempo map integrates ramps exactly and preserves phase when interrupted', () => {
 const {TempoMap}=loadTs('lib/music/transport.ts'),t=new TempoMap(120,10)
 assert.equal(t.timeAt(1),12)
 t.change(1,180,4)
 assert.equal(t.bpmAt(3),150)
 for(const c of [0,1,1.5,3,5,7])assert.ok(Math.abs(t.cycleAt(t.timeAt(c))-c)<1e-8)
 const before=t.timeAt(2.5);t.change(2.5,90,2)
 assert.equal(t.timeAt(2.5),before)
 assert.equal(t.bpmAt(4.5),90)
 assert.ok(Math.abs(t.cycleAt(t.timeAt(7))-7)<1e-8)
})

test('after a stalled render the next beat still plays in the same bar', async () => {
  const { MusicTransport } = loadTs('lib/music/transport.ts'), api = await strudel()
  let now = 0
  const notes = []
  const transport = new MusicTransport({ getTime: () => now, latency: .1, onBoundary() {}, onError(error) { throw error }, onTrigger: hap => notes.push(Number(hap.whole.begin)) })
  try {
    await transport.setPattern(api.note('60*4'))
    await transport.start()
    now = .97
    transport.tick()
    assert.deepEqual(notes, [0, .5])
  } finally { transport.stop() }
})

test('seeking preserves Pause, repeats downbeats and carries the remaining BPM ramp', async () => {
 const {MusicTransport}=loadTs('lib/music/transport.ts'),api=await strudel();let now=0
 const attacks=[]
 const transport=new MusicTransport({getTime:()=>now,latency:.1,onBoundary:()=>{},onError:error=>{throw error},onTrigger:(hap,_deadline,_duration,cps)=>attacks.push([Number(hap.whole.begin),cps])})
 try {
  await transport.setPattern(api.note('60*4'))
  transport.seek(2.25)
  assert.equal(transport.started,false);assert.equal(transport.cycle,2.25);assert.deepEqual(attacks,[])
  await transport.start()
  assert.equal(attacks[0][0],2.25)
  now=.6;transport.setCps(180/240,4)
  now=1;transport.tick()
  const before=transport.tempo.transition(transport.cycle),bpm=transport.tempo.bpmAt(transport.cycle),remaining=before.end-transport.cycle
  assert.ok(remaining>0)
  transport.seek(.75)
  assert.ok(Math.abs(transport.tempo.bpmAt(.75)-bpm)<1e-8)
  assert.ok(Math.abs(transport.tempo.transition(.75).end-(.75+remaining))<1e-8)
  const first=attacks.length
  transport.seek(.75)
  assert.equal(attacks.length,first+1)
  assert.equal(attacks.at(-1)[0],.75)
  transport.stop();assert.equal(transport.cycle,0)
 }finally{transport.stop()}
})

test('section seeks rebase queued harmonic changes onto the next bar without firing them early', () => {
 const {ReactionQueue}=loadTs('lib/music/reaction-queue.ts'),{reactionsSchema}=loadTs('lib/music/reactions.ts')
 const queue=new ReactionQueue(),config=reactionsSchema.parse({rules:[{id:'plan',trigger:'check',enabled:true,quantize:true,target:'both',duration:1,actions:[{type:'harmony',harmony:'cadence'}]}]})
 queue.update(config,{ply:0,states:[],events:[]},false,0,'kit')
 queue.update(config,{ply:1,states:[{trigger:'check',color:'w',ply:1}],events:[]},true,20.4,'kit')
 queue.rebase(3.25)
 assert.equal(queue.pending.get('plan').cycle,4)
 assert.equal(queue.advance(3.25).changed,false)
 assert.equal(queue.advance(4).changed,true)
})

test('queued sections pre-schedule exact downbeats while the audible clock remains in the old section', async () => {
 const {MusicTransport}=loadTs('lib/music/transport.ts'),api=await strudel()
 for(const pulses of [2,3,4,5,7])for(const target of [0,2.25]){
  let now=0,commits=0;const attacks=[]
  const transport=new MusicTransport({getTime:()=>now,latency:.1,onBoundary:()=>{},onError:error=>{throw error},onTrigger:(hap,_d,_duration,_cps,time)=>attacks.push({cycle:Number(hap.whole.begin),time})})
  try{
   transport.setMeter(pulses);transport.setCps(120/(60*pulses));transport.seek(.5)
   await transport.setPattern(api.note('60*8'));await transport.start()
   const deadline=transport.tempo.timeAt(.875)
   assert.equal(transport.queueSeek(.875,target,()=>commits++),true)
   assert.equal(transport.cycle,.5);assert.equal(commits,0)
   now=deadline-.05;transport.tick()
   assert.equal(commits,1)
   assert.ok(transport.cycle<.875&&transport.cycle>.5,'monitor must not jump with lookahead')
   assert.equal(transport.pendingSeekTarget,target)
   const landing=attacks.find(a=>a.cycle===target&&Math.abs(a.time-deadline)<1e-9)
   assert.ok(landing,'destination attack lands exactly at the old section boundary')
   now=deadline;assert.ok(Math.abs(transport.cycle-target)<1e-9)
   assert.equal(transport.pendingSeekTarget,undefined)
   now=deadline+.05;transport.tick();assert.ok(transport.cycle>target)
  }finally{transport.stop()}
 }
})

test('queued section replacement and cancellation never schedule an obsolete destination', async () => {
 const {MusicTransport}=loadTs('lib/music/transport.ts'),api=await strudel();let now=0
 const attacks=[],commits=[]
 const transport=new MusicTransport({getTime:()=>now,latency:.1,onBoundary:()=>{},onError:error=>{throw error},onTrigger:(hap,_d,_duration,_cps,time)=>attacks.push([Number(hap.whole.begin),time])})
 try{
  await transport.setPattern(api.note('60*4'));await transport.start()
  const deadline=transport.tempo.timeAt(.75)
  transport.queueSeek(.75,2,()=>commits.push(2))
  transport.queueSeek(.75,1.25,()=>commits.push(1.25))
  now=deadline-.05;transport.tick()
  assert.deepEqual(commits,[1.25]);assert.ok(attacks.some(([c,t])=>c===1.25&&Math.abs(t-deadline)<1e-9))
  assert.ok(!attacks.some(([c])=>c===2))
  now=deadline+.3;transport.tick()
  transport.queueSeek(2,3,()=>commits.push(3));transport.cancelQueuedSeek()
  now=transport.tempo.timeAt(2)-.05;transport.tick()
  assert.deepEqual(commits,[1.25]);assert.equal(transport.pendingSeekTarget,undefined)
  transport.queueSeek(3,4,()=>{});transport.stop()
  assert.equal(transport.pendingSeekTarget,undefined)
 }finally{transport.stop()}
})

test('queued section transitions keep the instantaneous BPM and remaining ramp at their deadline', async () => {
 const {MusicTransport}=loadTs('lib/music/transport.ts'),api=await strudel();let now=0
 const transport=new MusicTransport({getTime:()=>now,latency:.1,onBoundary:()=>{},onError:error=>{throw error},onTrigger:()=>{}})
 try{
  await transport.setPattern(api.note('60*4'));await transport.start();transport.setCps(180/240,4)
  const old=transport.tempo,deadline=old.timeAt(1),bpm=old.bpmAt(1),remaining=old.transition(1).end-1
  transport.queueSeek(1,.25,()=>{})
  now=deadline-.04;transport.tick();assert.equal(transport.tempo,old)
  now=deadline;assert.ok(Math.abs(transport.tempo.bpmAt(.25)-bpm)<1e-9)
  assert.ok(Math.abs(transport.tempo.transition(.25).end-(.25+remaining))<1e-9)
 }finally{transport.stop()}
})

test('simple and compound meters give each bar its real pulse duration', () => {
 const {TempoMap}=loadTs('lib/music/transport.ts')
 for(const [pulses,bpm,expected] of [[3,120,1.5],[2,90,4/3],[4,80,3]]){
  const map=new TempoMap(bpm,0,pulses)
  assert.ok(Math.abs(map.timeAt(1)-expected)<1e-9)
  map.change(1,bpm*1.5,2)
  for(const bar of [0,1,1.5,2,3,4])assert.ok(Math.abs(map.cycleAt(map.timeAt(bar))-bar)<1e-8)
 }
})

test('waltz and ballad stages place accents in 3/4, 6/8 and 12/8 rather than a four-beat grid', async () => {
 const {defaultCityKit}=loadTs('lib/music/city-kits.ts')
 const {renderMusicCode}=loadTs('lib/music/code-export.ts')
 const checks=[
  ['new-york-1962','3/4',3,'Double bass',[0,1/3,2/3],2],
  // Hand-played kits: the verse bank, with the human timing of the stroke.
  ['santiago-del-estero-1960','6/8',2,'Bombo legüero',[1/3,2/3],1],
  ['harare-1981','12/8',4,'Kick',[0,3/12,6/12,9/12],1],
 ]
 for(const [id,meter,pulses,name,onsets,bank=0] of checks){
  const kit=defaultCityKit(id),snapshot=creative.creativeSnapshot(kit,true)
  assert.equal(kit.meter,meter)
  const instrument=Object.values(kit.instruments).find(item=>item.name===name)
  assert.ok(instrument,`${id} instrument`)
  const roll=instrument.pianoRolls[bank],tolerance=['santiago-del-estero-1960','harare-1981'].includes(id)?.02:1e-8
  for(const onset of onsets)assert.ok(roll.notes.some(note=>Math.abs(note.start-onset)<tolerance),`${id} onset ${onset}`)
  assert.match(renderMusicCode(snapshot,null),new RegExp(`setcps\\(${kit.bpm} / 60 / ${pulses}\\)`))
 }
})

test('audio scheduler switches before the downbeat query and schedules through a BPM ramp', async () => {
 const {MusicTransport}=loadTs('lib/music/transport.ts');let now=0,switched=false
 const scheduled=[],boundaries=[]
 const api=await strudel()
 const transport=new MusicTransport({getTime:()=>now,latency:.18,onError:e=>{throw e},onBoundary:c=>{boundaries.push(c);if(c===1){switched=true;transport.setCps(180/240,2);transport.setPattern(api.note('72*4'))}},onTrigger:(h,d,duration,cps,time)=>scheduled.push({note:h.value.note,cycle:Number(h.whole.begin),time,duration,cps})})
 await transport.setPattern(api.note('60*4'));await transport.start()
 for(now=.025;now<7;now+=.025)transport.tick()
 transport.stop()
 assert.ok(switched)
 const downbeat=scheduled.find(n=>n.cycle===1)
 assert.equal(Number(downbeat.note),72)
 assert.ok(Math.abs(downbeat.time-2.03)<1e-8)
 assert.ok(scheduled.every(n=>n.duration>0))
 assert.equal(new Set(scheduled.map(n=>n.cycle)).size,scheduled.length)
 assert.ok(scheduled.find(n=>n.cycle===2).cps>scheduled.find(n=>n.cycle===1).cps)
})

test('queued rules coalesce, cancel stale events, and apply independently at audio boundaries', () => {
 const {ReactionQueue}=loadTs('lib/music/reaction-queue.ts'),{reactionsSchema}=loadTs('lib/music/reactions.ts')
 const q=new ReactionQueue(),idle={ply:0,states:[],events:[]},active={ply:0,states:[{trigger:'check',color:'w',ply:0}],events:[]}
 const config=reactionsSchema.parse({rules:[{id:'check',trigger:'check',enabled:true,quantize:true,target:'both',duration:1,actions:[{type:'bpm',value:10,rampBars:4}]}]})
 q.update(config,idle,false,0,'a');q.update(config,active,true,.2,'a')
 assert.equal(q.pending.get('check').cycle,1)
 q.update(config,idle,true,.8,'a');assert.equal(q.pending.size,0)
 q.update(config,active,true,.9,'a');assert.equal(q.advance(.99).changed,false)
 assert.deepEqual(q.advance(1),{changed:true,bars:4});assert.equal(q.entries.get('check').hit.color,'w')
 q.update(config,idle,true,1.4,'a');assert.equal(q.entries.get('check').hit.color,'w')
 q.advance(2);assert.equal(q.entries.get('check').hit,undefined)
 q.update(config,active,true,2.5,'a');q.update(config,idle,false,2.6,'a');assert.equal(q.pending.size,0)
})

test('the transport asks each voice once per bar and schedules the same attacks as slice-by-slice queries', async () => {
  const api = await strudel()
  const { MusicTransport } = loadTs('lib/music/transport.ts')
  const kit = creative.createDusseldorfSession()
  const snapshot = creative.creativeSnapshot(kit, true)
  snapshot.pieces = snapshot.pieces.map(piece => ({ ...piece, active: true }))
  const { compileVoice } = loadTs('lib/music/pattern-compiler.ts')
  const patterns = voiceSpecs(snapshot, null).map(voice => compileVoice(api, voice))
  assert.ok(patterns.length > 8)
  const queries = []
  const counted = patterns.map((pattern, index) => ({ queryArc: (begin, end, controls) => { queries.push([index, begin, end]); return pattern.queryArc(begin, end, controls) } }))
  let now = 0
  const attacks = []
  const transport = new MusicTransport({ getTime: () => now, latency: .1, interval: 50, onBoundary() {}, onError(error) { throw error }, onTrigger: hap => attacks.push(JSON.stringify([Number(hap.whole.begin).toFixed(9), hap.value])) })
  transport.setCps(.5)
  transport.setPatterns(counted)
  await transport.start()
  // Irregular ticks, as a busy main thread gives them: 4 bars at 2 s per bar.
  for (let step = 0; now < 8; step++) { now += .031 + (step * 7 % 5) * .011; transport.tick() }
  const reached = transport.lastEnd
  transport.stop()
  assert.ok(queries.every(([, begin, end]) => Number.isInteger(begin) && end === begin + 1), 'only whole bars are queried')
  const perVoiceBar = new Map()
  for (const [index, begin] of queries) perVoiceBar.set(`${index}:${begin}`, (perVoiceBar.get(`${index}:${begin}`) ?? 0) + 1)
  assert.ok([...perVoiceBar.values()].every(count => count === 1), 'each voice is asked once per bar')
  const expected = patterns.flatMap(pattern => pattern.queryArc(0, reached).filter(hap => hap.hasOnset() && Number(hap.whole.begin) < reached).map(hap => JSON.stringify([Number(hap.whole.begin).toFixed(9), hap.value])))
  assert.deepEqual([...attacks].sort(), expected.sort(), 'no attack is lost or doubled')
})

test('the next bar is queried a few voices per tick and a changed voice is the only one asked again', async () => {
  const { MusicTransport } = loadTs('lib/music/transport.ts')
  const queries = []
  const hap = (begin, note) => ({ whole: { begin, end: begin + .25 }, value: { note }, hasOnset: () => true })
  const voice = name => ({ queryArc: (begin, end) => { queries.push(`${name}:${begin}`); return [hap(begin, name), hap(begin + .5, name)] } })
  const voices = Array.from({ length: 12 }, (_, index) => voice(`v${index}`))
  let now = 0
  const attacks = []
  const transport = new MusicTransport({ getTime: () => now, latency: .1, interval: 50, onBoundary() {}, onError(error) { throw error }, onTrigger: hit => attacks.push(`${hit.value.note}@${hit.whole.begin}`) })
  transport.setCps(.5)
  transport.setPatterns(voices)
  await transport.start()
  assert.equal(queries.filter(query => query.endsWith(':0')).length, 12, 'the opening bar needs every voice at once')
  assert.equal(queries.filter(query => query.endsWith(':1')).length, 2, 'the next bar starts with 12 / 6 voices')
  now = .05; transport.tick()
  assert.equal(queries.filter(query => query.endsWith(':1')).length, 4)
  for (let tick = 0; tick < 6; tick++) { now += .05; transport.tick() }
  assert.equal(queries.filter(query => query.endsWith(':1')).length, 12, 'bar 1 is ready long before its bar line')
  // One voice changes its notes: only the new pattern is queried, and the shared panel read reuses the bar.
  const before = queries.length
  const changed = voice('changed')
  transport.setPatterns([changed, ...voices.slice(1)])
  now += .05; transport.tick()
  assert.deepEqual(queries.slice(before), ['changed:0', 'changed:1'])
  assert.equal(transport.barHaps(voices[3], 0).length, 2)
  assert.equal(queries.length, before + 2, 'reading a scheduled bar for the panels does not query again')
  while (now < 2.2) { now += .05; transport.tick() }
  transport.stop()
  assert.ok(attacks.includes('changed@1') && attacks.includes('changed@0.5') && !attacks.includes('changed@0'), 'the new voice enters from the next slice')
  assert.ok(attacks.includes('v0@0') && !attacks.includes('v0@1'), 'the replaced voice stops there')
  assert.equal(attacks.filter(attack => attack === 'v5@1').length, 1)
})
