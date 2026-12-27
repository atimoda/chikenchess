// The Beija-flor-dourado (lib/pigchicken/gold-bird.ts, gold-bird-store.ts): the flower's params, how it wanders and
// runs from the players, who flies it online, the soul it is once caught (it counts as many) and what it does let
// out of a Gaiola: "Caçar almas" (lib/pigchicken/soul-acts.ts and the combat's hunt).
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const B = loadTs('lib/pigchicken/gold-bird.ts')
const St = loadTs('lib/pigchicken/gold-bird-store.ts')
const S = loadTs('lib/pigchicken/souls.ts')
const A = loadTs('lib/pigchicken/soul-acts.ts')
const C = loadTs('lib/pigchicken/cages.ts')
const L = loadTs('lib/pigchicken/soul-library.ts')
const F = loadTs('lib/pigchicken/soul-follow.ts')
const N = loadTs('lib/pigchicken/net-souls.ts')
const W = loadTs('lib/pigchicken/net-world.ts')
const Lay = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

// a random that is always the same
const seeded = (seed = 7) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const BOX = { l: 0, r: 6000, t: -1400, b: 40 }, NEST = { x: 3000, y: -100 }

// ---------- the flower's params ----------
test('the flower keeps how its bird flies, runs and hunts; whatever was stored reads clean', () => {
  const d = B.defaultGoldBird()
  assert.deepEqual(d, B.GOLD_BIRD_DEFAULTS); assert.notEqual(d, B.GOLD_BIRD_DEFAULTS)
  assert.deepEqual(Object.keys(B.GOLD_BIRD_RANGES).sort(), B.GOLD_BIRD_KEYS.slice().sort(), 'a bar for every number')
  assert.deepEqual(Object.keys(B.GOLD_BIRD_LABELS).sort(), B.GOLD_BIRD_KEYS.slice().sort())
  for (const k of B.GOLD_BIRD_KEYS) { const r = B.GOLD_BIRD_RANGES[k]; assert.ok(d[k] >= r.min && d[k] <= r.max, k) }
  assert.ok(d.fleeSpeed > 510 * 1.5, 'much faster than a chicken runs')
  assert.deepEqual(B.normalizeGoldBird(null), d)
  assert.deepEqual(B.normalizeGoldBird({ speed: 9999, fleeSpeed: 205, alert: 'x', react: -1, worth: 500, hunt: 'nope', huntEvery: 2.26, junk: 1 }),
    { ...d, speed: 800, fleeSpeed: 200, react: 0, worth: 99, huntEvery: 2.5 })
  for (const hunt of A.SOUL_HUNT_ORDER) assert.equal(B.normalizeGoldBird({ hunt }).hunt, hunt)
  assert.deepEqual(B.goldSoulAct({ ...d, hunt: 'release', huntSpeed: 300, huntEvery: 9, huntRange: 150 }), { help: 'hunt', hunt: 'release', huntSpeed: 300, every: 9, range: 150 })
  // whose flower it is: the Beija-flor-dourado's until another one is chosen
  assert.equal(d.kind, 'gold')
  for (const kind of B.HUMMER_IDS) assert.equal(B.normalizeGoldBird({ kind }).kind, kind)
  for (const kind of ['chick', 7, null, 'rare.fenix']) assert.equal(B.normalizeGoldBird({ kind }).kind, 'gold')
  // the element of the layout
  assert.equal(Lay.ELEMENT_DEFS.goldbird.group, 'Almas')
  const el = Lay.normalizeElement({ id: 'f1', kind: 'goldbird', x: 500, y: -70, w: 1, h: 1, params: { goldBird: { fleeSpeed: 1200, hunt: 'cagedFirst' } } })
  assert.deepEqual([el.w, el.h], [B.GOLD_BIRD_BOX.w, B.GOLD_BIRD_BOX.h], 'its size is fixed')
  assert.deepEqual(el.params.goldBird, { ...d, fleeSpeed: 1200, hunt: 'cagedFirst' })
  assert.deepEqual(Lay.defaultParams('goldbird').goldBird, d)
  assert.deepEqual(B.goldNest({ x: 100, y: 0, w: 70 }), { x: 135, y: -30 })
})

