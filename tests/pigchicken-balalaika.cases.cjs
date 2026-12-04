// Balalaika (lib/pigchicken/balalaika.ts, combat.ts): the Bordão (the aim's note and the open strings on the zone's
// fifth), the Tremolo de rasgueado (Atirar held strums on, down and up by turns) and its table of stances.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const B = loadTs('lib/pigchicken/balalaika.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const I = loadTs('lib/pigchicken/items.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = I

test('the drone: the zone\'s fifth, in the octave under the instrument\'s centre', () => {
  // C: G4 for octave 1 (C4 to B4), G3 for octave 0
  assert.equal(B.droneNote(0, 1), 67)
  assert.equal(B.droneNote(0, 0), 55)
  // A: E4 (the balalaika's own open strings); F: C4; B: F#4
  assert.equal(B.droneNote(9, 1), 64)
  assert.equal(B.droneNote(5, 1), 60)
  assert.equal(B.droneNote(11, 1), 66)
  // a root given as a whole note number counts by its letter
  assert.equal(B.droneNote(57, 1), 64)
  for (let r = 0; r < 12; r++) { const m = B.droneNote(r, 1); assert.ok(m >= 60 && m < 72); assert.equal((m - r - 7 + 120) % 12, 0) }
})

test('a strum: the open strings and the melody, down from the drones, up from the melody', () => {
  assert.deepEqual(B.droneStrum(72, 64, 3), [64, 64, 72])
  assert.deepEqual(B.droneStrum(72, 64, 3, true), [72, 64, 64])
  assert.deepEqual(B.droneStrum(72, 64, 2), [64, 72])
  assert.deepEqual(B.droneStrum(72, 64, 2, true), [72, 64])
  assert.deepEqual(B.droneStrum(72, 64, 1), [72])
  assert.deepEqual(B.droneStrum(72, 64, 0), [72])
})

test('the item: Cordas on the pump\'s sheet, narrow fan, three strings, Bordão and Tremolo de rasgueado on', () => {
  const d = DEFAULT_ITEMS.balalaika, g = DEFAULT_ITEMS.guitar
  assert.ok(I.INSTRUMENT_IDS.includes('balalaika'))
  assert.equal(I.INSTRUMENT_WEAPON.balalaika, 'pump')
  assert.equal(d.instrument, true)
  assert.equal(d.voice, 'balalaika')
  assert.equal(d.reticle, 'cone')
  assert.equal(d.pellets, 3)
  assert.ok(d.spreadBase < g.spreadBase && d.spreadMax < g.spreadMax, 'a narrower fan than the Violão\'s')
  assert.equal(d.recoilPush, 80)
  assert.equal(d.drone, true)
  assert.equal(d.strumRoll, true)
  assert.equal(g.drone, false)
  assert.equal(g.strumRoll, false)
  // the table: the general rule's dynamics, its own numbers per stance
  for (const s of S.STANCES) assert.equal(d.stances[s].dyn, S.DEFAULT_STANCE_DYNAMICS[s], s)
  const val = (s, k) => d.stances[s].set.find(e => e.key === k)?.value
  assert.equal(val('brood', 'pellets'), 1)
  assert.equal(val('crouch', 'pellets'), 2)
  assert.ok(val('crouch', 'strum') > d.strum, 'crouched: a slow, arpeggiated strum')
  assert.ok(val('slide', 'strum') < d.strum, 'in the slide: a dry strum')
  for (const s of ['run', 'fly', 'slide']) assert.ok(val(s, 'rate') > d.rate, `a faster tremolo: ${s}`)
  // the new stance number: the Cadência, called Velocidade do tremolo there
  assert.ok(S.STANCE_PARAMS.includes('rate'))
  assert.equal(S.STANCE_PARAM_LABELS.rate, 'Velocidade do tremolo')
})

test('the defaults file keeps the two checkboxes, and a save of them comes back', () => {
  const file = I.itemsDefaultsFile(DEFAULT_ITEMS)
  assert.equal(file.balalaika.drone, true)
  assert.equal(file.balalaika.strumRoll, true)
  const back = I.itemsOver({ ...file, guitar: { ...file.guitar, drone: true, strumRoll: true }, balalaika: { ...file.balalaika, drone: false } })
  assert.equal(back.guitar.drone, true)
  assert.equal(back.guitar.strumRoll, true)
  assert.equal(back.balalaika.drone, false)
})

