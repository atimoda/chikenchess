const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const E = loadTs('lib/pigchicken/entity.ts')
const { VIGIA } = loadTs('lib/pigchicken/entity-vigia.ts')
const { createConductor } = loadTs('lib/pigchicken/music.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

// a little world around one Entity: the clock, one player under it and the notes it fires
function world(body = { x: 0, y: 0, scale: 1 }) {
  const music = createConductor(), ent = E.createEntity(VIGIA, 'a', 0, 0)
  const w = { music, ent, shots: [], sounds: [], events: [], knocks: 0, bodies: [body], nextId: 1 }
  w.io = () => ({
    music, bodies: w.bodies, knocks: w.knocks, events: w.events, shots: w.shots,
    fire: n => { w.shots.push({ ...n, id: w.nextId++, state: 'incoming', t: 0, firedAt: music.time }) },
    take: id => { const i = w.shots.findIndex(n => n.id === id); if (i >= 0) w.shots.splice(i, 1) },
    clear: src => { for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].source.startsWith(src)) w.shots.splice(i, 1) },
    fx: { burst() {}, text() {} }, sound: s => w.sounds.push(s),
  })
  w.run = (secs, dt = 1 / 60) => { for (let t = 0; t < secs - 1e-9; t += dt) { music.step(dt); ent.step(dt, w.io()); w.knocks = 0; w.events = [] } }
  w.wake = () => { w.knocks = E.WAKE_KNOCKS; w.run(1 / 60); w.run(E.EXPAND_TIME + 0.05) }
  // a note of its own, rebated, put right on a voice's part
  w.rebateInto = vi => {
    const spot = E.partSpot(VIGIA, VIGIA.parts.findIndex(p => p.key === VIGIA.voices[vi].part), ent.state)
    w.shots.push({ id: w.nextId++, x: spot.x, y: spot.y, vx: 0, vy: 0, midi: 62, color: '#fff', size: 11, glow: 1, arriveAt: 0, state: 'rebated', t: 0, source: `${ent.source}:${vi}` })
    w.run(1 / 60)
  }
  return w
}
const silenceEchoes = w => w.ent.state.echoes.forEach(e => { e.deadT = 1e9 })

test('A Vigia: 35 parts on its sheet, every voice is one of them and only the last one waits', () => {
  assert.equal(VIGIA.parts.length, 35)
  assert.equal(new Set(VIGIA.parts.map(p => p.key)).size, 35)
  for (const p of VIGIA.parts) {
    assert.ok(p.r[0] >= 0 && p.r[1] >= 0 && p.r[0] + p.r[2] <= 2048 && p.r[1] + p.r[3] <= 1409, `${p.key}: its box on the sheet`)
    assert.ok(p.cx > 0 && p.cx < VIGIA.w && p.cy > 0 && p.cy < VIGIA.h && p.area > 0, `${p.key}: inside the figure`)
    assert.ok(['face', 'leaf', 'orbit'].includes(p.kind))
  }
  for (const v of VIGIA.voices) assert.ok(VIGIA.parts.some(p => p.key === v.part) && v.need >= 1 && v.motif.length, v.part)
  assert.deepEqual(VIGIA.voices.filter(v => v.last).map(v => v.part), ['terceiro'])
  assert.equal(VIGIA.voices[VIGIA.voices.length - 1].last, true)
})

test('it sleeps as a pixel body until struck three times; the strikes are forgotten after a while', () => {
  const w = world()
  w.run(1)
  assert.equal(w.ent.state.phase, 'pixel'); assert.equal(w.shots.length, 0)
  w.knocks = 2; w.run(1 / 60)
  assert.equal(w.ent.state.phase, 'pixel'); assert.equal(w.ent.state.knocks, 2)
  w.run(E.KNOCK_MEMORY + 0.1)
  assert.equal(w.ent.state.knocks, 0)
  w.knocks = 1; w.run(1 / 60); w.knocks = 2; w.run(1 / 60)
  assert.equal(w.ent.state.phase, 'expanding')
  assert.ok(E.assembled(w.ent.state) < 0.1)
  w.run(E.EXPAND_TIME + 0.05)
  assert.equal(w.ent.state.phase, 'battle'); assert.equal(E.assembled(w.ent.state), 1)
})

