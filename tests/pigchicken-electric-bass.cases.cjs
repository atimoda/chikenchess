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
  for (let m = 28; m <= 55; m++) assert.ok(Math.abs(nylonPick(m, B.BASS_NOTES).note.midi - m) <= 5, `${m}`)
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