test("another hummingbird's flower: its colours, its bird, and the soul it is once caught, here and online", () => {
  const D = loadTs('components/pigchicken/draw/gold-bird.ts')
  const looks = B.HUMMER_IDS.map(k => JSON.stringify(D.flowerColours(k)))
  assert.equal(new Set(looks).size, B.HUMMER_IDS.length, 'no two flowers alike')
  for (const kind of B.HUMMER_IDS) {
    const look = L.hummerEntry(kind).look, c = D.flowerColours(kind)
    for (const p of c.petals) assert.ok(Object.values(look).includes(p), kind)
    St.resetGoldBirds(); St.setGoldNests([{ id: 'f', ...NEST, params: { ...B.defaultGoldBird(), kind } }])
    assert.equal(St.goldBirdsSeen()[0].kind, kind)
    const s = L.hummerSoul(3, kind, 12, B.goldSoulAct(B.defaultGoldBird())), back = N.soulFromWho(JSON.parse(JSON.stringify(N.soulWho(s))), 9)
    assert.equal(L.entryOf(back).id, kind); assert.equal(S.soulWorth(back), 12)
    assert.equal(back.act?.help, kind === 'gold' ? 'hunt' : undefined, 'only the Beija-flor-dourado hunts')
  }
  St.resetGoldBirds()
})

// ---------- loose in the Pátio ----------
test('left alone it hovers from spot to spot, inside the Pátio, over the floor and within its range of the flower', () => {
  for (const range of [0, 500]) {
    const p = { ...B.defaultGoldBird(), range }, b = B.newGoldBird(NEST, p), rand = seeded(range + 3)
    const env = { nest: NEST, box: BOX, threats: [] }
    const modes = new Set(); let far = 0, moved = 0
    for (let t = 0; t < 60; t += 0.016) {
      const x = b.x, y = b.y
      B.goldBirdStep(b, p, env, 0.016, rand)
      modes.add(b.mode); moved += Math.hypot(b.x - x, b.y - y)
      far = Math.max(far, Math.hypot(b.x - NEST.x, b.y - NEST.y))
      assert.ok(b.x >= BOX.l && b.x <= BOX.r && b.y >= BOX.t && b.y <= BOX.b - 40, `inside its air (${Math.round(b.x)}, ${Math.round(b.y)})`)
      if (b.mode === 'hover' && Math.hypot(b.vx, b.vy) < 5) assert.ok(b.y <= BOX.b - p.height + 8, `it hovers over the floor by its height (${Math.round(b.y)})`)
    }
    assert.deepEqual([...modes].sort(), ['dart', 'hover'], 'nobody near: it never runs')
    assert.ok(moved > 2000, `it gets around (${Math.round(moved)})`)
    if (range) assert.ok(far <= range + 30, `within ${range} of its flower (${Math.round(far)})`)
    else assert.ok(far > 600, `the whole Pátio is its (${Math.round(far)})`)
  }
})

test('a player inside its alert makes it run after its reaction; a chicken running at it never gets there', () => {
  const p = { ...B.defaultGoldBird(), stamina: 0 }, b = B.newGoldBird(NEST, p), rand = seeded(11)
  const her = { x: NEST.x - 1500, y: 40 - 90 }, env = { nest: NEST, box: BOX, threats: [her] }
  // far away: nothing
  B.goldBirdStep(b, p, env, 0.016, rand)
  assert.equal(b.seen, 0)
  // inside the alert: it takes its reaction to notice
  her.x = b.x - p.alert + 20; her.y = b.y
  B.goldBirdStep(b, p, env, 0.016, rand)
  assert.notEqual(b.mode, 'flee', 'not at once')
  for (let t = 0; t < p.react + 0.05; t += 0.016) B.goldBirdStep(b, p, env, 0.016, rand)
  assert.equal(b.mode, 'flee')
  // she runs straight at it for a minute (510 px/s, and she flies as well as it does): never within a Passaguá
  let nearest = Infinity
  for (let t = 0; t < 60; t += 0.016) {
    const dx = b.x - her.x, dy = b.y - her.y, d = Math.hypot(dx, dy) || 1
    her.x += (dx / d) * 510 * 0.016; her.y += (dy / d) * 510 * 0.016
    B.goldBirdStep(b, p, env, 0.016, rand)
    nearest = Math.min(nearest, Math.hypot(b.x - her.x, b.y - her.y))
    assert.ok(b.x >= BOX.l && b.x <= BOX.r && b.y >= BOX.t && b.y <= BOX.b - 40, 'still inside its air')
  }
  assert.ok(nearest > 100, `she never got near (${Math.round(nearest)})`)
})