test('in the battle its voices fire notes that reach her ring on the beats of the bar, the last voice silent', () => {
  const w = world({ x: -200, y: 0, scale: 1 })
  w.wake(); silenceEchoes(w)
  const spb = 60 / w.music.zone.bpm, t0 = w.music.time, b0 = w.music.beat
  w.run(spb * 8)
  assert.ok(w.shots.length >= 3 && w.shots.length <= 5, `two notes a bar at first: ${w.shots.length}`)
  for (const n of w.shots) {
    const beat = b0 + (n.arriveAt - t0) / spb
    assert.ok(Math.abs(beat - Math.round(beat)) < 0.02 && [0, 2].includes(Math.round(beat) % 4), `arrives on beat 1 or 3: ${beat}`)
    assert.ok(n.source.startsWith(w.ent.source + ':') && Number(n.source.split(':')[2]) < VIGIA.voices.length - 1, 'fired by an early voice')
    // it flies to her ring: where it will be at its hour
    const flight = n.arriveAt - n.firedAt, x = n.x + n.vx * flight, y = n.y + n.vy * flight
    assert.ok(Math.abs(flight - E.LEAD_BEATS * spb) < 0.03, 'fired two beats ahead')
    assert.ok(Math.abs(Math.hypot(x - -200, y - -E.BODY_MID) - E.ARRIVE_R) < 2, 'aimed at her ring')
  }
  assert.deepEqual(E.activeVoices(VIGIA, w.ent.state), [0, 1, 2, 3, 4, 5])
})

test('only its own rebated notes tune a voice; the last voice is shielded until the others are tuned; then it folds back, tuned', () => {
  const w = world()
  w.wake(); silenceEchoes(w)
  const s = w.ent.state
  // someone else's note does nothing
  const spot = E.partSpot(VIGIA, VIGIA.parts.findIndex(p => p.key === 'olhoE'), s)
  w.shots.push({ id: 999, x: spot.x, y: spot.y, vx: 0, vy: 0, midi: 60, color: '#fff', size: 11, glow: 1, arriveAt: 0, state: 'rebated', t: 0, source: 'stage:1' })
  w.run(1 / 60)
  assert.equal(s.harmony[0], 0); assert.ok(w.shots.some(n => n.id === 999))
  // the third eye is closed for now: the note is swallowed without tuning it
  w.rebateInto(6)
  assert.equal(s.harmony[6], 0); assert.ok(w.sounds.some(x => x.kind === 'shield'))
  w.rebateInto(0)
  assert.equal(s.harmony[0], 0.5); assert.equal(E.voiceTuned(s, 0), false)
  w.rebateInto(0)
  assert.equal(E.voiceTuned(s, 0), true); assert.ok(s.peia > 0, 'the face shudders open')
  assert.ok(!E.activeVoices(VIGIA, s).includes(0), 'a tuned voice stops singing')
  for (let vi = 1; vi < 6; vi++) for (let k = 0; k < VIGIA.voices[vi].need; k++) w.rebateInto(vi)
  assert.deepEqual(E.activeVoices(VIGIA, s), [6]); assert.equal(s.phase, 'battle')
  for (let k = 0; k < VIGIA.voices[6].need; k++) w.rebateInto(6)
  assert.equal(s.phase, 'tuned'); assert.ok(w.sounds.some(x => x.kind === 'done'))
  assert.equal(w.shots.filter(n => n.source.startsWith(w.ent.source)).length, 0, 'its notes in flight are gone')
  w.run(E.TUNED_TIME + 0.05); assert.equal(s.phase, 'collapsing')
  w.run(E.COLLAPSE_TIME + 0.05); assert.equal(s.phase, 'pixel'); assert.equal(s.done, true)
})

