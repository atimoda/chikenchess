const { test } = require('node:test')
const assert = require('node:assert/strict')
const { statSync } = require('node:fs')
const { loadTs } = require('./helpers/music.cjs')
const T = loadTs('lib/cutscene/timeline.ts')
const B = loadTs('lib/cutscene/delivery/beats.ts')
const { storyStart } = loadTs('lib/cutscene/soundtrack.ts')
const { RATE, desk } = loadTs('scripts/cutscene-sound/desk.ts')
const { AT } = loadTs('scripts/cutscene-sound/delivery-music.ts')

// (its scenes as the player gets them, lib/cutscene/delivery/index.ts, without what paints them)
const DELIVERY = Object.entries(B.LONG).map(([id, seconds]) => ({ id, seconds }))
const story = [{ id: 'a', seconds: 4, fadeIn: 1, fadeOut: 2 }, { id: 'b', seconds: 3 }]
const near = (a, b, slack = 1e-6) => assert.ok(Math.abs(a - b) <= slack, `${a} is not ${b}`)

test('each second belongs to one scene, and the last one holds at the end', () => {
  assert.equal(T.cutsceneSeconds(story), 7); assert.equal(T.sceneStart(story, 'b'), 4)
  assert.equal(T.sceneAt(story, 3.9).scene.id, 'a'); assert.deepEqual([T.sceneAt(story, 4).scene.id, T.sceneAt(story, 4).t], ['b', 0])
  assert.deepEqual([T.sceneAt(story, 99).scene.id, T.sceneAt(story, 99).t], ['b', 3])
  assert.throws(() => T.sceneStart(story, 'z'))
})

test('a fade darkens only its own cut', () => {
  assert.equal(T.sceneAt(story, 0).dark, 1); assert.equal(T.sceneAt(story, .5).dark, .5); assert.equal(T.sceneAt(story, 1.5).dark, 0)
  assert.equal(T.sceneAt(story, 3).dark, .5); assert.equal(T.sceneAt(story, 4).dark, 0)
})

test('keys ease between their values and hold outside them', () => {
  const k = [[1, 10], [3, 20]]
  assert.deepEqual([0, 1, 2, 3, 9].map(t => T.keys(t, k)), [10, 10, 15, 20, 20])
})

test('A entrega: under two minutes, and every cut falls on a bar of the waltz', () => {
  const total = T.cutsceneSeconds(DELIVERY)
  assert.ok(total > 90 && total < 120, `${total}`)
  for (const { id } of DELIVERY) { const bars = T.sceneStart(DELIVERY, id) / B.BAR; near(bars, Math.round(bars)) }
})

test('A entrega: every beat is inside its scene, and what comes in a row comes in order', () => {
  const scene = id => DELIVERY.find(s => s.id === id).seconds
  const long = { WINDOWS: scene('windows'), RIDE: scene('ride'), TOWN: scene('town'), ROAD: scene('road'), DOOR: scene('doorbell'), GROUND: scene('doorbell') - B.DOOR.ground + scene('pistol'), EYES: scene('eyes'), CHASE: scene('drive'), ABOVE: B.ABOVE.long, CRASH: scene('drive') - B.CHASE.crash + scene('opening') }
  for (const [name, seconds] of Object.entries(long)) for (const [beat, at] of Object.entries(B[name])) for (const [i, t] of [at].flat().entries()) {
    assert.ok(t <= seconds + 1e-6 || name === 'CHASE' && beat === 'beats' || beat === 'cuts' && name === 'ROAD', `${name}.${beat} ${t}`)
    if (i) assert.ok(t > at[i - 1], `${name}.${beat}[${i}]`)
  }
  near(B.CHASE.plaza + B.ABOVE.long, B.CHASE.crash); near(B.CRASH.ends, long.CRASH)
  // the hats fall where the waltz's first notes are, two beats, one, two; the eggs crack before anybody comes out of them
  assert.deepEqual(B.ABOVE.hats.slice(1).map((t, i) => Math.round((t - B.ABOVE.hats[i]) / B.ABOVE.beat)), [2, 1, 2])
  B.CRASH.pops.forEach((t, i) => assert.ok(t > B.CRASH.cracks[i] && B.CRASH.cracks[i] > B.CRASH.eggs[i]))
})

test('A entrega: the sound is written for the scenes there are, and its file is there', () => {
  for (const { id } of DELIVERY) near(AT[id], T.sceneStart(DELIVERY, id))
  near(AT.end, T.cutsceneSeconds(DELIVERY)); near(AT.crash, AT.drive + B.CHASE.crash)
  // (160 kbit/s: the whole story and some more, for the last picture)
  assert.ok(statSync(`public${B.TRACK}`).size * 8 / 160000 > AT.end + 10)
})

test("a soundtrack starts at its click, whatever the decoder puts before it", () => {
  const rate = 48000, file = (late, click = .4) => { const s = new Float32Array(rate); s[Math.round((T.SOUND.mark + late) * rate)] = click; s.fill(.9, Math.round((T.SOUND.lead + late) * rate)); return s }
  for (const late of [0, .011, .034, .052]) near(storyStart(file(late), rate), T.SOUND.lead + late, 1 / rate)
  // no click: it is where it was written
  near(storyStart(file(0, .01), rate), T.SOUND.lead)
})

test('the desk puts a sound at its second, on its side, and makes room for it', () => {
  const d = desk(10, 12, new Map()), one = new Float32Array(480).fill(1)
  d.play('effects', one, 10.5, { pan: -1, attack: 0, gain: .5 }); d.play('music', new Float32Array(2 * RATE).fill(.5), 10); d.duck('music', 11, 20, .2)
  const parts = d.done(), [left, right] = parts.get('effects'), at = Math.round(.5 * RATE)
  assert.equal(left.findIndex(v => v !== 0) - at <= 1, true); near(left[at + 100], .5 * Math.SQRT2, 1e-5); near(right[at + 100], 0, 1e-6)
  const [music] = parts.get('music'); near(music[RATE * .4], .5, 1e-4); near(music[Math.round(RATE * 1.1)], .05, 1e-3)
})

test('the hen rental has a name in every language, with every letter drawn, that fits between the hen and the clock', () => {
  const { LOCALE_IDS } = loadTs('lib/i18n.ts'), { NAMES } = loadTs('lib/cutscene/delivery/names.ts'), { neonName } = loadTs('lib/cutscene/delivery/lettering.ts')
  assert.deepEqual(Object.keys(NAMES).sort(), [...LOCALE_IDS].sort())
  assert.equal(NAMES.pt.words.flat().join(''), 'Disque-Frango')
  assert.equal(NAMES.en.words.flat().join(''), 'Rent-a-Cluck')
  for (const locale of LOCALE_IDS) {
    for (const letter of NAMES[locale].words.flat()) assert.ok(NAMES[locale].letters[letter], `${locale}: ${letter}`)
    const name = neonName(locale, 506, 1328, -584)
    assert.ok(name.x >= 505.9 && name.x + name.wide <= 1328.1, `${locale} fits`)
    assert.ok(name.scale >= 1, `${locale} is big enough to read`)
  }
})
