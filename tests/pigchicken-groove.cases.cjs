const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const G = loadTs('lib/pigchicken/groove.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { cleanHit } = loadTs('lib/pigchicken/net-world.ts')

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
  G.sayGroove('p1', { bar: 0.32, chorus: true })
  assert.deepEqual(G.readNetGroove(G.withNetGroove({}, 'p1')), { look: null, groove: { bar: 0.3, chorus: true } })
  assert.deepEqual(G.readNetGroove({ netGroove: 'c' }).groove, { bar: 1, chorus: true })
  assert.deepEqual(G.readNetGroove({ torso: 'x' }), { look: { torso: 'x' }, groove: null })
  assert.equal(G.readNetGroove({ torso: 'x', netGroove: 'zz' }).groove, null)
})

// a horde of one that fires at the player, for `s` seconds
const horde = c => c.spawnAliens(1000, 400, { l: 0, r: 900 }, undefined, undefined, { count: 1, pattern: 'row', shape: 'grid', move: 'still', height: 400, notes: 4, hp: 9 }, 900)
function run(s, prepare = () => {}, each = () => {}) {
  const c = createCombat(), r = { c, life: 0, events: [] }
  c.setBlastActors([{ id: 'p1', box, push() {}, hurt: d => { r.life += d } }])
  c.setBabies([])
  horde(c)
  prepare(c)
  for (let i = 0; i < s * 60; i++) { step(c); r.events.push(...c.noteEvents.splice(0)); each(r) }
  return r
}

test('in the world: the notes that reach her empty the bar and, with none left, still take no life', () => {
  const bars = new Set()
  const r = run(12, undefined, r => bars.add(Math.round(r.c.groove('p1').bar * 100)))
  assert.deepEqual([...bars], [50, 35, 20, 5, 0])
  assert.ok(r.events.filter(e => e.kind === 'damage').length > 4); assert.equal(r.life, 0)
})

test("an alien's note never saves a zombie: it goes on to the player and takes the zombie's harmony, once each", () => {
  let zombie, low = Infinity
  const r = run(4, c => {
    c.addTrainingZombie(450, 1080); zombie = c.targets.find(t => t.kind === 'zombie')
    zombie.w = 200; zombie.h = 1080; zombie.maxHp = 100; zombie.harmony = 90
  }, () => { zombie.x = 450; zombie.y = 1080; low = Math.min(low, zombie.harmony) })
  assert.ok(low < 90 && low >= 0); assert.notEqual(zombie.state, 'converted')
  assert.ok(r.events.some(e => e.kind === 'damage'), 'it still reaches the player')
})

test("online: what an alien's note takes from the owner's zombie travels alone", () => {
  assert.deepEqual(cleanHit({ id: 3, d: 0, px: 0, x: 1, y: 2, un: 50 }), { id: 3, d: 0, px: 0, x: 1, y: 2, un: 50 })
  assert.equal('un' in cleanHit({ id: 3, d: 0, px: 0, x: 1, y: 2, un: -5 }), false)
})

test('in the Refrão the notes that come near go back by themselves and none reaches her', () => {
  const r = run(6, c => { const g = c.groove('p1'); g.bar = 1; g.chorus = true })
  const back = r.events.filter(e => e.kind === 'rebate')
  assert.ok(back.length > 2); assert.ok(back.every(e => e.player === 'p1' && e.grade === 'perfect'))
  assert.equal(r.events.filter(e => e.kind === 'damage').length, 0); assert.equal(r.life, 0)
  assert.ok(r.c.targets.every(t => t.kind !== 'alien' || t.hp < t.maxHp || t.deadT > 0), 'the ones sent back reach the alien')
})

test('the field shrinks with the bar, down to close round her body, and goes out at the end', () => {
  const at = bar => G.chorusField(bar, box), half = Math.hypot(80, 150) / 2
  assert.equal(at(1).r, G.FIELD_REACH); assert.equal(at(1).alpha, 1)
  assert.ok(at(1).r > at(0.6).r && at(0.6).r > at(0.2).r)
  assert.ok(at(0).r > half && at(0).r < half + 15); assert.equal(at(0).alpha, 0)
  const big = { l: 0, r: 300, t: 0, b: 400 }
  assert.ok(G.chorusField(1, big).r > G.chorusField(0, big).r)
})

test('the notes turn at the edge of the field drawn, nearer to her as the Refrão goes on', () => {
  const turned = []
  run(9.5, c => { const g = c.groove('p1'); g.bar = 1; g.chorus = true }, r => {
    const [f] = r.c.chorusFields()
    if (!r.c.targets.some(t => t.kind === 'alien')) horde(r.c) // (three notes back turn it into music: another comes)
    for (const e of r.events.splice(0)) if (e.kind === 'rebate') turned.push({ d: Math.hypot(e.shot.x - f.x, e.shot.y - f.y), r: f.r, lit: f.hits.length })
  })
  assert.ok(turned.length > 3); assert.ok(turned.every(t => t.d < t.r + 30 && t.lit > 0))
  assert.ok(turned.at(-1).d < turned[0].d - 30, `${turned[0].d} ${turned.at(-1).d}`)
})
