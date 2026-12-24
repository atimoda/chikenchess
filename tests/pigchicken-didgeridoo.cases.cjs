// The Didgeridoo: its drone on the zone's tonic (A1 to G♯2), the Didgeridoo scale (far the Boca ring brings out the
// drone's harmonics that are notes of the zone's scale, near the Voz ring sings the zone's tonic chord), the drone
// that nothing the aim does starts again, the small notes of the cells, the toot Correr held plays instead, the
// Respiração circular (the breath in that does not stop the note), its bark, the item as the plan set it and its
// recorded bank. docs/mechanics/patio/didgeridoo.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON, pitchOctave } = loadTs('lib/pigchicken/items.ts')
const { INSTRUMENT_SCALES, INSTRUMENT_SCALE_IDS, DIDGE_DEFAULT, didgeLayout } = loadTs('lib/pigchicken/instrument-scales.ts')
const dg = loadTs('lib/pigchicken/didgeridoo.ts')
const { DIDGERIDOO_BANK, DIDGERIDOO_TUBE } = loadTs('lib/pigchicken/didgeridoo-samples.ts')
const { windFiles, windPick, windShotFile } = loadTs('lib/pigchicken/wind-samples.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { STANCE_PARAMS, dynamicGain } = loadTs('lib/pigchicken/stance-dynamics.ts')
const { DEFAULT_SCALES } = loadTs('lib/pigchicken/scale-params.ts')
const { INVENTORY_MAX } = loadTs('lib/pigchicken/inventory.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const ROOT = path.join(__dirname, '..')
const UP = -Math.PI / 2, DOWN = Math.PI / 2
const zone = (root, scale, chordScale = scale) => ({ zone: { root, scale, chordScale }, degreeOf: () => 0, walk: m => m })
const dMinor = zone(62, 'minor'), dMajor = zone(62, 'major')
const OCT = -1.75 // the item's octave −2 with its Transposição +3
const q = (angle, reach) => ({ angle, reach, set: 'scale', octave: OCT, span: 1 })
// the angle that points at cell i of a ring of n (0 the lowest, pointing down), aiming right
const at = (i, n) => -Math.asin((i / (n - 1)) * 2 - 1)

test('the drone: the zone\'s tonic in a real tube\'s register, A1 to G♯2', () => {
  assert.equal(pitchOctave(DEFAULT_ITEMS.didgeridoo), OCT)
  for (let root = 48; root < 72; root++) {
    const drone = didgeLayout({ root, scale: 'major', chordScale: 'major' }, OCT).drone
    assert.ok(drone >= 33 && drone <= 44, `root ${root}: ${drone}`)
    assert.equal(Math.abs(drone - root) % 12, 0)
  }
  assert.equal(didgeLayout(dMinor.zone, OCT).drone, 38) // D2
})

test('Boca: the drone\'s harmonics 4 to 12 that are notes of the zone\'s scale', () => {
  // D minor: the 5th and the 10th (F♯) are out; the 7th is the flat seventh (C, 31 cents under), the 11th the fourth
  const minor = dg.droneHarmonics(38, [62, 64, 65, 67, 69, 70, 72])
  assert.deepEqual(minor.map(c => c.h), [4, 6, 7, 8, 9, 11, 12])
  assert.deepEqual(minor.map(c => c.midi), [62, 69, 72, 74, 76, 79, 81])
  assert.ok(Math.abs(minor[2].cents + 31.2) < 0.5)
  assert.ok(Math.abs(minor[5].cents - 51.3) < 0.5)
  // D major: the major third comes in, the natural seventh (C) goes out
  const major = dg.droneHarmonics(38, [62, 64, 66, 67, 69, 71, 73])
  assert.deepEqual(major.map(c => c.h), [4, 5, 6, 8, 9, 10, 11, 12])
  assert.ok(major.every(c => Math.abs(c.cents) <= dg.HARMONIC_TOLERANCE))
  // a scale with almost none of them: every harmonic, each as the nearest tempered note
  const few = dg.droneHarmonics(38, [63])
  assert.equal(few.length, dg.DIDGE_HARMONICS.length)
  // the tube's own tuning: the harmonic's frequency is a whole multiple of the drone's
  assert.ok(Math.abs(dg.harmonicHz(45, 4) - 440) < 1e-9)
  assert.ok(Math.abs(dg.harmonicSemis(2) - 12) < 1e-9)
})

test('the Didgeridoo scale: Voz near, Boca far, cells by how high the aim points', () => {
  const s = INSTRUMENT_SCALES.didge
  assert.equal(s.label, 'Didgeridoo')
  assert.ok(INSTRUMENT_SCALE_IDS.includes('didge'))
  assert.equal(s.shape.voiceUntil, DIDGE_DEFAULT.voiceUntil)
  assert.equal(DEFAULT_SCALES.didge.voiceUntil, 0.45)
  const lay = s.layout(dMinor, { octave: OCT })
  assert.equal(lay.drone, 38)
  // Voz: the tonic chord in the octave over the drone, and the tonic above (D3 F3 A3 D4)
  assert.deepEqual(lay.voices, [50, 53, 57, 62])
  assert.deepEqual(s.layout(dMajor, { octave: OCT }).voices, [50, 54, 57, 62])
  assert.equal(s.ringAt(0.2), 'voice')
  assert.equal(s.ringAt(0.45), 'mouth')
  assert.equal(s.ringAt(1), 'mouth')
  // the keys and a stick pushed all the way (reach 1) are on the Boca ring
  const n = lay.harmonics.length
  for (let i = 0; i < n; i++) {
    assert.equal(s.noteFor(dMinor, q(at(i, n), 1)), lay.harmonics[i].midi)
    assert.equal(s.cellAt(dMinor, q(at(i, n), 1)), `dm${i}`)
  }
  for (let i = 0; i < 4; i++) {
    assert.equal(s.noteFor(dMinor, q(at(i, 4), 0.2)), lay.voices[i])
    assert.equal(s.cellAt(dMinor, q(at(i, 4), 0.2)), `dv${i}`)
  }
  assert.equal(s.noteFor(dMinor, q(DOWN, 0.9)), 62)
  assert.equal(s.noteFor(dMinor, q(UP, 0.9)), 81)
  assert.deepEqual(s.reachSpan(dMinor, q(0, 0.2)), [0, 0.45])
  assert.deepEqual(s.reachSpan(dMinor, q(0, 0.7)), [0.45, 1])
  assert.equal(s.slideWay(dMinor, q(0, 0.7)), 'off')
  assert.equal(s.inhale(dMinor, q(0, 0.2)), false)
  // the drone, the mouth's shape and the toots
  assert.equal(s.droneOf(dMinor, q(0, 0.9)), 38)
  const mouth = s.mouthAt(dMinor, q(DOWN, 0.9))
  assert.equal(mouth.sing, null)
  assert.ok(Math.abs(mouth.formant - dg.harmonicHz(38, 4)) < 1e-9)
  assert.deepEqual(s.mouthAt(dMinor, q(UP, 0.2)), { formant: 0, sing: 62 })
  assert.equal(s.tootAt(dMinor, q(0, 0.9), 0), null)
  assert.equal(s.tootAt(dMinor, q(0, 0.9), 1), 53) // a minor tenth over the drone
  assert.equal(s.tootAt(dMajor, q(0, 0.9), 1), 54)
  assert.equal(s.tootAt(dMinor, q(0, 0.9), 2), 62)
  // the other scales have no drone, no mouth and no toot
  for (const id of ['primary', 'registers', 'harmonica']) {
    const o = INSTRUMENT_SCALES[id]
    assert.equal(o.droneOf(dMinor, q(0, 0.9)), null)
    assert.equal(o.mouthAt(dMinor, q(0, 0.9)), null)
    assert.equal(o.tootAt(dMinor, q(0, 0.9), 1), null)
  }
})

test('Respiração circular: the breath a breath in gives back, and the drone\'s note that grows', () => {
  assert.equal(dg.breathKind(0.05, 0.07), 'beat')
  assert.equal(dg.breathKind(0.2, 0.07), 'off')
  assert.equal(dg.breathIn(2, 16, 'beat'), 16)
  assert.equal(dg.breathIn(0, 16, 'off'), 16 * 0.6)
  assert.ok(Math.abs(dg.breathIn(0, 15, 'auto') - 5) < 1e-9)
  assert.equal(dg.breathIn(12, 16, 'off'), 16)
  assert.equal(dg.breathIn(3, 0, 'beat'), 3)
  assert.equal(dg.droneDamage(0, 6), dg.DRONE_DAMAGE_MIN)
  assert.equal(dg.droneDamage(6, 6), 1)
  assert.equal(dg.droneDamage(60, 6), 1)
  assert.ok(Math.abs(dg.droneDamage(3, 6) - 0.7) < 1e-9)
  assert.equal(dg.tootOf(1.2), 1); assert.equal(dg.tootOf(9), 2); assert.equal(dg.tootOf(undefined), 0); assert.equal(dg.tootOf(-1), 0)
})

test('the item: a brass instrument on the Didgeridoo scale, with Fôlego, Ligadura and Respiração circular', () => {
  const d = DEFAULT_ITEMS.didgeridoo
  assert.equal(d.name, 'Didgeridoo')
  assert.equal(d.family, 'Metais')
  assert.ok(INSTRUMENT_IDS.includes('didgeridoo'))
  assert.equal(INSTRUMENT_WEAPON.didgeridoo, 'rifle')
  assert.deepEqual(d.scales, ['didge'])
  assert.equal(d.voice, 'didgeridoo')
  assert.equal(d.sustain, true); assert.equal(d.legato, true); assert.equal(d.circular, true)
  assert.equal(d.breath, 12); assert.equal(d.slideMax, 0); assert.equal(d.toot, 1)
  // only the Didgeridoo breathes this way and has a toot
  for (const id of INSTRUMENT_IDS) if (id !== 'didgeridoo') { assert.equal(DEFAULT_ITEMS[id].circular, false, id); assert.equal(DEFAULT_ITEMS[id].toot, 0, id) }
  // the toot is Correr's, not a stance's number
  assert.ok(!STANCE_PARAMS.includes('toot'))
  for (const v of ['didgeridoo', 'didgeToot', 'didgeBark']) assert.ok(VOICE_LABELS[v], v)
  assert.equal(shotClass('didgeridoo'), 'wind')
  for (const v of ['didgeridoo', 'didgeToot', 'didgeBark']) assert.equal(shotClass(null, v), 'wind')
  // (the Iberian's is still the biggest note: the drone's is as big)
  assert.equal(d.size, DEFAULT_ITEMS.iberian.size)
  assert.equal(INVENTORY_MAX, 50)
})

test('the recorded bank: one tube in three layers and its barks, all on disk', () => {
  assert.equal(DIDGERIDOO_TUBE, 37)
  const dir = path.join(ROOT, 'public/samples', DIDGERIDOO_BANK.folder)
  const files = windFiles(DIDGERIDOO_BANK)
  assert.equal(files.length, 6)
  for (const f of files) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(path.join(ROOT, 'public/samples', `${f}.${ext}`)), `${f}.${ext}`)
  assert.equal(windShotFile(DIDGERIDOO_BANK, 'bark'), 'chicken-didgeridoo-v1/didgeridoo-bark')
  // any drone (A1 … G♯2) plays the one tube tuned to it, soft to loud
  for (const midi of [33, 38, 44]) {
    assert.deepEqual(windPick(DIDGERIDOO_BANK, midi, 0.05).parts.map(p => p.layer), ['pp'])
    assert.deepEqual(windPick(DIDGERIDOO_BANK, midi, 1).parts.map(p => p.layer), ['ff'])
    assert.equal(windPick(DIDGERIDOO_BANK, midi, 0.5).parts[0].sample.midi, 37)
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'))
  assert.match(JSON.stringify(manifest), /CC0|Creative Commons Zero|cc0/i)
})

// the Didgeridoo in the hands (the first zone's key)
function playing(over = {}, state = 'idle') {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state, vx: 0 }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, didgeridoo: { ...DEFAULT_ITEMS.didgeridoo, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0, tremolo: 0, ...over } })
  const held = [], notes = [], pushes = []
  c.setMusicOut({
    note: (voice, midi) => { notes.push({ voice, midi }) },
    hold: (voice, midi, vib, vel, legato) => {
      const h = { voice, midi, vel, legato: !!legato, stopped: null, mouths: [], volumes: [] }
      held.push(h)
      return { setPitch() {}, setVolume: v => h.volumes.push(v), setMouth: m => h.mouths.push(m), stop: f => { h.stopped = f ?? 0.25 } }
    },
    drum() {},
  })
  c.give('didgeridoo')
  let angle = 0
  // every note that ever flew free (they are gone at the end of their range), in the order they left
  const free = []
  const step = (fire, pressed, more = {}, dt = 0.016) => {
    c.step(dt, body, { x: 0, y: -40 }, { x: 20, y: -40 }, angle, { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...more }, [], 1000, (vx, vy) => pushes.push([vx, vy]))
    for (const b of c.bullets) if (!b.hold?.on && !free.includes(b)) free.push(b)
  }
  const lay = INSTRUMENT_SCALES.didge.layout(c.music, { octave: OCT })
  return { c, held, notes, pushes, step, lay, free, aim: a => { angle = a } }
}
const heldNotes = c => c.bullets.filter(b => b.hold?.on)

