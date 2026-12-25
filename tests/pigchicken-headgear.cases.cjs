// What a headshot does besides the damage: the headwear, its flight, the micropausa and what the other browsers are
// told (lib/pigchicken/headgear.ts, lib/chicken/head-gear.ts, docs/mechanics/patio/headshot.md)
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, ITEM_PARAM_META, ITEM_IDS, itemsOver, itemsDefaultsFile } = loadTs('lib/pigchicken/items.ts')
const { HEADSHOT, targetHead } = loadTs('lib/pigchicken/headshot.ts')
const { Headgear, gearArt } = loadTs('lib/pigchicken/headgear.ts')
const { normalizeHeadGear } = loadTs('lib/chicken/head-gear.ts')
const { marksOf } = loadTs('lib/chicken/gear-wear.ts')
const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
const { hordeBody, hordeHat, hordePerson, hordeSize, hordeZombie } = loadTs('lib/chicken/humanoid-horde.ts')
const { cleanAct, createNetActStore } = loadTs('lib/pigchicken/net-acts.ts')
const { exportFoes, importFoes, newFoeCache } = loadTs('lib/pigchicken/net-world.ts')
const { ACCESSORIES, lookWithWear, wornAccessory } = loadTs('lib/chicken/accessories.ts')
const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')

const body = { x: 0, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) c.step(0.016, body, body, body, 0, input, [], 1000, () => {}) }
const shot = (o = {}) => ({ x: 30, y: 60, vx: 1500, vy: 0, dist: 0, damage: 10, pierce: 0, hits: new Set(), size: 2, drop: 0, range: 10000,
  item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, by: 'p1', ...o })
const seedWith = hat => { for (let look = 1; ; look++) if (!!hordeHat({ look, child: false }) === hat) return look }
const zombie = (hat, o = {}) => ({ id: 900, kind: 'zombie', home: 0, x: 400, y: 1000, ...hordeSize(false), hp: 60, maxHp: 60, flash: 0, wobble: 0, vx: 0, deadT: 0,
  face: -1, state: 'idle', animT: 0, data: { kind: 'zombie', speed: 0, bit: false, look: seedWith(hat) }, ...o })
const headHit = (c, t) => { c.bullets.push(shot({ x: 200, y: targetHead(t).y })); tick(c, 14) }
// two players, the second one dressed; what she takes and how her headwear is drawn
function duel(gear, settings) {
  const c = createCombat(), got = [], wear = [], snaps = []
  if (settings) c.headgear.settings = normalizeHeadGear(settings)
  const worn = { hat: null, glasses: null, ...gear }
  c.setBlastActors([
    { id: 'p1', box: { l: -20, r: 20, t: 0, b: 110 }, push: () => assert.fail('the shooter') },
    { id: 'p2', box: { l: 120, r: 160, t: 0, b: 110 }, push: (x, y, d) => got.push(d), head: () => ({ x: 140, y: 20, r: 18 }), face: -1, gear: () => worn, setWear: w => wear.push(w), snap: d => snaps.push(d) },
  ])
  c.setPvp(true)
  const fire = () => { c.bullets.push(shot({ y: 20 })); tick(c, 14) }
  return { c, got, wear, snaps, worn, fire, last: () => wear[wear.length - 1] }
}

test('a helmet takes three shots for her, more broken each time, and is gone with the third', () => {
  const d = duel({ hat: { id: 'hat:helmet', k: 0.5 } }), looks = []
  for (let i = 0; i < 4; i++) { d.fire(); looks.push(d.last().hat) }
  assert.deepEqual(looks, [1, 2, -1, -1])
  assert.deepEqual(d.got, [0, 0, 0, 10 * HEADSHOT.player])
  assert.equal(d.c.headgear.pieces.length, 1)
  assert.deepEqual(d.snaps, [1, 1, 1, 1])
})

test('a hat takes one shot; glasses fall with the first and protect nothing; the hat goes first', () => {
  const d = duel({ hat: { id: 'hat:cap', k: 0.5 }, glasses: { id: 'glasses:gold', k: 0.5 } })
  d.fire(); assert.deepEqual([d.got.at(-1), d.last()], [0, { hat: -1, glasses: 0 }])
  d.fire(); assert.deepEqual([d.got.at(-1), d.last()], [10 * HEADSHOT.player, { hat: -1, glasses: -1 }])
})

