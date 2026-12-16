// The Harpejji: its board (strings a whole tone apart around her, frets a semitone apart in rings, the zone's tonic on
// the lowest string), the chord's shape from the cell aimed at, the tap held and tied only along its string, the bend
// of a string pushed sideways, and the Notas cromáticas by stance (any instrument; the Harpejji brooding and gliding,
// the Piano de cauda brooding). docs/mechanics/patio/harpejji.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const H = loadTs('lib/pigchicken/harpejji.ts')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON, ITEM_PARAM_META, itemsOver, itemsDefaultsFile } = loadTs('lib/pigchicken/items.ts')
const { INSTRUMENT_SCALES, INSTRUMENT_SCALE_IDS } = loadTs('lib/pigchicken/instrument-scales.ts')
const { SCALES, createConductor } = loadTs('lib/pigchicken/music.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { STANCE_PARAMS } = loadTs('lib/pigchicken/stance-dynamics.ts')
const { DEFAULT_SCALES, SCALE_PARAM_META, scaleParamApplies } = loadTs('lib/pigchicken/scale-params.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const pc = m => ((m % 12) + 12) % 12
// a conductor of one zone: enough for a scale (its key, the nearest note of its scale, a degree)
const zone = (root, scale, chordScale = scale) => {
  const has = m => SCALES[scale].steps.includes(pc(m - root))
  return {
    zone: { root, scale, chordScale }, degreeOf: m => Math.max(0, SCALES[scale].steps.indexOf(pc(m - root))), walk: m => m,
    snap: m => { for (let d = 0; d < 12; d++) { if (has(m - d)) return m - d; if (has(m + d)) return m + d } return m },
  }
}
const cMajor = zone(60, 'major')
const S = () => INSTRUMENT_SCALES.harpejji
// the aim on a cell: the middle of the string's slice and of the fret's ring
const aim = (string, fret, strings = 12, frets = 4) => { const [a, b] = H.fretRing(fret, frets); return { angle: H.stringAngle(string, strings), reach: (a + b) / 2 } }
const q = (string, fret, more = {}) => ({ ...aim(string, fret), set: 'scale', octave: 0, span: 2, ...more })

test('the board: whole tones across the strings, semitones along them, the tonic on the lowest string', () => {
  assert.deepEqual(H.HARPEJJI_DEFAULT, { boardStrings: 12, boardFrets: 4 })
  assert.equal(H.boardTop(12, 4), 25)
  // C around middle C: C3 … C♯5; another key keeps the board and moves its notes
  assert.equal(H.boardLow(60, 60, 12, 4), 48)
  assert.equal(H.boardLow(67, 60, 12, 4), 43)
  assert.equal(H.boardLow(57, 60, 12, 4), 45)
  assert.equal(H.boardLow(60, 72, 12, 4), 60)
  for (let root = 0; root < 12; root++) { const low = H.boardLow(root, 60, 12, 4); assert.equal(pc(low), root); assert.ok(low >= 41 && low <= 52, String(low)) }
  assert.equal(H.boardNote(48, 0, 0), 48)
  assert.equal(H.boardNote(48, 1, 0), 50)
  assert.equal(H.boardNote(48, 0, 1), 49)
  assert.equal(H.boardNote(48, 11, 3), 73)
  // the same note two frets back on the next string: what makes the shapes the same everywhere
  assert.equal(H.boardNote(48, 3, 2), H.boardNote(48, 4, 0))
  // the strings: the lowest starts straight down, going up clockwise; each owns an equal slice
  for (let i = 0; i < 12; i++) assert.equal(H.stringAt(H.stringAngle(i, 12), 12), i)
  assert.equal(H.stringAt(Math.PI / 2 + 0.01, 12), 0)
  assert.equal(H.stringAt(Math.PI / 2 - 0.01, 12), 11)
  assert.equal(H.stringAt(Math.PI + 0.01, 12), 3) // just under straight left
  assert.equal(H.stringAt(-Math.PI / 2 + 0.01, 12), 6) // just past straight up: an octave over the lowest
  // the frets: rings from the nut to the edge; nearer than the nut is still the first, past the edge the last
  assert.deepEqual(H.fretRing(0, 4).map(v => +v.toFixed(2)), [0.28, 0.46])
  assert.deepEqual(H.fretRing(3, 4).map(v => +v.toFixed(2)), [0.82, 1])
  assert.equal(H.fretAt(0, 4), 0)
  assert.equal(H.fretAt(0.3, 4), 0)
  assert.equal(H.fretAt(0.5, 4), 1)
  assert.equal(H.fretAt(0.7, 4), 2)
  assert.equal(H.fretAt(0.9, 4), 3)
  assert.equal(H.fretAt(1.4, 4), 3)
  assert.equal(H.boardStrings(3), 8)
  assert.equal(H.boardStrings(99), 24)
  assert.equal(H.boardFrets(NaN), 4)
})

test('the scale in C major: every cell plays its own note, the scale\'s cells are the lit ones', () => {
  const s = S()
  assert.equal(s.label, 'Harpejji')
  assert.ok(INSTRUMENT_SCALE_IDS.includes('harpejji'))
  assert.equal(DEFAULT_SCALES.harpejji.boardStrings, 12)
  assert.equal(DEFAULT_SCALES.harpejji.boardFrets, 4)
  assert.deepEqual(SCALE_PARAM_META.filter(m => m.only?.includes('harpejji')).map(m => m.key), ['boardStrings', 'boardFrets'])
  assert.ok(!scaleParamApplies(SCALE_PARAM_META.find(m => m.key === 'boardFrets'), 'strings'))
  const lay = s.layout(cMajor, { octave: 0 })
  assert.equal(lay.low, 48)
  assert.equal(lay.cells.length, 48)
  for (const c of lay.cells) {
    assert.equal(c.index, c.string * 4 + c.fret)
    assert.equal(c.midi, 48 + 2 * c.string + c.fret)
    assert.equal(c.inScale, [0, 2, 4, 5, 7, 9, 11].includes(pc(c.midi)))
    assert.equal(c.degree > 0, c.inScale)
  }
  // the major scale's path: three notes on a fret, four on the next
  const path = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1], [5, 1], [6, 0]]
  assert.deepEqual(path.map(([st, fr]) => s.noteFor(cMajor, q(st, fr))), [48, 50, 52, 53, 55, 57, 59, 60])
  assert.equal(s.noteFor(cMajor, q(0, 1)), 49)
  assert.equal(s.cellAt(cMajor, q(6, 2)), 'j6:2')
  assert.deepEqual(s.reachSpan(cMajor, q(6, 2)).map(v => +v.toFixed(2)), [0.64, 0.82])
  assert.deepEqual(s.pool(cMajor, q(0, 0)), Array.from({ length: 27 }, (_, i) => 48 + i))
  // frets do not slide a note along the string; a string pushed sideways bends it (half a slice wide)
  assert.equal(s.slideWay(), 'off')
  assert.ok(Math.abs(s.bendWidth() - Math.PI / 12) < 1e-12)
  // a held note is tied only to another fret of its own string
  assert.equal(s.ties(cMajor, q(6, 1), 'j6:0'), true)
  assert.equal(s.ties(cMajor, q(7, 0), 'j6:0'), false)
  assert.equal(s.ties(cMajor, q(1, 0), 'j11:0'), false)
  for (const id of ['primary', 'harmonica', 'registers']) {
    assert.equal(INSTRUMENT_SCALES[id].ties(cMajor, q(0, 0), 'x'), true)
    assert.equal(INSTRUMENT_SCALES[id].bendWidth(), null)
  }
})

