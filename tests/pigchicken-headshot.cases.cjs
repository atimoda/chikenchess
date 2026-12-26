// Headshot: a hit that meets the head first hurts more (lib/pigchicken/headshot.ts, docs/mechanics/patio/headshot.md)
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const { HEADSHOT, hitsHead, targetHead } = loadTs('lib/pigchicken/headshot.ts')
const { cleanHit } = loadTs('lib/pigchicken/net-world.ts')
const { hordeSize } = loadTs('lib/chicken/humanoid-horde.ts')
const body = { x: 0, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) c.step(0.016, body, body, body, 0, input, [], 1000, () => {}) }
const shot = (o = {}) => ({ x: 30, y: 60, vx: 1500, vy: 0, dist: 0, damage: 10, pierce: 0, hits: new Set(), size: 2, drop: 0, range: 10000,
  item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, by: 'p1', ...o })
const zombie = (o = {}) => ({ id: 900, kind: 'zombie', home: 0, x: 400, y: 1000, ...hordeSize(!!o.child), hp: 60, maxHp: 60, flash: 0, wobble: 0, vx: 0, deadT: 0,
  face: -1, state: 'idle', animT: 0, data: { kind: 'zombie', speed: 0, bit: false, look: 7, ...(o.child ? { child: true } : {}) } })
const lost = (t, b) => { const c = createCombat(); c.targets.push(t); c.bullets.push(shot(b)); const was = t.hp; tick(c, 30); return was - t.hp }

test('a line hits the head only when it meets it before the rest of the body', () => {
  const head = { x: 0, y: -100, r: 20 }, box = { l: -25, r: 25, t: -130, b: 0 }
  assert.equal(hitsHead(head, box, -25, -100, 1, 0), true)
  assert.equal(hitsHead(head, box, 25, -110, -1, 0), true, 'from behind too')
  assert.equal(hitsHead(head, box, -25, -60, 1, 0), false, 'the chest')
  assert.equal(hitsHead(head, box, 0, -130, 0, 1), true, 'from above')
  assert.equal(hitsHead(head, box, 0, 0, 0, -1), false, 'from below, the feet come first')
  assert.equal(hitsHead(null, box, 0, -100, 1, 0), false)
})

test('a shot on the head of a zombie, grown up or child, takes twice the damage; on the body, the plain one', () => {
  for (const child of [false, true]) {
    const h = targetHead(zombie({ child }))
    assert.equal(lost(zombie({ child }), { x: 200, y: h.y }), 10 * HEADSHOT.foe)
    assert.equal(lost(zombie({ child }), { x: 200, y: 1000 - 20 }), 10)
  }
})

test('the head goes with the pose: thrown forward in a bite', () => {
  const still = targetHead(zombie()), bite = targetHead({ ...zombie(), state: 'attack', animT: 0.45 })
  assert.ok(bite.x < still.x - 20 && bite.y > still.y + 10)
})

test('a training dummy: its bullseye counts as the head', () => {
  for (const [dy, hits] of [[0.68, HEADSHOT.foe], [0.15, 1]]) {
    const c = createCombat(), id = c.addTarget(400, 1000), t = c.targets.find(g => g.id === id), was = t.hp
    c.bullets.push(shot({ x: 200, y: 1000 - t.h * dy })); tick(c, 30)
    assert.equal(was - t.hp, 10 * hits)
  }
})

test('an alien has no head apart: the plain damage anywhere, marked or not', () => {
  const c = createCombat(), t = { ...zombie(), kind: 'alien', w: 40, h: 40, net: 6, data: {} }
  c.targets.push(t)
  c.applyNetHit({ id: 6, d: 10, px: 0, x: 400, y: 970, hs: 1 })
  assert.equal(t.hp, 50)
})

test('between players a headshot takes one and a half times, from this browser or another', () => {
  for (const [y, k] of [[20, HEADSHOT.player], [80, 1]]) for (const remote of [false, true]) {
    const c = createCombat(), got = []
    c.setBlastActors([
      { id: 'p1', box: { l: -20, r: 20, t: 0, b: 110 }, push: () => assert.fail('the shooter') },
      { id: 'p2', box: { l: 120, r: 160, t: 0, b: 110 }, push: (x, yy, d) => got.push(d), head: () => ({ x: 140, y: 20, r: 18 }) },
    ])
    c.setPvp(true)
    const plain = remote ? DEFAULT_ITEMS.pistol.damage : 10
    c.bullets.push(shot({ y, ...(remote ? { remote: true, damage: 0, by: undefined } : {}) })); tick(c, 10)
    assert.deepEqual(got, [plain * k])
  }
})

test('an explosion never is a headshot', () => {
  const h = targetHead(zombie()), near = lost(zombie(), { x: 200, y: h.y, damage: 0, explode: 60, explodeDamage: 10 })
  assert.ok(near > 0 && near <= 10)
})

test('online the owner of the enemy gets the plain damage and the mark, and makes it bigger once', () => {
  assert.equal(cleanHit({ id: 1, d: 10, px: 0, x: 0, y: 0, hs: 1 }).hs, 1)
  assert.equal(cleanHit({ id: 1, d: 10, px: 0, x: 0, y: 0, hs: 'x' }).hs, undefined)
  const c = createCombat(), t = { ...zombie(), net: 5 }
  c.targets.push(t)
  c.applyNetHit({ id: 5, d: 10, px: 0, x: 400, y: 900, hs: 1 })
  assert.equal(t.hp, 60 - 10 * HEADSHOT.foe)
  const f = createCombat(), sent = [], m = { ...zombie(), net: 5, mirror: true }
  f.setNetFollower(h => sent.push(h))
  f.targets.push(m); f.bullets.push(shot({ x: 200, y: targetHead(m).y })); tick(f, 30)
  assert.deepEqual(sent.map(h => [h.d, h.hs]), [[10, 1]])
})

test('a headshot throws more blood or feathers than the same shot on the body, more still when it kills, and none when the hat holds it all', () => {
  const more = (y, over = {}) => {
    const c = createCombat(), spilt = [], hurt = []
    c.enemyEffects.spill = (skin, w, x, yy, o) => spilt.push(o.more)
    let hp = over.hp ?? 100
    c.setBlastActors([{
      id: 'p2', box: { l: 120, r: 160, t: 0, b: 110 }, head: () => ({ x: 140, y: 20, r: 18 }), hp: () => hp,
      push: (x, yy, d) => { if (d > 0) { hurt.push(d); hp = hp - d > 0 ? hp - d : 100 } },
      wound: () => hurt.length ? { share: hurt.pop() / 100, dir: 1, down: false, skin: {}, scale: 1 } : null,
      ...over.actor,
    }])
    c.setPvp(true)
    c.bullets.push(shot({ y })); tick(c, 10)
    return spilt
  }
  assert.deepEqual(more(80), [1])
  assert.deepEqual(more(20), [HEADSHOT.more])
  assert.deepEqual(more(20, { hp: 5 }), [HEADSHOT.kill])
  assert.deepEqual(more(20, { actor: { gear: () => ({ hat: { id: 'hat:helmet', k: 0.5 }, glasses: null }) } }), [])

  const bled = (y, hp) => {
    const c = createCombat(), t = { ...zombie(), hp }, got = []
    c.enemyEffects.bleed = (_, hurt, x, yy, m = 1) => got.push(m)
    c.targets.push(t); c.bullets.push(shot({ x: 200, y: y ?? targetHead(t).y })); tick(c, 30)
    return got
  }
  assert.deepEqual([bled(980, 60), bled(null, 60), bled(null, 5)], [[1], [HEADSHOT.more], [HEADSHOT.kill]])
})