// ---------- in the combat ----------
const input = (fire, pressed = fire) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 })
const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, mag: 999 }
function rig(item, patch = {}) {
  const c = createCombat(), played = [], cut = []
  c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...QUIET, ...patch } })
  c.give(item)
  c.setMusicOut({
    note: (voice, midi, at, len, vel) => { const n = { voice, midi, at, vel, cut: false }; played.push(n); return { setPitch() {}, stop() { n.cut = true; cut.push(n) } } },
    hold: () => null,
    drum: () => {},
  })
  c.setAimReach(1, 'point')
  const step = (body, fire, pressed = fire) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, input(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  return { c, played, cut, step }
}
// the strums of one hold of Atirar for `frames` frames: each strum's notes, in the order they sound
function hold(r, body, frames) {
  r.played.length = 0
  const strums = []
  for (let k = 0; k < frames; k++) {
    const before = r.played.length
    r.step(body, true, k === 0)
    if (r.played.length > before) strums.push(r.played.slice(before).sort((a, b) => a.at - b.at).map(n => n.midi))
  }
  for (let k = 0; k < 40; k++) r.step(body, false, false)
  return strums
}

test('combat: a press is a down strum, the open strings on the zone\'s fifth and then the melody', () => {
  const r = rig('balalaika')
  const drone = B.droneNote(r.c.music.zone.root, DEFAULT_ITEMS.balalaika.octave)
  const [first] = hold(r, { state: 'idle' }, 1)
  assert.equal(first.length, 3)
  assert.deepEqual(first.slice(0, 2), [drone, drone], 'the two open strings alike')
  assert.equal(r.played.every(n => n.voice === 'balalaika'), true)
})

test('combat: Atirar held strums on at the Cadência, down and up by turns, each strum damping the last', () => {
  const r = rig('balalaika', { rate: 10 })
  const drone = B.droneNote(r.c.music.zone.root, DEFAULT_ITEMS.balalaika.octave)
  // 1 s held at 10 strums per second (frames of 16 ms): about ten strums
  const strums = hold(r, { state: 'idle' }, 62)
  assert.ok(strums.length >= 9 && strums.length <= 11, `${strums.length} strums`)
  strums.forEach((s, i) => {
    if (i % 2 === 0) assert.deepEqual(s.slice(0, 2), [drone, drone], `strum ${i} down`)
    else assert.deepEqual(s.slice(1), [drone, drone], `strum ${i} up`)
  })
  assert.ok(r.cut.length >= 3 * (strums.length - 1), 'each new strum damps the notes of the one before')
  // let go and pressed again: down again
  const again = hold(r, { state: 'idle' }, 1)
  assert.deepEqual(again[0].slice(0, 2), [drone, drone])
})

test('combat: without the Tremolo de rasgueado, holding plays one strum', () => {
  const r = rig('balalaika', { rate: 10, strumRoll: false })
  assert.equal(hold(r, { state: 'idle' }, 62).length, 1)
  // and the Violão with it on: its chord, the other way round on the up strum
  const g = rig('guitar', { rate: 10, strumRoll: true, pellets: 3 })
  const s = hold(g, { state: 'idle' }, 8)
  assert.equal(s.length, 2)
  assert.deepEqual(s[1], s[0].slice().reverse())
})

test('combat: the stances change the strings, the strum and the tremolo\'s speed', () => {
  const r = rig('balalaika', { rate: 10 })
  assert.equal(hold(r, { state: 'brood' }, 1)[0].length, 1, 'brooding: only the melody')
  assert.equal(hold(r, { state: 'crouch' }, 1)[0].length, 2, 'crouched: two strings')
  assert.equal(r.c.def().strum, 0.06)
  assert.equal(hold(r, { state: 'idle' }, 1)[0].length, 3)
  const idle = hold(r, { state: 'idle' }, 62).length, running = hold(r, { state: 'run', vx: 300 }, 62).length
  assert.ok(running > idle, `running strums faster (${running} > ${idle})`)
})