test('another key: the notes move, the shapes stay where they were', () => {
  const s = S(), c = s.layout(cMajor, { octave: 0 }), g = s.layout(zone(67, 'major'), { octave: 0 })
  assert.equal(g.low, 43)
  assert.deepEqual(g.cells.map(k => k.midi - g.low), c.cells.map(k => k.midi - c.low))
  assert.deepEqual(g.cells.map(k => k.inScale), c.cells.map(k => k.inScale))
  // a minor key lights other cells, on the same board
  const am = s.layout(zone(57, 'minor'), { octave: 0 })
  assert.equal(am.low, 45)
  assert.notDeepEqual(am.cells.map(k => k.inScale), c.cells.map(k => k.inScale))
  // the item's octave moves the whole board
  assert.equal(s.layout(cMajor, { octave: 1 }).low, 60)
})

test('an aim with no distance (the keys): each string\'s lowest fret in the zone\'s scale', () => {
  const s = S(), free = st => s.noteFor(cMajor, q(st, 3, { free: true }))
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(free), [48, 50, 52, 55, 57, 59, 60])
  assert.equal(s.cellAt(cMajor, q(3, 3, { free: true })), 'j3:1')
  assert.equal(H.openFret(48, 3, 4, p => p === 1), 0, 'no fret of the scale: the first')
})