test('an echo swallows the rebated note it meets and comes back later; a missed note takes harmony back', () => {
  const w = world()
  w.wake()
  const s = w.ent.state, e = s.echoes[0], p = E.echoSpot(VIGIA, s, e)
  w.shots.push({ id: 500, x: p.x, y: p.y, vx: 0, vy: 0, midi: 60, color: '#fff', size: 11, glow: 1, arriveAt: 0, state: 'rebated', t: 0, source: `${w.ent.source}:0` })
  w.run(1 / 60)
  assert.ok(e.deadT > 0 && !w.shots.some(n => n.id === 500)); assert.ok(w.sounds.some(x => x.kind === 'pop'))
  w.run(E.ECHO_BACK_BEATS * s.spb + 0.1)
  assert.equal(e.deadT, 0)
  silenceEchoes(w)
  w.rebateInto(2)
  assert.ok(Math.abs(s.harmony[2] - 1 / 3) < 1e-9)
  w.events = [{ kind: 'miss', shot: { source: `${w.ent.source}:2` } }]; w.run(1 / 60)
  assert.ok(Math.abs(s.harmony[2] - (1 - E.MISS_COST) / 3) < 1e-9); assert.equal(s.misses, 1)
})

test('with nobody near for a while it folds back into pixel, untuned', () => {
  const w = world({ x: E.LEAVE_DIST + 500, y: 0, scale: 1 })
  w.wake(); silenceEchoes(w)
  w.ent.state.harmony[0] = 0.5
  w.run(E.LEAVE_TIME + 0.2)
  assert.equal(w.ent.state.phase, 'collapsing'); assert.equal(w.ent.state.harmony[0], 0); assert.equal(w.ent.state.done, false)
  w.run(E.COLLAPSE_TIME + 0.05); assert.equal(w.ent.state.phase, 'pixel')
})

test('the parts float a little in place, hang as pendulums and fly in from afar while the face assembles', () => {
  const w = world()
  w.knocks = E.WAKE_KNOCKS; w.run(1 / 60)
  const far = VIGIA.parts.map((_, i) => E.partPose(VIGIA, i, w.ent.state))
  assert.ok(far.every(p => Math.hypot(p.dx, p.dy) > 200 && p.alpha < 0.2), 'far away and faint at the start of the Expansão')
  w.run(E.EXPAND_TIME + 1)
  VIGIA.parts.forEach((p, i) => {
    const pose = E.partPose(VIGIA, i, w.ent.state)
    assert.ok(Math.hypot(pose.dx, pose.dy) < (p.kind === 'orbit' ? 60 : 16) && pose.alpha === 1, `${p.key} stays near its place`)
    if (p.kind === 'leaf') assert.deepEqual(pose.pivot, { x: p.px, y: p.py })
  })
})

test('the Fogueira da Miração is a fixed-size element and combat lets a note be taken out of the world', () => {
  assert.ok(L.ELEMENT_KINDS.includes('miracao'))
  const el = L.normalizeElement({ id: 'm', kind: 'miracao', x: 0, y: 0, w: 999, h: 999 })
  assert.deepEqual([el.w, el.h], [L.ELEMENT_DEFS.miracao.w, L.ELEMENT_DEFS.miracao.h])
  assert.equal(E.isEntityLabel(E.entitySource('m')), true); assert.equal(E.isEntityLabel('gong:m'), false)
  const combat = createCombat()
  const a = combat.fireNoteShot({ x: 0, y: 0, vx: 0, vy: 0, midi: 60, color: '#fff', size: 11, glow: 1, arriveAt: 9, source: 'entity:m:0' })
  combat.fireNoteShot({ x: 0, y: 0, vx: 0, vy: 0, midi: 62, color: '#fff', size: 11, glow: 1, arriveAt: 9, source: 'entity:m:1' })
  combat.takeNoteShot(a.id)
  assert.deepEqual(combat.noteShots.map(n => n.midi), [62])
})
