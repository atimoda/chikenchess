const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const G = loadTs('lib/pigchicken/groove.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const body = { x: 400, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const step = (c, dt = 1 / 60) => c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, input, [], 1000, () => {}, { world: true })
const box = { l: 360, r: 440, t: 850, b: 1000 }

test('the bar goes up with music, down with hits, and stops at zero', () => {
  const g = G.createGroove(), p = g.of('p1')
  assert.equal(p.bar, 0.5)
  g.gain('p1', 'rebate'); assert.ok(Math.abs(p.bar - 0.6) < 1e-9)
  for (let i = 0; i < 4; i++) assert.equal(g.hit('p1'), 'bar')
  assert.equal(p.bar, 0); assert.equal(g.hit('p1'), 'empty')
  assert.equal(g.of('p2').bar, 0.5)
})

test('full, the Refrão begins once, nothing takes from it, and it runs out in its time', () => {
  const g = G.createGroove(), p = g.of('p1')
  const began = [1, 2, 3, 4, 5].map(() => g.gain('p1', 'rebate'))
  assert.deepEqual(began, [false, false, false, false, true])
  assert.ok(p.chorus); assert.equal(g.hit('p1'), 'chorus'); assert.equal(g.gain('p1', 'rebate'), false)
  g.step(5); assert.ok(Math.abs(p.bar - 0.5) < 1e-9)
  assert.deepEqual(g.step(5.01), ['p1']); assert.ok(!p.chorus); assert.equal(p.bar, 0)
})

test('online: the look carries the bar in tenths, and an old or foreign look has none', () => {
  G.sayGroove('p1', { bar: 0.42, chorus: false })
  const look = G.withNetGroove({ torso: 'x' }, 'p1')
  assert.deepEqual(G.readNetGroove(look), { look: { torso: 'x' }, groove: { bar: 0.4, chorus: false } })
  G.sayGroove('p1', { bar: 0.3, chorus: true })
  assert.deepEqual(G.readNetGroove(G.withNetGroove({}, 'p1')), { look: null, groove: { bar: 1, chorus: true } })
  assert.deepEqual(G.readNetGroove({ torso: 'x' }), { look: { torso: 'x' }, groove: null })
  assert.equal(G.readNetGroove({ torso: 'x', netGroove: 'zz' }).groove, null)
})

// a horde of one that fires at the player, for `s` seconds
function run(s, prepare = () => {}, each = () => {}) {
  const c = createCombat(), r = { c, life: 0, events: [] }
  c.setBlastActors([{ id: 'p1', box, push() {}, hurt: d => { r.life += d } }])
  c.setBabies([])
  c.spawnAliens(1000, 400, { l: 0, r: 900 }, undefined, undefined, { count: 1, pattern: 'row', shape: 'grid', move: 'still', height: 400, notes: 4, hp: 9 }, 900)
  prepare(c)
  for (let i = 0; i < s * 60; i++) { step(c); r.events.push(...c.noteEvents.splice(0)); each(r) }
  return r
}

test('in the world: the notes that reach her empty the bar first, and only then take life', () => {
  const lifeAt = new Map()
  const r = run(12, undefined, r => { const b = Math.round(r.c.groove('p1').bar * 100); if (!lifeAt.has(b)) lifeAt.set(b, r.life) })
  assert.deepEqual([...lifeAt], [[50, 0], [35, 0], [20, 0], [5, 0], [0, 0]])
  assert.ok(r.life > 0)
})

test('in the Refrão the notes that come near go back by themselves and none reaches her', () => {
  const r = run(6, c => { const g = c.groove('p1'); g.bar = 1; g.chorus = true })
  const back = r.events.filter(e => e.kind === 'rebate')
  assert.ok(back.length > 2); assert.ok(back.every(e => e.player === 'p1' && e.grade === 'perfect'))
  assert.equal(r.events.filter(e => e.kind === 'damage').length, 0); assert.equal(r.life, 0)
  assert.ok(r.c.targets.every(t => t.kind !== 'alien' || t.hp < t.maxHp || t.deadT > 0), 'the ones sent back reach the alien')
})