test('the chord\'s shape: thirds stacked in the key from the note aimed at, the same shape wherever it starts', () => {
  const maj = SCALES.major.steps
  assert.deepEqual(H.chordShape(maj, 60, 60, 1), [0])
  assert.deepEqual(H.chordShape(maj, 60, 60, 2), [0, 7], 'two notes: the root and its fifth')
  assert.deepEqual(H.chordShape(maj, 60, 60, 3), [0, 4, 7])
  assert.deepEqual(H.chordShape(maj, 60, 62, 3), [0, 3, 7], 'Dm')
  assert.deepEqual(H.chordShape(maj, 60, 71, 3), [0, 3, 6], 'B°')
  assert.deepEqual(H.chordShape(maj, 60, 67, 4), [0, 4, 7, 10], 'G7')
  assert.deepEqual(H.chordShape(maj, 60, 60, 4), [0, 4, 7, 11], 'Cmaj7')
  assert.deepEqual(H.chordShape(maj, 60, 60, 5), [0, 4, 7, 11, 14])
  assert.deepEqual(H.chordShape(maj, 60, 61, 3), [0, 4, 7], 'a root outside the key: the major shape')
  assert.deepEqual(H.chordShape(maj, 60, 61, 4), [0, 4, 7, 10])
  assert.deepEqual(H.chordShape(SCALES.minor.steps, 57, 57, 3), [0, 3, 7], 'Am in A minor')
  assert.deepEqual(H.chordShape([0, 2, 4, 7, 9], 60, 60, 3), [0, 4, 7], 'not a seven-note key: the major shape')
  // on the board: the major third two strings over on the same fret, the minor third and the fifth one fret out
  assert.deepEqual(H.cellNear(64, 48, 6, 0, 12, 4), { string: 8, fret: 0 })
  assert.deepEqual(H.cellNear(67, 48, 6, 0, 12, 4), { string: 9, fret: 1 })
  assert.deepEqual(H.cellNear(65, 50 - 2, 7, 0, 12, 4), { string: 8, fret: 1 })
  assert.equal(H.cellNear(99, 48, 6, 0, 12, 4), null)
  assert.equal(H.cellNear(47, 48, 0, 0, 12, 4), null)
  // a chord over the board's top comes down an octave (an inversion), no note twice
  assert.deepEqual(H.fitBoard([71, 74, 78], 48, 12, 4), [71, 62, 66])
  assert.deepEqual(H.fitBoard([60, 72, 84], 60, 8, 2), [60, 72])
  // the scale: the highest first; the cells lit start with the one aimed at
  const s = S()
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 3), [67, 64, 60])
  assert.deepEqual(s.cluster(cMajor, q(7, 0), 3), [69, 65, 62])
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 2), [67, 60])
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 1), [60])
  assert.deepEqual(s.shapeCells(cMajor, q(6, 0), 3), [6 * 4, 8 * 4, 9 * 4 + 1])
  assert.deepEqual(s.shapeCells(cMajor, q(7, 0), 3), [7 * 4, 8 * 4 + 1, 10 * 4 + 1])
  assert.deepEqual(s.shapeCells(cMajor, q(6, 0), 1), [6 * 4])
  // the same chord kind is the same shape anywhere: C and G (major), D and A (minor)
  const rel = (st, fr, n) => s.shapeCells(cMajor, q(st, fr), n).map(i => [Math.floor(i / 4) - st, (i % 4) - fr])
  assert.deepEqual(rel(3, 1, 3), rel(0, 0, 3))
  assert.deepEqual(rel(4, 1, 3), rel(1, 0, 3))
})

