// What comes off whoever is hurt: feathers of the birds, blood of the other animals and of people, as much as the share
// of life the blow took (lib/pigchicken/hurt-spray.ts, enemy-effects.ts), the push of a zombie's bite, and the same online.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const H = loadTs('lib/pigchicken/hurt-spray.ts')
const { EnemyEffects, STAIN_LASTS } = loadTs('lib/pigchicken/enemy-effects.ts')
const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const N = loadTs('lib/pigchicken/net-acts.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const FEATHERS = { spill: 'feathers', colors: ['#ffffff'] }
const art = breed => LOOK_ART.resolve(LOOK_ART.breedLook(breed))

test('a part gives the colours it is painted in, a gradient its stops', () => {
  assert.deepEqual(H.paints('<path fill="#aa0000"/><path fill="none"/><path fill="#aa0000"/><path fill="#00bb00"/>'), ['#aa0000', '#00bb00'])
  assert.deepEqual(H.paints('<defs><linearGradient id="a-1"><stop stop-color="#111111"/><stop stop-color="#222222"/></linearGradient></defs><path fill="url(#a-1)"/><path fill="url(#gone)"/>'), ['#111111', '#222222'])
})

test('birds lose feathers of their own colours; the pig, the fox and people bleed', () => {
  const hen = H.skinOf(art('caipira')), other = H.skinOf(art('cemani'))
  assert.equal(hen.spill, 'feathers')
  assert.ok(hen.colors.length > 3 && hen.colors.every(c => /^#[0-9a-f]{3,6}$/i.test(c)), String(hen.colors))
  assert.notDeepEqual(hen.colors, other.colors, 'each breed its own')
  for (const breed of ['porco-rosa', 'raposa-vermelha', 'humano-homem']) assert.equal(H.skinOf(art(breed)).spill, 'blood', breed)
})

test('how much flies grows with the share of life lost, and none without damage', () => {
  for (const skin of [FEATHERS, H.BLOOD]) {
    const n = (share, down = false, more = 1) => H.howMuch(skin, { share, dir: 1, down }, more)
    assert.equal(n(0), 0)
    assert.equal(n(0.5, false, 0), 0)
    assert.ok(n(0.05) >= 2 && n(0.05) < n(0.2) && n(0.2) < n(0.6) && n(0.6) < n(1), 'more and more')
    assert.ok(n(0.2, true) > n(0.2), 'and more with the last blow')
    assert.ok(n(0.2, false, 1.6) > n(0.2), 'and more where it hurts more')
    assert.equal(n(50), n(1), 'never more than a whole life')
  }
  // a drizzle that takes a hair of life each time plucks one now and then
  assert.equal(H.howMuch(FEATHERS, { share: 0.004, dir: 0, down: false }, 1, 0.1), 0)
  assert.equal(H.howMuch(FEATHERS, { share: 0.004, dir: 0, down: false }, 1, 0.95), 1)
})

test('feathers fly on with the blow, rock down to the floor, rest there and go', () => {
  const fx = new EnemyEffects()
  fx.spill(FEATHERS, { share: 0.6, dir: 1, down: false }, 0, 800)
  const born = fx.feathers.length
  assert.ok(born > 15)
  for (let i = 0; i < 12; i++) fx.step(1 / 60, [], 1000)
  assert.ok(fx.feathers.filter(f => f.x > 0).length > born * 0.7, 'most of them the way it went')
  const fastest = Math.max(...fx.feathers.map(f => Math.abs(f.vy)))
  assert.ok(fastest < 330, 'the air stops them at once: ' + fastest)
  for (let i = 0; i < 60 * 5; i++) fx.step(1 / 60, [], 1000)
  assert.ok(fx.feathers.some(f => f.resting) && fx.feathers.every(f => f.y <= 1000), 'they land on the floor')
  for (let i = 0; i < 60 * 12; i++) fx.step(1 / 60, [], 1000)
  assert.equal(fx.feathers.length, 0)
  fx.settings.feathers = 0
  fx.spill(FEATHERS, { share: 1, dir: 1, down: true }, 0, 800)
  assert.equal(fx.feathers.length, 0, 'none when they are off')
})

test('a drop that lands leaves its mark for a while', () => {
  const fx = new EnemyEffects()
  fx.spill(H.BLOOD, { share: 0.6, dir: -1, down: false }, 0, 900)
  for (let i = 0; i < 90; i++) fx.step(1 / 60, [], 1000)
  assert.equal(fx.drops.length, 0)
  assert.ok(fx.stains.length > 5 && fx.stains.every(s => s.y === 1000))
  for (let i = 0; i < 60 * STAIN_LASTS + 5; i++) fx.step(1 / 60, [], 1000)
  assert.equal(fx.stains.length, 0)
})

test('the body tells once what it took, from which side, and what comes off it', t => {
  const { engine } = jumpEngine(t), x = engine.getMotionState().x, life = loadTs('lib/chicken/params.ts').CHICKEN_PARAMS.maxHp
  assert.equal(engine.takeHurt(), null)
  engine.hurt(life * 0.1, x - 50); engine.hurt(life * 0.15, x - 50)
  const w = engine.takeHurt()
  assert.ok(Math.abs(w.share - 0.25) < 1e-9, 'both blows together: ' + w.share)
  assert.equal(w.dir, 1); assert.equal(w.down, false); assert.equal(w.skin.spill, 'feathers')
  assert.equal(engine.takeHurt(), null, 'only once')
  engine.hurt(life * 5, x + 50)
  const last = engine.takeHurt()
  assert.equal(last.down, true); assert.equal(last.share, 1); assert.equal(last.dir, -1)
  // a push that only counts for the grab takes nothing from her life
  engine.impulse(240, -130, true, 15, false)
  assert.equal(engine.takeHurt(), null)
  assert.ok(engine.getMotionState().vx > 0, 'but it pushes her')
})

const step = (c, body, input = {}) => c.step(1 / 60, body, { x: body.x, y: body.y - 60 }, { x: body.x, y: body.y - 60 }, 0,
  { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input }, [], 1000, () => {}, { peckOrigin: { x: body.x, y: body.y - 60 } })

test("a zombie's bite pushes her away from it, and what she lost flies from the bite", () => {
  const c = createCombat(), body = { x: 500, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, bites = []
  let wound = null
  c.setHurt((amount, fromX, push) => { bites.push({ amount, fromX, push }); wound = { share: 0.15, dir: Math.sign(500 - fromX), down: false, skin: FEATHERS, scale: 0.5 } })
  c.setBlastActors([{ id: 'p1', box: { l: 460, r: 540, t: 880, b: 1000 }, push: () => {}, wound: () => { const w = wound; wound = null; return w } }])
  c.addTrainingZombie(420, 1000)
  for (let i = 0; i < 60 * 6 && !bites.length; i++) step(c, body)
  assert.ok(bites.length, 'bitten')
  assert.ok(bites[0].push.x * Math.sign(500 - bites[0].fromX) > 100 && bites[0].push.y < 0, 'away from it and a little up')
  step(c, body)
  // (few of them: it bites again and again)
  assert.ok(c.enemyEffects.feathers.length > 0 && c.enemyEffects.feathers.length < 6, String(c.enemyEffects.feathers.length))
  assert.ok(c.enemyEffects.feathers.every(f => Math.abs(f.x - 500) < 90 && f.y > 850), 'from where the teeth got her')
})

test('online, the others see it too: feathers in her colours, or blood', () => {
  const act = N.hurtAct({ share: 0.3456, dir: -1, down: true, skin: FEATHERS, scale: 0.5 }, 10.4, 20.6, 1.6)
  const got = N.cleanAct({ ...act, s: 0 }, DEFAULT_ITEMS)
  assert.deepEqual([got.k, got.x, got.y, got.v, got.d, got.z, got.m, got.c], ['hu', 10, 21, 0.346, -1, 1, 1.6, ['#ffffff']])
  const blood = N.cleanAct({ ...N.hurtAct({ share: 0.2, dir: 1, down: false, skin: H.BLOOD, scale: 0.5 }, 0, 0), s: 0 }, DEFAULT_ITEMS)
  assert.equal(blood.c, undefined)
  assert.equal(N.cleanAct({ k: 'hu', s: 0, x: 0, y: 'a', v: 1, d: 1, sc: 1 }, DEFAULT_ITEMS), null)
  const wild = N.cleanAct({ k: 'hu', s: 0, x: 0, y: 0, v: 99, d: 7, sc: 99, m: 99, c: ['red', '#abcdef', 4] }, DEFAULT_ITEMS)
  assert.deepEqual([wild.v, wild.d, wild.sc, wild.m, wild.c], [1, 1, 3, 3, ['#abcdef']])
  const c = createCombat()
  c.addRemoteActs([got], 7)
  assert.ok(c.enemyEffects.feathers.length > 10 && !c.enemyEffects.drops.length)
  c.addRemoteActs([blood], 7)
  assert.ok(c.enemyEffects.drops.length > 5)
})

test('the numbers of the bite come from the Itens panel, only its item keeps them, and they go back whole', () => {
  const I = loadTs('lib/pigchicken/items.ts'), E = loadTs('lib/pigchicken/enemies.ts'), file = I.itemsDefaultsFile(I.DEFAULT_ITEMS)
  assert.equal(file.zombieBite.biteDamage, 15)
  assert.ok(Object.entries(file).every(([id, d]) => id === 'zombieBite' || !('biteDamage' in d)))
  assert.equal(I.itemsFileProblem(file), null)
  E.tuneZombies(I.itemsOver({ zombieBite: { biteDamage: 40, biteTime: 0.4, biteWind: 0.9, biteStart: 150, biteHeight: 200 } }).zombieBite)
  assert.deepEqual([E.ZOMBIE_BITE.damage, E.ZOMBIE_REACH.x, E.ZOMBIE_REACH.y, E.ZOMBIE_ROAM.reachY], [40, 150, 200, 200])
  assert.ok(E.ZOMBIE_TIMES.bite < E.ZOMBIE_TIMES.attack, 'the mouth closes before the blow is over')
  E.tuneZombies(I.DEFAULT_ITEMS.zombieBite)
  assert.deepEqual([E.ZOMBIE_BITE, E.ZOMBIE_REACH, E.ZOMBIE_PUSH, E.ZOMBIE_TIMES], [{ damage: 15, start: 62 }, { x: 90, y: 120 }, { x: 240, y: 130 }, { attack: 0.7, bite: 0.45, hurt: 0.35, dead: 1.2 }])
})