test('in the hands: Atirar held keeps the drone; the aim shapes it and each cell sends a small note', () => {
  const { c, held, step, lay, aim, free } = playing()
  const d = DEFAULT_ITEMS.didgeridoo, n = lay.harmonics.length
  c.setAimReach(1, 'point')
  aim(at(0, n))
  step(false, false)
  step(true, true)
  assert.equal(held.length, 1)
  assert.equal(held[0].voice, 'didgeridoo')
  assert.equal(held[0].midi, lay.drone)
  assert.equal(held[0].mouths.length, 1, 'the mouth is shaped as it starts')
  assert.equal(heldNotes(c).length, 1)
  assert.equal(heldNotes(c)[0].size, d.size)
  assert.equal(free.length, 0)
  for (let k = 0; k < 10; k++) step(true, false)
  // round the Boca ring and into the Voz ring: the same note all the way, a small quick note per cell
  let cells = 0
  for (let i = 1; i < n; i++) { aim(at(i, n)); for (let k = 0; k < 12; k++) step(true, false); cells++ }
  c.setAimReach(0.2, 'point')
  for (let k = 0; k < 12; k++) step(true, false)
  cells++
  assert.equal(held.length, 1, 'nothing the aim does starts the drone again')
  assert.equal(held[0].stopped, null)
  assert.equal(held[0].mouths.length, 1 + cells)
  assert.equal(held[0].mouths.at(-1).formant, 0)
  assert.ok(lay.voices.includes(held[0].mouths.at(-1).sing), 'near her she sings into the tube')
  const small = free.slice()
  assert.equal(small.length, cells)
  assert.ok(small.every(b => Math.abs(b.size - d.size * dg.CELL_NOTE.size) < 1e-9 && b.note.voice === 'didgeToot'))
  assert.ok(Math.abs(Math.hypot(small[0].vx, small[0].vy) - d.speed * dg.CELL_NOTE.speed) < 1)
  // (the cells' notes are the ring's notes)
  assert.ok(small.slice(0, n - 1).every((b, i) => Math.round(b.note.midi) === lay.harmonics[i + 1].midi))
  // the aim crossing cells faster than the Cadência: the mouth follows, the notes do not pile up
  const before = free.length
  c.setAimReach(1, 'point')
  for (let i = 0; i < n; i++) { aim(at(i, n)); step(true, false) }
  assert.ok(free.length - before <= 2)
  // letting go lets the drone's note go
  step(false, false)
  assert.ok(held[0].stopped !== null)
  assert.equal(heldNotes(c).length, 0)
})

