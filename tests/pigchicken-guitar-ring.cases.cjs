// The Violão horizontal: the neck bent round her (a ring per string, the lowest the outermost, the frets clockwise from
// straight down), the chord each stance plays on the fret aimed at (a note a crotchet, all at once running), the cells
// that flash with their notes, the aim dragged in Nota única on both necks and the sheets saved before.
// docs/mechanics/patio/guitar-ring.md
const assert = require('node:assert/strict')
const test = require('node:test')
const { loadTs } = require('./helpers/music.cjs')
const R = loadTs('lib/pigchicken/guitar-ring.ts')
const G = loadTs('lib/pigchicken/guitar.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const I = loadTs('lib/pigchicken/items.ts')
const { fretRing } = loadTs('lib/pigchicken/harpejji.ts')
const { INSTRUMENT_SCALES } = loadTs('lib/pigchicken/instrument-scales.ts')
const { createConductor } = loadTs('lib/pigchicken/music.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = I
const ring = INSTRUMENT_SCALES.guitarRing, music = createConductor()
const aim = (string, fret) => { const [a, b] = R.ringFretEdges(fret, 12), [r0, r1] = R.ringStringEdges(string, 6); return { angle: (a + b) / 2, reach: (r0 + r1) / 2 } }
const q = (string, fret, more = {}) => ({ ...aim(string, fret), set: 'scale', octave: -1, span: 2, chordType: 1, ...more })

test('the neck round her: the lowest string outside, the highest near her, the frets clockwise from straight down', () => {
  for (let s = 0; s < 6; s++) for (let f = 0; f < 12; f++) {
    assert.equal(ring.cellAt(music, q(s, f)), `o${s}:${f}`)
    // the same notes as the vertical neck's: E2 A2 D3 G3 B3 E4 and a semitone a fret
    assert.equal(ring.noteFor(music, q(s, f)), [40, 45, 50, 55, 59, 64][s] + f)
  }
  assert.equal(ring.touch({ angle: 0, reach: 1 }).string, 0)
  assert.equal(ring.touch({ angle: 0, reach: 0 }).string, 5, 'right on her: the highest')
  // (screen angles: π/2 down, π left, -π/2 up, 0 right)
  assert.deepEqual([Math.PI / 2 + 0.01, Math.PI + 0.01, -Math.PI / 2 + 0.01, 0.01, Math.PI / 2 - 0.01].map(a => ring.touch({ angle: a, reach: 1 }).fret), [0, 3, 6, 9, 11])
  assert.equal(ring.touch({ angle: 0.01, reach: 0.3, free: true }).string, 0, 'the keys: the lowest string')
  assert.ok(ring.ties(music, q(2, 5), 'o2:1') && !ring.ties(music, q(2, 5), 'o3:5'))
  assert.ok(Math.abs(ring.glideNote(music, q(2, 5)) - 55) < 1e-6)
})

test('the kinds of chord over the note aimed at, the root first; their cells are on the neck', () => {
  const C = R.CHORD, root = 48 // the 3rd fret of the A string: C3
  const over = t => ring.chord(music, q(1, 3, { chordType: t })).map(m => m - root)
  assert.deepEqual(over(C.one), [0])
  assert.deepEqual(over(C.major), [0, 4, 7])
  assert.deepEqual(over(C.minor), [0, 3, 7])
  assert.deepEqual(over(C.dim), [0, 3, 6, 9])
  assert.deepEqual(over(C.sixNine), [0, 4, 7, 9, 14])
  assert.deepEqual(over(C.sus4), [0, 5, 7])
  assert.equal(ring.chordName(music, q(1, 3, { chordType: C.sixNine })), 'C6/9')
  assert.equal(ring.chordName(music, q(1, 3, { chordType: C.minor })), 'Cm')
  const major = [0, 2, 4, 5, 7, 9, 11]
  assert.deepEqual(R.chordNotesOf(C.key, major, 0, 48), [0, 4, 7])
  assert.deepEqual(R.chordNotesOf(C.key, major, 0, 50), [0, 3, 7], 'D in C major')
  assert.equal(R.chordSuffix(C.key, R.chordNotesOf(C.key, major, 0, 59)), '°')
  // every chord on every fret: its notes once each, on the string aimed at, a fret a semitone (round past the nut)
  const cells = ring.layout(music, q(0, 0)).cells
  for (let t = 0; t < R.CHORD_TYPES.length; t++) for (let s = 0; s < 6; s++) for (let f = 0; f < 12; f++) {
    const notes = ring.chord(music, q(s, f, { chordType: t })), at = ring.cellsOf(music, q(s, f), notes)
    assert.equal(new Set(notes).size, R.chordSize(t))
    assert.equal(at[0], s * 12 + f)
    assert.deepEqual(at, notes.map(m => s * 12 + (f + m - notes[0]) % 12))
    at.forEach((i, k) => assert.equal((notes[k] - cells[i].midi) % 12, 0))
  }
  // Notas cromáticas off: the chord stays in the zone's scale
  for (const m of ring.chord(music, q(1, 3, { chordType: C.dim, snap: true }))) assert.equal(music.snap(m), m)
})

// ---------- in the hands ----------
const QUIET = { chordType: R.CHORD.major, quantize: false, aimAssist: 0, tremolo: 0, rate: 20 }
function playing(patch = {}, scale = 1) {
  const c = createCombat(), played = []
  c.setItems({ ...DEFAULT_ITEMS, guitar: { ...DEFAULT_ITEMS.guitar, ...QUIET, ...patch } })
  c.give('guitar'); c.held.scale = scale
  c.setMusicOut({ note: (voice, midi, at) => { const n = { midi: Math.round(midi), at, stopped: false }; played.push(n); return { setPitch() {}, setVolume() {}, stop() { n.stopped = true } } }, hold: () => ({ setPitch() {}, setVolume() {}, stop() {} }), drum() {} })
  let at = aim(1, 3), was = false
  const step = (fire, body = {}, run = false, dt = 0.016) => {
    c.setAimReach(at.reach, 'point')
    c.step(dt, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, at.angle, { fire, firePressed: fire && !was, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, moves: { ...S.NO_MOVES, run } }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    was = fire
  }
  return { c, played, step, aimAt: a => { at = a }, flying: () => c.bullets.filter(b => b.note).length }
}
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg ?? ''} ${a} ≠ ${b}`)

test('standing: the major chord, a note a crotchet; each one flies and its cell flashes when it sounds', () => {
  const g = playing(), spb = g.c.music.secondsPerBeat()
  assert.equal(g.c.scale.id, 'guitarRing')
  g.step(true)
  assert.deepEqual(g.played.map(n => n.midi), [48, 52, 55])
  g.played.forEach((n, i) => near(n.at, i * spb))
  assert.equal(g.flying(), 1)
  const lit = () => g.c.ringFlashes.filter(f => f.age >= 0).length, all = g.c.ringFlashes.length
  assert.equal(all, 3)
  assert.equal(lit(), 1)
  const count = Math.ceil(spb / 0.016) + 1
  for (let k = 0; k < count; k++) g.step(false)
  assert.equal(g.c.bullets.filter(b => b.note).length >= 1, true)
  assert.equal(g.c.ringFlashes.filter(f => f.age < 0).length, 1, 'the second one sounded')
  for (let k = 0; k < count * 3 + 40; k++) g.step(false)
  assert.equal(g.c.ringFlashes.length, 0)
  assert.ok(g.played.every(n => !n.stopped))
})

test('running: the whole chord at once; each stance has its own', () => {
  const g = playing()
  g.step(true, { state: 'run', vx: 300 }, true)
  assert.deepEqual(g.played.map(n => [n.midi - 48, n.at]), [[0, 0], [4, 0], [7, 0], [10, 0]])
  assert.equal(g.flying(), 4)
  assert.equal(g.c.ringFlashes.filter(f => f.age >= 0).length, 4)
  const chord = (body, run) => { const h = playing({ chordType: DEFAULT_ITEMS.guitar.chordType }); h.step(true, body, run); return { notes: h.played.map(n => n.midi - 48), spread: h.played.at(-1).at > 0 } }
  assert.deepEqual(chord({ state: 'walk', vx: 100 }), { notes: [0], spread: false }, 'walking: a note alone, like standing')
  assert.equal(DEFAULT_ITEMS.guitar.chordType, R.CHORD.one)
  assert.deepEqual(chord({ state: 'crouch' }), { notes: [0, 3, 7], spread: true })
  assert.deepEqual(chord({ state: 'fly', grounded: false, vy: -100 }), { notes: [0, 3, 7, 10], spread: true })
  assert.deepEqual(chord({ state: 'fly', grounded: false, vy: -100 }, true), { notes: [0, 3, 7, 10], spread: false }, 'Correr held in the air')
})

test('running, a drag brushes the chord: toward her or clockwise low to high, the other way high to low', () => {
  assert.deepEqual([['o0:3', 'o1:3'], ['o4:3', 'o2:9'], ['o1:3', 'o1:5'], ['o1:5', 'o1:3'], ['o1:11', 'o1:0'], ['o1:0', 'o1:11'], ['s1:2', 'o1:3'], ['o1:3', 'o1:3']].map(([a, b]) => R.ringBrush(a, b, 12)), [1, -1, 1, -1, 1, -1, 0, 0])
  const run = [{ state: 'run', vx: 300 }, true]
  const drag = (from, to) => {
    const g = playing()
    g.aimAt(from); g.step(true, ...run); for (let k = 0; k < 10; k++) g.step(true, ...run)
    assert.ok(g.played.every(n => n.at === 0), 'the press: all at once')
    const was = g.played.length
    g.aimAt(to); g.step(true, ...run)
    const notes = g.played.slice(was)
    assert.equal(notes.length, 4)
    notes.forEach((n, i) => near(n.at, i * R.RING_BRUSH))
    assert.equal(g.c.ringFlashes.filter(f => f.age < 0).length, 3, 'each cell with its note')
    return notes.map(n => n.midi)
  }
  const up = drag(aim(0, 3), aim(1, 3)), down = drag(aim(2, 3), aim(1, 3))
  assert.deepEqual(up, [48, 52, 55, 58])
  assert.deepEqual(down, [58, 55, 52, 48])
  // standing, a drag is still a note a crotchet
  const g = playing(); g.step(true); for (let k = 0; k < 10; k++) g.step(true)
  g.aimAt(aim(0, 3)); g.step(true)
  near(g.played.at(-1).at, 2 * g.c.music.secondsPerBeat())
})

test('the reference: major 4 and 3 frets, minor 3 and 4, 7M 4-3-4, 7 4-3-3, m7 3-4-3, diminished 3-3-3, along one string', () => {
  const C = R.CHORD, frets = t => ring.cellsOf(music, q(2, 0), ring.chord(music, q(2, 0, { chordType: t }))).map(i => i - 2 * 12)
  assert.deepEqual([C.major, C.minor, C.majorSeven, C.seven, C.minorSeven, C.dim].map(frets), [[0, 4, 7], [0, 3, 7], [0, 4, 7, 11], [0, 4, 7, 10], [0, 3, 7, 10], [0, 3, 6, 9]])
  const used = new Set([C.one, C.major, C.minor, C.majorSeven, C.seven, C.minorSeven, C.dim])
  for (const id of ['guitar', 'ebass']) for (const st of S.STANCES) assert.ok(used.has(DEFAULT_ITEMS[id].stances[st].set.find(e => e.key === 'chordType')?.value ?? DEFAULT_ITEMS[id].chordType), `${id} ${st}`)
  // fewer frets than an octave: a letter the string does not have shows on another
  const was = ring.shape
  ring.shape = { ...was, guitarFrets: 5 }
  const at = ring.cellsOf(music, q(0, 0), [40, 44, 47]), cells = ring.layout(music, q(0, 0)).cells
  assert.deepEqual(at.map(i => cells[i].midi % 12), [4, 8, 11])
  ring.shape = was
})

test('the diminished is the slide\'s; crouched, still or running, the minor', () => {
  for (const id of ['guitar', 'ebass']) assert.deepEqual(['slide', 'crouch', 'crouchRun'].map(st => DEFAULT_ITEMS[id].stances[st].set.find(e => e.key === 'chordType').value), [R.CHORD.dim, R.CHORD.minor, R.CHORD.minor], id)
})

test('running, the notes fly as far apart as their frets', () => {
  const g = playing()
  g.step(true, { state: 'run', vx: 300 }, true)
  const by = g.c.bullets.filter(b => b.note).sort((a, b) => a.note.midi - b.note.midi).map(b => Math.atan2(b.vy, b.vx) * 180 / Math.PI)
  const mid = (aim(1, 3).angle * 180 / Math.PI + 540) % 360 - 180
  ;[0, 4, 7, 10].forEach((f, i) => { const off = (by[i] - mid + 540) % 360 - 180; assert.ok(Math.abs(off - (f - 5) * R.RING_FAN) < 1e-6, `${f}: ${off}`) })
})

test('another chord, or another scale, calls off the notes still to come', () => {
  const g = playing()
  g.step(true); for (let k = 0; k < 5; k++) g.step(false)
  g.aimAt(aim(0, 5)); g.step(true)
  assert.deepEqual(g.played.slice(0, 3).map(n => n.stopped), [false, true, true])
  assert.deepEqual(g.played.slice(3).map(n => n.stopped), [false, false, false])
  assert.equal(g.c.ringFlashes.filter(f => f.age < 0).length, 2)
  g.c.held.scale = 0; g.step(false)
  assert.deepEqual(g.played.slice(3).map(n => n.stopped), [false, true, true])
  assert.equal(g.c.ringFlashes.length, 0)
})

test('Nota única: Atirar held and dragged plays each cell it goes into, on both necks; still, or another mode, it does not', () => {
  const vertical = (string, fret) => { const [a, b] = fretRing(fret, 12, G.GUITAR_NUT); return { angle: G.guitarStringAngle(string), reach: (a + b) / 2 } }
  const wait = g => { for (let k = 0; k < 10; k++) g.step(true) }
  const v = playing({}, 0)
  v.aimAt(vertical(1, 3)); v.step(true); wait(v)
  assert.deepEqual(v.played.map(n => n.midi), [48], 'held still: once')
  v.aimAt(vertical(1, 5)); wait(v); v.aimAt(vertical(2, 5)); wait(v)
  assert.deepEqual(v.played.map(n => n.midi), [48, 50, 55], 'another fret, another string')
  v.step(false); v.aimAt(vertical(3, 5)); v.step(false)
  assert.equal(v.played.length, 3, 'let go: nothing')
  const h = playing()
  h.step(true); wait(h); h.aimAt(aim(1, 5)); wait(h); h.aimAt(aim(0, 5)); wait(h)
  assert.deepEqual(h.played.filter((_, i) => i % 3 === 0).map(n => n.midi), [48, 50, 45])
  // a hand trembling on the line between two cells does not repeat them
  const t = playing({}, 0)
  t.aimAt(vertical(1, 3)); t.step(true); wait(t)
  for (let k = 0; k < 7; k++) { t.aimAt(vertical(1, k % 2 ? 3 : 4)); t.step(true) }
  assert.equal(t.played.length, 2)
  const other = playing({ scales: ['primary'] }, 0)
  other.step(true); wait(other); other.aimAt({ angle: -1.2, reach: 0.9 }); wait(other)
  assert.equal(other.played.length, 1, 'another scale: one note a press, as before')
})

test('the arpeggiator: Repetir repeats the aim\'s note alone, a pattern walks only the notes of the stance\'s chord', () => {
  const r = playing({ arp: 'repeat', arpBeat: 4 })
  for (let k = 0; k < 60; k++) r.step(true, { state: 'crouch' })
  assert.ok(r.played.length >= 4)
  assert.deepEqual([...new Set(r.played.map(n => n.midi - 48))], [0])
  assert.equal(r.c.ringFlashes.every(f => f.cell === 12 + 3), true)
  const walked = (arp, body, run) => { const h = playing({ arp, arpBeat: 4, chordType: R.CHORD.one }); for (let k = 0; k < 160; k++) h.step(true, body, run); return h.played.map(n => n.midi - 48) }
  for (const arp of ['up', 'down', 'updown', 'random', 'phrase']) {
    for (const body of [{}, { state: 'walk', vx: 100 }]) assert.deepEqual([...new Set(walked(arp, body))], [0], `${arp}: standing or walking, one note`)
    assert.deepEqual([...new Set(walked(arp, { state: 'crouch' }))].sort((a, b) => a - b), [0, 3, 7], `${arp} crouched: the minor`)
    assert.deepEqual([...new Set(walked(arp, { state: 'run', vx: 300 }, true))].sort((a, b) => a - b), [0, 4, 7, 10], `${arp} running: the seventh`)
  }
  const up = playing({ arp: 'up', arpBeat: 4 })
  for (let k = 0; k < Math.round(up.c.music.secondsPerBeat() * 1.2 / 0.016); k++) up.step(true)
  assert.deepEqual(up.played.slice(0, 4).map(n => n.midi - 48), [0, 4, 7, 0])
})

test('a sheet saved before: the scale comes beside the Violão\'s and each stance takes its chord; saved since, it is kept', () => {
  const old = structuredClone(DEFAULT_ITEMS.guitar)
  delete old.chordType
  old.scales = ['guitar']; old.damage = 77
  for (const st of S.STANCES) old.stances[st].set = old.stances[st].set.filter(e => e.key !== 'chordType')
  old.stances.brood.set = [{ key: 'pellets', value: 4 }]
  const back = I.itemsOver({ guitar: old }).guitar
  assert.deepEqual(back.scales, ['guitar', 'guitarRing'])
  assert.equal(back.damage, 77)
  assert.equal(back.chordType, R.CHORD.one)
  assert.deepEqual(back.stances.walk, DEFAULT_ITEMS.guitar.stances.walk)
  assert.deepEqual(back.stances.brood.set, [{ key: 'pellets', value: 4 }, { key: 'chordType', value: R.CHORD.majorSeven }])
  // the chords the stances first had, untouched: today's; with one changed, all kept
  const first = { walk: 3, run: 10, brood: 14, crouch: 4, crouchWalk: 12, crouchRun: 13, glide: 11, jump: 8, fly: 9, slide: 6 }
  for (const id of ['guitar', 'ebass']) {
    const was = structuredClone(DEFAULT_ITEMS[id])
    was.chordType = R.CHORD.major
    for (const st in first) was.stances[st].set = S.withStanceSet(was.stances[st].set, 'chordType', first[st])
    const now = I.itemsOver({ [id]: was })[id]
    assert.deepEqual([now.stances, now.chordType], [DEFAULT_ITEMS[id].stances, R.CHORD.one])
    was.stances.jump.set.find(e => e.key === 'chordType').value = 7
    assert.deepEqual(I.itemsOver({ [id]: was })[id].stances, was.stances)
  }
  const mine = { ...structuredClone(DEFAULT_ITEMS.guitar), scales: ['guitar'], chordType: 5 }
  assert.deepEqual(I.itemsOver({ guitar: mine }).guitar.scales, ['guitar'])
  assert.equal(I.itemsOver({ guitar: mine }).guitar.chordType, 5)
})

test('the debug line: on the horizontal neck the chord, on the vertical one its own numbers', () => {
  const L = loadTs('lib/pigchicken/stance-labels.ts'), t = s => s
  const now = { run: false, mute: 0, valve: 0, toot: false, dynamic: 'f' }
  assert.deepEqual(L.stanceModifiers(DEFAULT_ITEMS.guitar, 'jump', { ...now, ring: true }, t), ['Acorde: Maior'])
  assert.ok(!L.stanceModifiers(DEFAULT_ITEMS.guitar, 'jump', now, t).join().includes('Acorde'))
})