test('a string pushed sideways bends the note up only, from where the tap began', () => {
  const half = Math.PI / 12
  assert.equal(H.sideBend(1, 1, half), 0)
  assert.equal(H.sideBend(1, 1 + half * 0.1, half), 0, 'a still hand stays in tune')
  assert.ok(H.sideBend(1, 1 + half * 0.5, half) > 0)
  assert.ok(Math.abs(H.sideBend(1, 1 + half * 0.5, half) - H.sideBend(1, 1 - half * 0.5, half)) < 1e-9, 'either side goes up')
  assert.ok(Math.abs(H.sideBend(1, 1 + half, half) - 1) < 1e-9)
  assert.equal(H.sideBend(1, 1 + half * 3, half), 1)
  assert.ok(Math.abs(H.sideBend(Math.PI - 0.01, -Math.PI + 0.01, half) - H.sideBend(0, 0.02, half)) < 1e-9, 'across ±π')
  assert.equal(H.sideBend(1, 2, 0), 0)
})

test('Notas cromáticas off: a note outside the zone\'s scale plays the nearest one in it', () => {
  const music = createConductor()
  // the first zone: C major pentatonic (C D E G A)
  assert.deepEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72].map(m => music.snap(m)), [60, 60, 62, 62, 64, 64, 67, 67, 67, 69, 69, 72, 72])
  const s = S(), penta = zone(60, 'majorPenta', 'major')
  assert.equal(s.noteFor(penta, q(6, 1)), 61)
  assert.equal(s.noteFor(penta, q(6, 1, { snap: true })), 60)
  assert.equal(s.noteFor(penta, q(6, 2, { snap: true })), 62)
  // the chord is built on the note played
  assert.deepEqual(s.cluster(penta, q(6, 1, { snap: true }), 3), [67, 64, 60])
  assert.deepEqual(s.cluster(penta, q(6, 1), 3), [68, 65, 61])
})

test('the Harpejji as the plan set it: pistol, its own scale, the tap held and tied, a semitone of bend', () => {
  const d = DEFAULT_ITEMS.harpejji
  assert.ok(INSTRUMENT_IDS.includes('harpejji'))
  assert.equal(d.name, 'Harpejji')
  assert.equal(d.family, 'Cordas')
  assert.equal(INSTRUMENT_WEAPON.harpejji, 'pistol')
  assert.equal(d.voice, 'harpejji')
  assert.equal(VOICE_LABELS.harpejji, 'Harpejji')
  assert.deepEqual(d.scales, ['harpejji'])
  assert.equal(d.instrument && d.sustain && d.legato, true)
  assert.equal(d.breath, 0)
  assert.equal(d.slideMax, 1)
  assert.equal(d.volMin, 1)
  assert.equal(d.volMax, 1)
  assert.equal(shotClass('harpejji'), 'strings')
  assert.equal(shotClass(null, 'harpejji'), 'strings')
  const of = key => Object.fromEntries(Object.entries(d.stances).map(([s, r]) => [s, r.set.find(e => e.key === key)?.value ?? d[key]]))
  // the chord's three notes brooding, its root and fifth crouched, one note on the others
  const pellets = of('pellets')
  assert.equal(pellets.brood, 3)
  assert.equal(pellets.crouch, 2)
  for (const s of ['crouchWalk', 'crouchRun', 'glide', 'idle', 'walk', 'run', 'jump', 'fly', 'slide']) assert.equal(pellets[s], 1, s)
  // every note brooding and gliding; the zone's scale on the others
  const chromatic = of('chromatic')
  assert.equal(d.chromatic, 0)
  assert.equal(chromatic.brood, 1)
  assert.equal(chromatic.glide, 1)
  for (const s of ['crouch', 'crouchWalk', 'crouchRun', 'idle', 'walk', 'run', 'jump', 'fly', 'slide']) assert.equal(chromatic[s], 0, s)
})