test('its breath runs out: tired, it drifts where it is and does not run until it rests', () => {
  const p = { ...B.defaultGoldBird(), stamina: 2, rest: 1.5 }, b = B.newGoldBird(NEST, p), rand = seeded(5)
  const her = { x: NEST.x - 200, y: NEST.y }, env = { nest: NEST, box: BOX, threats: [her] }
  const chase = s => { for (let t = 0; t < s; t += 0.016) { const dx = b.x - her.x, dy = b.y - her.y, d = Math.hypot(dx, dy) || 1; her.x += (dx / d) * 510 * 0.016; her.y += (dy / d) * 510 * 0.016; B.goldBirdStep(b, p, env, 0.016, rand) } }
  let ran = 0
  for (let t = 0; t < 30 && b.mode !== 'tired'; t += 0.016) { chase(0.016); if (b.mode === 'flee') ran += 0.016 }
  assert.equal(b.mode, 'tired')
  assert.ok(ran >= 1.9, `after its breath, which comes back while it is left alone (${ran.toFixed(2)} s running)`)
  // she walks up to it: it stays
  her.x = b.x - 40; her.y = b.y
  for (let t = 0; t < 1; t += 0.016) B.goldBirdStep(b, p, env, 0.016, rand)
  assert.equal(b.mode, 'tired')
  assert.ok(Math.hypot(b.vx, b.vy) < 30, 'almost still')
  // rested, with her right there: it is off at once
  for (let t = 0; t < 0.7; t += 0.016) B.goldBirdStep(b, p, env, 0.016, rand)
  assert.equal(b.mode, 'flee')
  assert.equal(b.breath <= p.stamina && b.breath > p.stamina - 0.5, true, 'with its breath back')
  // a shove (a Passaguá with no Gaiola) makes it run whatever its reaction
  const q = { ...p, react: 1 }, slow = B.newGoldBird(NEST, q)
  St.resetGoldBirds(); St.setGoldRole('local'); St.setGoldNests([{ id: 'f', ...NEST, params: q }])
  St.stepGoldBirds(0.016, { box: BOX, threats: [{ x: NEST.x - 100, y: NEST.y }] }, rand)
  assert.notEqual(St.goldBirdsSeen()[0].mode, 'flee')
  St.scareGoldBird('f'); St.stepGoldBirds(0.016, { box: BOX, threats: [{ x: NEST.x - 100, y: NEST.y }] }, rand)
  assert.equal(St.goldBirdsSeen()[0].mode, 'flee')
  assert.equal(slow.mode, 'hover')
  St.resetGoldBirds()
})

// ---------- who flies them ----------
test('each flower has its bird; caught, another one is born after the time of the flower (or never)', () => {
  St.resetGoldBirds(); St.setGoldRole('local')
  const p = B.defaultGoldBird(), env = { box: BOX, threats: [] }
  St.setGoldNests([{ id: 'a', x: 1000, y: -100, params: { ...p, respawn: 5 } }, { id: 'b', x: 4000, y: -100, params: p }])
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n, b.x, b.y, b.worth]), [['a', 0, 1000, -100, 25], ['b', 1, 4000, -100, 25]])
  assert.deepEqual(St.goldNestsSeen().map(n => n.empty), [false, false])
  St.catchGoldBird('a'); St.catchGoldBird('b'); St.catchGoldBird('nope')
  assert.equal(St.goldBirdsSeen().length, 0)
  assert.deepEqual(St.goldNestsSeen().map(n => n.empty), [true, true])
  for (let t = 0; t < 4.9; t += 0.05) St.stepGoldBirds(0.05, env)
  assert.equal(St.goldBirdsSeen().length, 0, 'not yet')
  for (let t = 0; t < 0.3; t += 0.05) St.stepGoldBirds(0.05, env)
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n]), [['a', 2]], 'another bird, with another number; the other flower stays empty')
  for (let t = 0; t < 30; t += 0.05) St.stepGoldBirds(0.05, env)
  assert.deepEqual(St.goldBirdsSeen().map(b => b.id), ['a'])
  // a flower taken out of the layout takes its bird; another Pátio starts over
  St.setGoldNests([{ id: 'b', x: 4000, y: -100, params: p }])
  assert.equal(St.goldBirdsSeen().length, 0)
  St.resetGoldBirds(); St.setGoldNests([{ id: 'c', x: 0, y: 0, params: p }])
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n]), [['c', 0]])
  St.resetGoldBirds()
})

