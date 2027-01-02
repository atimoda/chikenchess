// The labels of Usar as buttons (lib/pigchicken/use-tags.ts): which one a press lands on, whose it is, and the press
// itself in the player's engine (setPlate), whatever that player plays with.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const { loadTs } = require('./helpers/music.cjs')

const T = loadTs('lib/pigchicken/use-tags.ts')
const at = (x, y, zoom = 1, finger = false) => T.useTagAt(x, y, zoom, finger)

test('a press lands on the label it is over, and a finger may land around it', () => {
  T.clearUseTags()
  T.addUseTag('p1', 100, 50, 60, 16)
  assert.equal(at(125, 55)?.by, 'p1')
  assert.equal(at(100, 70), null, 'a mouse has to be on it')
  assert.equal(at(100, 70, 1, true)?.by, 'p1', 'a finger does not')
  assert.equal(at(100, 80, 1, true), null)
  // the same finger far away from the scene covers more of the world
  assert.equal(at(100, 80, 0.5, true)?.by, 'p1')
  T.clearUseTags()
  assert.equal(at(100, 50), null, 'the next frame draws its own')
})

test('between two labels the one that holds the point wins, then the nearest', () => {
  T.clearUseTags()
  T.addUseTag('p1', 100, 50, 60, 16)
  T.addUseTag('p2', 100, 74, 60, 16)
  T.addUseTag('p2', 100, 74, 60, 16)
  assert.equal(T.useTags.length, 2, 'drawn in two panes, it is one')
  assert.equal(at(100, 57, 1, true)?.by, 'p1')
  assert.equal(at(100, 67, 1, true)?.by, 'p2')
  T.addUseTag(undefined, 300, 50, 60, 16)
  assert.equal(at(300, 50), null, 'nobody\'s label does nothing')
})

test('a text label is as wide as its text, over its baseline', () => {
  T.clearUseTags()
  T.addTextTag({ measureText: s => ({ width: s.length * 7 }) }, 'p1', 'E: pegar', 0, 100)
  assert.deepEqual({ ...T.useTags[0] }, { by: 'p1', action: 'grab', x: 0, y: 96, w: 56, h: 16 })
})

test('the press is that player\'s Usar until it is let go, with a gamepad or the keys only too, and never Correr\'s', t => {
  const { engine } = jumpEngine(t)
  let now = 1
  for (const devices of [null, ['mouse'], ['kb2'], ['pad1']]) {
    engine.setDevices(devices)
    assert.equal(engine.getActions().grab, false)
    engine.setPlate('grab')
    assert.equal(engine.getActions().grab, true, `${devices}`)
    assert.equal(engine.grabIsRun(), false)
    assert.equal(engine.peekUse(now++), true, 'doors and portals read it too')
    engine.setPlate(null)
    assert.equal(engine.getActions().grab, false)
    assert.equal(engine.peekUse(now++), false)
  }
})

test('in a split screen a point is read by the camera of its own pane', t => {
  globalThis.window = Object.assign(new EventTarget(), { innerWidth: 1000, innerHeight: 600 })
  t.after(() => { delete globalThis.window })
  const L = loadTs('lib/pigchicken/live-camera.ts')
  L.moveLiveCamera(0, 0, 1)
  const pane = { x: 500, y: 0, w: 500, h: 600 }
  L.moveSplitCameras({ x: 0, y: 0, w: 500, h: 600 }, [{ viewer: 'p2', pane, camera: { x: 2000, y: 0, zoom: 1 } }])
  assert.deepEqual(L.paneToWorld(100, 300), { x: 100, y: 300, zoom: 1 })
  assert.deepEqual(L.paneToWorld(600, 300), { x: 2600, y: 300, zoom: 1 })
  L.moveSplitCameras(null, [])
  assert.equal(L.paneToWorld(600, 300).x, 600)
})

test('a target of a Jogo musical under the point goes before the label drawn over it', () => {
  const { LESSONS, defaultLesson } = loadTs('lib/pigchicken/lessons/index.ts'), { bindLessonPlay } = loadTs('components/pigchicken/lesson-play.ts')
  const { lessonsSeen } = loadTs('lib/pigchicken/lesson-store.ts')
  const play = bindLessonPlay({ onStickTap() {}, bullets: [], netBodies: [] }, { engines: () => [], editing: () => false, width: () => 4000 })
  play.set([{ id: 'sheep', kind: 'lesson', x: 1000, y: 200, w: 1200, h: 600, params: { lesson: defaultLesson('staff') } }])
  const b = lessonsSeen()[0], spots = LESSONS.staff.spots({})
  const { x, y, h } = spots[4], label = [b.x + x, b.y + y - h / 2 - 10]
  assert.equal(play.over(...label), false, 'nothing to press before her turn')
  b.state.phase = 'play'
  assert.equal(play.over(...label), true, "the label of a wire's Usar is drawn on the next place")
  assert.equal(play.over(b.x - 300, b.y), false)
  play.stop()
})
