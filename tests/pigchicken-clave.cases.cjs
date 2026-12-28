// The Clavemusicum: 31 equal steps an octave tuned from the zone's tonic, the keys round her (whole white ones near
// her, the split black ones in tiers farther out), the chord each stance plays, its registers and the seat.
// docs/mechanics/patio/clavemusicum.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const C = loadTs('lib/pigchicken/clave.ts')
const R = loadTs('lib/pigchicken/guitar-ring.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const F = loadTs('lib/pigchicken/fixed-instruments.ts')
const B = loadTs('lib/pigchicken/instrument-binds.ts')
const H = loadTs('lib/pigchicken/harpsichord-samples.ts')
const { nylonPick } = loadTs('lib/pigchicken/guitar-samples.ts')
const { INSTRUMENT_SCALES } = loadTs('lib/pigchicken/instrument-scales.ts')
const { DEFAULT_ITEMS, FIXED_IDS } = loadTs('lib/pigchicken/items.ts')
const { createConductor, SCALES } = loadTs('lib/pigchicken/music.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const clave = INSTRUMENT_SCALES.clave, music = createConductor(), STEP = 12 / 31, DT = 1 / 60
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`)
const over = { zone: { ...music.zone, root: 0, scale: 'major', chordScale: 'major' }, degreeOf: m => music.degreeOf(m) }
const inKey = (root, scale = 'major') => ({ ...over, zone: { ...over.zone, root, scale, chordScale: scale } })
const q = (k, more = {}) => ({ angle: C.CLAVE_SHAPES[k].angle, reach: C.CLAVE_SHAPES[k].reach, set: 'scale', octave: 0, span: 2, chordType: 0, ...more })

test('63 keys, two octaves of 31 and a C: each one is where it is drawn, and no place is without a key', () => {
  assert.equal(C.CLAVE_SHAPES.length, 63)
  C.CLAVE_SHAPES.forEach((s, k) => { assert.equal(s.k, k); assert.equal(C.claveTouch(s.angle, s.reach), k, `key ${k}`) })
  assert.equal(C.CLAVE_SHAPES.filter(s => s.white).length, 15)
  // whatever the aim points at, the key under it is the one whose shape has that point
  const TAU = Math.PI * 2, mid = a => ((a - Math.PI / 2) % TAU + TAU) % TAU
  for (let i = 0; i < 400; i++) for (let j = 0; j < 20; j++) {
    const a = Math.PI / 2 + ((i + 0.37) / 400) * TAU, r = 0.25 + ((j + 0.41) / 20) * 0.75
    const s = C.CLAVE_SHAPES[C.claveTouch(a, r)], [x, y] = s.white && r >= C.CLAVE_FRONT ? [s.b0, s.b1] : [s.a0, s.a1]
    assert.ok(mid(a) >= mid(x + 1e-9) - 1e-6 && mid(a) <= mid(y - 1e-9) + 1e-6 && r >= s.r0 - 1e-9 && r <= s.r1 + 1e-9, `${i}:${j} → ${s.k}`)
  }
  // nearer her than the keys, and with no distance (the keyboard's direction keys): the white ones
  for (let i = 0; i < 100; i++) for (const [reach, free] of [[0, false], [0.4, false], [1, true]]) assert.ok(C.CLAVE_SHAPES[C.claveTouch((i / 100) * TAU, reach, free)].white)
  assert.deepEqual(C.CLAVE_NAMES.length, 31)
  assert.equal(C.claveTouch(Math.PI / 2 + 0.01, 0.3), 0, 'straight down: the lowest C')
  assert.equal(C.claveTouch(Math.PI / 2 - 0.01, 0.3), 62, 'clockwise all the way round: the last C')
})

test('the tuning: 31 equal steps, the zone tonic on the same pitch as every other instrument in every key', () => {
  for (let root = 0; root < 12; root++) for (const octave of [-1, 0, 1]) {
    const keys = clave.layout(inKey(root), { octave })
    keys.slice(1).forEach((k, i) => near(k.midi - keys[i].midi, STEP))
    near(keys[31].midi - keys[0].midi, 12)
    const tonic = keys.filter(k => Math.abs(k.midi - Math.round(k.midi)) < 1e-9 && (Math.round(k.midi) - root) % 12 === 0)
    assert.ok(tonic.length >= 2, `root ${root}`)
    // seven keys of the scale an octave, the tonic's letter among them, close to the piano's
    const own = keys.slice(0, 31).filter(k => k.inScale)
    assert.equal(own.length, 7)
    for (const k of own) assert.ok(SCALES.major.steps.some(s => { const d = (((k.midi - root - s) % 12) + 12) % 12; return Math.min(d, 12 - d) < 0.35 }), `${root} ${k.name}`)
  }
  const names = root => clave.layout(inKey(root), { octave: 0 }).slice(0, 31).filter(k => k.inScale).map(k => k.name)
  assert.deepEqual(names(0), ['C', 'D', 'E', 'F', 'G', 'A', 'B'])
  assert.deepEqual(names(7), ['C', 'D', 'E', 'F♯', 'G', 'A', 'B'])
  assert.deepEqual(names(3), ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'])
  near(clave.noteFor(over, q(0)), 48)
  near(clave.noteFor(over, q(62)), 72)
})

test('every kind of chord over any key: its notes, its keys and its name', () => {
  const type = R.CHORD
  assert.deepEqual(clave.chord(over, q(0, { chordType: type.sevenH })).map(m => Math.round((m - 48) / STEP)), [0, 10, 18, 25])
  // the harmonic seventh is the 4th, 5th, 6th and 7th harmonics of one string, within 6 cents
  const harmonic = clave.chord(over, q(0, { chordType: type.sevenH })).map(m => (m - 48) * 100)
  harmonic.forEach((c, i) => assert.ok(Math.abs(c - 1200 * Math.log2((4 + i) / 4)) < 6, `${c}`))
  assert.deepEqual([type.major, type.sevenH, type.subminor, type.dim31].map(chordType => clave.chordName(over, q(18, { chordType }))), ['G', 'G7h', 'Gm↓', 'G°31'])
  for (let t = 0; t < R.CHORD_TYPES.length; t++) for (let k = 0; k < 63; k++) {
    const notes = clave.chord(over, q(k, { chordType: t })), cells = clave.cellsOf(over, q(k), notes)
    assert.equal(notes.length, R.chordSize(t))
    assert.equal(cells[0], k)
    notes.forEach((m, i) => {
      if (i) assert.ok(m > notes[i - 1], 'the root first and up')
      const off = (m - clave.layout(over, { octave: 0 })[cells[i]].midi) / 12
      assert.ok(cells[i] >= 0 && cells[i] < 63 && Math.abs(off - Math.round(off)) < 1e-6, 'on the same letter')
    })
  }
  // from the key: the triad of each degree of C major
  const degree = k => clave.chordName(over, q(k, { chordType: type.key }))
  assert.deepEqual([0, 5, 10, 13, 18, 23, 28].map(degree), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°'])
  // Notas cromáticas off: every note is one of the zone's scale
  for (let k = 0; k < 63; k++) for (const m of clave.chord(over, q(k, { chordType: type.dim31, snap: true }))) assert.ok(clave.layout(over, { octave: 0 })[C.claveShown(C.claveKeyOf(m, 48, 0))].inScale)
})

test('the 31-note chords on the Violão horizontal are its nearest semitones, and its panel does not offer them', () => {
  R.CHORD_TYPES.forEach(c => { if (c.steps) { assert.equal(c.steps.length, c.notes.length); c.steps.forEach((s, i) => assert.ok(Math.abs(s * STEP - c.notes[i]) < 0.9, c.label)) } })
  assert.equal(R.chordChoices(false).length, 15)
  assert.equal(R.chordChoices(true).length, R.CHORD_TYPES.length)
  assert.ok(R.chordChoices(false, R.CHORD.dim31).some(c => c.value === R.CHORD.dim31), 'the one chosen always shows')
})

test('sitting there every stance has its binds; the Piano de cauda keeps its own', () => {
  const m = (o = {}) => ({ ...S.NO_MOVES, ...o }), at = (o, t = 0, all = true) => S.bindStance(m(o), t, all)
  assert.deepEqual([at({}), at({ walk: true }), at({ run: true }), at({ crouch: true }), at({ crouch: true, walk: true }), at({ crouch: true, walk: true, run: true }), at({ crouch: true, run: true }), at({ brood: true }), at({ jump: true }), at({ jump: true }, 1), at({ jump: true, walk: true }, 1)],
    ['idle', 'walk', 'run', 'crouch', 'crouchWalk', 'crouchRun', 'slide', 'brood', 'jump', 'fly', 'glide'])
  assert.equal(at({ crouch: true, run: true }, 0, false), 'crouch')
  assert.equal(at({ jump: true, walk: true }, 1, false), 'fly')
  assert.equal(F.seatKeepsJump('clavemusicum'), true)
  assert.equal(B.seatBindsOf('clavemusicum'), 'clave')
  assert.equal(B.seatBindsOf('grandpiano'), 'piano')
})

// ---------- in the hands ----------
function sitting() {
  const c = createCombat(), played = [], seat = c.addSeat('c1', 'clavemusicum', 500, 0, 1), spot = F.seatSpot(seat)
  c.setMusicOut({ note: (voice, midi, at) => { const n = { voice, midi, at, stopped: false }; played.push(n); return { setPitch() {}, setVolume() {}, stop() { n.stopped = true } } }, hold: () => ({ setPitch() {}, setVolume() {}, stop() {} }), drum() {}, impact() {}, wrong() {}, ring() {} })
  let key = 0, was = false
  const ctl = o => ({ fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, grab: false, moves: S.NO_MOVES, ...o })
  const step = (fire = false, moves = {}, o = {}, dt = DT) => {
    const s = C.CLAVE_SHAPES[key]
    c.setAimReach(s.reach, 'point')
    c.step(dt, { x: spot.x, y: 0, face: 1, scale: 1, grounded: true, state: c.seated ? 'seat' : 'idle', vx: 0 }, { x: spot.x, y: -60 }, { x: spot.x, y: -60 }, s.angle, ctl({ fire, firePressed: fire && !was, moves: { ...S.NO_MOVES, ...moves }, ...o }), [], 0, () => {})
    was = fire
  }
  step(false, {}, { grab: true })
  assert.equal(c.seated, seat)
  step()
  played.length = 0 // (the zone's chord as she sits down)
  return { c, played, step, seat, at: k => { key = k }, tonic: c.music.zone.root }
}

test('sitting at it: each stance plays its own chord on the key aimed at, a note a crotchet or all together', () => {
  assert.ok(FIXED_IDS.includes('clavemusicum'))
  const T = R.CHORD
  const table = { idle: [{}, T.one], walk: [{ walk: true }, T.one], run: [{ run: true }, T.sevenH], crouch: [{ crouch: true }, T.minor], crouchWalk: [{ crouch: true, walk: true }, T.subminorSeven], crouchRun: [{ crouch: true, walk: true, run: true }, T.subminor], brood: [{ brood: true }, T.nineH], slide: [{ crouch: true, run: true }, T.dim31], jump: [{ jump: true }, T.major], fly: [{ jump: true }, T.neutralSeven, 30], glide: [{ jump: true, walk: true }, T.majorSeven, 30] }
  assert.deepEqual(Object.keys(table).sort(), [...S.STANCES].sort())
  for (const [stance, [moves, type, wait = 1]] of Object.entries(table)) {
    const g = sitting(), spb = g.c.music.secondsPerBeat()
    g.at(18)
    for (let i = 0; i < wait; i++) g.step(false, moves)
    g.step(true, moves)
    const steps = R.CHORD_TYPES[type].steps, root = g.played[0].midi
    assert.equal(g.played.length, steps.length, stance)
    near(root, C.claveMidi(18, 48, g.tonic), stance)
    g.played.forEach((n, i) => near(n.midi - root, steps[i] * STEP, stance))
    assert.ok(g.played.every(n => n.voice === 'harpsichord'))
    const together = moves.run
    g.played.forEach((n, i) => near(n.at, together ? 0 : i * spb, stance))
    assert.equal(g.c.ringFlashes.length, steps.length)
    assert.ok(g.c.bullets.every(b => !b.note || typeof b.note.sym === 'string'), 'every note has its symbol')
    assert.equal(g.c.bullets.filter(b => b.note).length, together ? steps.length : 1)
  }
})

test('dragging plays each key it goes into and calls off the notes still to come; it never runs dry', () => {
  const g = sitting()
  g.at(0); g.step(true, { crouch: true })
  assert.equal(g.played.length, 3)
  for (let i = 0; i < 8; i++) g.step(true, { crouch: true })
  g.at(5); g.step(true, { crouch: true })
  assert.equal(g.played.length, 6)
  assert.deepEqual(g.played.slice(0, 3).map(n => n.stopped), [false, true, true])
  // running, the chord is brushed the way the drag goes
  const drag = (from, to) => { const h = sitting(); h.at(from); h.step(true, { run: true }); for (let i = 0; i < 8; i++) h.step(true, { run: true }); const n = h.played.length; h.at(to); h.step(true, { run: true }); return h.played.slice(n).map(x => x.midi) }
  const up = drag(0, 10), down = drag(18, 10)
  assert.equal(up.length, 4)
  assert.deepEqual(down, up.slice().reverse())
  g.step()
  for (let i = 0; i < 40; i++) { g.step(true); for (let j = 0; j < 6; j++) g.step() }
  assert.equal(g.played.length, 46)
})

test('Olhar pra cima goes round the three registers, once a press; Golpe gets her up and Pular does not', () => {
  const g = sitting(), note = () => { const n = g.played.length; g.step(true); g.step(); for (let j = 0; j < 6; j++) g.step(); return g.played[n].midi }
  g.at(0)
  const middle = note()
  const next = () => { for (let i = 0; i < 5; i++) g.step(false, { up: true }); g.step() }
  next(); near(note(), middle + 12)
  next(); near(note(), middle - 12)
  next(); near(note(), middle)
  g.step(false, { jump: true })
  assert.equal(g.c.seated, g.seat)
  g.step(false, {}, { melee: true })
  assert.equal(g.c.seated, null)
})

test('the sheet: a chord changed in a stance is what plays', () => {
  const d = structuredClone(DEFAULT_ITEMS.clavemusicum)
  d.stances.run.set = S.withStanceSet(d.stances.run.set, 'chordType', R.CHORD.supermajor)
  const g = sitting()
  g.c.setItems({ ...DEFAULT_ITEMS, clavemusicum: d })
  g.at(0); g.step(false, { run: true }); g.step(true, { run: true })
  assert.deepEqual(g.played.map(n => Math.round((n.midi - g.played[0].midi) / STEP)), [0, 11, 18])
})

test('the recordings: every key of the three registers comes from one, tuned to it', () => {
  const dir = path.join(__dirname, '..', 'public', 'samples')
  for (const n of H.HARPSICHORD_NOTES) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(path.join(dir, `${H.harpsichordFile(n)}.${ext}`)))
  for (const octave of [-1, 0, 1]) for (const k of clave.layout(over, { octave })) {
    const p = nylonPick(k.midi, H.HARPSICHORD_NOTES)
    near(p.note.midi * 100 + p.note.cents + p.detune, k.midi * 100)
    assert.ok(Math.abs(p.detune) < 210, `${k.midi}`)
  }
})
