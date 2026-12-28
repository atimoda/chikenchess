// The Baixo elétrico: its two necks (four strings, an octave under the Violão), its recordings and the Campo de força its
// notes carry, which pushes the notes it passes near the way it flies. docs/mechanics/patio/electric-bass.md
const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const { loadTs } = require('./helpers/music.cjs')
const F = loadTs('lib/pigchicken/bass-field.ts')
const G = loadTs('lib/pigchicken/guitar.ts')
const B = loadTs('lib/pigchicken/bass-samples.ts')
const { nylonPick } = loadTs('lib/pigchicken/guitar-samples.ts')
const R = loadTs('lib/pigchicken/guitar-ring.ts')
const { INSTRUMENT_SCALES } = loadTs('lib/pigchicken/instrument-scales.ts')
const { createConductor } = loadTs('lib/pigchicken/music.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, INSTRUMENT_IDS } = loadTs('lib/pigchicken/items.ts')
const bass = DEFAULT_ITEMS.ebass

test('the necks: E1 A1 D2 G2, a semitone a fret, on the horizontal one the lowest string outside', () => {
  assert.deepEqual(bass.scales, ['bass', 'bassRing'])
  const ring = INSTRUMENT_SCALES.bassRing, music = createConductor()
  assert.equal(ring.strings, 4)
  for (let s = 0; s < 4; s++) for (let f = 0; f < 12; f++) {
    const [a, b] = R.ringFretEdges(f, 12), [r0, r1] = R.ringStringEdges(s, 4)
    assert.equal(ring.noteFor(music, { angle: (a + b) / 2, reach: (r0 + r1) / 2, set: 'scale', octave: bass.octave, span: 2 }), [28, 33, 38, 43][s] + f)
  }
  assert.equal(INSTRUMENT_SCALES.bass.strings, 4)
})

test('five and six strings: a low B and a high C; only the tunings that differ on four strings', () => {
  const standard = G.GUITAR_TUNINGS[0]
  const steps = n => G.bassStrings(standard, n).slice(1).map((m, i) => m - G.bassStrings(standard, n)[i])
  assert.deepEqual(steps(4), [5, 5, 5])
  assert.deepEqual(steps(6), [5, 5, 5, 5, 5])
  assert.equal(G.bassStrings(standard, 5)[0], G.bassStrings(standard, 4)[0] - 5)
  const kept = G.BASS_TUNINGS.map(i => String(G.bassStrings(G.GUITAR_TUNINGS[i])))
  assert.equal(new Set(kept).size, kept.length)
  assert.ok(kept.length > 1 && G.BASS_TUNINGS[0] === 0)
})

test('every note of the neck has a recording at most a third or so away, and its files are there', () => {
  for (let m = 28; m <= 66; m++) assert.ok(Math.abs(nylonPick(m, B.BASS_NOTES).note.midi - m) <= 5, `${m}`)
  for (const n of B.BASS_NOTES) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(`public/samples/${B.bassFile(n)}.${ext}`), `${n.midi}.${ext}`)
})