test("online the lobby's owner flies them and the others show where it says; a new owner goes on from there", () => {
  St.resetGoldBirds(); St.setGoldRole('local')
  const p = { ...B.defaultGoldBird(), respawn: 3 }, nests = [{ id: 'a', x: 1000, y: -100, params: p }, { id: 'b', x: 4000, y: -100, params: p }]
  const env = { box: BOX, threats: [] }
  St.setGoldNests(nests)
  assert.equal(St.goldNetOut(), null, 'offline: nothing to say')
  St.setGoldRole('owner')
  for (let t = 0; t < 3; t += 0.05) St.stepGoldBirds(0.05, env, seeded(2))
  const out = JSON.parse(JSON.stringify(St.goldNetOut()))
  for (const e of out.l) { e[6] = 0; e[7] = 0 } // (standing still, so the mirrors do not run ahead)
  assert.deepEqual(out.l.map(e => [e[0], e[1]]), [['a', 0], ['b', 1]])
  const at = Object.fromEntries(St.goldBirdsSeen().map(b => [b.id, b]))
  // a follower: no bird of its own, the owner's as mirrors
  St.setGoldRole('follower')
  assert.equal(St.goldBirdsSeen().length, 0)
  assert.equal(St.goldNetOut(), null)
  St.receiveGoldNet(out, false)
  assert.equal(St.goldBirdsSeen().length, 0, 'only the owner is heard')
  St.receiveGoldNet({ l: [['zzz', 0, 0, 0, 1, 0, 0, 0], ['a', 'x', 0, 0, 1, 0, 0, 0], 'junk'] }, true)
  assert.equal(St.goldBirdsSeen().length, 0, 'junk is nothing')
  St.receiveGoldNet(out, true)
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n, b.x, b.y]), [['a', 0, Math.round(at.a.x), Math.round(at.a.y)], ['b', 1, Math.round(at.b.x), Math.round(at.b.y)]])
  // the owner's moved: the mirror glides there
  const moved = { l: [[...out.l[0]], out.l[1]] }; moved.l[0][2] += 200
  St.receiveGoldNet(moved, true)
  assert.equal(St.goldBirdsSeen()[0].x, out.l[0][2], 'not at once')
  for (let t = 0; t < 1; t += 0.016) St.stepGoldBirds(0.016, env)
  assert.ok(Math.abs(St.goldBirdsSeen()[0].x - moved.l[0][2]) < 2)
  // a Passaguá here went over one: it hides while the owner answers, and shows again if the owner kept it
  St.catchGoldBird('a')
  assert.deepEqual(St.goldBirdsSeen().map(b => b.id), ['b'])
  St.receiveGoldNet(moved, true)
  for (let t = 0; t < 1.6; t += 0.05) St.stepGoldBirds(0.05, env)
  assert.deepEqual(St.goldBirdsSeen().map(b => b.id), ['a', 'b'])
  // the owner no longer has one: it was caught (a little cloud where it was); the next one is born at the flower
  St.takeGoldPuffs()
  St.receiveGoldNet({ l: [out.l[1]] }, true)
  assert.deepEqual(St.goldBirdsSeen().map(b => b.id), ['b'])
  assert.equal(St.takeGoldPuffs().length, 1)
  assert.deepEqual(St.goldNestsSeen().map(n => n.empty), [true, false])
  St.receiveGoldNet({ l: [['a', 7, 1000, -100, 1, 0, 0, 0], out.l[1]] }, true)
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n, b.x]), [['a', 7, 1000], ['b', 1, out.l[1][2]]])
  // this browser becomes the owner: the birds it was shown fly on; the one caught is born again after its time
  St.receiveGoldNet({ l: [out.l[1]] }, true)
  St.setGoldRole('owner')
  assert.deepEqual(St.goldBirdsSeen().map(b => [b.id, b.n, b.x]), [['b', 1, out.l[1][2]]])
  for (let t = 0; t < 3.2; t += 0.05) St.stepGoldBirds(0.05, env, seeded(4))
  assert.deepEqual(St.goldBirdsSeen().map(b => b.id), ['a', 'b'])
  assert.ok(St.goldBirdsSeen()[0].n > 7 - 6, 'a number of its own')
  St.resetGoldBirds(); St.setGoldRole('local')
})