test('Notas cromáticas: a number of every instrument a stance can change; the Piano de cauda keeps them for brooding', () => {
  assert.ok(STANCE_PARAMS.includes('chromatic'))
  const m = ITEM_PARAM_META.find(x => x.key === 'chromatic')
  assert.deepEqual([m.min, m.max, m.step, m.group], [0, 1, 1, 'Música'])
  // every other instrument plays all its notes, as before
  for (const id of INSTRUMENT_IDS) if (id !== 'harpejji') assert.equal(DEFAULT_ITEMS[id].chromatic, 1, id)
  const p = DEFAULT_ITEMS.grandpiano
  assert.equal(p.chromatic, 0)
  assert.deepEqual(p.stances.brood.set, [{ key: 'chromatic', value: 1 }])
  for (const s of Object.keys(p.stances)) if (s !== 'brood') assert.deepEqual(p.stances[s].set, [], s)
  // a defaults file written before the Notas cromáticas (a stance table and no `chromatic`): brooding keeps them
  const file = itemsDefaultsFile(DEFAULT_ITEMS)
  const old = structuredClone(file.grandpiano)
  delete old.chromatic
  old.stances.brood = { dyn: 'pp', set: [] }
  const over = itemsOver({ grandpiano: old }).grandpiano
  assert.equal(over.stances.brood.dyn, 'pp')
  assert.deepEqual(over.stances.brood.set, [{ key: 'chromatic', value: 1 }])
  // one written after it says what it wants: brooding without them stays without
  const now = structuredClone(file.grandpiano)
  now.stances.brood = { dyn: 'ppp', set: [] }
  assert.deepEqual(itemsOver({ grandpiano: now }).grandpiano.stances.brood.set, [])
})

// the Harpejji in the hands (the first zone: C major pentatonic, the board from C3)
function playing(state = 'idle', vy = 0) {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: false, state, vx: 0, vy }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, harpejji: { ...DEFAULT_ITEMS.harpejji, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0 } })
  const held = []
  c.setMusicOut({
    note() {},
    hold: (voice, midi, vib, vel, legato) => { const h = { voice, midi, legato: !!legato, stopped: null, pitch: [] }; held.push(h); return { setPitch: m => h.pitch.push(m), setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum() {},
  })
  c.give('harpejji')
  const ctl = (fire, pressed) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 })
  // one frame with the aim on a cell (dAngle: off the string's middle)
  const step = (fire, pressed, string, fret, dAngle = 0) => {
    const a = aim(string, fret)
    c.setAimReach(a.reach, 'point')
    c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, a.angle + dAngle, ctl(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  }
  return { c, held, step }
}

test('in the hands: a tap is held; along the string the next fret is tied, another string is tapped anew', () => {
  const { c, held, step } = playing()
  assert.equal(c.scale.id, 'harpejji')
  step(true, true, 6, 0)
  for (let i = 0; i < 5; i++) step(true, false, 6, 0)
  assert.deepEqual(held.map(h => [h.voice, h.midi, h.legato]), [['harpejji', 60, false]])
  assert.equal(held[0].stopped, null, 'it rings while Atirar is held')
  // the next fret but one of the same string (D4): a hammer-on, no attack
  step(true, false, 6, 2)
  assert.deepEqual(held.map(h => [h.midi, h.legato]), [[60, false], [62, true]])
  assert.ok(held[0].stopped !== null)
  // back down the string: a pull-off
  step(true, false, 6, 0)
  assert.deepEqual(held[2] && [held[2].midi, held[2].legato], [60, true])
  // the next string: a new tap
  step(true, false, 7, 0)
  assert.deepEqual(held[3] && [held[3].midi, held[3].legato], [62, false])
  // letting go lets the note go
  step(false, false, 7, 0)
  assert.ok(held[3].stopped !== null)
})