test('protection and resistance are set in the config; 0 shots: as if it were not there', () => {
  const half = duel({ hat: { id: 'hat:cap', k: 0.5 } }, { hatShield: 50, hatHits: 2 })
  half.fire(); assert.equal(half.got[0], 10 * HEADSHOT.player / 2); assert.equal(half.last().hat, 2)
  const none = duel({ hat: { id: 'hat:cap', k: 0.5 } }, { hatHits: 0 })
  none.fire(); assert.equal(none.got[0], 10 * HEADSHOT.player); assert.equal(none.last().hat, 0)
  assert.deepEqual(normalizeChickenConfig({}).headGear, { helmetHits: 3, helmetShield: 100, hatHits: 1, hatShield: 100, glassesHits: 1, glassesShield: 0, groundSeconds: 20, backSeconds: 30, flyWith: 0 })
  assert.deepEqual(normalizeChickenConfig({ headGear: { hatHits: 99, hatShield: -4, helmetHits: 'x' } }).headGear, { ...normalizeHeadGear(), hatHits: 10, hatShield: 0 })
})

test('what fell comes back after its time, and at once with another hat', () => {
  const d = duel({ hat: { id: 'hat:cap', k: 0.5 } }, { backSeconds: 1 })
  d.fire(); assert.equal(d.last().hat, -1)
  tick(d.c, 70); assert.equal(d.last().hat, 0)
  d.fire(); assert.equal(d.last().hat, -1)
  d.worn.hat = { id: 'hat:chef', k: 0.5 }; tick(d.c); assert.equal(d.last().hat, 0)
  const never = duel({ hat: { id: 'hat:cap', k: 0.5 } }, { backSeconds: 0 })
  never.fire(); tick(never.c, 400); assert.equal(never.last().hat, -1)
})

test('it flies against the shot in an arc, smashes, drags along the ground and lies there for its time', () => {
  for (const flyWith of [0, 1]) {
    const g = new Headgear(); g.settings = normalizeHeadGear({ flyWith, groundSeconds: 2 })
    g.fly({ id: 'hat:cap', x: 0, y: -100, k: 1, face: 1, dir: 1 })
    const p = g.pieces[0], way = flyWith ? 1 : -1
    let top = 0, landed = 0, hitX = 0, t = 0
    for (; g.pieces.length && t < 20; t += 0.016) { g.step(0.016, [], 0, undefined, undefined, () => { landed++; hitX = p.x }); top = Math.min(top, p.y) }
    assert.ok(top < -115, 'up first')
    assert.equal(landed, 1)
    assert.ok(hitX * way > 40 && (p.x - hitX) * way > 5, 'it drags on the same way')
    assert.equal(Math.abs(p.vx), 0)
    assert.ok(Math.abs(p.a / Math.PI - Math.round(p.a / Math.PI)) < 0.05, 'flat')
    assert.ok(t > 2 && t < 4)
  }
})

test('each flight is its own', () => {
  const g = new Headgear()
  for (let i = 0; i < 8; i++) g.fly({ id: 'hat:cap', x: 0, y: -100, k: 1, face: 1, dir: 1 })
  assert.equal(new Set(g.pieces.map(p => p.spin)).size, 8)
})

test('every hat and pair of glasses, and the caps of the people, have a whole and a broken art', () => {
  for (const slot of ['hat', 'glasses']) for (const a of ACCESSORIES[slot]) {
    const art = gearArt(`${slot}:${a.id}`)
    assert.ok(art.svg && art.broken.includes('clipPath'), a.id)
    assert.equal(art.kind, slot === 'glasses' ? 'glasses' : a.id === 'helmet' ? 'helmet' : 'hat')
  }
  assert.equal(gearArt('comb:humano-menino').kind, 'hat')
  for (const bad of ['hat:x', 'shoes:rain', 'comb:humano-homem', 'x']) assert.equal(gearArt(bad), null)
})

test('a zombie with a hat: the first headshot only costs the hat, also for the person it turns into', () => {
  const c = createCombat(), t = zombie(true)
  c.targets.push(t)
  headHit(c, t)
  assert.equal(t.hp, 60); assert.equal(c.headgear.pieces.length, 1); assert.equal(t.data.hat.m, -1)
  const b = hordeBody(t.data, t.id)
  assert.ok(!hordeZombie(b).hair.cap && !hordePerson(b).hair.cap)
  headHit(c, t)
  assert.equal(t.hp, 60 - 10 * HEADSHOT.foe); assert.equal(c.headgear.pieces.length, 1)
})

test('the number of a headshot is bigger and in another colour; killing with one ends in a burst', () => {
  const c = createCombat(), t = zombie(false)
  c.targets.push(t); headHit(c, t)
  const n = c.texts.find(x => x.text === `${10 * HEADSHOT.foe}!`)
  assert.ok(n.size > 13 && n.color !== '#ffd166')
  assert.ok(c.sounds.some(s => s.kind === 'headshot'))
  t.hp = 5; headHit(c, t)
  assert.equal(t.state, 'dead'); assert.equal(t.data.hs, 1); assert.ok(c.sounds.some(s => s.kind === 'headKill'))
})

