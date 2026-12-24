// The tubas (Tuba Iberian, Tuba Elgar, Cimbasso) on their common mould, their recorded banks, the Transposição, and the
// Vuvuzela with its Nota única and Desafinação de fábrica. docs/mechanics/patio/tubas.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON, pitchOctave } = loadTs('lib/pigchicken/items.ts')
const { TUBA_BANK } = loadTs('lib/pigchicken/tuba-samples.ts')
const { BASSTROMBONE_BANK } = loadTs('lib/pigchicken/basstrombone-samples.ts')
const { WIND_LAYERS, windFiles, windSampleOf } = loadTs('lib/pigchicken/wind-samples.ts')
const { windBankOf } = loadTs('lib/pigchicken/wind-play.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { DEFAULT_STANCE_DYNAMICS, DYNAMIC_VEL, STANCES } = loadTs('lib/pigchicken/stance-dynamics.ts')
const { factoryTune, tonicNote, tuneSemis } = loadTs('lib/pigchicken/vuvuzela.ts')
const { defaultLayout } = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { SCALES } = loadTs('lib/pigchicken/music.ts')

const ROOT = path.join(__dirname, '..')
const TUBAS = ['iberian', 'elgar', 'cimbasso']
const center = d => 60 + 12 * pitchOctave(d)

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = (fire, pressed = fire) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 })
const go = (c, fire, pressed, angle = 0, b = body) => c.step(0.016, b, { x: 0, y: -40 }, { x: 20, y: -40 }, angle, input(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
const DEG = Math.PI / 180

// an item in hand (patch: its numbers), the sounds it holds
function inHand(id, patch = {}) {
  const c = createCombat(), held = []
  c.setItems({ ...DEFAULT_ITEMS, [id]: { ...DEFAULT_ITEMS[id], quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, ...patch } })
  c.give(id)
  c.setMusicOut({
    note: () => {},
    hold: (voice, midi, vib, vel, legato) => { const h = { voice, midi, legato: !!legato, stopped: null }; held.push(h); return { setPitch() {}, setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum: () => {},
  })
  c.setAimReach(0.5, 'point')
  return { c, held }
}

test('the three tubas: brass on the rifle\'s sheet, the note held, recorded voices, short breath', () => {
  for (const id of TUBAS) {
    const d = DEFAULT_ITEMS[id]
    assert.ok(INSTRUMENT_IDS.includes(id), id)
    assert.equal(d.instrument, true)
    assert.equal(d.family, 'Metais')
    assert.equal(d.sustain, true, id)
    assert.equal(d.arp, 'off')
    assert.equal(INSTRUMENT_WEAPON[id], 'rifle')
    assert.ok(windBankOf(d.voice), `${id} plays recordings`)
    assert.ok(VOICE_LABELS[d.voice])
    assert.ok(d.breath > 0 && d.breath <= 10, `${id}: Fôlego short`)
    assert.ok(d.recoilPush >= 220, id)
    assert.equal(d.pivotAt, 'mouth')
    assert.equal(shotClass(id), 'wind')
    assert.equal(shotClass(null, d.voice), 'wind')
  }
  const { iberian: ib, elgar: el, cimbasso: ci } = DEFAULT_ITEMS
  // the voices: the two tubas on the same tuba (the Iberian darker), the Cimbasso on the bass trombone
  assert.equal(windBankOf(ib.voice).folder, 'chicken-tuba-v1')
  assert.equal(windBankOf(el.voice).folder, 'chicken-tuba-v1')
  assert.ok(windBankOf(ib.voice).tone < (windBankOf(el.voice).tone ?? 1))
  assert.equal(windBankOf(ci.voice).folder, 'chicken-basstrombone-v1')
  // Iberian, the weight: two octaves under the Trompete, the biggest and slowest note, through two enemies, no Ligadura
  assert.equal(center(ib), center(DEFAULT_ITEMS.trumpet) - 24)
  assert.equal(ib.pierce, 2)
  assert.equal(ib.legato, false)
  assert.equal(ib.breath, 8); assert.equal(ib.recoilPush, 320)
  for (const id of INSTRUMENT_IDS) if (id !== 'iberian') {
    assert.ok(DEFAULT_ITEMS[id].size <= ib.size, `${id} not bigger`)
    assert.ok(center(DEFAULT_ITEMS[id]) >= center(ib), `${id} not lower`)
    assert.ok(DEFAULT_ITEMS[id].recoilPush <= ib.recoilPush, `${id} pushes less`)
  }
  assert.ok(ib.speed < el.speed && ib.speed < DEFAULT_ITEMS.horn.speed)
  // Elgar, the agility: a fourth over the Iberian, tied, a semitone of slide, faster, the brass band's vibrato
  assert.equal(center(el) - center(ib), 5)
  assert.equal(el.legato, true); assert.equal(el.slideMax, 1); assert.equal(el.vibratoDepth, 10)
  assert.equal(el.breath, 10); assert.equal(el.recoilPush, 220)
  // Cimbasso, the edge: a thin, fast note that harmonizes more; B♭ low
  assert.ok(ci.size < el.size && ci.speed > el.speed && ci.damage > el.damage && ci.damage > ib.damage)
  assert.equal(center(ci) % 12, 10, 'a B♭')
  assert.equal(ci.breath, 6); assert.equal(ci.recoilPush, 280)
})

test('the Cimbasso does not play soft (Piano at the least) and harmonizes more flying and in the slide', () => {
  const ci = DEFAULT_ITEMS.cimbasso
  for (const s of STANCES) {
    const general = DEFAULT_STANCE_DYNAMICS[s]
    assert.equal(ci.stances[s].dyn, DYNAMIC_VEL[general] < DYNAMIC_VEL.p ? 'p' : general, s)
  }
  for (const s of ['fly', 'slide']) {
    const dmg = ci.stances[s].set.find(e => e.key === 'damage')
    assert.ok(dmg && dmg.value > ci.damage, s)
  }
  // the Iberian and the Elgar keep the general rule
  for (const id of ['iberian', 'elgar']) for (const s of STANCES) assert.equal(DEFAULT_ITEMS[id].stances[s].dyn, DEFAULT_STANCE_DYNAMICS[s])
})

test('Transposição: the register\'s centre moves by semitones, always a whole note, the notes still the zone\'s', () => {
  for (let o = -3; o <= 3; o++) for (let t = -11; t <= 11; t++) assert.equal(60 + 12 * pitchOctave({ octave: o, transpose: t }), 60 + 12 * o + t)
  assert.equal(pitchOctave({ octave: 1 }), 1, 'missing: none')
  // in the hands: the Elgar's notes are the zone's, a fourth over the Iberian's register
  const c = createCombat()
  const pool = c.music.aimPool('scale', pitchOctave(DEFAULT_ITEMS.elgar), DEFAULT_ITEMS.elgar.span)
  const z = c.music.zone
  assert.ok(pool.length > 8)
  assert.ok(pool.every(m => Number.isInteger(m) && SCALES[z.scale].steps.includes(((m - z.root) % 12 + 12) % 12)))
  assert.ok(pool.every(m => m >= center(DEFAULT_ITEMS.elgar) - 12 && m <= center(DEFAULT_ITEMS.elgar) + 12))
})

test('the tubas\' recordings: every file there, the loops inside the sustain, the game\'s notes near a recording', () => {
  for (const [bank, folder, prefix] of [[TUBA_BANK, 'chicken-tuba-v1', 'tuba'], [BASSTROMBONE_BANK, 'chicken-basstrombone-v1', 'basstrombone']]) {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples', folder, 'manifest.json'), 'utf8'))
    const all = WIND_LAYERS.flatMap(layer => (bank.layers[layer] ?? []).map(s => ({ layer, s })))
    assert.deepEqual(manifest.layers, ['pp', 'mf', 'ff'])
    assert.equal(manifest.recordings.length, all.length)
    all.forEach(({ layer, s }, i) => {
      const r = manifest.recordings[i]
      assert.equal(r.file, `${prefix}-${layer}-${s.midi}.wav`)
      assert.equal(r.cents, s.cents); assert.equal(r.loop_start, s.loopStart); assert.equal(r.loop_end, s.loopEnd)
      assert.ok(Math.abs(s.cents) < 50)
      assert.ok(s.loopStart >= 0.5 && s.loopEnd - s.loopStart >= 0.4 && s.loopEnd < r.seconds - 0.1, `loop of ${layer} ${s.midi}`)
    })
    let bytes = 0
    for (const file of windFiles(bank)) for (const ext of ['ogg', 'm4a']) {
      const at = path.join(ROOT, 'public/samples', `${file}.${ext}`)
      assert.ok(fs.existsSync(at), `${file}.${ext}`)
      if (ext === 'ogg') bytes += fs.statSync(at).size
    }
    assert.ok(bytes < 1.1e6, `about 1 MB (${(bytes / 1e6).toFixed(2)} MB)`)
  }
  // each tuba's whole register (and its slide) is at most a semitone and a half from a recording in every layer
  const c = createCombat()
  for (const id of TUBAS) {
    const d = DEFAULT_ITEMS[id], bank = windBankOf(d.voice)
    const pool = c.music.aimPool('scale', pitchOctave(d), d.span)
    const lo = Math.min(...pool) - d.slideMax, hi = Math.max(...pool) + d.slideMax
    for (const layer of WIND_LAYERS) for (let m = Math.ceil(lo); m <= Math.floor(hi); m++) {
      assert.ok(Math.abs(windSampleOf(bank, layer, m).sample.midi - m) <= 1.5, `${id} ${layer} ${m}`)
    }
  }
})

test('the Iberian in the hands: every new note attacks (no Ligadura); the Elgar ties them', () => {
  for (const [id, tied] of [['iberian', false], ['elgar', true]]) {
    const { c, held } = inHand(id)
    go(c, true, true, 0)
    for (let k = 0; k < 5; k++) go(c, true, false, 0)
    let a = 0
    while (held.length < 2 && a > -170) { a -= 2; go(c, true, false, a * DEG) }
    assert.equal(held.length, 2, id)
    assert.equal(held[1].legato, tied, id)
    assert.equal(held[0].voice, DEFAULT_ITEMS[id].voice)
  }
  // the Iberian's note in flight goes through two enemies
  const { c } = inHand('iberian')
  go(c, true, true, 0)
  assert.equal(c.bullets.find(b => b.note).pierce, 2)
})

test('the new instruments stay off the Pátio padrão\'s shelf (Suporte, Baú or a loose item)', () => {
  const racks = defaultLayout().elements.filter(e => e.kind === 'rack').map(e => e.params?.item)
  assert.ok(racks.includes('trumpet'))
  for (const id of [...TUBAS, 'vuvuzela']) assert.ok(!racks.includes(id), id)
})

test('Nota única: the zone\'s tonic from half an octave under the register\'s centre', () => {
  // B♭ zone, octave 0: B♭3, the real vuvuzela's note
  assert.equal(tonicNote(10, 60), 58)
  assert.equal(tonicNote(0, 60), 60)
  assert.equal(tonicNote(5, 60), 65)
  assert.equal(tonicNote(6, 60), 54)
  for (let root = 0; root < 24; root++) for (const c of [36, 48, 60, 72]) {
    const m = tonicNote(root, c)
    assert.equal(((m - root) % 12 + 12) % 12, 0)
    assert.ok(m >= c - 6 && m <= c + 5)
  }
})

test('Desafinação de fábrica: each one born out of tune by a fraction of the item\'s cents, kept', () => {
  assert.equal(factoryTune(0), -1); assert.equal(factoryTune(1), 1); assert.equal(factoryTune(0.5), 0)
  for (let k = 0; k < 50; k++) { const f = factoryTune(); assert.ok(f >= -1 && f <= 1) }
  assert.equal(tuneSemis(0.5, 30), 0.15)
  assert.equal(tuneSemis(-1, 30), -0.3)
  assert.equal(tuneSemis(0.7, 0), 0, 'off: in tune')
  assert.equal(tuneSemis(undefined, 30), 0)
})

test('the Vuvuzela: a stadium horn on the pump\'s sheet, one note, freezing, never soft', () => {
  const d = DEFAULT_ITEMS.vuvuzela
  assert.ok(INSTRUMENT_IDS.includes('vuvuzela'))
  assert.equal(INSTRUMENT_WEAPON.vuvuzela, 'pump')
  assert.equal(d.reticle, 'cone')
  assert.equal(d.tonicOnly, true); assert.equal(d.sustain, true)
  assert.ok(d.pellets > 1 && d.spreadBase >= 30, 'a short, wide cone')
  assert.ok(d.range < DEFAULT_ITEMS.trumpet.range)
  assert.ok(d.stun > 0, 'Paralisa')
  assert.ok(d.outTune > 0)
  assert.equal(d.breath, 6); assert.equal(d.recoilPush, 300)
  assert.equal(windBankOf(d.voice), null, 'synthesized')
  assert.equal(VOICE_LABELS.vuvuzela, 'Vuvuzela')
  const dyn = Object.fromEntries(STANCES.map(s => [s, d.stances[s].dyn]))
  assert.deepEqual(dyn, { brood: 'mf', crouch: 'mf', crouchRun: 'mf', crouchWalk: 'f', glide: 'f', idle: 'f', walk: 'f', run: 'ff', jump: 'ff', fly: 'fff', slide: 'fff' })
  for (const s of ['fly', 'slide']) assert.deepEqual(d.stances[s].set, [{ key: 'octave', value: d.octave + 1 }])
})

test('the Vuvuzela in the hands: the tonic wherever the aim goes, one sound for the whole cone, out of tune its own way', () => {
  const { c, held } = inHand('vuvuzela')
  const tonic = tonicNote(c.music.zone.root, center(DEFAULT_ITEMS.vuvuzela))
  go(c, true, true, 0)
  assert.equal(held.length, 1, 'one sound')
  assert.equal(c.bullets.filter(b => b.note).length, DEFAULT_ITEMS.vuvuzela.pellets, 'the whole cone flies')
  assert.ok(c.bullets.filter(b => b.note).every(b => b.note.midi === tonic))
  const off = held[0].midi - tonic
  assert.ok(Math.abs(off) <= DEFAULT_ITEMS.vuvuzela.outTune / 100 + 1e-9, 'out of tune at most its cents')
  // sweeping the aim keeps the one note going
  for (let a = 0; a > -170; a -= 4) go(c, true, false, a * DEG)
  assert.equal(held.length, 1)
  assert.equal(held[0].stopped, null)
  go(c, false, false)
  // the same one keeps its tuning; another one is born with its own
  go(c, true, true, 0)
  assert.equal(held.length, 2)
  assert.ok(Math.abs(held[1].midi - tonic - off) < 1e-9)
  // in tune with the number at 0
  const tuned = inHand('vuvuzela', { outTune: 0 })
  go(tuned.c, true, true, 0)
  assert.equal(tuned.held[0].midi, tonic)
})

test('the Vuvuzela flying: blown hard, an octave up, tied to the note it was playing', () => {
  const { c, held } = inHand('vuvuzela', { outTune: 0 })
  const tonic = tonicNote(c.music.zone.root, center(DEFAULT_ITEMS.vuvuzela))
  go(c, true, true, 0)
  for (let k = 0; k < 3; k++) go(c, true, false, 0)
  const flying = { ...body, grounded: false, state: 'fly', vy: -200 }
  for (let k = 0; k < 3; k++) go(c, true, false, 0, flying)
  assert.equal(held.length, 2)
  assert.equal(held[1].midi, tonic + 12)
  assert.equal(held[1].legato, true)
})
