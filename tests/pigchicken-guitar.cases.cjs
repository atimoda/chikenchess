// The Violão: its neck as a scale (six strings a side picked by how high the aim points, the frets by its reach,
// walking the zone's scale; from a string to the next the tuning's interval in degrees), the tunings, the chord a
// guitar voices from the rung aimed at, how many notes each stance plays (all at one volume), the Dedilhado of the
// jump (faster with Correr held), the slide's chord at once, and the tuning by item, stance and game event.
// docs/mechanics/patio/guitar.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const G = loadTs('lib/pigchicken/guitar.ts')
const { fretRing } = loadTs('lib/pigchicken/harpejji.ts')
const I = loadTs('lib/pigchicken/items.ts')
const { DEFAULT_ITEMS, ITEM_PARAM_META } = I
const { INSTRUMENT_SCALES, INSTRUMENT_SCALE_IDS } = loadTs('lib/pigchicken/instrument-scales.ts')
const { SCALES } = loadTs('lib/pigchicken/music.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const { DEFAULT_SCALES, SCALE_PARAM_META, scaleParamApplies } = loadTs('lib/pigchicken/scale-params.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const pc = m => ((m % 12) + 12) % 12
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const name = m => NAMES[pc(m)] + (Math.floor(m / 12) - 1)
// a conductor of one zone: its key, a note's degree
const zone = (root, scale, chordScale = scale) => ({
  zone: { root, scale, chordScale }, degreeOf: m => Math.max(0, SCALES[scale].steps.indexOf(pc(m - root))), walk: m => m, snap: m => m,
})
const scale = () => INSTRUMENT_SCALES.guitar
// the aim on a rung: the middle of the string's fan (on a side) and of the fret's ring
const aim = (string, fret, right = true, frets = 7) => { const [a, b] = fretRing(fret, frets, G.GUITAR_NUT); return { angle: G.guitarStringAngle(string, right), reach: (a + b) / 2 } }
const q = (string, fret, more = {}) => ({ ...aim(string, fret), set: 'scale', octave: -1, span: 2, ...more })
const open = (music, tuning = 0) => { const lay = scale().layout(music, { octave: -1, tuning }); return [0, 1, 2, 3, 4, 5].map(s => name(lay.cells[s * lay.frets].midi)) }
const tuning = id => G.tuningIndex(id)

test('the tunings: the standard one first, then the alternate ones, each with its strings and its tonic', () => {
  assert.deepEqual(G.GUITAR_TUNINGS.map(t => t.id), ['standard', 'dropD', 'doubleDropD', 'dadgad', 'openD', 'openG', 'openC', 'fourths'])
  // each tuning's `open` spells the strings its name says, over the standard tuning's low E
  for (const t of G.GUITAR_TUNINGS) {
    assert.equal(t.open.length, 6)
    assert.deepEqual(t.open.map(o => NAMES[pc(4 + o)].replace('#', '♯')), t.notes.split(' '), t.id)
    for (let i = 1; i < 6; i++) assert.ok(t.open[i] > t.open[i - 1], t.id)
    assert.ok(t.open.includes(t.tonic) || t.open.includes(t.tonic + 12), `${t.id}: its tonic is an open string`)
  }
  assert.equal(G.tuningAt(0).id, 'standard')
  assert.equal(G.tuningAt(undefined).id, 'standard')
  assert.equal(G.tuningAt(NaN).id, 'standard')
  assert.equal(G.tuningAt(99).id, 'fourths')
  assert.equal(G.tuningAt(-3).id, 'standard')
  assert.equal(G.tuningIndex('dadgad'), 3)
  assert.equal(G.tuningIndex('nope'), -1)
  assert.equal(G.tuningName(0), 'Padrão (E A D G B E)')
  assert.equal(G.tuningName(1, s => s.toUpperCase()), 'DROP D (D A D G B E)')
})

test('an interval in degrees of the scale: a fourth is 3 of a seven-note one, the nearest note of a shorter one', () => {
  const major = SCALES.major.steps, minor = SCALES.minor.steps, penta = SCALES.minorPenta.steps
  assert.equal(G.intervalDegrees(0, major), 0)
  assert.equal(G.intervalDegrees(5, major), 3)
  assert.equal(G.intervalDegrees(4, major), 2)
  assert.equal(G.intervalDegrees(3, major), 2, 'a third by its name, major or minor')
  assert.equal(G.intervalDegrees(4, minor), 2)
  assert.equal(G.intervalDegrees(10, major), 6)
  assert.equal(G.intervalDegrees(12, major), 7)
  assert.equal(G.intervalDegrees(24, major), 14)
  assert.equal(G.intervalDegrees(-2, major), -1)
  assert.equal(G.intervalDegrees(-5, major), -3)
  // E minor pentatonic: E G A B D, the standard tuning's own strings
  assert.deepEqual([0, 5, 10, 15, 19, 24].map(s => G.intervalDegrees(s, penta)), [0, 2, 4, 6, 8, 10])
  assert.equal(G.intervalDegrees(12, penta), 5)
  assert.equal(G.intervalDegrees(4, penta), 1, 'not in the scale: the nearest note (3 or 5: the lower one)')
  assert.equal(G.intervalDegrees(11, penta), 4, 'between the seventh and the octave: the lower one')
  assert.equal(G.intervalDegrees(11, SCALES.majorPenta.steps), 5, 'nearest to the octave')
  assert.equal(G.degreeNote(60, major, 0), 60)
  assert.equal(G.degreeNote(60, major, 3), 65)
  assert.equal(G.degreeNote(60, major, 7), 72)
  assert.equal(G.degreeNote(60, major, -1), 59)
  assert.equal(G.degreeNote(60, major, 9), 76)
  assert.deepEqual(G.stringDegrees(G.tuningAt(0), major), [0, 3, 6, 9, 11, 14])
  assert.deepEqual(G.stringDegrees(G.tuningAt(tuning('dropD')), major), [0, 4, 7, 10, 12, 15], 'from its own tonic, the low D')
  assert.deepEqual(G.stringDegrees(G.tuningAt(tuning('openG')), major), [-3, 0, 4, 7, 9, 11])
})

test('the neck: in E minor the standard tuning is the real guitar; another key keeps the shape, in its own notes', () => {
  assert.deepEqual(open(zone(64, 'minor')), ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  assert.deepEqual(open(zone(64, 'minorPenta', 'minor')), ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  assert.deepEqual(open(zone(60, 'major')), ['C2', 'F2', 'B2', 'E3', 'G3', 'C4'])
  assert.deepEqual(open(zone(67, 'blues', 'minor')), ['G2', 'C3', 'F3', 'A#3', 'D4', 'G4'])
  // the tuning changes the degrees from a string to the next
  assert.deepEqual(open(zone(64, 'minor'), tuning('dropD')), ['E2', 'B2', 'E3', 'A3', 'C4', 'F#4'])
  assert.deepEqual(open(zone(62, 'minor'), tuning('dropD')), ['D2', 'A2', 'D3', 'G3', 'A#3', 'E4'])
  assert.deepEqual(open(zone(62, 'major'), tuning('openD')), ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'], 'an open tuning: the zone\'s own chord')
  assert.deepEqual(open(zone(62, 'minor'), tuning('openD')), ['D2', 'A2', 'D3', 'F3', 'A3', 'D4'], 'minor in a minor key')
  assert.deepEqual(open(zone(67, 'major'), tuning('openG')), ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'])
  assert.deepEqual(open(zone(62, 'major'), tuning('dadgad')), ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'])
  assert.deepEqual(open(zone(60, 'major'), tuning('openC')), ['C2', 'G2', 'C3', 'G3', 'C4', 'E4'])
  assert.deepEqual(open(zone(64, 'minor'), tuning('fourths')), ['E2', 'A2', 'D3', 'G3', 'C4', 'F#4'])
  // every key: the lowest string in the octave under the register, every rung in the zone's scale
  for (const sc of ['major', 'minor', 'majorPenta', 'minorPenta', 'blues']) for (let root = 0; root < 12; root++) for (let t = 0; t < G.GUITAR_TUNINGS.length; t++) {
    const music = zone(60 + root, sc), lay = scale().layout(music, { octave: -1, tuning: t })
    assert.equal(lay.cells.length, 42)
    const low = lay.cells[0].midi
    assert.ok(low >= 36 && low < 48, `${sc} ${root} ${t}: ${low}`)
    for (const c of lay.cells) assert.ok(SCALES[sc].steps.includes(pc(c.midi - root)), `${sc} ${root} ${t}`)
    // a string's rungs go up a degree each, and no string starts under the one before
    for (const c of lay.cells) if (c.fret > 0) assert.ok(c.midi > lay.cells[c.index - 1].midi)
    for (let s = 1; s < 6; s++) assert.ok(lay.cells[s * 7].midi >= lay.cells[(s - 1) * 7].midi)
  }
})

test('the scale: the string of how high the aim points (both sides alike), the fret of its reach', () => {
  const s = scale(), music = zone(64, 'minor')
  assert.equal(s.label, 'Violão')
  assert.ok(INSTRUMENT_SCALE_IDS.includes('guitar'))
  assert.equal(s.frets, 7)
  // six fans of 30° a side: straight down the lowest string, straight up the highest
  assert.equal(G.guitarStringAt(Math.PI / 2), 0)
  assert.equal(G.guitarStringAt(-Math.PI / 2), 5)
  assert.equal(G.guitarStringAt(0.01), 2, 'just under level, to the right')
  assert.equal(G.guitarStringAt(-0.01), 3, 'just over it')
  assert.equal(G.guitarStringAt(Math.PI - 0.01), 2, 'and to the left')
  assert.equal(G.guitarStringAt(Math.PI + 0.01), 3)
  for (let i = 0; i < 6; i++) for (const right of [true, false]) assert.equal(G.guitarStringAt(G.guitarStringAngle(i, right)), i)
  const lay = s.layout(music, { octave: -1, tuning: 0 })
  for (const c of lay.cells) for (const right of [true, false]) {
    const at = { ...aim(c.string, c.fret, right), set: 'scale', octave: -1, span: 2 }
    assert.equal(s.noteFor(music, at), c.midi)
    assert.equal(s.cellAt(music, at), `g${c.string}:${c.fret}`)
    assert.deepEqual(s.reachSpan(music, at), fretRing(c.fret, 7, G.GUITAR_NUT))
  }
  // the low E string, fret by fret: the scale of E minor
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(f => name(s.noteFor(music, q(0, f)))), ['E2', 'F#2', 'G2', 'A2', 'B2', 'C3', 'D3'])
  // nearer than the first rung is still the open string, past the edge the last fret
  assert.equal(s.noteFor(music, { ...q(1, 0), reach: 0 }), 45)
  assert.equal(s.noteFor(music, { ...q(1, 0), reach: 1.6 }), s.noteFor(music, q(1, 6)))
  // an aim with no distance (the keys): the open string
  assert.equal(s.noteFor(music, { ...q(3, 5), free: true }), 55)
  assert.equal(s.cellAt(music, { ...q(3, 5), free: true }), 'g3:0')
  // a held note: tied only along its string, bent by the string pushed sideways, never slid along it
  assert.ok(s.ties(music, q(2, 3), 'g2:1'))
  assert.ok(!s.ties(music, q(2, 3), 'g3:3'))
  assert.equal(s.slideWay(), 'off')
  assert.ok(Math.abs(s.bendWidth() - Math.PI / 12) < 1e-9)
  assert.deepEqual(s.pool(music, q(0, 0)), [...new Set(lay.cells.flatMap(c => [c.midi, c.midi2]))].sort((a, b) => a - b))
  assert.equal(s.pool(music, q(0, 0), 0)[0], 40)
  // subdivided rungs: half 0 = scale note, half 1 = +1 semitone (or next scale degree with snap), on both sides
  for (const right of [true, false]) {
    const [r0, r1] = fretRing(0, 7, G.GUITAR_NUT), reach = (r0 + r1) / 2
    const lo = { angle: G.guitarHalfAngle(0, 0, right), reach, set: 'scale', octave: -1, span: 2 }
    const hi = { angle: G.guitarHalfAngle(0, 1, right), reach, set: 'scale', octave: -1, span: 2 }
    assert.equal(s.noteFor(music, lo), 40)
    assert.equal(s.noteFor(music, hi), 41, '+1 semitone with chromatic on')
    assert.equal(s.noteFor(music, { ...hi, snap: true }), 42, 'E2 -> F#2 (next scale degree) with chromatic off')
    assert.equal(s.cellAt(music, lo), s.cellAt(music, hi), 'same rung cell')
    const s0 = s.cellSlide(music, lo), s1 = s.cellSlide(music, hi)
    assert.equal(s0.half, 0); assert.equal(s0.delta, 1); assert.ok(Math.abs(s0.u - 0.25) < 1e-9)
    assert.equal(s1.half, 1); assert.equal(s1.delta, 1); assert.ok(Math.abs(s1.u - 0.75) < 1e-9)
  }
})

test('Degraus por corda: the number of rungs is the scale\'s own parameter', () => {
  assert.deepEqual(G.GUITAR_DEFAULT, { guitarFrets: 7 })
  assert.equal(DEFAULT_SCALES.guitar.guitarFrets, 7)
  assert.deepEqual(SCALE_PARAM_META.filter(m => m.only?.includes('guitar')).map(m => m.key), ['guitarFrets'])
  const meta = SCALE_PARAM_META.find(m => m.key === 'guitarFrets')
  assert.deepEqual([meta.min, meta.max, meta.step], [4, 12, 1])
  assert.ok(scaleParamApplies(meta, 'guitar'))
  assert.ok(!scaleParamApplies(meta, 'harpejji'))
  assert.equal(G.guitarFrets(2), 4)
  assert.equal(G.guitarFrets(40), 12)
  assert.equal(G.guitarFrets(NaN), 7)
  const s = scale(), before = s.shape
  try {
    s.shape = { ...before, guitarFrets: 5 }
    assert.equal(s.frets, 5)
    assert.equal(s.layout(zone(64, 'minor'), { octave: -1 }).cells.length, 30)
    assert.equal(s.cellAt(zone(64, 'minor'), { ...aim(4, 4, true, 5), set: 'scale', octave: -1, span: 2 }), 'g4:4')
  } finally { s.shape = before }
})

test('the chord from the rung aimed at: root, fifth, octave, tenth, in the zone\'s key, bass first', () => {
  const major = SCALES.major.steps
  assert.deepEqual(G.guitarChord(major, 60, 60, 1), [0])
  assert.deepEqual(G.guitarChord(major, 60, 60, 2), [0, 7], 'two notes: a power chord')
  assert.deepEqual(G.guitarChord(major, 60, 60, 3), [0, 7, 16], 'three: the third on top')
  assert.deepEqual(G.guitarChord(major, 60, 60, 4), [0, 7, 12, 16])
  assert.deepEqual(G.guitarChord(major, 60, 62, 4), [0, 7, 12, 15], 'D in C major: D minor')
  assert.deepEqual(G.guitarChord(major, 60, 71, 4), [0, 6, 12, 15], 'B: diminished')
  assert.deepEqual(G.guitarChord(major, 60, 61, 4), [0, 7, 12, 16], 'outside the key: the major shape')
  assert.deepEqual(G.guitarChord(major, 60, 60, 6), [0, 7, 12, 16, 19, 24])
  assert.deepEqual(G.fitNeck([40, 47, 52, 56], 60), [40, 47, 52, 56])
  assert.deepEqual(G.fitNeck([60, 67, 72, 76], 71), [60, 67, 48, 64], 'over the top: down an octave, past the notes it has')
  const s = scale(), music = zone(60, 'major')
  const chord = (string, fret, n, m = music) => s.cluster(m, q(string, fret), n).map(name)
  assert.deepEqual(chord(0, 0, 1), ['C2'])
  assert.deepEqual(chord(0, 0, 2), ['C2', 'G2'])
  assert.deepEqual(chord(0, 0, 3), ['C2', 'G2', 'E3'])
  assert.deepEqual(chord(0, 0, 4), ['C2', 'G2', 'C3', 'E3'])
  assert.deepEqual(chord(0, 1, 4), ['D2', 'A2', 'D3', 'F3'])
  // a pentatonic zone: the frets walk it, the chord comes from the key it is in (Acordes de)
  assert.deepEqual(chord(0, 1, 4, zone(64, 'minorPenta', 'minor')), ['G2', 'D3', 'G3', 'B3'])
  // the top of the neck: still four notes, none over its highest
  const lay = s.layout(music, { octave: -1 }), top = Math.max(...lay.cells.map(c => c.midi))
  const high = s.cluster(music, q(5, 6), 4)
  assert.equal(high.length, 4)
  assert.equal(new Set(high).size, 4)
  assert.ok(high.every(m => m <= top))
  // the rungs the chord lights: the aimed one first, the others up the strings
  assert.deepEqual(s.shapeCells(music, q(0, 0), 4), [0, 8, 15, 21])
  assert.deepEqual(s.shapeCells(music, q(0, 0), 1), [0])
})

test('the item: the Violão scale alone, how many notes each stance plays, all at one volume', () => {
  const g = DEFAULT_ITEMS.guitar
  assert.deepEqual(g.scales, ['guitar'])
  assert.equal(g.pellets, 1)
  assert.equal(g.pick, 0)
  assert.equal(g.tuning, 0)
  assert.equal(g.arp, 'off')
  assert.equal(g.volMin, g.volMax, 'the reach picks the fret, not the volume')
  const set = st => Object.fromEntries(g.stances[st].set.map(o => [o.key, o.value]))
  for (const st of ['idle', 'walk', 'run']) assert.deepEqual(set(st), {}, st)
  for (const st of ['crouch', 'crouchWalk', 'crouchRun']) assert.deepEqual(set(st), { pellets: 2 }, st)
  assert.deepEqual(set('brood'), { pellets: 3 })
  for (const st of ['jump', 'fly', 'glide']) assert.deepEqual(set(st), { pellets: 4, pick: 0.25 }, st)
  assert.deepEqual(set('slide'), { pellets: 4, strum: 0 })
  for (const st of S.STANCES) assert.equal(g.stances[st].dyn, 'f', st)
  // Dedilhado and Afinação: every item has them, a stance may change them
  assert.ok(S.STANCE_PARAMS.includes('pick'))
  assert.ok(S.STANCE_PARAMS.includes('tuning'))
  const pick = ITEM_PARAM_META.find(m => m.key === 'pick'), tun = ITEM_PARAM_META.find(m => m.key === 'tuning')
  assert.deepEqual([pick.min, pick.max, pick.step], [0, 1, 0.125])
  assert.deepEqual([tun.min, tun.max], [0, G.GUITAR_TUNINGS.length - 1])
  for (const id of I.INSTRUMENT_IDS) { assert.equal(typeof DEFAULT_ITEMS[id].pick, 'number', id); assert.equal(typeof DEFAULT_ITEMS[id].tuning, 'number', id) }
  // the note values the panels offer
  assert.deepEqual(G.PICKS.map(p => p.value), [0, 0.125, 0.25, 0.5, 1])
  assert.equal(G.pickName(0.25), 'Semicolcheia')
  assert.equal(G.pickName(0.3), '0.3')
})

test('a Violão saved before its scale takes the neck and the stances; the rest of it stays', () => {
  const old = structuredClone(DEFAULT_ITEMS.guitar)
  delete old.tuning; delete old.pick
  Object.assign(old, { scales: ['spiral', 'hang'], pellets: 3, arp: 'up', pitchSet: 'chord', volMin: 0.3, damage: 77 })
  old.stances = S.defaultStances()
  const back = I.itemsOver({ guitar: old }).guitar
  assert.deepEqual(back.scales, ['guitar'])
  assert.equal(back.pellets, 1)
  assert.equal(back.arp, 'off')
  assert.equal(back.pitchSet, 'scale')
  assert.equal(back.volMin, 1)
  assert.deepEqual(back.stances, DEFAULT_ITEMS.guitar.stances)
  assert.equal(back.damage, 77)
  assert.equal(back.tuning, 0)
  // saved since: what it says is kept
  const mine = structuredClone(DEFAULT_ITEMS.guitar)
  Object.assign(mine, { scales: ['guitar', 'spiral'], tuning: 3, pellets: 2 })
  const kept = I.itemsOver({ guitar: mine }).guitar
  assert.deepEqual([...kept.scales].sort(), ['guitar', 'spiral'])
  assert.equal(kept.tuning, 3)
  assert.equal(kept.pellets, 2)
  assert.equal(I.itemsOver({ guitar: { ...mine, tuning: 99 } }).guitar.tuning, G.GUITAR_TUNINGS.length - 1)
})

// ---------- in the hands ----------
const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, rate: 20 }
function playing(patch = {}) {
  const c = createCombat(), played = []
  c.setItems({ ...DEFAULT_ITEMS, guitar: { ...DEFAULT_ITEMS.guitar, ...QUIET, ...patch } })
  c.give('guitar')
  c.setMusicOut({ note: (voice, midi, at, len, vel) => { played.push({ voice, midi: Math.round(midi), at, vel }) }, hold: () => ({ setPitch() {}, setVolume() {}, stop() {} }), drum() {} })
  const ctl = (fire, pressed, moves) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...(moves ? { moves: { ...S.NO_MOVES, ...moves } } : {}) })
  let at = aim(0, 0)
  const step = (body, fire, pressed = fire, moves, dt = 0.016) => {
    c.setAimReach(at.reach, 'point')
    c.step(dt, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, at.angle, ctl(fire, pressed, moves), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  }
  // Atirar pressed on a rung in a stance; then let go until every note has left
  const shot = (body, string = 0, fret = 0, moves) => {
    at = aim(string, fret)
    played.length = 0
    step(body, true, true, moves)
    const out = played.slice()
    for (let k = 0; k < 60; k++) step(body, false, false, moves, 0.05)
    return out
  }
  const flying = () => c.bullets.filter(b => b.note).length
  return { c, played, step, shot, flying, aimAt: (string, fret) => { at = aim(string, fret) } }
}
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`)
const AIR = { state: 'jump', grounded: false, vy: -100 }

test('in the hands: one note standing, two crouched, three brooding, four in the air and sliding, all as loud', () => {
  const { c, shot } = playing()
  const s = scale(), d = DEFAULT_ITEMS.guitar
  const want = (string, fret, n) => s.cluster(c.music, { ...aim(string, fret), set: d.pitchSet, octave: d.octave, span: d.span, tuning: 0 }, n)
  const notes = out => out.map(o => o.midi)
  const idle = shot({ state: 'idle' }, 1, 2)
  assert.deepEqual(notes(idle), want(1, 2, 1))
  assert.equal(idle[0].voice, 'guitar')
  assert.deepEqual(notes(shot({ state: 'walk', vx: 60 }, 2, 0)), want(2, 0, 1))
  assert.deepEqual(notes(shot({ state: 'run', vx: 300 }, 2, 4)), want(2, 4, 1))
  const crouch = shot({ state: 'crouch' }, 1, 2)
  assert.deepEqual(notes(crouch), want(1, 2, 2))
  assert.equal(shot({ state: 'crouch', vx: 60 }, 1, 2).length, 2)
  const brood = shot({ state: 'brood' }, 1, 2)
  assert.deepEqual(notes(brood), want(1, 2, 3))
  const jump = shot(AIR, 1, 2)
  assert.deepEqual(notes(jump), want(1, 2, 4))
  assert.equal(shot({ state: 'fly', grounded: false, vy: -100 }, 1, 2).length, 4)
  assert.equal(shot({ state: 'fly', grounded: false, vy: 60 }, 1, 2).length, 4, 'gliding')
  const slide = shot({ state: 'slide', vx: 400 }, 1, 2)
  assert.deepEqual(notes(slide), want(1, 2, 4))
  // one volume: no stance is louder, nor is the aim farther away
  const vel = idle[0].vel
  for (const out of [crouch, brood, jump, slide]) for (const o of out) near(o.vel, vel)
  near(shot({ state: 'idle' }, 4, 6)[0].vel, vel)
  near(shot({ state: 'idle' }, 4, 0)[0].vel, vel)
})

test('Dedilhado: in the air the four notes leave one by one a sixteenth apart, a thirty-second with Correr held', () => {
  const { c, played, step, shot, flying, aimAt } = playing()
  const spb = c.music.secondsPerBeat()
  const jump = shot(AIR, 0, 1)
  assert.equal(jump.length, 4, 'the four sounds are scheduled at the press')
  jump.forEach((o, k) => near(o.at - jump[0].at, k * spb / 4, `note ${k}`))
  assert.ok(jump[1].midi > jump[0].midi, 'the bass first')
  // Correr held: half the gap
  const fast = shot(AIR, 0, 1, { run: true })
  fast.forEach((o, k) => near(o.at - fast[0].at, k * spb / 8))
  // sliding: the four together (not even strummed)
  const slide = shot({ state: 'slide', vx: 400 }, 0, 1)
  slide.forEach(o => near(o.at, slide[0].at))
  // crouched and brooding: the item's own strum, far shorter than a sixteenth
  const brood = shot({ state: 'brood' }, 0, 1)
  brood.forEach((o, k) => near(o.at - brood[0].at, k * DEFAULT_ITEMS.guitar.strum))
  assert.ok(DEFAULT_ITEMS.guitar.strum < spb / 8)
  // the notes themselves fly one by one too, each when its sound plays
  for (let k = 0; k < 400 && flying(); k++) step({ state: 'idle' }, false, false, undefined, 0.05)
  assert.equal(flying(), 0)
  aimAt(0, 1); played.length = 0
  const gap = spb / 4, dt = gap / 4
  step(AIR, true, true, undefined, dt)
  assert.equal(played.length, 4)
  assert.equal(flying(), 1, 'the first leaves at the press')
  const seen = [1]
  for (let k = 0; k < 16; k++) { step(AIR, false, false, undefined, dt); seen.push(flying()) }
  assert.deepEqual([...new Set(seen)], [1, 2, 3, 4], 'then one more each gap')
  assert.ok(seen.indexOf(2) >= 3 && seen.indexOf(2) <= 5, `the second about a gap later (${seen.indexOf(2)})`)
  assert.ok(seen.indexOf(4) >= 11 && seen.indexOf(4) <= 13, `the fourth three gaps later (${seen.indexOf(4)})`)
  // each flying note is its own: the chord's four, low to high as they left
  const midis = c.bullets.filter(b => b.note).map(b => Math.round(b.note.midi))
  assert.deepEqual([...midis].sort((a, b) => a - b), played.map(o => o.midi).sort((a, b) => a - b))
})

test('Dedilhado on any instrument: its own item\'s number, off by default', () => {
  const c = createCombat(), played = []
  c.setItems({ ...DEFAULT_ITEMS, balalaika: { ...DEFAULT_ITEMS.balalaika, ...QUIET, stances: S.defaultStances(), pellets: 3, pick: 0.5, strum: 0.01 } })
  c.give('balalaika')
  c.setMusicOut({ note: (voice, midi, at) => { played.push(at) }, hold: () => ({ setPitch() {}, setVolume() {}, stop() {} }), drum() {} })
  c.setAimReach(1, 'point')
  c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire: true, firePressed: true, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  assert.equal(played.length, 3)
  played.forEach((at, k) => near(at - played[0], k * c.music.secondsPerBeat() / 2))
  near(G.pickGap(0.25, 0.5), 0.125)
  near(G.pickGap(0.25, 0.5, true), 0.0625)
  assert.equal(G.pickGap(0, 0.5), 0)
})

test('Afinação: the item\'s, a stance\'s, and a game event\'s over both', () => {
  const s = scale(), d = DEFAULT_ITEMS.guitar
  const note = (c, string, fret, t) => s.noteFor(c.music, { ...aim(string, fret), set: d.pitchSet, octave: d.octave, span: d.span, tuning: t })
  const dadgad = tuning('dadgad'), openG = tuning('openG')
  // the second string: a fourth over the lowest in the standard tuning, a fifth in DADGAD
  const std = playing()
  assert.notEqual(note(std.c, 1, 0, 0), note(std.c, 1, 0, dadgad), 'the zone of the test tells the tunings apart')
  assert.equal(std.shot({ state: 'idle' }, 1, 0)[0].midi, note(std.c, 1, 0, 0))
  const alt = playing({ tuning: dadgad })
  assert.equal(alt.shot({ state: 'idle' }, 1, 0)[0].midi, note(alt.c, 1, 0, dadgad))
  // by stance: Open G only while crouched
  const stances = structuredClone(d.stances)
  stances.crouch.set.push({ key: 'tuning', value: openG })
  const by = playing({ stances })
  assert.equal(by.shot({ state: 'idle' }, 1, 0)[0].midi, note(by.c, 1, 0, 0))
  assert.equal(by.shot({ state: 'crouch' }, 1, 0)[0].midi, note(by.c, 1, 0, openG))
  assert.notEqual(note(by.c, 1, 0, 0), note(by.c, 1, 0, openG))
  // a game event: over the item's own until taken back
  try {
    G.setTuningEvent('dadgad')
    assert.equal(G.tuningNow('guitar', 0), dadgad)
    assert.equal(std.shot({ state: 'idle' }, 1, 0)[0].midi, note(std.c, 1, 0, dadgad))
    G.setTuningEvent('openG', 'guitar')
    assert.equal(G.tuningNow('guitar', 0), openG, 'the instrument\'s own event first')
    assert.equal(G.tuningNow('other', 2), dadgad)
    G.setTuningEvent(null, 'guitar')
    assert.equal(G.tuningNow('guitar', 0), dadgad)
    G.setTuningEvent(null)
    assert.equal(G.tuningNow('guitar', 5), 5)
    G.setTuningEvent(3)
    assert.equal(G.tuningNow('guitar', 0), 3)
    G.setTuningEvent('nope')
    assert.equal(G.tuningNow('guitar', 0), 0, 'a tuning that is none: the item\'s own')
  } finally { G.clearTuningEvents() }
  assert.equal(std.shot({ state: 'idle' }, 1, 0)[0].midi, note(std.c, 1, 0, 0))
})

test('in the hands with Sustain: each half of a rung starts its own note and slides continuously both ways on both sides', () => {
  for (const right of [true, false]) {
    const c = createCombat(), held = []
    c.setItems({ ...DEFAULT_ITEMS, guitar: { ...DEFAULT_ITEMS.guitar, ...QUIET, sustain: true, legato: true, slideMax: 2 } })
    c.give('guitar')
    c.setMusicOut({
      note() {},
      hold: (voice, midi) => { const h = { voice, midi, pitch: [] }; held.push(h); return { setPitch: m => h.pitch.push(m), setVolume() {}, stop() {} } },
      drum() {},
    })
    const [r0, r1] = fretRing(0, 7, G.GUITAR_NUT), reach = (r0 + r1) / 2
    const step = (fire, pressed, half) => {
      c.setAimReach(reach, 'point')
      c.step(0.016, { x: 0, y: 0, face: right ? 1 : -1, scale: 1, grounded: true, state: 'idle', vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, G.guitarHalfAngle(0, half, right), { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    }
    // start in half 0, slide up to half 1 (+1 semitone with chromatic=1), then back to half 0
    step(true, true, 0)
    const base = held[0].midi
    step(true, false, 1)
    step(true, false, 0)
    assert.equal(held.length, 1, 'same rung: no retrigger')
    near(held[0].pitch[0], base + 1)
    near(held[0].pitch[1], base)
    // release, then start in half 1 (base + 1) and slide down to half 0 (base)
    step(false, false, 1)
    step(true, true, 1)
    assert.equal(held.length, 2)
    assert.equal(held[1].midi, base + 1)
    step(true, false, 0)
    near(held[1].pitch[0], base)
  }
})

// the reload: strokes on muted strings in rhythm (lib/pigchicken/guitar-mute.ts), Recarregar turning the arpeggiator
test('the Violão reloads with muted strokes on the zone\'s sixteenths, not with notes; Recarregar turns its arpeggiator', () => {
  const M = loadTs('lib/pigchicken/guitar-mute.ts')
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, -1].map(s => M.muteStroke(s)), ['accent', null, null, 'ghost', 'mute', null, null, 'ghost', 'accent', 'ghost'])
  assert.equal(M.muteStroke(1, true), 'ghost', 'the first sixteenth of a reload always sounds')
  assert.equal(M.muteStroke(4, true), 'mute')
  const c = createCombat(), played = []
  c.setItems({ ...DEFAULT_ITEMS, guitar: { ...DEFAULT_ITEMS.guitar, ...QUIET, autoReload: false } })
  c.give('guitar')
  c.setMusicOut({ note: (voice, midi) => { played.push({ voice, midi }) }, hold: () => ({ setPitch() {}, setVolume() {}, stop() {} }), drum() {} })
  const step = (more = {}) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...more }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  for (let k = 0; k < 30; k++) step()
  // Recarregar: the arpeggiator's next option is asked for, and nothing reloads (even with a shot spent)
  c.held.ammo = 10
  c.arpTurns.length = 0
  step({ reload: true }); step()
  assert.deepEqual(c.arpTurns, ['guitar'])
  assert.equal(c.reloading, 0)
  assert.equal(I.arpOnReload(DEFAULT_ITEMS.guitar), true)
  assert.equal(I.arpOnReload(DEFAULT_ITEMS.pistol), false)
  assert.equal(I.arpOnReload(DEFAULT_ITEMS.grandpiano), false, 'not a fixed instrument')
  // empty, Atirar reloads it even with Recarrega sozinho off (an instrument has no Recarregar of its own)
  c.held.ammo = 0
  c.sounds.length = 0; played.length = 0
  step({ fire: true, firePressed: true }); step()
  assert.ok(c.reloading > 0)
  // two beats of reload: the pattern's strokes on the sixteenths, a sound each, and no note of the guitar
  const beats = 2, frames = Math.round(beats * c.music.secondsPerBeat() / 0.016)
  for (let k = 0; k < frames; k++) step()
  const strokes = c.sounds.filter(s => s.kind.startsWith('mute'))
  assert.ok(strokes.length >= 4 && strokes.length <= 6, `strokes: ${strokes.map(s => s.kind)}`)
  assert.ok(strokes.some(s => s.kind === 'muteAccent') && strokes.some(s => s.kind === 'muteStroke') && strokes.some(s => s.kind === 'muteGhost'))
  assert.equal(played.filter(p => p.voice === 'guitar').length, 0, 'no guitar note while it reloads')
  // reloaded (or stopped): the strokes stop
  c.held.ammo = DEFAULT_ITEMS.guitar.mag
  step({ fire: true, firePressed: true })
  for (let k = 0; k < 10; k++) step()
  c.sounds.length = 0
  for (let k = 0; k < frames; k++) step()
  assert.equal(c.sounds.filter(s => s.kind.startsWith('mute')).length, 0)
})

test('Recarregar still reloads a gun', () => {
  const c = createCombat()
  c.give('pistol')
  const step = (more = {}) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...more }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  for (let k = 0; k < 30; k++) step()
  c.held.ammo = 1
  step({ reload: true }); step()
  assert.ok(c.reloading > 0)
  assert.equal(c.arpTurns.length, 0)
})