test('the field: only the bass has one, bigger on a low note, and it is measured by how near the two will pass', () => {
  for (const id of INSTRUMENT_IDS) assert.equal(!!F.forceFieldOf(DEFAULT_ITEMS[id], 40), id === 'ebass', id)
  assert.ok(F.forceFieldOf(bass, 28).r > F.forceFieldOf(bass, 43).r && F.forceFieldOf(bass, 43).r === bass.fieldSize)
  const shot = { x: 0, y: 0, vx: 700, vy: 0, size: 14 }, at = (x, y, vx = 0) => F.fieldMeets(shot, { x, y, vx, vy: 0, size: 10 }, { r: 40 })
  assert.equal(at(100, 30), null, 'out of it still')
  assert.ok(at(30, 30).force > at(30, 50).force, 'nearer, harder')
  assert.ok(Math.abs(at(30, 40).force - at(0, 40).force) < 1e-9, 'whatever the frame it is met in')
  assert.ok(at(50, 5).direct && !at(30, 30).direct)
})

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const step = (c, fire, dt = 0.01) => c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0,
  { fire, firePressed: fire, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
/** One note of an item shot to the right past a note shot; the note shot and what happened to it. */
function pass(item, dy, vx, more = {}) {
  const c = createCombat()
  c.setMusicOut({ note() {}, hold: () => null, drum() {} })
  c.give(item); step(c, false); step(c, true)
  for (let i = 0; i < 60 && !c.bullets.length; i++) step(c, false)
  const b = c.bullets[0]
  assert.ok(b, 'it shot')
  b.vx = 700; b.vy = 0
  c.noteEvents.splice(0)
  const n = c.fireNoteShot({ x: b.x + 150, y: b.y + dy, vx, vy: 0, midi: 60, color: '#fff', size: 10, glow: 1, arriveAt: 99, source: 'test' })
  Object.assign(n, more)
  for (let i = 0; i < 30; i++) step(c, false)
  return { n, events: c.noteEvents.map(e => e.kind), b, c }
}

test('a note coming at her is turned back by a near miss, and only grazed at the edge', () => {
  const near = pass('ebass', 30, -300)
  assert.ok(near.n.vx > 0, 'it goes the way of the shot')
  assert.equal(near.n.state, 'rebated')
  assert.equal(near.events.filter(k => k === 'parry').length, 1, 'cancelled once')
  const edge = pass('ebass', 62, -300)
  assert.ok(edge.n.vx > -300 && edge.n.vx < 0 && edge.n.state === 'incoming')
  assert.equal(pass('ebass', 200, -300).n.vx, -300, 'out of the field')
  assert.equal(pass('guitar', 30, -300).n.vx, -300, 'no field')
})

test('a ball is pushed less, a note of the Refrão not at all', () => {
  const ball = pass('ebass', 30, 0, { state: 'fused', attack: true }), solo = pass('ebass', 30, -300, { solo: true, state: 'rebated' })
  const free = pass('ebass', 30, 0, { state: 'rebated', attack: true })
  assert.ok(ball.n.vx > 0 && ball.n.vx < free.n.vx)
  assert.equal(solo.n.vx, -300)
})

test("another instrument's note is carried: faster (up to 1.6 times) and farther", () => {
  const o = { vx: 400, vy: 0, range: 600 }
  F.carry(o, { x: 900, y: 0 }, 1)
  assert.deepEqual([o.vx, o.range], [640, 900])
  const c = createCombat()
  c.setMusicOut({ note() {}, hold: () => null, drum() {} })
  c.give('guitar'); step(c, false); step(c, true)
  for (let i = 0; i < 60 && !c.bullets.length; i++) step(c, false)
  const g = c.bullets[0]
  assert.ok(g)
  delete g.hold
  const speed = Math.hypot(g.vx, g.vy), range = g.range
  c.bullets.push({ ...g, id: 9999, item: 'ebass', field: undefined, y: g.y + 20, x: g.x - 10, vx: speed, vy: 0, size: 14, note: { ...g.note, midi: 33 } })
  step(c, false); step(c, false)
  assert.ok(Math.hypot(g.vx, g.vy) > speed * 1.2 && g.range > range)
})

test('an enemy near the way of the note is pushed along it, once, and quick notes do not add up', () => {
  const shot = { x: 0, y: 0, vx: 700, vy: 0, size: 14 }, box = (x, y) => ({ l: x - 20, r: x + 20, t: y - 30, b: y + 30 })
  assert.equal(F.fieldMeetsBox(shot, box(50, 0), { r: 40 }), 1, 'through it')
  assert.ok(F.fieldMeetsBox(shot, box(30, 60), { r: 40 }) < 1)
  assert.equal(F.fieldMeetsBox(shot, box(50, 100), { r: 40 }), null, 'out of it')
  assert.equal(F.fieldMeetsBox(shot, box(-40, 0), { r: 40 }), null, 'behind it')
  assert.deepEqual(F.shove(300, 0, { x: 300, y: 0 }), { x: 0, y: 0 })
  assert.deepEqual(F.shove(-100, 0, { x: 300, y: 0 }), { x: 400, y: 0 })
  const passing = (item, more = {}, own = {}) => {
    const c = createCombat()
    c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...own } })
    c.setMusicOut({ note() {}, hold: () => null, drum() {} })
    c.give(item); step(c, false); step(c, true)
    for (let i = 0; i < 60 && !c.bullets.length; i++) step(c, false)
    const b = c.bullets[0]
    b.vx = 700; b.vy = 0
    const t = { id: 900, kind: 'alien', home: 0, x: b.x + 150, y: b.y - 25, w: 40, h: 60, hp: 500, maxHp: 500, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', state: 'idle' }, ...more }
    c.targets.push(t)
    for (let i = 0; i < 30; i++) step(c, false)
    return t
  }
  const near = passing('ebass')
  assert.ok(near.blast?.x > 5, 'the way of the shot')
  assert.equal(near.hp, 500, 'no damage: the note only passed near')
  assert.ok(!passing('guitar').blast, 'no field')
  assert.ok(passing('guitar', {}, { fieldSize: 40 }).blast?.x > 5, 'any instrument may have one')
  assert.ok(!passing('ebass', {}, { fieldOn: 1 }).blast, 'O campo empurra: Só notas')
  assert.ok(passing('ebass', {}, { fieldOn: 2 }).blast)
  assert.ok(!passing('ebass', { room: 'house' }).blast, 'behind a wall')
  assert.ok(!passing('ebass', { kind: 'button' }).blast)
})