// ---------- caught: a soul that counts as many ----------
test('caught, it is a legendary soul of its own that counts as many in the Gaiola, and travels whole', () => {
  const act = B.goldSoulAct({ ...B.defaultGoldBird(), hunt: 'cagedFirst', huntSpeed: 900, huntEvery: 2.5, huntRange: 1200 })
  const s = S.goldSoul(5, 25, act)
  assert.deepEqual([s.species, s.state, s.rarity, s.color, s.worth, s.bird], ['gold', 'alive', 'legendary', S.GOLD_SOUL_COLOR, 25, null])
  assert.deepEqual([S.soulWorth(s), S.soulWorth({}), S.soulWorth({ worth: 0 }), S.soulWorth({ worth: 1e9 }), S.soulWorth({ worth: 2.4 })], [25, 1, 1, S.GOLD_WORTH_MAX, 2])
  const cage = C.newCage(8)
  cage.souls.push(s, S.newSoul(6, S.originOf('jelly', 'alive'), '#c77dff', null))
  assert.equal(C.cageSouls([{ cage }]), 2, 'two birds in it')
  assert.equal(C.cageWorth([{ cage }, {}]), 26, 'that count as 26')
  // its entry in the library, how it flies and what it does
  const e = L.entryOf(s)
  assert.deepEqual([e.id, e.cls], ['gold', 'hummer'])
  assert.ok(F.SOUL_CLASSES.hummer.params.speed >= 500)
  assert.equal(L.entryActParams(e).help, 'hunt')
  assert.deepEqual(A.SOUL_HUNT_ORDER, ['free', 'caged', 'release', 'cagedFirst', 'freeFirst'])
  assert.deepEqual(A.SOUL_HUNT_ORDER.map(h => A.huntOrder(h)), [['free'], ['caged'], ['caged'], ['caged', 'free'], ['free', 'caged']])
  // over the network
  const back = N.soulFromWho(JSON.parse(JSON.stringify(N.soulWho(s))), 9)
  assert.deepEqual(back, { ...s, id: 9 })
  assert.deepEqual(N.soulFromWho(N.soulWho(S.goldSoul(1, 3)), 2), S.goldSoul(2, 3), 'one with no hunt of its own')
  const junk = N.soulFromWho(['gold', 'alive', null, null, null, '#ffc21a', [1e9, 99, -5, 'x', 1e9]], 3)
  assert.deepEqual([junk.worth, junk.act], [S.GOLD_WORTH_MAX, undefined], 'junk is cleaned')
  const wide = N.soulFromWho(['gold', 'alive', null, null, null, '#ffc21a', [5, 2, 1e9, 0, 1e9]], 3)
  assert.deepEqual(wide.act, { help: 'hunt', hunt: 'release', huntSpeed: A.SOUL_ACT_RANGES.huntSpeed.max, every: A.SOUL_ACT_RANGES.every.min, range: A.SOUL_ACT_RANGES.range.max })
  assert.deepEqual(N.cleanTake({ k: 'g', id: 30000001, r: 1, x: 1 }), { k: 'g', id: 30000001, r: 1 })
  assert.deepEqual(N.cleanTake({ k: 's', id: 4, r: 2 }), { k: 's', id: 4 })
})

// ---------- in the combat ----------
const G = 40
const body = (over = {}) => ({ x: 0, y: G, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...over })
function step(c, her, input = {}, angle = 0) {
  c.step(0.016, her, { x: her.x, y: her.y - 100 }, { x: her.x, y: her.y - 100 }, angle,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], G, () => {}, { peckOrigin: { x: her.x, y: her.y - 100 } })
}
function world(item) {
  const c = createCombat()
  c.setMusicOut({ note: () => {}, hold: () => null, drum: () => {} })
  c.setView(-3000, 3000)
  const her = body()
  c.give('cageFlight')
  if (item) { c.give(item); step(c, her, { slot: 1 }) }
  return { c, her }
}
const run = (c, her, s, each) => { for (let t = 0; t < s; t += 0.016) { each?.(); step(c, her) } }
const bird = (x, y = -100) => ({ kind: 'bird', x, y, vx: 0, vy: 0, t: 0, color: '#9be7ff', face: 1, groundY: 0, homeX: x, homeY: y, bird: 'pardal' })
const jelly = id => S.newSoul(id, S.originOf('jelly', 'alive', { shot: 'wind', note: 'tonic' }), '#c77dff', 'pardal')
// a Beija-flor-dourado out of her Gaiola, its clock about to come round
function hunter(c, over = {}, at = { x: 0, y: -200 }) {
  c.bagOfSouls.push(S.goldSoul(7000 + c.freedSouls.length, 25, { help: 'hunt', hunt: 'free', huntSpeed: 800, every: 4, range: 700, ...over }))
  c.releaseSoul(at)
  const f = c.freedSouls[c.freedSouls.length - 1]
  f.clock.in = 0.001
  return f
}
// another player of this browser, standing at x with n souls in a Gaiola
function rival(c, x, n, id = 'p2') {
  c.use(id); c.give('cageFlight')
  for (let i = 0; i < n; i++) c.bagOfSouls.push(jelly(8000 + i))
  step(c, body({ x }))
  c.use('p1')
}

