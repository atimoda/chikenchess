// Notas simultâneas by interval (lib/pigchicken/chord-intervals.ts): degrees in the zone's key, Automático, the
// instrument's range; each stance's own; and how the notes of a chord leave the instrument: one Afastamento entre as
// notas apart, one Delay entre as notas after the other, plucked or held. And what was saved before all this.
// docs/mechanics/patio/chord-intervals.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const C = loadTs('lib/pigchicken/chord-intervals.ts')
const I = loadTs('lib/pigchicken/items.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, ITEM_PARAM_META } = I

const MAJOR = [0, 2, 4, 5, 7, 9, 11], NONE = [0, 0, 0]
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`)

test('an interval is counted in the zone\'s key: a third is major or minor as the key has it', () => {
  const semis = (root, n) => C.intervalSemis(MAJOR, 60, root, n)
  assert.deepEqual([60, 62, 64, 65, 67, 69, 71].map(r => semis(r, 2)), [4, 3, 3, 4, 4, 3, 3])
  assert.deepEqual([semis(60, 4), semis(71, 4)], [7, 6], 'the fifth over the leading note is diminished')
  assert.deepEqual([semis(60, 7), semis(60, 9), semis(60, 14)], [12, 16, 24])
  assert.deepEqual([semis(60, -3), semis(60, -7)], [-5, -12], 'and under it')
  // outside the key: the major intervals, with the minor seventh
  assert.deepEqual([2, 4, 6].map(n => semis(61, n)), [4, 7, 10])
})

test('the chord: the aim\'s note first, Automático filled by the instrument\'s, inside its range, no note twice', () => {
  const chord = (n, ints, auto = [60, 67, 76, 84], range) => C.intervalChord(MAJOR, 60, 60, n, ints, auto, range)
  assert.equal(chord(3, NONE), null, 'no interval: the instrument\'s chord as it is')
  assert.equal(chord(2, [0, 4, 0]), null, 'a slot that does not sound asks for nothing')
  assert.deepEqual(chord(3, [4, 9, 0]), [60, 67, 76])
  assert.deepEqual(chord(3, [4, 0, 0]), [60, 67, 76], 'Automático takes the next note not taken')
  assert.deepEqual(chord(2, [9, 0, 0], [], [40, 72]), [60, 64], 'over the range: an octave down')
  assert.deepEqual(chord(2, [-7, 0, 0], [], [55, 90]), [60, 72], 'the octave under it would be the note itself: the one over')
})

test('names and choices of the panels', () => {
  assert.equal(C.intervalName(0), 'Automático (acorde)')
  assert.equal(C.intervalName(9), 'Décima')
  assert.equal(C.intervalName(-2), 'Terça abaixo')
  assert.equal(C.INTERVALS.length, C.INTERVAL_MAX - C.INTERVAL_MIN + 1)
  assert.equal(new Set(C.INTERVALS.map(n => C.intervalName(n))).size, C.INTERVALS.length)
  for (const k of [...C.INTERVAL_KEYS, 'noteFan', 'strum']) {
    assert.ok(ITEM_PARAM_META.some(m => m.key === k), k)
    assert.ok(S.STANCE_PARAMS.includes(k), `${k} by stance`)
  }
})

// ---------- leaving the instrument ----------
const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, turnRate: 0 }
function rig(id, patch) {
  const c = createCombat(), played = [], held = []
  c.setItems({ ...DEFAULT_ITEMS, [id]: { ...DEFAULT_ITEMS[id], ...QUIET, ...patch } })
  c.give(id)
  c.setMusicOut({
    note: (voice, midi, at) => { played.push({ midi, at }) },
    hold: (voice, midi) => { const h = { midi, stopped: false }; held.push(h); return { setPitch() {}, setVolume() {}, stop() { h.stopped = true } } },
    drum() {},
  })
  const step = (fire, pressed = false, dt = 0.01) => {
    c.setAimReach(60, 'point')
    c.step(dt, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'crouch', vx: 0, vy: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0,
      { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  }
  return { c, played, held, step, flying: () => c.bullets.filter(b => b.note) }
}
const deg = b => Math.atan2(b.vy, b.vx) * 180 / Math.PI

test('plucked: the notes leave the set angle apart, centred on the aim, each when it sounds', () => {
  const r = rig('guitar', { strum: 0.1, noteFan: 18, stances: { ...DEFAULT_ITEMS.guitar.stances, crouch: { dyn: 'f', set: [{ key: 'pellets', value: 3 }] } } })
  r.step(true, true)
  assert.equal(r.played.length, 3)
  near(r.played[1].at - r.played[0].at, 0.1); near(r.played[2].at - r.played[1].at, 0.1)
  assert.equal(r.flying().length, 1, 'the first alone')
  for (let k = 0; k < 11; k++) r.step(false)
  assert.equal(r.flying().length, 2)
  for (let k = 0; k < 11; k++) r.step(false)
  const angles = r.flying().map(deg).sort((a, b) => a - b)
  assert.equal(angles.length, 3)
  near(angles[1] - angles[0], 18); near(angles[2] - angles[1], 18); near(angles[1], 0, 'centred')
})

test('held: each note starts when it leaves; let go early, the ones left are plucked and fly; all stop with Atirar', () => {
  const patch = { strum: 0.1, noteFan: 18 }
  const r = rig('harpejji', patch)
  r.step(true, true)
  assert.equal(r.held.length, 1)
  for (let k = 0; k < 12; k++) r.step(true)
  assert.equal(r.held.length, 2)
  assert.equal(r.flying().filter(b => b.hold.on).length, 2)
  r.step(false)
  assert.ok(r.held.every(h => h.stopped))
  assert.ok(r.flying().every(b => !b.hold.on), 'both fly off')
  // a quick tap keeps its second note
  const q = rig('harpejji', patch)
  q.step(true, true); q.step(false)
  for (let k = 0; k < 12; k++) q.step(false)
  assert.equal(q.held.length, 1)
  assert.equal(q.played.length, 1, 'plucked')
  assert.equal(q.flying().length, 2)
})

// ---------- what was saved before ----------
test('an instrument saved before the Afastamento has its shots and breath doubled once; the stances nobody changed take the intervals', () => {
  const now = I.itemsDefaultsFile(DEFAULT_ITEMS), old = structuredClone(now)
  for (const id of ['guitar', 'trumpet']) delete old[id].noteFan
  Object.assign(old.guitar, { mag: 50, sustain: true, strum: 0.018 })
  Object.assign(old.trumpet, { mag: 20, breath: 5 })
  const plain = set => set.filter(e => e.key !== 'noteFan' && !C.isIntervalKey(e.key))
  for (const st of S.STANCES) old.guitar.stances[st].set = plain(old.guitar.stances[st].set)
  old.guitar.stances.brood.set = [{ key: 'pellets', value: 4 }]
  const out = I.itemsOver(old)
  assert.deepEqual([out.guitar.mag, out.guitar.strum, out.guitar.sustain], [100, DEFAULT_ITEMS.guitar.strum, false])
  assert.deepEqual([out.trumpet.mag, out.trumpet.breath], [40, 10])
  assert.deepEqual(out.guitar.stances.crouch.set, DEFAULT_ITEMS.guitar.stances.crouch.set)
  assert.deepEqual(out.guitar.stances.brood.set, [{ key: 'pellets', value: 4 }], 'a stance someone changed stays')
  assert.equal(I.itemsOver(I.itemsDefaultsFile(out)).guitar.mag, 100, 'once')
  assert.deepEqual(I.itemsDefaultsFile(I.itemsOver(now)), now)
  for (const id of INSTRUMENT_IDS) for (const k of ['mag', 'breath']) assert.ok(DEFAULT_ITEMS[id][k] <= ITEM_PARAM_META.find(m => m.key === k).max, `${id} ${k}`)
})
