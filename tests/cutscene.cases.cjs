const { test } = require('node:test')
const assert = require('node:assert/strict')
const { existsSync } = require('node:fs')
const { loadTs } = require('./helpers/music.cjs')
const T = loadTs('lib/cutscene/timeline.ts')
const { DELIVERY_SCENES, DOOR, DRIVE, GRAB, OPENING, RIDE } = loadTs('lib/cutscene/delivery/scenes.ts')

const story = [{ id: 'a', seconds: 4, fadeIn: 1, fadeOut: 2 }, { id: 'b', seconds: 3 }]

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

test('A entrega: under two minutes, and every beat of a scene fits in it', () => {
  const total = T.cutsceneSeconds(DELIVERY_SCENES)
  assert.ok(total > 90 && total < 120, `${total}`)
  const fits = { ride: RIDE, doorbell: DOOR, pistol: GRAB, drive: DRIVE, opening: OPENING }
  for (const [id, beats] of Object.entries(fits)) for (const at of Object.values(beats).flat()) assert.ok(at < DELIVERY_SCENES.find(s => s.id === id).seconds, `${id} ${at}`)
  for (const f of ['winds', 'brass', 'violins', 'strings', 'waltz']) assert.ok(existsSync(`public/samples/cutscene-delivery-v1/${f}.mp3`), f)
})