test('a Passaguá over it keeps it as a soul that counts as its worth for the Baús de Merecimento', () => {
  const { c, her } = world('passagua')
  let caught = 0
  const p = { ...B.defaultGoldBird(), worth: 12, hunt: 'release' }
  c.setCatchables([{ x: 60, y: G - 100, r: B.GOLD_BIRD_R, id: St.GOLD_NET_BASE, catch: () => caught++, soul: id => S.goldSoul(id, p.worth, B.goldSoulAct(p)) }])
  step(c, her, { melee: true }); run(c, her, 0.4)
  assert.equal(caught, 1)
  run(c, her, S.ABDUCT_TIME + 0.4)
  assert.deepEqual(c.bagOfSouls.map(s => [s.species, s.worth, s.act.hunt]), [['gold', 12, 'release']])
  assert.equal(c.capturedSouls, 1); assert.equal(c.soulsWorth, 12)
  assert.deepEqual(c.soulNews.map(n => n.soul.species), ['gold'], 'new to the library')
  // let out, it does what its flower said, over its sheet
  c.releaseSoul({ x: 0, y: -200 })
  const f = c.freedSouls[0]
  assert.deepEqual([f.act.help, f.act.hunt, f.act.huntSpeed, f.act.every, f.act.range], ['hunt', 'release', p.huntSpeed, p.huntEvery, p.huntRange])
  // another browser's Passaguá over this browser's bird: it leaves here whole
  const w2 = world()
  w2.c.setCatchables([{ x: 60, y: G - 100, r: B.GOLD_BIRD_R, id: St.GOLD_NET_BASE + 3, catch: () => caught++, soul: id => S.goldSoul(id, p.worth, B.goldSoulAct(p)) }])
  const who = w2.c.giveNetTake({ k: 'c', id: W.netIdFor(4, St.GOLD_NET_BASE + 3) }, 4)
  assert.deepEqual(N.soulFromWho(who, 1), S.goldSoul(1, 12, B.goldSoulAct(p)))
  assert.equal(caught, 2)
})

test('"Captura almas livres": it flies to the nearest bird loose in its sight, and the bird goes to her Gaiola', () => {
  const { c, her } = world()
  const far = bird(2000), near = bird(500), nearer = bird(300)
  c.critters.push(far)
  const f = hunter(c)
  // nothing in its sight: it stays with her, ready
  run(c, her, 0.3, () => Object.assign(far, bird(2000)))
  assert.equal(f.job, null); assert.equal(f.clock.ready, true)
  c.critters.push(near, nearer)
  step(c, her)
  assert.deepEqual([f.job?.kind, f.job?.prey.critter], ['hunt', nearer])
  // it flies there at its speed
  const from = Math.hypot(nearer.x - f.x, nearer.y - f.y), x0 = f.x, y0 = f.y
  Object.assign(nearer, bird(300)); step(c, her)
  assert.ok(Math.abs(Math.hypot(f.x - x0, f.y - y0) - 800 * 0.016) < 1, 'its hunting speed')
  let frames = 1
  for (; frames < 400 && f.job; frames++) { Object.assign(nearer, bird(300)); Object.assign(near, bird(500)); step(c, her) }
  assert.ok(Math.abs(frames * 0.016 - from / 800) < 0.2, `${frames} frames for ${Math.round(from)} px`)
  assert.equal(c.critters.includes(nearer), false, 'caught')
  assert.equal(c.critters.includes(near), true, 'one at a time')
  assert.deepEqual(c.abductions.map(a => a.owner), ['p1'])
  assert.deepEqual(c.soulNews.map(n => n.soul.bird), ['pardal'], 'a wild one: new to the library')
  // the time to the next one counts from the catch
  assert.equal(f.clock.ready, false); assert.ok(Math.abs(f.clock.in - 4) < 0.02)
  run(c, her, 3.5, () => Object.assign(near, bird(500)))
  assert.equal(f.job, null, 'not before its interval')
  assert.equal(c.capturedSouls, 1)
  run(c, her, 3, () => { if (c.critters.includes(near)) Object.assign(near, bird(500)) })
  assert.equal(c.critters.includes(near), false, 'then the next one')
  run(c, her, S.ABDUCT_TIME + 0.4)
  assert.equal(c.capturedSouls, 2)
  // (it leaves the other players' souls alone)
  rival(c, 300, 2); f.clock.in = 0.001; f.clock.ready = false
  run(c, her, 1, () => Object.assign(far, bird(2000)))
  assert.equal(f.job, null); assert.equal(c.cagesOf('p2')[0].cage.souls.length, 2)
})

test('what it catches needs a place in her Gaiolas; its prey gone, it comes back', () => {
  const { c, her } = world()
  const f = hunter(c)
  const cage = c.cagesOf('p1')[0].cage
  while (cage.souls.length < cage.cap) cage.souls.push(jelly(8500 + cage.souls.length))
  const b = bird(300); c.critters.push(b)
  run(c, her, 0.5, () => Object.assign(b, bird(300)))
  assert.equal(f.job, null, 'no room: it does not go')
  cage.souls.pop()
  step(c, her)
  assert.equal(f.job?.kind, 'hunt')
  // a second hunter of hers has no place left for its own catch
  const f2 = hunter(c); cage.souls.pop(); cage.souls.push(jelly(8600))
  const b2 = bird(350); c.critters.push(b2)
  step(c, her)
  assert.equal(f2.job, null, 'the place is for the first one')
  // somebody had the bird first
  c.critters.splice(c.critters.indexOf(b), 1)
  step(c, her)
  assert.equal(f.job, null)
  assert.equal(c.abductions.length, 0)
  assert.ok(Math.abs(f.clock.in - 4) < 0.02, 'and waits its interval again')
})

