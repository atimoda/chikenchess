// The Trompa: the item (Metais, Nota sustentada no clique on), its recorded horn (which recording a note plays, the
// loops) and a held note in the hands. docs/mechanics/patio/horn.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON } = loadTs('lib/pigchicken/items.ts')
const { HORN_SAMPLES, hornFiles, hornSampleOf } = loadTs('lib/pigchicken/horn-samples.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const ROOT = path.join(__dirname, '..')

test('the Trompa: a brass instrument on the rifle\'s sheet, its own voice, the note held while Atirar is', () => {
  const d = DEFAULT_ITEMS.horn
  assert.ok(INSTRUMENT_IDS.includes('horn'))
  assert.equal(d.instrument, true)
  assert.equal(d.voice, 'horn')
  assert.equal(VOICE_LABELS.horn, 'Trompa')
  assert.equal(d.sustain, true)
  assert.equal(d.arp, 'off')
  assert.equal(INSTRUMENT_WEAPON.horn, 'rifle')
  assert.deepEqual(d.scales, ['primary', 'fifths', 'tension', 'spiral', 'harmonic'])
  // held at the mouth, like the Trompete; the shot leaves from the bell
  assert.equal(d.pivotAt, 'mouth')
  assert.ok(d.muzzleX > 50)
  assert.equal(shotClass('horn'), 'wind')
  assert.equal(shotClass(null, 'horn'), 'wind')
})

test('recorded horn: every note plays the nearest recording, at most a semitone and a half away', () => {
  for (let m = 36; m <= 75; m++) {
    const { sample, detune } = hornSampleOf(m)
    assert.ok(Math.abs(sample.midi - m) <= 1.5, `${m} → ${sample.midi}`)
    assert.ok(Math.abs(detune - ((m - sample.midi) * 100 - sample.cents)) < 1e-9)
  }
  // a recording's own note is played as it is, only its player's tuning put right
  const c3 = hornSampleOf(48)
  assert.equal(c3.sample.midi, 48)
  assert.equal(c3.detune, -c3.sample.cents)
  // past the ends, the lowest or the highest
  assert.equal(hornSampleOf(20).sample.midi, 36)
  assert.equal(hornSampleOf(100).sample.midi, 75)
})

test('recorded horn: each file is there (Opus and the AAC twin), its loop inside the sustain and listed in the manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples/chicken-horn-v1/manifest.json'), 'utf8'))
  assert.equal(manifest.recordings.length, HORN_SAMPLES.length)
  HORN_SAMPLES.forEach((s, i) => {
    const r = manifest.recordings[i]
    assert.equal(r.midi, s.midi)
    assert.equal(r.cents, s.cents)
    assert.equal(r.loop_start, s.loopStart)
    assert.equal(r.loop_end, s.loopEnd)
    assert.ok(Math.abs(s.cents) < 50)
    assert.ok(s.loopStart >= 0.5 && s.loopEnd - s.loopStart >= 0.4 && s.loopEnd < r.seconds - 0.1, `loop of ${s.midi}`)
  })
  // one every minor third
  HORN_SAMPLES.slice(1).forEach((s, i) => assert.equal(s.midi - HORN_SAMPLES[i].midi, 3))
  for (const file of hornFiles()) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(path.join(ROOT, 'public/samples', `${file}.${ext}`)), `${file}.${ext}`)
})

test('the Trompa in the hands: a press holds one horn note until Atirar is let go', () => {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, horn: { ...DEFAULT_ITEMS.horn, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0, tremolo: 0 } })
  const held = [], played = []
  c.setMusicOut({
    note: (voice, midi) => played.push({ voice, midi }),
    hold: (voice, midi) => { const h = { voice, midi, stopped: null }; held.push(h); return { setPitch() {}, setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum() {},
  })
  c.give('horn'); c.setAimReach(0.5, 'point')
  const step = (fire, pressed) => c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  step(true, true)
  // (the notes taking it out play as it comes to the hand; holding adds none)
  const before = played.length
  for (let i = 0; i < 20; i++) step(true, false)
  assert.equal(held.length, 1)
  assert.equal(held[0].voice, 'horn')
  assert.equal(held[0].stopped, null)
  assert.equal(played.length, before)
  step(false, false)
  assert.ok(held[0].stopped !== null)
  assert.equal(held.length, 1)
})
