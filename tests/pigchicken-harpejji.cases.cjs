// The Harpejji as the U12 has it: its board (the real notes from C2, strings a whole tone apart, frets a semitone apart
// in rings, a fan per string on each side of her like the Violão's, the left side upside down), the chord's shape from
// the cell aimed at, the tap held and tied only along its string, the bend across the string up and down, the Slide
// along it, and the Notas cromáticas by stance (any instrument; the Harpejji plays every note in every stance, the
// Piano de cauda brooding). docs/mechanics/patio/harpejji.md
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
const G = loadTs('lib/pigchicken/guitar.ts')

const pc = m => ((m % 12) + 12) % 12
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`)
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
// the aim on a cell: the middle of the string's fan (on her right) and of the fret's ring
const aim = (string, fret, strings = 12, frets = 15, u = 0.5, right = true) => { const [a, b] = H.fretRing(fret, frets); return { angle: G.guitarAcrossAngle(string, u, right, strings), reach: (a + b) / 2 } }
const q = (string, fret, more = {}) => ({ ...aim(string, fret), set: 'scale', octave: 0, span: 2, ...more })

test('the board: the U12\'s real notes, whole tones across the strings, semitones along them', () => {
  assert.deepEqual(H.HARPEJJI_DEFAULT, { boardStrings: 12, boardFrets: 15 })
  assert.equal(H.boardTop(12, 15), 36)
  // the lowest string: the C two octaves under the item's register (C2 for the Harpejji's C4), whatever the zone
  assert.equal(H.boardLow(60), 36)
  assert.equal(H.boardLow(72), 48)
  assert.equal(H.boardLow(48), 24)
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  assert.deepEqual(Array.from({ length: 12 }, (_, s) => H.boardNote(36, s, 0) - 36), [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22])
  assert.equal(H.boardNote(36, 11, 14), 72, 'the top: C5')
  // the same note two frets back on the next string: what makes the shapes the same everywhere
  assert.equal(H.boardNote(36, 3, 2), H.boardNote(36, 4, 0))
  // white and black cells: the natural notes and the accidentals
  assert.deepEqual(Array.from({ length: 12 }, (_, k) => H.isNatural(60 + k)), NAMES.map(n => n.length === 1))
  // the strings: a fan per string on each side, like the Violão's (12 fans of 15°), the left side upside down
  for (let i = 0; i < 12; i++) for (const right of [true, false]) assert.equal(G.guitarStringAt(G.guitarStringAngle(i, right, 12), 12), i)
  assert.equal(G.guitarStringAt(Math.PI / 2 - 0.01, 12), 0, 'straight down on her right: the lowest')
  assert.equal(G.guitarStringAt(-Math.PI / 2 + 0.01, 12), 11, 'straight up on her right: the highest')
  assert.equal(G.guitarStringAt(-Math.PI / 2 - 0.01, 12), 0, 'straight up on her left: the lowest')
  // the frets: rings from the nut to the edge; nearer than the nut is still the first, past the edge the last
  assert.deepEqual(H.fretRing(0, 15).map(v => +v.toFixed(3)), [0.18, 0.235])
  assert.deepEqual(H.fretRing(14, 15).map(v => +v.toFixed(3)), [0.945, 1])
  assert.equal(H.fretAt(0, 15), 0)
  assert.equal(H.fretAt(0.2, 15), 0)
  assert.equal(H.fretAt(0.99, 15), 14)
  assert.equal(H.fretAt(1.4, 15), 14)
  assert.equal(H.boardStrings(3), 8)
  assert.equal(H.boardStrings(99), 24)
  assert.equal(H.boardFrets(NaN), 15)
  assert.equal(H.boardFrets(2), 4)
  assert.equal(H.boardFrets(99), 24)
})

test('the scale: every cell plays its own note, the zone\'s scale marked, the same board in any key', () => {
  const s = S()
  assert.equal(s.label, 'Harpejji')
  assert.ok(INSTRUMENT_SCALE_IDS.includes('harpejji'))
  assert.equal(DEFAULT_SCALES.harpejji.boardStrings, 12)
  assert.equal(DEFAULT_SCALES.harpejji.boardFrets, 15)
  assert.deepEqual(SCALE_PARAM_META.filter(m => m.only?.includes('harpejji')).map(m => m.key), ['boardStrings', 'boardFrets'])
  const frets = SCALE_PARAM_META.find(m => m.key === 'boardFrets'), strings = SCALE_PARAM_META.find(m => m.key === 'boardStrings')
  assert.deepEqual([strings.min, strings.max, frets.min, frets.max], [8, 24, 4, 24])
  assert.ok(!scaleParamApplies(frets, 'strings'))
  const lay = s.layout(cMajor, { octave: 0 })
  assert.equal(lay.low, 36)
  assert.equal(lay.cells.length, 12 * 15)
  for (const c of lay.cells) {
    assert.equal(c.index, c.string * 15 + c.fret)
    assert.equal(c.midi, 36 + 2 * c.string + c.fret)
    assert.equal(c.inScale, [0, 2, 4, 5, 7, 9, 11].includes(pc(c.midi)))
    assert.equal(c.natural, [0, 2, 4, 5, 7, 9, 11].includes(pc(c.midi)))
    assert.equal(c.degree > 0, c.inScale)
  }
  // another key: the same notes, other cells marked
  const g = s.layout(zone(67, 'major'), { octave: 0 })
  assert.deepEqual(g.cells.map(k => k.midi), lay.cells.map(k => k.midi))
  assert.notDeepEqual(g.cells.map(k => k.inScale), lay.cells.map(k => k.inScale))
  assert.equal(s.layout(cMajor, { octave: 1 }).low, 48, 'the Registro moves the whole board')
  // on both sides, every cell plays its note
  for (const right of [true, false]) for (const c of lay.cells.filter((_, k) => k % 7 === 0)) {
    const at = { ...aim(c.string, c.fret, 12, 15, 0.5, right), set: 'scale', octave: 0, span: 2 }
    assert.equal(s.noteFor(cMajor, at), c.midi)
    assert.equal(s.cellAt(cMajor, at), `j${c.string}:${c.fret}`)
  }
  assert.deepEqual(s.pool(cMajor, q(0, 0)), Array.from({ length: 37 }, (_, i) => 36 + i))
  // the major scale's path: three notes on a fret, four on the next
  const path = [[6, 0], [7, 0], [8, 0], [8, 1], [9, 1], [10, 1], [11, 1], [11, 3]]
  assert.deepEqual(path.map(([st, fr]) => s.noteFor(cMajor, q(st, fr))), [48, 50, 52, 53, 55, 57, 59, 61])
  // like the Violão: frets do not slide a note along the string, it bends across it; tied only on its own string
  assert.equal(s.slideWay(), 'off')
  near(s.across(q(6, 0)), 6.5)
  assert.equal(s.ties(cMajor, q(6, 1), 'j6:0'), true)
  assert.equal(s.ties(cMajor, q(7, 0), 'j6:0'), false)
  for (const id of ['primary', 'harmonica', 'registers']) {
    assert.equal(INSTRUMENT_SCALES[id].ties(cMajor, q(0, 0), 'x'), true)
    assert.equal(INSTRUMENT_SCALES[id].across(q(0, 0)), null)
  }
  // the Slide: along the string without frets
  const along = f => ({ ...q(6, 0), reach: H.BOARD_NUT + (1 - H.BOARD_NUT) * (f + 0.5) / 15 })
  near(s.glideNote(cMajor, along(2)), 50)
  near(s.glideNote(cMajor, along(2.5)), 50.5)
})

test('an aim with no distance (the keys): each string\'s lowest fret in the zone\'s scale', () => {
  const s = S(), free = st => s.noteFor(cMajor, q(st, 3, { free: true }))
  assert.deepEqual([6, 7, 8, 9, 10, 11].map(free), [48, 50, 52, 55, 57, 59])
  assert.equal(s.cellAt(cMajor, q(9, 3, { free: true })), 'j9:1')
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
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 3), [55, 52, 48])
  assert.deepEqual(s.cluster(cMajor, q(7, 0), 3), [57, 53, 50])
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 2), [55, 48])
  assert.deepEqual(s.cluster(cMajor, q(6, 0), 1), [48])
  assert.deepEqual(s.shapeCells(cMajor, q(6, 0), 3), [6 * 15, 8 * 15, 9 * 15 + 1])
  assert.deepEqual(s.shapeCells(cMajor, q(7, 0), 3), [7 * 15, 8 * 15 + 1, 10 * 15 + 1])
  assert.deepEqual(s.shapeCells(cMajor, q(6, 0), 1), [6 * 15])
  // the same chord kind is the same shape anywhere: C and F (major), D and A (minor)
  const rel = (st, fr, n) => s.shapeCells(cMajor, q(st, fr), n).map(i => [Math.floor(i / 15) - st, (i % 15) - fr])
  assert.deepEqual(rel(8, 1, 3), rel(6, 0, 3))
  assert.deepEqual(rel(4, 1, 3), rel(1, 0, 3))
})

test('Notas cromáticas off: a note outside the zone\'s scale plays the nearest one in it', () => {
  const music = createConductor()
  // the first zone: C major pentatonic (C D E G A)
  assert.deepEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72].map(m => music.snap(m)), [60, 60, 62, 62, 64, 64, 67, 67, 67, 69, 69, 72, 72])
  const s = S(), penta = zone(60, 'majorPenta', 'major')
  assert.equal(s.noteFor(penta, q(6, 1)), 49)
  assert.equal(s.noteFor(penta, q(6, 1, { snap: true })), 48)
  assert.equal(s.noteFor(penta, q(6, 2, { snap: true })), 50)
  // the chord is built on the note played
  assert.deepEqual(s.cluster(penta, q(6, 1, { snap: true }), 3), [55, 52, 48])
  assert.deepEqual(s.cluster(penta, q(6, 1), 3), [56, 53, 49])
})

test('the Harpejji: pistol, its own scale, the tap held and tied, a semitone of bend, every note in every stance', () => {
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
  // three notes brooding, two crouched, flying (the octave below) and gliding, a chord of four jumping and in the slide
  const pellets = of('pellets')
  assert.deepEqual(pellets, { brood: 3, crouch: 2, crouchWalk: 2, crouchRun: 2, glide: 2, idle: 1, walk: 1, run: 1, jump: 4, fly: 2, slide: 4 })
  assert.deepEqual(['crouch', 'crouchWalk', 'crouchRun', 'fly', 'glide'].map(s => of('int2')[s]), [5, 2, 4, -7, -7])
  // a chromatic instrument: every note in every stance
  const chromatic = of('chromatic')
  assert.equal(d.chromatic, 1)
  for (const s of Object.keys(chromatic)) assert.equal(chromatic[s], 1, s)
  assert.equal(d.scaleMarks, true)
})

test('Notas cromáticas: a number of every instrument a stance can change; the Piano de cauda keeps them for brooding', () => {
  assert.ok(STANCE_PARAMS.includes('chromatic'))
  const m = ITEM_PARAM_META.find(x => x.key === 'chromatic')
  assert.deepEqual([m.min, m.max, m.step, m.group], [0, 1, 1, 'Música'])
  // every other instrument plays all its notes, as before (the trombones' slide is pulled to the zone's notes: the Encaixe)
  for (const id of INSTRUMENT_IDS) assert.equal(DEFAULT_ITEMS[id].chromatic, id === 'trombone' || id === 'basstrombone' ? 0 : 1, id)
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

// the Harpejji in the hands (the first zone: C major pentatonic, the board from C2)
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
  // one frame with the aim on a cell (u: where across the string's fan, 0.5 its line)
  const step = (fire, pressed, string, fret, u = 0.5) => {
    const a = aim(string, fret, 12, 15, u)
    c.setAimReach(a.reach, 'point')
    c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, a.angle, ctl(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  }
  return { c, held, step }
}

test('in the hands: a tap is held; along the string the next fret is tied, another string is tapped anew', () => {
  const { c, held, step } = playing()
  assert.equal(c.scale.id, 'harpejji')
  step(true, true, 6, 0)
  for (let i = 0; i < 5; i++) step(true, false, 6, 0)
  assert.deepEqual(held.map(h => [h.voice, h.midi, h.legato]), [['harpejji', 48, false]])
  assert.equal(held[0].stopped, null, 'it rings while Atirar is held')
  // the next fret but one of the same string (D3): a hammer-on, no attack
  step(true, false, 6, 2)
  assert.deepEqual(held.map(h => [h.midi, h.legato]), [[48, false], [50, true]])
  assert.ok(held[0].stopped !== null)
  // back down the string: a pull-off
  step(true, false, 6, 0)
  assert.deepEqual(held[2] && [held[2].midi, held[2].legato], [48, true])
  // the next string: a new tap
  step(true, false, 7, 0)
  assert.deepEqual(held[3] && [held[3].midi, held[3].legato], [50, false])
  // letting go lets the note go
  step(false, false, 7, 0)
  assert.ok(held[3].stopped !== null)
})

test('in the hands: across the string the note bends up toward the higher string and down toward the lower, a semitone', () => {
  const p = playing('idle')
  p.step(true, true, 6, 0)
  assert.equal(p.held.length, 1)
  assert.equal(p.held[0].midi, 48)
  p.step(true, false, 6, 0, 0.55)
  assert.deepEqual(p.held[0].pitch, [], 'a still hand stays in tune')
  p.step(true, false, 6, 0, 0.97)
  near(p.held[0].pitch.at(-1), 49)
  p.step(true, false, 6, 0, 0.03)
  near(p.held[0].pitch.at(-1), 47)
  p.step(true, false, 6, 0, 0.5)
  near(p.held[0].pitch.at(-1), 48)
  assert.equal(p.held.length, 1, 'the same cell: one note')
})

test('in the hands: every note in every stance; third and seventh brooding, the sixth crouched', () => {
  // C♯3 (string 6, the second fret) is outside C major pentatonic: it plays itself anyway
  const tap = (state, vy = 0) => { const p = playing(state, vy); p.step(true, true, 6, 1); for (let k = 0; k < 10; k++) p.step(true, false, 6, 1); return p.held.map(h => h.midi) }
  for (const [state, vy] of [['idle', 0], ['run', 0]]) assert.deepEqual(tap(state, vy), [49], state)
  for (const vy of [-50, 50]) assert.deepEqual(tap('fly', vy).sort((a, b) => a - b), [37, 49], 'in the air: the octave below with it')
  assert.equal(tap('jump').length, 4, 'jumping: a chord')
  assert.deepEqual(tap('brood').sort((a, b) => a - b), [49, 53, 59], 'brooding: its third and seventh')
  assert.deepEqual(tap('crouch').sort((a, b) => a - b), [49, 58], 'crouched: its sixth')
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

test('the recorded Harpejji: every semitone of the tapped bank, the same numbers as its manifest, its files on disk', () => {
  const fs = require('node:fs'), path = require('node:path')
  const T = loadTs('lib/pigchicken/harpejji-samples.ts'), { nylonPick } = loadTs('lib/pigchicken/guitar-samples.ts'), ROOT = path.resolve(__dirname, '..')
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples', T.TAP_FOLDER, 'manifest.json'), 'utf8'))
  assert.equal(manifest.license, 'CC0-1.0')
  assert.deepEqual(T.TAP_NOTES.map(n => n.midi), Array.from({ length: 44 }, (_, k) => 40 + k))
  assert.deepEqual(T.TAP_NOTES.map(n => [n.midi, n.cents]), manifest.notes.map(n => [n.midi, n.cents]))
  for (const n of T.TAP_NOTES) {
    assert.ok(Math.abs(n.cents) < 30, `${n.midi}: ${n.cents}`)
    for (const ext of ['ogg', 'm4a']) assert.ok(fs.statSync(path.join(ROOT, 'public/samples', `${T.tapFile(n)}.${ext}`)).size > 1000, `${n.midi}.${ext}`)
  }
  // the board's own notes (C2 to C5): from E2 each its recording, under it the lowest one, tuned down
  for (let m = 40; m <= 72; m++) assert.equal(nylonPick(m, T.TAP_NOTES).note.midi, m)
  near(nylonPick(36, T.TAP_NOTES).detune, -400 - T.TAP_NOTES[0].cents)
})
