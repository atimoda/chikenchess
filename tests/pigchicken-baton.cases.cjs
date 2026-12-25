'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const B = loadTs('lib/pigchicken/baton.ts')

const D = DEFAULT_ITEMS.baton
const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
function step(c, input = {}, angle = 0, dt = 0.016) {
  c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, angle,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
}
function holding() {
  const c = createCombat(), played = []
  c.setMusicOut({ note: (voice, midi) => played.push({ voice, midi }), hold: () => null, drum: () => {} })
  c.give('baton'); step(c, { slot: 1 }); for (let i = 0; i < 40; i++) step(c)
  c.sounds.length = 0
  return { c, played }
}
const tip = angle => { const l = B.batonLine(D, { x: 0, y: 0 }, angle, 1, 1); return { x: l.x2, y: l.y2 } }
const coming = (c, x, y, vx = 0, vy = 0, more = {}) => c.fireNoteShot({ x, y, vx, vy, midi: 64, color: '#fff', size: 8, glow: 0.5, arriveAt: c.music.time + 5, source: 'test', timbre: 'violin', ...more })

test('a note that touches the still Batuta goes where she aims as a nota de ataque, with the alien\'s sound', () => {
  const { c, played } = holding(), t = tip(-0.6)
  step(c, {}, -0.6); c.sounds.length = 0
  const n = coming(c, t.x + 40, t.y, -600, 0)
  for (let i = 0; i < 6; i++) step(c, {}, -0.6)
  assert.equal(n.state, 'rebated'); assert.ok(n.attack); assert.equal(n.voice, 'violin')
  assert.ok(Math.abs(Math.atan2(n.vy, n.vx) + 0.6) < 1e-6, 'where she aims')
  assert.deepEqual(played.map(p => p.voice), ['violin'])
  assert.equal(c.sounds.filter(s => s.kind === 'swing').length, 0, 'the baton itself is silent')
})

test('a note that does not touch it goes by; a fast one is not skipped', () => {
  const { c } = holding(), t = tip(0)
  const far = coming(c, t.x, t.y - 60)
  const fast = coming(c, t.x - 10, t.y - 90, 0, 9000)
  step(c); step(c)
  assert.equal(far.state, 'incoming'); assert.equal(fast.state, 'rebated')
})

test('it points where she aims, on either side', () => {
  const up = B.batonLine(D, { x: 0, y: 0 }, -Math.PI / 2, 1, 1), left = B.batonLine(D, { x: 0, y: 0 }, Math.PI, -1, 1)
  assert.ok(Math.abs(up.x2 - up.x1) < 1 && up.y2 < up.y1)
  assert.ok(left.x2 < left.x1 && left.x1 < 0)
})

test('a click makes no sound; a flick of the aim is a soft breath, now and then', () => {
  const { c } = holding()
  step(c, { melee: true }); for (let i = 0; i < 30; i++) step(c)
  assert.deepEqual(c.sounds.filter(s => s.kind === 'swing'), [])
  for (let i = 0; i < 20; i++) step(c, {}, i * 0.02)
  assert.deepEqual(c.sounds.filter(s => s.kind === 'swing'), [], 'moving slowly')
  step(c, {}, 1.4); step(c, {}, 0.4)
  assert.deepEqual(c.sounds.filter(s => s.kind === 'swing').map(s => s.item), ['baton'])
})

test('a ball it touches is turned once and keeps its notes', () => {
  const { c } = holding(), t = tip(0)
  const n = coming(c, t.x, t.y, 0, 0, { state: undefined })
  n.state = 'fused'; n.parts = [{ midi: 60, color: '#fff', size: 8, glow: 0.5, source: 'test', attack: true }]
  step(c); const vx = n.vx
  assert.ok(vx > 100)
  n.vx = 0; step(c)
  assert.equal(n.vx, 0, 'still touching it: not again'); assert.equal(n.parts.length, 1)
})

test('its blows beat three, the last one the widest', () => {
  assert.deepEqual(D.combo.map(s => s.kind), ['down', 'flat', 'up'])
  assert.ok(D.combo[2].arc > D.combo[0].arc)
})