test('subdivided cells: each cell has two halves (+1 semitone, or next scale degree with chromatic off) and continuous slide both ways', () => {
  const s = S(), penta = zone(60, 'majorPenta', 'major')
  // chromatic ON: half 0 = base note, half 1 = base + 1 semitone
  const halfQ = (st, fr, half, more = {}) => { const [a, b] = H.fretRing(fr, 4); return { angle: H.stringHalfAngle(st, half, 12), reach: (a + b) / 2, set: 'scale', octave: 0, span: 2, ...more } }
  assert.equal(s.noteFor(cMajor, halfQ(6, 0, 0)), 60)
  assert.equal(s.noteFor(cMajor, halfQ(6, 0, 1)), 61)
  assert.equal(s.cellAt(cMajor, halfQ(6, 0, 0)), s.cellAt(cMajor, halfQ(6, 0, 1)), 'both halves belong to the same cell')
  const s0 = s.cellSlide(cMajor, halfQ(6, 0, 0)), s1 = s.cellSlide(cMajor, halfQ(6, 0, 1))
  assert.equal(s0.half, 0); assert.equal(s0.delta, 1); assert.ok(Math.abs(s0.u - 0.25) < 1e-9)
  assert.equal(s1.half, 1); assert.equal(s1.delta, 1); assert.ok(Math.abs(s1.u - 0.75) < 1e-9)
  // chromatic OFF (snap): half 0 = snapped note, half 1 = next degree of the zone's scale
  assert.equal(s.noteFor(cMajor, halfQ(6, 0, 0, { snap: true })), 60)
  assert.equal(s.noteFor(cMajor, halfQ(6, 0, 1, { snap: true })), 62, 'C -> D in C major')
  assert.equal(s.noteFor(cMajor, halfQ(2, 0, 0, { snap: true })), 52)
  assert.equal(s.noteFor(cMajor, halfQ(2, 0, 1, { snap: true })), 53, 'E -> F in C major')
  assert.equal(s.noteFor(penta, halfQ(8, 0, 0, { snap: true })), 64)
  assert.equal(s.noteFor(penta, halfQ(8, 0, 1, { snap: true })), 67, 'E -> G in C major pentatonic')
  // pure halfSlide math: half 0 -> half 1 slides up to +delta, half 1 -> half 0 slides down to -delta, dead zone in tune
  assert.equal(H.halfSlide(0.25, 0.25, 0, 2), 0)
  assert.equal(H.halfSlide(0.25, 0.30, 0, 2), 0, 'dead zone stays in tune')
  assert.equal(H.halfSlide(0.25, 0.05, 0, 2), 0, 'away from the other half stays at 0')
  assert.ok(Math.abs(H.halfSlide(0.25, 0.75, 0, 2) - 2) < 1e-9, 'reaches +delta at centre of half 1')
  assert.equal(H.halfSlide(0.25, 0.95, 0, 2), 2, 'clamps at +delta')
  assert.equal(H.halfSlide(0.75, 0.75, 1, 2), 0)
  assert.equal(H.halfSlide(0.75, 0.70, 1, 2), 0, 'dead zone stays in tune from half 1')
  assert.equal(H.halfSlide(0.75, 0.95, 1, 2), 0, 'away from half 0 stays at 0')
  assert.ok(Math.abs(H.halfSlide(0.75, 0.25, 1, 2) + 2) < 1e-9, 'reaches -delta at centre of half 0')
  assert.equal(H.halfSlide(0.75, 0.05, 1, 2), -2, 'clamps at -delta')
})

