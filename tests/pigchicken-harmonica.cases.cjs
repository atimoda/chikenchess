// The Harmônica: the Gaita scale (ten holes in a leque by how high the aim points, two rings by its reach: far she
// blows the zone's tonic chord, near she draws the scale's other notes), the held draw note bending only down, the
// breath spent blowing and given back drawing, blowing pushing her back and drawing pulling her forward, neighbouring
// holes as the stance's Notas simultâneas, the item as the plan set it and its recorded bank. docs/mechanics/patio/harmonica.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON } = loadTs('lib/pigchicken/items.ts')
const { INSTRUMENT_SCALES, HARMONICA_DEFAULT, HARMONICA_HOLES, harmonicaLayout } = loadTs('lib/pigchicken/instrument-scales.ts')
const { HARMONICA_BANK } = loadTs('lib/pigchicken/harmonica-samples.ts')
const { windFiles, windPick } = loadTs('lib/pigchicken/wind-samples.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { breathStep, slideBend, slideTo } = loadTs('lib/pigchicken/sustain-note.ts')
const { DEFAULT_SCALES } = loadTs('lib/pigchicken/scale-params.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const ROOT = path.join(__dirname, '..')
const UP = -Math.PI / 2, DOWN = Math.PI / 2
const zone = (root, scale, chordScale = scale) => ({ zone: { root, scale, chordScale }, degreeOf: () => 0, walk: m => m })
const cMajor = zone(60, 'major')
const q = (angle, reach, octave = 0) => ({ angle, reach, set: 'scale', octave, span: 2 })
// the angle that points at hole i (0 the lowest, pointing down … 9 the highest, pointing up), aiming right
const at = i => -Math.asin((i / (HARMONICA_HOLES - 1)) * 2 - 1)

test('Gaita in C major: the Richter tuning of a harmonica in C, blow far and draw near', () => {
  const s = INSTRUMENT_SCALES.harmonica
  assert.equal(s.label, 'Gaita')
  assert.equal(s.shape.blowFrom, HARMONICA_DEFAULT.blowFrom)
  assert.equal(DEFAULT_SCALES.harmonica.blowFrom, 0.5)
  const lay = s.layout(cMajor, { octave: 0 })
  assert.equal(lay.tonic, 60)
  // blow: C E G · C E G · C E G · C (C4 … C7)
  assert.deepEqual(lay.holes.map(h => h.blow), [60, 64, 67, 72, 76, 79, 84, 88, 91, 96])
  // draw: D F B · D F A · B D F A (the real hole 2 draws G, a chord note: here the F)
  assert.deepEqual(lay.holes.map(h => h.draw), [62, 65, 71, 74, 77, 81, 83, 86, 89, 93])
  // how high the aim points picks the hole; its reach the breath
  for (let i = 0; i < HARMONICA_HOLES; i++) assert.equal(s.holeAt(at(i)), i)
  assert.equal(s.holeAt(DOWN), 0)
  assert.equal(s.holeAt(UP), 9)
  // on her left the mirror, as the leque: the lowest hole up, the highest down
  for (let i = 1; i < HARMONICA_HOLES - 1; i++) assert.equal(s.holeAt(Math.PI + at(i)), i)
  assert.equal(s.holeAt(UP - 0.01), 0, 'up-left: the lowest')
  assert.equal(s.holeAt(DOWN + 0.01), 9, 'down-left: the highest')
  assert.equal(s.noteFor(cMajor, q(DOWN, 0.9)), 60)
  assert.equal(s.noteFor(cMajor, q(DOWN, 0.2)), 62)
  assert.equal(s.noteFor(cMajor, q(UP, 0.9)), 96)
  assert.equal(s.noteFor(cMajor, q(at(4), 0.49)), 77)
  assert.equal(s.noteFor(cMajor, q(at(4), 0.5)), 76)
  assert.equal(s.cellAt(cMajor, q(at(3), 0.2)), 'h3d')
  assert.equal(s.cellAt(cMajor, q(at(3), 0.8)), 'h3b')
  // the ring's stretch of reach (a held note's slide), which way it slides, whether it is breathing in
  assert.deepEqual(s.reachSpan(cMajor, q(0, 0.2)), [0, 0.5])
  assert.deepEqual(s.reachSpan(cMajor, q(0, 0.7)), [0.5, 1])
  assert.equal(s.slideWay(cMajor, q(0, 0.2)), 'down')
  assert.equal(s.slideWay(cMajor, q(0, 0.7)), 'off')
  assert.equal(s.inhale(cMajor, q(0, 0.2)), true)
  assert.equal(s.inhale(cMajor, q(0, 0.7)), false)
  // the other scales: both ways, never breathing in, no neighbouring cells
  for (const id of ['primary', 'registers', 'triple']) {
    const o = INSTRUMENT_SCALES[id]
    assert.equal(o.slideWay(cMajor, q(0, 0.2)), 'both')
    assert.equal(o.inhale(cMajor, q(0, 0.2)), false)
    assert.equal(o.cluster(cMajor, q(0, 0.2), 3), null)
  }
})

test('Gaita in other keys: tuned to the zone\'s tonic, the blow its tonic chord, the draw the scale\'s other notes', () => {
  // G major: the harmonica in G starts low, on G3
  const g = harmonicaLayout({ root: 67, scale: 'major', chordScale: 'major' }, 0)
  assert.equal(g.tonic, 55)
  assert.deepEqual(g.holes.slice(0, 4).map(h => h.blow), [55, 59, 62, 67])
  assert.deepEqual(g.holes.slice(0, 4).map(h => h.draw), [57, 60, 66, 69])
  // A minor: the blow chord is minor (A C E), the draw B D F G
  const am = harmonicaLayout({ root: 57, scale: 'minor', chordScale: 'minor' }, 0)
  assert.equal(am.tonic, 57)
  assert.deepEqual(am.holes.slice(0, 3).map(h => h.blow), [57, 60, 64])
  for (const h of am.holes) assert.ok(![0, 4, 9].includes(h.draw % 12), `draw ${h.draw} out of the A minor chord`)
  // a pentatonic zone (C major pentatonic): the blow C E G, the draw only D and A (the scale's notes out of the chord)
  const p = harmonicaLayout({ root: 60, scale: 'majorPenta', chordScale: 'major' }, 0)
  assert.deepEqual(p.holes.slice(0, 3).map(h => h.blow), [60, 64, 67])
  for (const h of p.holes) assert.ok([2, 9].includes(h.draw % 12), `draw ${h.draw}`)
  // the item's octave moves the whole harmonica
  assert.equal(harmonicaLayout({ root: 60, scale: 'major', chordScale: 'major' }, 1).tonic, 72)
  // every draw note goes up hole by hole, never under the one before
  for (const l of [g, am, p]) for (let i = 1; i < HARMONICA_HOLES; i++) assert.ok(l.holes[i].draw >= l.holes[i - 1].draw)
})

test('Notas simultâneas on the Gaita: neighbouring holes on the same breath, inside the ten', () => {
  const s = INSTRUMENT_SCALES.harmonica
  assert.deepEqual(s.cluster(cMajor, q(at(4), 0.9), 3), [79, 76, 72], 'holes 4, 5 and 6 blown')
  assert.deepEqual(s.cluster(cMajor, q(at(4), 0.2), 2), [81, 77], 'holes 5 and 6 drawn')
  assert.deepEqual(s.cluster(cMajor, q(DOWN, 0.9), 3), [67, 64, 60], 'at the bottom: holes 1, 2 and 3')
  assert.deepEqual(s.cluster(cMajor, q(UP, 0.9), 3), [96, 91, 88], 'at the top: holes 8, 9 and 10')
  assert.deepEqual(s.cluster(cMajor, q(at(4), 0.9), 1), [76])
})

test('a held draw note bends only down, as far as the aim moved either way; a blow note does not slide', () => {
  assert.equal(slideTo('both', 1.5), 1.5)
  assert.equal(slideTo('down', 1.5), -1.5)
  assert.equal(slideTo('down', -2), -2)
  assert.equal(slideTo('off', 1.5), 0)
  // moving out along the draw ring (0 … 0.5) from 0.25 to its edge: down the whole tone
  assert.equal(slideTo('down', slideBend(0.25, 0.5, 2, 0, 0.5)), -2)
  assert.equal(slideTo('down', slideBend(0.25, 0, 2, 0, 0.5)), -2)
})

test('breath: blowing spends it, drawing gives it back up to the whole', () => {
  // 20 in 5 s at Mezzo-piano: 4 a second
  assert.equal(breathStep(10, 20, 5, 'mp', 1), 6)
  assert.equal(breathStep(10, 20, 5, 'mp', 1, true), 14)
  assert.equal(breathStep(18, 20, 5, 'mp', 1, true), 20)
  assert.equal(breathStep(2, 20, 5, 'mp', 1), 0)
})

test('the Harmônica as the plan set it: pistol, Gaita, Nota sustentada with the Ligadura, 5 s of breath, recoil 120', () => {
  const d = DEFAULT_ITEMS.harmonica
  assert.ok(INSTRUMENT_IDS.includes('harmonica'))
  assert.equal(d.name, 'Harmônica')
  assert.equal(d.family, 'Palhetas livres')
  assert.equal(INSTRUMENT_WEAPON.harmonica, 'pistol')
  assert.equal(d.voice, 'harmonica')
  assert.equal(VOICE_LABELS.harmonica, 'Harmônica')
  assert.deepEqual(d.scales, ['harmonica'])
  assert.equal(d.instrument && d.sustain && d.legato, true)
  assert.equal(d.breath, 10)
  assert.equal(d.slideMax, 2)
  assert.equal(d.recoilPush, 120)
  assert.equal(d.pivotAt, 'mouth')
  assert.equal(shotClass('harmonica'), 'wind')
  assert.equal(shotClass(null, 'harmonica'), 'wind')
  // the stance table: the general rule's dynamics; three holes brooding, two crouched, one on the others
  const pellets = Object.fromEntries(Object.entries(d.stances).map(([s, r]) => [s, r.set.find(e => e.key === 'pellets')?.value ?? d.pellets]))
  assert.equal(pellets.brood, 3)
  assert.equal(pellets.crouch, 2)
  for (const s of ['crouchWalk', 'crouchRun', 'glide', 'idle', 'walk', 'run', 'jump', 'fly', 'slide']) assert.equal(pellets[s], 1, s)
})

test('recorded bank: the Special 20\'s ten blow notes in pp and mf, loops inside each file, under 1 MB', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples', HARMONICA_BANK.folder, 'manifest.json'), 'utf8'))
  assert.match(manifest.terms, /CC0/)
  const byFile = new Map(manifest.recordings.map(r => [r.file, r]))
  assert.deepEqual(Object.keys(HARMONICA_BANK.layers), ['pp', 'mf'])
  assert.deepEqual(HARMONICA_BANK.layers.pp.map(s => s.midi), [60, 64, 67, 72, 76, 79, 84, 88, 91, 96])
  assert.deepEqual(HARMONICA_BANK.layers.mf.map(s => s.midi), [60, 64, 72, 76, 79, 84, 88, 91, 96])
  for (const layer of ['pp', 'mf']) for (const s of HARMONICA_BANK.layers[layer]) {
    const r = byFile.get(`harmonica-${layer}-${s.midi}.wav`)
    assert.ok(r, `harmonica-${layer}-${s.midi} in the manifest`)
    assert.equal(r.cents, s.cents)
    assert.equal(r.loop_start, s.loopStart)
    assert.equal(r.loop_end, s.loopEnd)
    assert.ok(Math.abs(s.cents) < 60)
    assert.ok(s.loopStart >= 0.35 && s.loopEnd - s.loopStart >= 0.25 && s.loopEnd < r.seconds - 0.1)
  }
  let bytes = 0
  for (const file of windFiles(HARMONICA_BANK)) for (const ext of ['ogg', 'm4a']) {
    const f = path.join(ROOT, 'public/samples', `${file}.${ext}`)
    assert.ok(fs.existsSync(f), `${file}.${ext}`)
    if (ext === 'ogg') bytes += fs.statSync(f).size
  }
  assert.ok(bytes < 1e6, `${(bytes / 1e6).toFixed(2)} MB`)
  // a soft note plays the soft take, a loud one the normal take (there is no loud one); a draw note the nearest blow
  assert.deepEqual(windPick(HARMONICA_BANK, 72, 0.1).parts.map(p => p.layer), ['pp'])
  assert.deepEqual(windPick(HARMONICA_BANK, 72, 1).parts.map(p => p.layer), ['mf'])
  assert.equal(windPick(HARMONICA_BANK, 74, 0.45).parts[0].sample.midi, 72)
})

// the Harmônica in the hands (the first zone's key, its tonic chord blown and its other notes drawn)
function playing(state = 'idle') {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: false, state, vx: 0 }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, harmonica: { ...DEFAULT_ITEMS.harmonica, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0, tremolo: 0 } })
  const held = [], pushes = []
  c.setMusicOut({
    note() {},
    hold: (voice, midi, vib, vel, legato) => { const h = { voice, midi, legato: !!legato, stopped: null, pitch: [] }; held.push(h); return { setPitch: m => h.pitch.push(m), setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum() {},
  })
  c.give('harmonica')
  const step = (fire, pressed, dt = 0.016) => c.step(dt, body, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, (vx, vy) => pushes.push([vx, vy]), { peckOrigin: { x: 0, y: 0 } })
  return { c, held, pushes, step }
}

test('in the hands: blowing pushes her back and spends breath, drawing pulls her forward and gives it back', () => {
  const { c, held, pushes, step } = playing()
  const mag = DEFAULT_ITEMS.harmonica.mag
  // blow (far), aiming right: pushed to the left
  c.setAimReach(0.9, 'point')
  step(true, true)
  for (let i = 0; i < 30; i++) step(true, false)
  assert.equal(held.length, 1)
  assert.equal(held[0].voice, 'harmonica')
  assert.ok(pushes[0][0] < 0, 'blowing pushes her back')
  const spent = c.held.ammo
  assert.ok(spent < mag, 'blowing spends breath')
  step(false, false)
  // draw (near): pulled to the right, and the breath comes back
  c.setAimReach(0.2, 'point')
  step(true, true)
  for (let i = 0; i < 30; i++) step(true, false)
  assert.equal(held.length, 2)
  assert.ok(pushes[1][0] > 0, 'drawing pulls her forward')
  assert.ok(c.held.ammo > spent, 'drawing gives the breath back')
  // the draw note is a step of the scale over the blow note of the same hole
  assert.ok(held[1].midi !== held[0].midi)
})

test('in the hands: the held draw note bends only down; out of breath she can still draw', () => {
  const { c, held, step } = playing()
  c.setAimReach(0.25, 'point')
  step(true, true)
  for (let i = 0; i < 3; i++) step(true, false)
  c.setAimReach(0.45, 'point')
  for (let i = 0; i < 3; i++) step(true, false)
  assert.equal(held.length, 1, 'the same hole and breath: the same note')
  assert.ok(held[0].pitch.length && held[0].pitch.every(m => m < held[0].midi), 'moving out along the draw ring bends it down')
  step(false, false)
  // blowing does not slide
  c.setAimReach(0.6, 'point')
  step(true, true)
  for (let i = 0; i < 3; i++) step(true, false)
  c.setAimReach(0.95, 'point')
  for (let i = 0; i < 3; i++) step(true, false)
  assert.equal(held.length, 2)
  assert.ok(held[1].pitch.every(m => Math.abs(m - held[1].midi) < 1e-6), 'a blow note keeps its pitch')
  step(false, false)
  // no breath left: a draw still sounds (and gives it back), a blow is dry
  c.held.ammo = 0
  c.setAimReach(0.2, 'point')
  step(true, true)
  for (let i = 0; i < 10; i++) step(true, false)
  assert.equal(held.length, 3)
  assert.ok(c.held.ammo > 0)
  step(false, false)
  c.held.ammo = 0
  c.setAimReach(0.9, 'point')
  step(true, true)
  assert.equal(held.length, 3)
  step(false, false)
})

test('in the hands: brooding three neighbouring holes sound at once, crouched two', () => {
  for (const [state, n] of [['brood', 3], ['crouch', 2], ['idle', 1]]) {
    const { c, held, step } = playing(state)
    c.setAimReach(0.9, 'point')
    step(true, true)
    assert.equal(held.length, n, state)
  }
})
