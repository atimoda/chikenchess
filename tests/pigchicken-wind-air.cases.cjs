// Sopro junto com a nota: the air of a wind's note parted from its tone, and the item's number that sets its volume.
// docs/mechanics/patio/sustain-note.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { AIR_VOICES, NOTE_AIR, splitAir } = loadTs('lib/pigchicken/wind-air.ts')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, ITEM_PARAM_META } = loadTs('lib/pigchicken/items.ts')
const { windBankOf } = loadTs('lib/pigchicken/wind-play.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const power = (x, from, to) => { let s = 0; for (let i = from; i < to; i++) s += x[i] * x[i]; return s / (to - from) }

test('a recording is parted into tone and air, and the two together are the recording', () => {
  const rate = 48000, hz = 98.3, n = 48000, from = 12000, to = from + Math.round(rate / hz * 60)
  let seed = 7
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1 }
  const clean = new Float32Array(n), x = new Float32Array(n)
  for (let i = 0; i < n; i++) { for (let h = 1; h <= 8; h++) clean[i] += 0.3 / h * Math.sin(2 * Math.PI * hz * h * i / rate + h); x[i] = clean[i] + 0.1 * rand() }
  const { tone, air } = splitAir(x, rate, hz, from, to)
  for (let i = 0; i < n; i += 97) assert.ok(Math.abs(tone[i] + air[i] - x[i]) < 1e-6)
  const hiss = 0.01 / 3 // the noise's own power
  // the whole note up to the loop's end, its first and last moments included
  for (const [a, b] of [[0, 2000], [from, from + 2000], [to - 2000, to]]) {
    const p = power(air, a, b)
    assert.ok(p > hiss * 0.5 && p < hiss * 1.3, `the air is the noise alone at ${a}: ${p / hiss}`)
  }
})

test('every wind has the number at 30% under the original; nothing else shows it', () => {
  assert.equal(NOTE_AIR, 0.7)
  const m = ITEM_PARAM_META.find(x => x.key === 'airVol')
  assert.equal(m.group, 'Música')
  for (const id of INSTRUMENT_IDS) {
    const d = DEFAULT_ITEMS[id]
    assert.equal(d.airVol, NOTE_AIR, id)
    if (windBankOf(d.voice)) assert.ok(AIR_VOICES.has(d.voice), `${id} is recorded with its air`)
  }
})

test('the item\'s number goes with its notes', () => {
  const heard = id => {
    const c = createCombat(), vibs = []
    c.setMusicOut({ note: (v, m, at, dur, vel, fade, vib) => { vibs.push(vib) }, hold: (v, m, vib) => { vibs.push(vib); return { setPitch() {}, setVolume() {}, stop() {} } }, drum() {} })
    c.setItems({ ...DEFAULT_ITEMS, [id]: { ...DEFAULT_ITEMS[id], quantize: false, airVol: 0.25 } })
    const step = (o = {}) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...o }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    c.give(id); step({ slot: 1 }); for (let i = 0; i < 60; i++) step()
    vibs.length = 0; step({ fire: true, firePressed: true }); for (let i = 0; i < 10; i++) step({ fire: true })
    return vibs.at(-1)
  }
  assert.equal(heard('iberian').air, 0.25)
  assert.equal(heard('violin').air, undefined)
})