test('in the hands: each half starts its own note and slides continuously to the other half and back without retriggering', () => {
  const half = Math.PI / 12
  // idle has chromatic=0 in C major pentatonic: cell (6, 0) has C4 (60) on half 0 and D4 (62) on half 1
  const p0 = playing('idle')
  p0.step(true, true, 6, 0, -half * 0.5) // centre of half 0
  p0.step(true, false, 6, 0, -half * 0.5)
  assert.equal(p0.held.length, 1)
  assert.equal(p0.held[0].midi, 60)
  assert.deepEqual(p0.held[0].pitch, [], 'a still hand stays in tune')
  p0.step(true, false, 6, 0, 0) // crossing divider
  p0.step(true, false, 6, 0, half * 0.5) // centre of half 1: reaches D4 (62)
  p0.step(true, false, 6, 0, -half * 0.5) // back to half 0: returns to C4 (60)
  assert.equal(p0.held.length, 1, 'same cell: single continuous note')
  assert.ok(p0.held[0].pitch[0] > 60 && p0.held[0].pitch[0] < 62)
  assert.ok(Math.abs(p0.held[0].pitch[1] - 62) < 1e-6)
  assert.ok(Math.abs(p0.held[0].pitch[2] - 60) < 1e-6)
  // starting in half 1 plays D4 (62) and slides down to C4 (60) and back up to D4 (62)
  const p1 = playing('idle')
  p1.step(true, true, 6, 0, half * 0.5) // centre of half 1
  assert.equal(p1.held.length, 1)
  assert.equal(p1.held[0].midi, 62)
  p1.step(true, false, 6, 0, -half * 0.5) // centre of half 0: reaches C4 (60)
  p1.step(true, false, 6, 0, half * 0.5) // back to half 1: returns to D4 (62)
  assert.equal(p1.held.length, 1, 'same cell: single continuous note')
  assert.ok(Math.abs(p1.held[0].pitch[0] - 60) < 1e-6)
  assert.ok(Math.abs(p1.held[0].pitch[1] - 62) < 1e-6)
  // gliding has chromatic=1: half 0 = C4 (60), half 1 = C♯4 (61)
  const pg = playing('fly', 50)
  pg.step(true, true, 6, 0, half * 0.5)
  assert.equal(pg.held[0].midi, 61)
  pg.step(true, false, 6, 0, -half * 0.5)
  assert.ok(Math.abs(pg.held[0].pitch[0] - 60) < 1e-6)
  // the aim moving along the string inside the cell does not slide it
  const { held: h2, step: s2, c } = playing()
  s2(true, true, 6, 0, -half * 0.5)
  const [a, b] = H.fretRing(0, 4)
  for (const r of [a + 0.01, b - 0.01, a + 0.05]) { c.setAimReach(r, 'point'); c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: false, state: 'idle', vx: 0, vy: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, H.stringHalfAngle(6, 0, 12), { fire: true, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } }) }
  assert.equal(h2.length, 1)
  assert.deepEqual(h2[0].pitch, [])
})

test('in the hands: the notes outside the zone\'s scale only brooding and gliding; the chord brooding, the fifth crouched', () => {
  // C♯4 (string 6, the second fret) is outside C major pentatonic
  const tap = (state, vy = 0) => { const p = playing(state, vy); p.step(true, true, 6, 1); return p.held.map(h => h.midi) }
  assert.deepEqual(tap('idle'), [60], 'standing: the scale\'s nearest note')
  assert.deepEqual(tap('run'), [60])
  assert.deepEqual(tap('jump'), [60])
  assert.deepEqual(tap('fly', -50), [60], 'flying up: still the scale')
  assert.deepEqual(tap('fly', 50), [61], 'gliding: every note')
  assert.deepEqual(tap('brood').sort((a, b) => a - b), [61, 65, 68], 'brooding: every note, and the chord\'s shape from it')
  assert.deepEqual(tap('crouch').sort((a, b) => a - b), [60, 67], 'crouched: the root and its fifth, in the scale')
  // a note of the scale is itself in every stance
  for (const state of ['idle', 'brood', 'crouch']) { const p = playing(state); p.step(true, true, 6, 0); assert.ok(p.held.some(h => h.midi === 60), state) }
})

test('Notas cromáticas on any instrument: off, the Estrela\'s keys outside the scale play the nearest one', () => {
  const { STAR_SCALE } = loadTs('lib/pigchicken/instrument-scales.ts')
  const cell = STAR_SCALE.grid.cells.find(k => k.c === 2 && k.v === 0) // F4 on a flute's octave… the axis' D plus a minor third
  const play = (chromatic, state) => {
    const c = createCombat(), notes = []
    c.setItems({ ...DEFAULT_ITEMS, flute: { ...DEFAULT_ITEMS.flute, scales: ['star'], octave: 0, chromatic, quantize: false, stances: structuredClone(DEFAULT_ITEMS.grandpiano.stances) } })
    c.setMusicOut({ note: (voice, midi) => notes.push(Math.round(midi)), hold: () => null, drum() {} })
    c.give('flute')
    c.setAimReach(Math.hypot(cell.x, cell.y), 'point')
    c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state, vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, Math.atan2(cell.y, cell.x), { fire: true, firePressed: true, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    return notes
  }
  assert.deepEqual(play(1, 'idle'), [65], 'on: the key\'s own note')
  assert.deepEqual(play(0, 'idle'), [64], 'off: F is not in C major pentatonic, the E under it plays')
  assert.deepEqual(play(0, 'brood'), [65], 'the stance opens them (the Piano de cauda\'s table)')
})