test('in the hands: Correr held plays the toot instead of the drone, which comes back tied', () => {
  const { c, held, pushes, step, lay, free } = playing()
  const d = DEFAULT_ITEMS.didgeridoo
  c.setAimReach(1, 'point')
  step(true, true)
  for (let k = 0; k < 20; k++) step(true, false)
  const run = { moves: { run: true, crouch: false, brood: false, jump: false, walk: false } }
  for (let k = 0; k < 20; k++) step(true, false, run)
  assert.equal(held.length, 2)
  assert.equal(held[1].voice, 'didgeToot')
  assert.equal(held[1].midi, dg.tootNote(lay.drone, lay.third, 1))
  assert.equal(held[1].legato, true)
  assert.ok(held[0].stopped !== null, 'the drone stops while the toot sounds')
  assert.equal(heldNotes(c).length, 1)
  assert.ok(Math.abs(heldNotes(c)[0].size - d.size * dg.TOOT_NOTE.size) < 1e-9)
  assert.equal(heldNotes(c)[0].pierce, 1)
  assert.equal(free.length, 1, 'the drone\'s note was let go')
  assert.equal(pushes.length, 2, 'the attack and the toot push her back')
  for (let k = 0; k < 20; k++) step(true, false)
  assert.equal(held.length, 3)
  assert.equal(held[2].voice, 'didgeridoo')
  assert.equal(held[2].midi, lay.drone)
  assert.equal(held[2].legato, true)
  assert.equal(pushes.length, 2, 'the drone coming back tied does not')
  // the toot flies off fast
  const toot = free.find(b => Math.abs(b.size - d.size * dg.TOOT_NOTE.size) < 1e-9)
  assert.ok(Math.abs(Math.hypot(toot.vx, toot.vy) - d.speed * dg.TOOT_NOTE.speed) < 1)
  step(false, false)
  // Toot 2: two octaves over the drone; Toot 0: Correr does nothing to the note
  const two = playing({ toot: 2 })
  two.c.setAimReach(1, 'point')
  two.step(true, true, run)
  assert.equal(two.held[0].midi, lay.drone + 24)
  const none = playing({ toot: 0 })
  none.c.setAimReach(1, 'point')
  none.step(true, true)
  for (let k = 0; k < 20; k++) none.step(true, false, run)
  assert.equal(none.held.length, 1)
  assert.equal(none.held[0].voice, 'didgeridoo')
  // the toot is blown harder: Forte at the least, though Correr held standing still crouches her (Pianissimo)
  const low = playing({}, 'crouch')
  low.c.setAimReach(1, 'point')
  low.step(true, true)
  for (let k = 0; k < 20; k++) low.step(true, false)
  for (let k = 0; k < 20; k++) low.step(true, false, run)
  assert.ok(Math.abs(low.held[0].vel - 0.75 * dynamicGain('pp')) < 1e-9)
  assert.ok(Math.abs(low.held[1].vel - 0.75 * dynamicGain(dg.TOOT_DYNAMIC)) < 1e-9)
  assert.equal(low.c.dynamic, 'f')
  for (let k = 0; k < 20; k++) low.step(true, false)
  assert.equal(low.c.dynamic, 'pp')
  // Correr hammered: the notes change at most at the Cadência
  const fast = playing()
  fast.c.setAimReach(1, 'point')
  fast.step(true, true)
  for (let k = 0; k < 60; k++) fast.step(true, false, k % 2 ? run : {})
  assert.ok(fast.held.length <= 1 + Math.ceil(61 * 0.016 * d.rate) + 1)
})