test('"Captura almas capturadas": the souls of the other players, flying with them or in their Gaiolas', () => {
  const { c, her } = world()
  rival(c, 400, 2)
  const loose = bird(200); c.critters.push(loose)
  const f = hunter(c, { hunt: 'caged' })
  step(c, her)
  assert.deepEqual([f.job?.kind, f.job?.prey.cage], ['hunt', 'p2'], 'not the bird loose, nearer')
  run(c, her, 2, () => Object.assign(loose, bird(200)))
  assert.equal(c.cagesOf('p2')[0].cage.souls.length, 1, 'one soul left her Gaiola')
  assert.equal(c.cagesOf('p2')[0].cage.flash, null)
  run(c, her, S.ABDUCT_TIME)
  assert.deepEqual(c.bagOfSouls.map(s => s.id), [8001], "the last one caught, in the hunter's owner's")
  assert.equal(c.soulNews.length, 0, 'a soul that was already somebody else is no news')
  assert.equal(c.critters.includes(loose), true)
  // one flying free with the rival
  c.use('p2'); c.releaseSoul({ x: 400, y: -200 }); c.use('p1')
  const theirs = c.freedSouls.find(o => o.owner === 'p2')
  assert.equal(c.cagesOf('p2')[0].cage.souls.length, 0)
  f.clock.in = 0.001; f.clock.ready = false
  step(c, her)
  assert.equal(f.job?.prey.soul, theirs)
  run(c, her, 2, () => Object.assign(loose, bird(200)))
  assert.equal(c.freedSouls.includes(theirs), false)
  run(c, her, S.ABDUCT_TIME)
  assert.deepEqual(c.bagOfSouls.map(s => s.id).sort(), [8000, 8001])
  // her own souls are never its prey
  c.releaseSoul({ x: 0, y: -200 }); f.clock.in = 0.001; f.clock.ready = false
  run(c, her, 1, () => Object.assign(loose, bird(200)))
  assert.equal(f.job, null)
})

test('"Liberta almas capturadas": the soul leaves the rival and is a bird of the Pátio again; nobody keeps it', () => {
  const { c, her } = world()
  rival(c, 400, 1)
  c.cagesOf('p2')[0].cage.souls.push(S.goldSoul(8900, 25))
  const cage = c.cagesOf('p1')[0].cage
  while (cage.souls.length < cage.cap) cage.souls.push(jelly(8500 + cage.souls.length))
  const f = hunter(c, { hunt: 'release' }), full = cage.souls.length
  assert.equal(full, cage.cap, 'her Gaiola is full')
  step(c, her)
  assert.equal(f.job?.prey.cage, 'p2', 'it needs no place in her Gaiolas')
  for (let i = 0; i < 200 && f.job; i++) step(c, her)
  assert.deepEqual(c.cagesOf('p2')[0].cage.souls.map(s => s.species), ['gold'], "the jelly went; a rival's Beija-flor-dourado is no bird to set loose")
  assert.equal(c.abductions.length, 0); assert.equal(cage.souls.length, full)
  const wild = c.critters.filter(k => k.kind === 'bird')
  assert.equal(wild.length, 1)
  assert.deepEqual([wild[0].bird, wild[0].color, wild[0].soul.species, wild[0].soul.shot], ['pardal', '#c77dff', 'jelly', 'wind'], 'the bird it was, for whoever catches it next')
  // nothing left it can set loose
  f.clock.in = 0.001; f.clock.ready = false
  run(c, her, 0.5)
  assert.equal(f.job, null)
})

test('the two orders: the rivals\' souls first and then the loose ones, or the other way round', () => {
  for (const [hunt, first, then] of [['cagedFirst', 'cage', 'critter'], ['freeFirst', 'critter', 'cage']]) {
    const { c, her } = world()
    rival(c, 300, 1)
    const b = bird(-300); c.critters.push(b)
    const f = hunter(c, { hunt, every: 1 })
    step(c, her)
    assert.ok(first in f.job.prey, `${hunt}: ${first} first`)
    run(c, her, 1.5, () => { if (c.critters.includes(b)) Object.assign(b, bird(-300)) })
    f.clock.in = 0.001; f.clock.ready = false
    step(c, her)
    assert.ok(f.job && then in f.job.prey, `${hunt}: then ${then}`)
    run(c, her, 2 + S.ABDUCT_TIME, () => { if (c.critters.includes(b)) Object.assign(b, bird(-300)) })
    assert.equal(c.capturedSouls, 2, hunt)
    assert.equal(c.cagesOf('p2')[0].cage.souls.length + c.critters.filter(k => k.kind === 'bird').length, 0)
  }
})