test('the micropausa: with a headshot by default, with any hit when the item says so, never one right after another', () => {
  const run = (y, set) => {
    const c = createCombat(), t = zombie(false)
    c.setItems?.({ ...DEFAULT_ITEMS, pistol: { ...DEFAULT_ITEMS.pistol, ...set } })
    c.targets.push(t); c.bullets.push(shot({ x: 200, y: y ?? targetHead(t).y }))
    let held = 0
    for (let i = 0; i < 40; i++) { tick(c); if (c.stopTime < 1) held++ }
    return held
  }
  const near = (n, ms) => assert.ok(Math.abs(n * 16 - ms) <= 20, `${n * 16} ms`)
  near(run(), 60); assert.equal(run(980), 0)
  assert.equal(run(null, { headStop: 0 }), 0)
  near(run(980, { hitStop: 120 }), 120)
  const c = createCombat(), t = zombie(false, { hp: 900, maxHp: 900 })
  c.targets.push(t)
  let held = 0
  for (let i = 0; i < 60; i++) { if (i % 4 === 0) c.bullets.push(shot({ x: 300, y: targetHead(t).y })); tick(c); if (c.stopTime < 1) held++ }
  assert.ok(held < 30, 'a volley is not slow motion')
})

test('the micropausa is a number of every item, kept by the defaults file', () => {
  for (const key of ['headStop', 'hitStop']) assert.ok(ITEM_PARAM_META.some(m => m.key === key))
  for (const id of ITEM_IDS) assert.equal(typeof DEFAULT_ITEMS[id].headStop, 'number', id)
  const items = structuredClone(DEFAULT_ITEMS); items.sax.hitStop = 40
  assert.equal(itemsOver(itemsDefaultsFile(items)).sax.hitStop, 40)
  assert.equal(itemsOver({ sax: { damage: 1 } }).sax.headStop, 60)
})

test('online the others see the hat of a zombie fall, and are told of a player\'s', () => {
  const owner = zombie(true), cache = newFoeCache(), mirrors = [], changes = [], c = createCombat()
  c.targets.push(owner)
  importFoes(mirrors, structuredClone(exportFoes(c.targets, 1, cache, true)), new Map())
  headHit(c, owner)
  importFoes(mirrors, structuredClone(exportFoes(c.targets, 1, cache, false)), new Map(), (t, change) => changes.push(change))
  assert.ok(changes.includes('hatOff'))

  const d = duel({ hat: { id: 'hat:cap', k: 0.5 } })
  d.c.setNetOn(true); d.fire()
  const act = cleanAct({ ...d.c.netActs.find(a => a.act.k === 'hh' && a.act.o).act, s: 0 }, DEFAULT_ITEMS)
  assert.deepEqual([act.d, act.h, act.g, act.o], [1, -1, 0, 'hat:cap'])
  const store = createNetActStore(), other = createCombat()
  store.receive(7, [act], 100); other.addRemoteActs([act], 7)
  assert.deepEqual(store.head(7, 0), { wear: { hat: -1, glasses: 0 }, snap: { at: 100, dir: 1 } })
  assert.equal(other.headgear.pieces.length, 1)
  store.keep(new Set()); assert.equal(store.head(7, 0).wear.hat, 0)
  assert.equal(cleanAct({ k: 'hh', s: 0, d: 9, h: 40, g: 'x', o: 'hat:nope', x: 1, y: 1 }, DEFAULT_ITEMS).o, undefined)
})

test('what is left of it on her head: marks over the art, the banker\'s own top hat included', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(n => marksOf(n, 4)), [0, 1, 2, 3, -1])
  const plain = { ...LOOK_ART.breedLook('caipira'), hat: 'helmet' }
  const art = n => LOOK_ART.resolve(lookWithWear(plain, { hat: n, glasses: 0 }), { hat: n, glasses: 0 }).comb.over ?? ''
  assert.ok(art(0).length < art(1).length && art(1).length < art(2).length)
  assert.equal(art(-1), LOOK_ART.resolve(LOOK_ART.breedLook('caipira')).comb.over ?? '')
  const pig = LOOK_ART.breedLook('porco-capitalista')
  assert.equal(wornAccessory(pig, 'hat'), 'topHat')
  assert.equal(wornAccessory(lookWithWear(pig, { hat: -1, glasses: 0 }), 'hat'), 'none')
  assert.equal(wornAccessory(lookWithWear(pig, { hat: -1, glasses: 0 }), 'glasses'), 'monocle')
})