test('in the hands: out of air the drone goes on and she breathes in by herself; Recarregar breathes in without stopping it', () => {
  const { c, held, step, free } = playing()
  const d = DEFAULT_ITEMS.didgeridoo
  c.setAimReach(1, 'point')
  step(true, true)
  for (let k = 0; k < 20; k++) step(true, false)
  assert.ok(c.held.ammo < d.mag, 'the drone spends breath')
  // out of air: on the next sixteenth she breathes in a third of her breath, and the note in flight is let go
  c.held.ammo = 0.01
  let top = 0
  for (let k = 0; k < 40; k++) { step(true, false); top = Math.max(top, c.held.ammo) }
  assert.equal(held.length, 1)
  assert.equal(held[0].stopped, null, 'the drone never stopped')
  assert.ok(top > d.mag * 0.3 && top <= d.mag * dg.BREATH_AUTO + 1e-9, `auto breath: ${top}`)
  assert.equal(free.length, 1)
  assert.equal(heldNotes(c).length, 1)
  assert.ok(held[0].mouths.some(m => m.closed), 'the mouth closes while she breathes in')
  assert.ok(held[0].mouths.at(-1).closed === false, 'and opens again')
  assert.ok(held[0].volumes.some(v => Math.abs(v - dg.BREATH_DIP) < 1e-6) && Math.abs(held[0].volumes.at(-1) - 1) < 1e-6, 'softer for a moment')
  assert.equal(c.reloading, 0)
  // Recarregar: more breath back (all of it on the beat, 60% off it), and the note still sounding
  c.held.ammo = 1
  step(true, false, { reload: true })
  let most = 0
  for (let k = 0; k < 40; k++) { step(true, false); most = Math.max(most, c.held.ammo) }
  assert.equal(c.reloading, 0, 'no reload: the breath in is the circular one')
  assert.equal(held.length, 1)
  assert.equal(held[0].stopped, null)
  assert.ok(most >= 1 + d.mag * dg.BREATH_OFF_BEAT - 1, `breath back: ${most}`)
  assert.equal(free.length, 2, 'each breath in lets the drone\'s note go')
  // the longer it sounded, the more it harmonizes
  const [first, second] = free
  assert.ok(first.damage >= d.damage * dg.DRONE_DAMAGE_MIN - 1e-9 && first.damage <= d.damage * d.beatBonus)
  assert.ok(second.damage >= d.damage * dg.DRONE_DAMAGE_MIN - 1e-9)
  step(false, false)
  // with no note sounding, Recarregar turns the arpeggiator (as on every instrument), no breath in
  c.arpTurns.length = 0
  step(false, false, { reload: true })
  step(false, false)
  assert.equal(c.reloading, 0)
  assert.deepEqual(c.arpTurns, ['didgeridoo'])
})

test('in the hands: without the Respiração circular, out of air the drone is let go and she breathes in', () => {
  const { c, held, step } = playing({ circular: false })
  c.setAimReach(1, 'point')
  step(true, true)
  c.held.ammo = 0.01
  for (let k = 0; k < 5; k++) step(true, false)
  assert.ok(held[0].stopped !== null)
  assert.ok(c.reloading > 0)
  assert.equal(held.length, 1)
})

test('in the hands: an empty Golpe leaves the drone silent', () => {
  const { notes, step } = playing()
  step(false, false, { melee: true })
  assert.deepEqual(notes, [])
})