test("online: another browser's souls are asked of that browser, and it gives one from the Gaiolas of the chicken the hunter got to", () => {
  const A1 = 3, B1 = 5
  // browser A: the hunter's. Browser B: two players, the second one with souls
  const a = world(), b = world()
  a.c.setNetOn(true); b.c.setNetOn(true); a.c.setNetAsks(true); b.c.setNetAsks(true)
  rival(b.c, 400, 2)
  const f = hunter(a.c, { hunt: 'caged' })
  a.c.setNetBodies([{ x: 300, y: G, pid: B1, slot: 0, souls: 0 }, { x: 400, y: G, pid: B1, slot: 1, souls: 2 }])
  step(a.c, a.her)
  assert.deepEqual(f.job?.prey.net, { pid: B1, slot: 1 }, 'the one with souls')
  run(a.c, a.her, 2)
  const id = W.netIdFor(B1, 1)
  assert.deepEqual(a.c.netTakes, [{ k: 'g', id, pid: B1 }])
  assert.equal(a.c.abductions.length, 0, 'nothing until the answer')
  // while it waits, the same chicken is not asked again
  f.clock.in = 0.001; f.clock.ready = false; step(a.c, a.her)
  assert.equal(f.job, null)
  const take = N.cleanTake(a.c.netTakes.splice(0)[0])
  a.c.setNetBodies([{ x: 400, y: G, pid: B1, slot: 1, souls: 0 }])
  assert.equal(b.c.giveNetTake(take, A1, ['p1', 'p2']), null, 'only its own chickens')
  const who = b.c.giveNetTake(take, B1, ['p1', 'p2'])
  assert.deepEqual(who, N.soulWho(jelly(8001)))
  assert.equal(b.c.cagesOf('p2')[0].cage.souls.length, 1)
  assert.equal(b.c.giveNetTake({ k: 'g', id: W.netIdFor(B1, 0) }, B1, ['p1', 'p2']), null, 'the first one has none')
  assert.equal(a.c.applyNetGive(N.cleanGive({ ...take, soul: who })), true)
  run(a.c, a.her, S.ABDUCT_TIME + 0.4)
  assert.deepEqual(a.c.bagOfSouls.map(s => [s.species, s.bird]), [['jelly', 'pardal']])
  // a soul flying free on B, shown on A: asked like a Passaguá would
  b.c.use('p2'); b.c.releaseSoul({ x: 400, y: -200 }); b.c.use('p1')
  a.c.importNetSouls(B1, N.exportSouls(b.c.freedSouls, B1, new Set(), true))
  a.c.setNetBodies([{ x: 400, y: G, pid: B1, slot: 1, souls: 0 }])
  const m = a.c.netSouls[0]
  f.clock.in = 0.001; f.clock.ready = false; step(a.c, a.her)
  assert.equal(f.job?.prey.mirror, m)
  run(a.c, a.her, 2, () => Object.assign(m, { x: 400, y: -200, netX: 400, netY: -200 }))
  assert.deepEqual(a.c.netTakes.splice(0), [{ k: 's', id: m.net, pid: B1 }])
  // a hunter that only sets them loose: nothing comes back, and on B it is a bird again
  const r = world()
  r.c.setNetOn(true); r.c.setNetAsks(true)
  const fr = hunter(r.c, { hunt: 'release' })
  r.c.setNetBodies([{ x: 400, y: G, pid: B1, slot: 1, souls: 1 }])
  step(r.c, r.her); run(r.c, r.her, 2)
  assert.deepEqual(r.c.netTakes, [{ k: 'g', id, pid: B1, r: 1 }])
  assert.equal(fr.job, null)
  b.c.cagesOf('p2')[0].cage.souls.push(jelly(8050))
  const birds = b.c.critters.length, kept = b.c.cagesOf('p2')[0].cage.souls.length
  assert.equal(b.c.giveNetTake(N.cleanTake(r.c.netTakes[0]), B1, ['p1', 'p2']), null)
  assert.equal(b.c.cagesOf('p2')[0].cage.souls.length, kept - 1)
  assert.equal(b.c.critters.length, birds + 1)
  const flying = b.c.freedSouls[0]
  assert.equal(b.c.giveNetTake({ k: 's', id: W.netIdFor(B1, flying.soul.id), r: 1 }, B1), null)
  assert.equal(b.c.freedSouls.length, 0); assert.equal(b.c.critters.length, birds + 2)
  // without a server that relays the asks, the other browsers' souls are not its prey
  const off = world()
  off.c.setNetOn(true)
  const fo = hunter(off.c, { hunt: 'caged' })
  off.c.setNetBodies([{ x: 400, y: G, pid: B1, slot: 1, souls: 2 }])
  run(off.c, off.her, 0.5)
  assert.equal(fo.job, null)
})