test('Slap e pop: crouched, the thumb on the low strings and the high ones pulled an octave up', () => {
  for (const st of ['crouch', 'crouchWalk', 'crouchRun']) assert.equal(bass.stances[st].set.find(e => e.key === 'slapPop')?.value, 1, st)
  const shootAt = (state, angle, own = {}) => {
    const c = createCombat(), heard = []
    c.setMusicOut({ note(voice, midi) { heard.push([voice, midi]) }, hold: () => null, drum() {} })
    c.setItems({ ...DEFAULT_ITEMS, ebass: { ...bass, ...own } }); c.give('ebass')
    const go = fire => c.step(0.01, { ...body, state }, { x: 0, y: 0 }, { x: 0, y: 0 }, angle,
      { fire, firePressed: fire, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    for (let i = 0; i < 5; i++) go(false)
    heard.length = 0; go(true)
    for (let i = 0; i < 60 && !c.bullets.length; i++) go(false)
    return { b: c.bullets[0], heard, field: F.forceFieldOf(bass, c.bullets[0].note.midi, c.bullets[0].note.voice) }
  }
  // (the vertical neck: the lowest string at the bottom, the highest at the top)
  const low = shootAt('crouch', 1.2), high = shootAt('crouch', -1.2), plain = shootAt('crouch', -1.2, { stances: DEFAULT_ITEMS.pistol.stances })
  assert.equal(low.heard[0][0], 'ebassSlap'); assert.equal(high.heard[0][0], 'ebassPop')
  assert.equal(plain.heard[0][0], 'ebass')
  assert.equal(high.heard[0][1], plain.heard[0][1] + 12, 'an octave up')
  assert.equal(shootAt('idle', 1.2).heard[0][0], 'ebass', 'standing: the fingers')
  assert.ok(low.b.range < bass.range && high.b.range < bass.range)
  const normal = F.forceFieldOf(bass, low.b.note.midi, 'ebass')
  assert.ok(low.field.r > normal.r && low.field.push > normal.push && !low.field.up)
  const up = F.fieldPush({ vx: 700, vy: 0 }, high.field, 1)
  assert.ok(up.y < 0 && Math.abs(up.y) > up.x && up.x > 0, 'a pop throws up, a little forward')
})

// the bass in a stance: what it plays and shoots
function playing(state) {
  const c = createCombat(), heard = []
  c.setMusicOut({ note(voice, midi, at, dur) { heard.push({ voice, midi, dur, beat: c.music.beat + at / c.music.secondsPerBeat() }) }, hold: () => null, drum() {} })
  c.setItems(DEFAULT_ITEMS); c.give('ebass')
  const go = (fire, pressed = false) => c.step(0.01, { ...body, state }, { x: 0, y: 0 }, { x: 98, y: 0 }, 0,
    { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  for (let i = 0; i < 5; i++) go(false)
  heard.length = 0
  return { c, heard, go }
}

test('Abafado com a palma: brooding, a dull note whose field stays round who plays and pushes away', () => {
  assert.equal(bass.stances.brood.set.find(e => e.key === 'palmMute')?.value, 1)
  const { c, heard, go } = playing('brood')
  const foe = (id, x, y) => ({ id, kind: 'alien', home: 0, x, y, w: 40, h: 60, hp: 500, maxHp: 500, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', state: 'idle' } })
  const behind = foe(900, -90, 30), far = foe(901, -400, 30), above = foe(902, 0, -70)
  c.targets.push(behind, far, above)
  go(true, true)
  for (let i = 0; i < 20; i++) go(false)
  assert.equal(heard[0].voice, 'ebassMute')
  assert.ok(behind.blast?.x < 0, 'behind her: away from her')
  assert.ok(above.blast?.y < 0, 'above her: up')
  assert.ok(!far.blast)
  assert.ok(Math.hypot(c.bullets[0].field.round.x, c.bullets[0].field.round.y) < 1, 'it does not go with the note')
  for (let i = 0; i < 40; i++) go(false)
  assert.equal(c.bullets.length, 0, 'the note hardly leaves')
  // a note coming at her is pushed with all of it; one that passes by the edge, less
  const at = { x: 0, y: 0 }, note = (x, y) => ({ x, y, vx: -300, vy: 0, size: 8 })
  assert.equal(F.roundMeets(at, 180, note(150, 0)), 1)
  assert.ok(F.roundMeets(at, 180, note(60, 160)) < 0.5)
  assert.equal(F.roundMeets(at, 180, note(250, 0)), null)
  assert.deepEqual(F.roundPush(at, 150, 0, 900), { x: 900, y: 0 })
})

test('Galope: running with Atirar held, an eighth and two sixteenths a beat, each ending before the next', () => {
  assert.equal(bass.stances.run.set.find(e => e.key === 'gallop')?.value, 1)
  const G = loadTs('lib/pigchicken/gallop.ts')
  let b = 4
  assert.deepEqual([1, 2, 3, 4].map(() => (b = G.nextGallop(b))), [4.5, 4.75, 5, 5.5])
  assert.equal(G.gallopAfter(4.45), 4.75, 'a press pulled to 4.5 does not play it twice')
  const run = playing('run')
  run.go(true, true)
  for (let i = 0; i < 300; i++) run.go(true)
  const near = (x, y) => Math.min(Math.abs(x - y), 1 - Math.abs(x - y)) < 0.05
  const hits = run.heard.slice(1).map(n => ((n.beat % 1) + 1) % 1)
  assert.ok(hits.length >= 9)
  hits.forEach((h, i) => { assert.ok([0, 0.5, 0.75].some(y => near(h, y)), String(h)); if (i) assert.ok(!near(h, hits[i - 1])) })
  const spb = run.c.music.secondsPerBeat()
  run.heard.slice(0, -1).forEach((n, i) => assert.ok(n.dur < (run.heard[i + 1].beat - n.beat) * spb))
  assert.ok(run.heard.every(n => n.voice === 'ebass'))
  const count = run.heard.length
  for (let i = 0; i < 60; i++) run.go(false)
  assert.equal(run.heard.length, count, 'let go, it stops')
  const idle = playing('idle')
  idle.go(true, true)
  for (let i = 0; i < 100; i++) idle.go(true)
  assert.equal(idle.heard.length, 1)
})

test('a sheet saved before a technique takes it; one saved with it off stays so', () => {
  const { loadItems } = loadTs('lib/pigchicken/items.ts'), previous = globalThis.window
  for (const [key, st] of [['slapPop', 'crouch'], ['palmMute', 'brood'], ['gallop', 'run']]) {
    const load = ebass => {
      globalThis.window = { localStorage: { getItem: () => JSON.stringify({ _v: 99, ebass }), setItem() {} }, dispatchEvent() {} }
      try { return loadItems().ebass.stances[st].set.find(e => e.key === key)?.value } finally { globalThis.window = previous }
    }
    const stances = structuredClone(bass.stances)
    for (const s of Object.keys(stances)) stances[s].set = stances[s].set.filter(e => e.key !== key)
    assert.equal(load({ stances }), 1, key)
    assert.equal(load({ stances, [key]: 0 }), undefined, key)
  }
})
