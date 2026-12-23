const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const P = loadTs('lib/pigchicken/piks.ts')
const A = loadTs('lib/pigchicken/piks-art.ts')
const I = loadTs('lib/pigchicken/items.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const C = loadTs('lib/pigchicken/chests.ts')
const N = loadTs('lib/pigchicken/net-items.ts')
const S = loadTs('lib/pigchicken/patio-settings.ts')
const { ITEM_SVG, ITEM_BOX } = loadTs('lib/pigchicken/art.ts')
const { rackRespawnDelay } = loadTs('lib/pigchicken/racks.ts')
const { defaultPlayer, normalizePlayer } = loadTs('lib/pigchicken/gong.ts')
const { defaultChessTable, normalizeChessTable } = loadTs('lib/pigchicken/chess-table.ts')
const M = loadTs('lib/pigchicken/soul-match.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { createLayoutSync } = loadTs('lib/pigchicken/layout-sync.ts')

const sum = l => l.reduce((n, v) => n + v, 0)
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }

// ---------- the rules by themselves ----------
test('Piks are an item of the floor only: placed loose or on a rack, never in a Baú line or the inventory', () => {
  assert.ok(I.isPiks('piks') && !I.isPiks('pistol'))
  assert.ok(I.ITEM_IDS.includes('piks') && I.PLACED_ITEM_IDS.includes('piks'))
  assert.ok(!I.RACK_ITEM_IDS.includes('piks'), 'no loot group draws money as an item')
  assert.equal(I.DEFAULT_ITEMS.piks.name, 'Piks')
  assert.ok(ITEM_SVG.piks && ITEM_BOX.piks, 'its art: one bill')
  assert.equal(rackRespawnDelay('piks'), 30)
})

test('amounts are whole and bounded; a pile gets thicker with its value, a bag fuller', () => {
  assert.deepEqual([P.cleanPiks(12.6, 5), P.cleanPiks(-3, 5), P.cleanPiks('x', 5), P.cleanPiks(1e9, 5)], [13, 0, 5, P.PIKS_PILE_MAX])
  assert.equal(P.pileLayers(1), 0, 'one loose bill is one Pik')
  const layers = [2, 10, 100, 1000, 9999].map(P.pileLayers)
  layers.forEach((n, i) => assert.ok(n >= 1 && (i === 0 || n > layers[i - 1]), `thicker: ${layers}`))
  assert.ok(A.pileRise(P.pileLayers(1000)) > A.pileRise(P.pileLayers(10)))
  assert.deepEqual([P.bagFill(0), P.bagFill(P.PIKS_BAG_FULL), P.bagFill(1e6)], [0, 1, 1])
  assert.deepEqual([0, 1, 6].map(P.bagBills), [0, 1, 6], 'the first ones show one by one')
  let last = 0
  for (const v of [7, 50, 200, 600, P.PIKS_BAG_FULL]) { const n = P.bagBills(v); assert.ok(n >= last && n <= P.BAG_BILLS_MAX); last = n }
  assert.equal(P.bagBills(P.PIKS_BAG_FULL), P.BAG_BILLS_MAX)
})

test('what leaves a torn bag and what a reward pops add up to the amount', () => {
  assert.deepEqual(P.burstBills(0), [])
  assert.deepEqual(P.burstBills(7), [1, 1, 1, 1, 1, 1, 1], 'a bill for each Pik')
  for (const total of [60, 61, 500, 123456]) {
    const bills = P.burstBills(total)
    assert.equal(bills.length, P.PIKS_BURST_MAX); assert.equal(sum(bills), total)
    assert.ok(Math.max(...bills) - Math.min(...bills) <= 1)
  }
  for (const total of [1, 3, 25, 150, 500, 9999]) { const piles = P.rewardPiles(total); assert.equal(sum(piles), total); assert.ok(piles.length >= 1 && piles.length <= 5) }
  assert.deepEqual(P.rewardPiles(0), [])
})

test('a purse gets its bag with the first Piks, loses all when it tears and keeps its owner off the bills for a while', () => {
  const p = P.newPurse()
  assert.equal(p.bag, null)
  assert.equal(P.addPiks(p, 10), 10)
  assert.deepEqual([p.piks, p.bag.enterT, p.bag.torn], [10, 0, -1])
  assert.equal(P.bagEnter(0).k, 0); assert.equal(P.bagEnter(P.BAG_ENTER).k, 1)
  p.piks = P.PIKS_MAX - 4
  assert.equal(P.addPiks(p, 10), 4, 'only what fits')
  assert.equal(P.tearBag(p), P.PIKS_MAX)
  assert.deepEqual([p.piks, p.bag.torn, p.guard], [0, 0, P.PIKS_LOST_GUARD])
  assert.equal(P.tearBag(p), 0, 'nothing in it: nothing leaves')
  P.stepPurse(p, P.BAG_TORN_TIME / 2); assert.ok(p.bag && p.guard > 0)
  P.stepPurse(p, P.BAG_TORN_TIME); assert.equal(p.bag, null, 'the torn bag fell away')
  P.stepPurse(p, P.PIKS_LOST_GUARD); assert.equal(p.guard, 0)
  P.addPiks(p, 1); assert.equal(p.bag.torn, -1, 'the next Piks bring a new bag')
})

test('a bill leaves upwards and floats down slowly, swaying; the bag swings within its limit', () => {
  const b = P.launchBill(seq(0.5, 0.9, 0.1))
  assert.ok(b.vy < 0 && Math.abs(b.fly.vx) <= P.BILL_FLY.side)
  const p = { x: 0, y: 0, vy: b.vy, fly: b.fly }
  let top = 0, maxFall = 0
  const xs = []
  for (let i = 0; i < 600; i++) { P.stepBillFly(p, 1 / 60); top = Math.min(top, p.y); maxFall = Math.max(maxFall, p.vy); xs.push(p.x) }
  assert.ok(top < -150, `it rose (${Math.round(top)})`)
  assert.ok(p.y > top && maxFall <= P.BILL_FLY.fall * 1.36, `slow on the way down (${Math.round(maxFall)} px/s)`)
  assert.ok(Math.max(...xs) - Math.min(...xs) > 60, 'to both sides')
  const pose = P.billPose(p.fly)
  assert.ok(Math.abs(pose.bend) <= 1 && Math.abs(pose.angle) < 2)
  const s = { a: 0, v: 0 }
  for (let i = 0; i < 300; i++) P.bagSwayStep(s, i < 30 ? 1600 : 0, 1 / 60)
  assert.ok(Math.abs(s.a) <= P.BAG_SWAY.max)
  const flights = [{ owner: 'p1', x: 0, y: 0, t: 0, value: 40, seed: 1 }]
  assert.equal(P.stepPikFlights(flights, P.PIK_FLIGHT / 2).length, 0)
  assert.equal(P.stepPikFlights(flights, P.PIK_FLIGHT).length, 1); assert.equal(flights.length, 0)
  const end = P.pikFlightPoint({ x: 0, y: 0 }, { x: 100, y: 50 }, 1)
  assert.deepEqual([Math.round(end.x), Math.round(end.y)], [100, 50])
})

test('the art: the bill with the Porco, the piles and the bag seen through its cloth', () => {
  const note = A.pikNoteSvg(1)
  assert.ok(note.startsWith('<svg') && note.includes('PIKS'))
  assert.ok(A.pikPileSvg(8).length > A.pikPileSvg(0).length)
  assert.ok(A.pikBagSvg(P.BAG_BILLS_MAX).length > A.pikBagSvg(3).length)
  assert.ok(A.pikBagSvg(10).startsWith(A.pikBagSvg(3).slice(0, 200)), 'a fuller bag only adds bills on top')
  assert.ok(A.pikBagTornSvg().includes('path'))
  assert.equal(A.BAG.sil.length, 3)
})

// ---------- in the combat ----------
const body = { x: 0, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const step = (c, over = {}, b = body) => c.step(1 / 60, b, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, { ...input, ...over }, [], 1000, () => {}, { world: true })
const settle = (c, n = 90, b = body) => { for (let i = 0; i < n; i++) step(c, {}, b) }
const piksOnFloor = c => sum(c.pickups.filter(p => I.isPiks(p.owned.item)).map(p => p.owned.ammo))

test('Usar takes a pile into the bag, which comes with the first Piks; nothing goes to the inventory', () => {
  const c = createCombat()
  c.addPickup(10, 'piks', 990, 25)
  settle(c, 30)
  assert.deepEqual([c.piks, c.purse.bag], [0, null])
  assert.equal(c.pickups[0].owned.ammo, 25)
  step(c, { grab: true })
  assert.equal(c.piks, 25)
  assert.equal(c.pickups.length, 0)
  assert.ok(c.purse.bag && c.purse.bag.torn === -1 && c.purse.bag.enterT < 0.1, 'the bag comes in')
  assert.ok(!c.inventory.some(o => o), 'not an inventory item')
  c.give('piks'); c.grant('piks', 5)
  assert.equal(c.piks, 25 + P.PIKS_REWARD.loose + 5, 'given: into the bag as well')
  assert.ok(!c.inventory.some(o => o))
  assert.equal(c.pikFlights.length, 1, 'seen flying to the bag')
  settle(c, 60); assert.equal(c.pikFlights.length, 0)
  // a second pile adds up; a pile with no amount given is the default one
  c.addPickup(10, 'piks', 990)
  settle(c, 30); step(c, { grab: true })
  assert.equal(c.piks, 25 + P.PIKS_REWARD.loose * 2 + 5)
})

test('a blow takes the pile at her body too', () => {
  const c = createCombat()
  c.addPickup(6, 'piks', 995, 40)
  settle(c, 30)
  for (let i = 0; i < 40 && c.piks === 0; i++) step(c, { melee: i === 0 })
  assert.equal(c.piks, 40)
})

test('dying tears the bag: every Pik leaves as bills in the air, the others catch them, she cannot for a while', () => {
  const c = createCombat()
  step(c)
  assert.equal(c.grantPiks(200), 200)
  c.dropAll(100)
  assert.equal(c.piks, 0)
  assert.equal(c.purse.bag.torn, 0)
  const bills = c.pickups.filter(p => I.isPiks(p.owned.item))
  assert.equal(bills.length, P.PIKS_BURST_MAX)
  assert.equal(piksOnFloor(c), 200)
  assert.ok(bills.every(p => p.fly && p.vy < 0 && p.y < 1000), 'upwards, from behind her')
  // a moment later they are still in the air, spread around
  settle(c, 60)
  const flying = c.pickups.filter(p => p.fly)
  assert.ok(flying.length > 40, `${flying.length} still fly`)
  assert.ok(Math.max(...flying.map(p => p.x)) - Math.min(...flying.map(p => p.x)) > 200, 'all around')
  // one right at her: she is kept off it while another player takes it in the air
  const b = flying[0]; Object.assign(b, { x: 5, y: 960, noPick: 0 })
  const before = c.pickups.length
  step(c, { grab: true })
  assert.equal(c.piks, 0, 'her own bills are not hers again in the air')
  Object.assign(b, { x: 5, y: 960 })
  c.use('p2'); step(c, { grab: true })
  assert.equal(c.piks, b.owned.ammo, 'the other one caught it')
  assert.equal(c.pickups.length, before - 1)
  c.use('p1')
  // on the floor they lie still, as piles anyone picks; nothing was lost on the way
  for (let i = 0; i < 60 * 14 && c.pickups.some(p => p.fly); i++) step(c)
  assert.ok(c.pickups.every(p => !p.fly && p.resting))
  assert.equal(piksOnFloor(c) + c.purseOf('p2').piks, 200)
  assert.equal(c.purse.bag, null, 'the torn bag is gone')
  const near = c.pickups.find(p => I.isPiks(p.owned.item))
  Object.assign(near, { x: 5 })
  step(c, { grab: true })
  assert.ok(c.piks > 0, 'she picks them again from the floor')
  assert.equal(piksOnFloor(c) + c.piks + c.purseOf('p2').piks, 200)
})

test('bills that land side by side become one thicker pile', () => {
  const c = createCombat()
  step(c)
  c.grantPiks(30)
  c.dropAll(0)
  for (const p of c.pickups) { p.x = 300; p.fly.vx = 0 }
  for (let i = 0; i < 60 * 14 && c.pickups.some(p => p.fly); i++) { for (const p of c.pickups) if (p.fly) p.x = 300; step(c) }
  assert.equal(c.pickups.length, 1)
  assert.equal(c.pickups[0].owned.ammo, 30)
})

test('a Baú pays its Piks with its loot; an old one takes the value of its rarity', () => {
  assert.deepEqual([C.defaultChest('simple').piks, C.defaultChest('legendary').piks], [P.PIKS_REWARD.chest.simple, P.PIKS_REWARD.chest.legendary])
  assert.equal(C.normalizeChest({ rarity: 'legendary', loot: [] }).piks, P.PIKS_REWARD.chest.legendary)
  assert.equal(C.normalizeChest({ rarity: 'simple', piks: 0 }).piks, 0)
  assert.equal(C.normalizeChest({ rarity: 'simple', piks: 77.4 }).piks, 77)
  const c = createCombat(), sync = createLayoutSync(c)
  sync.sync([L.normalizeElement({ kind: 'chest', id: 'chest-1', x: -46, y: 930, params: { chest: { ...C.defaultChest('simple'), lock: 'free', loot: [], piks: 80 } } })], 8)
  step(c); step(c, { grab: true })
  assert.equal(c.chests[0].open, true)
  assert.equal(piksOnFloor(c), 80)
})

test('the enemies\' rule: a chance, an amount from min to max, and the converted ones only when it says so', () => {
  const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }
  const rule = { chance: 3, min: 1, max: 10, converted: false }
  assert.deepEqual(P.PIKS_REWARD.enemy, rule, 'the default: 3% of them, 1 to 10, only the ones brought down')
  assert.equal(P.enemyDrop(rule, 'killed', seq(0.03)), 0, 'out of the chance')
  assert.equal(P.enemyDrop(rule, 'killed', seq(0.029, 0)), 1)
  assert.equal(P.enemyDrop(rule, 'killed', seq(0.029, 0.999)), 10)
  assert.equal(P.enemyDrop(rule, 'killed', seq(0, 1)), 10, 'never past the max')
  assert.equal(P.enemyDrop(rule, 'converted', seq(0)), 0)
  assert.equal(P.enemyDrop({ ...rule, converted: true }, 'converted', seq(0, 0.5)), 6)
  assert.equal(P.enemyDrop({ ...rule, chance: 0 }, 'killed', seq(0)), 0)
  assert.equal(P.enemyDrop({ ...rule, chance: 100, min: 7, max: 7 }, 'killed', seq(0.999)), 7)
  // about three in a hundred over many, every amount inside the range
  let n = 0
  for (let i = 0; i < 4000; i++) { const v = P.enemyDrop(rule, 'killed'); if (v) { n++; assert.ok(Number.isInteger(v) && v >= 1 && v <= 10) } }
  assert.ok(n > 60 && n < 200, `${n} of 4000`)
  assert.deepEqual(P.cleanEnemyPiks(undefined), rule)
  assert.deepEqual(P.cleanEnemyPiks({ chance: 250, min: 30, max: 4, converted: 1 }), { chance: 100, min: 30, max: 30, converted: false })
  assert.deepEqual(P.cleanEnemyPiks({ chance: -3, min: 0, max: 5000, converted: true }), { chance: 0, min: 1, max: P.ENEMY_PIKS_MAX, converted: true })
})

test('a beaten zombie leaves the Piks the Pátio says; a converted one only when the Pátio takes those too', () => {
  const c = createCombat()
  step(c)
  const zombie = x => {
    c.addTrainingZombie(x, 1000)
    const z = c.targets.filter(t => t.kind === 'zombie').pop()
    z.net = 9000 + x
    return z
  }
  const kill = x => { const z = zombie(x); z.hp = 1; assert.equal(c.applyNetHit({ id: z.net, d: 50, px: 0, x: z.x, y: z.y - 40 }), true) }
  c.setEnemyPiks({ chance: 100, min: 4, max: 4, converted: false })
  kill(300)
  assert.equal(piksOnFloor(c), 4)
  c.netChange(zombie(400), 'convert')
  assert.equal(piksOnFloor(c), 4, 'converted: nothing, only the ones brought down')
  c.setEnemyPiks({ chance: 100, min: 4, max: 4, converted: true })
  c.netChange(zombie(450), 'convert')
  assert.equal(piksOnFloor(c), 8, 'converted, and the Pátio takes those too')
  const mirror = zombie(480)
  mirror.mirror = true
  c.netChange(mirror, 'convert')
  assert.equal(piksOnFloor(c), 8, 'another browser\'s enemy: its owner drops them')
  c.setEnemyPiks({ chance: 0, min: 4, max: 4, converted: true })
  kill(500)
  assert.equal(piksOnFloor(c), 8, 'no chance: nothing')
})

test('a prize jumps out as piles; a grant goes straight into the bag; what she carries goes with her', () => {
  const c = createCombat()
  step(c)
  c.payPiks(100, 900, 500)
  assert.equal(piksOnFloor(c), 500)
  assert.ok(c.pickups.length > 1 && c.pickups.every(p => !p.fly))
  c.popPrize(100, 900, [], 100)
  assert.equal(piksOnFloor(c), 600, 'a won song with Piks and no item')
  c.grantPiks(42)
  const carry = JSON.parse(JSON.stringify(c.exportCarry()))
  assert.equal(carry.p1.piks, 42)
  const d = createCombat()
  d.importCarry(carry)
  assert.equal(d.piks, 42)
  assert.ok(d.purse.bag && P.bagEnter(d.purse.bag.enterT).k === 1, 'already hanging')
})

// ---------- where the amounts are set ----------
test('the layout: a pile loose or on a rack with its value, the Fogueira with its reward', () => {
  const loose = L.normalizeElement({ kind: 'loose', id: 'l1', x: 0, y: 900, params: { item: 'piks', piks: 75 } })
  assert.deepEqual([loose.params.item, loose.params.piks], ['piks', 75])
  assert.equal(L.normalizeElement({ kind: 'loose', params: { item: 'piks' } }).params.piks, P.PIKS_REWARD.loose)
  assert.equal(L.normalizeElement({ kind: 'rack', params: { item: 'piks', piks: 0 } }).params.piks, 1, 'a pile is worth at least 1')
  assert.equal(L.normalizeElement({ kind: 'loose', params: { item: 'pistol', piks: 75 } }).params.piks, undefined)
  assert.equal(L.createElement('miracao', 0, 0).params.piks, P.PIKS_REWARD.entity)
  assert.equal(L.normalizeElement({ kind: 'miracao', params: { piks: 0 } }).params.piks, 0)
  assert.equal(L.ELEMENT_DEFS.miracao.editable, true)
  const c = createCombat(), sync = createLayoutSync(c)
  sync.sync([loose], 8)
  assert.equal(c.pickups[0].owned.ammo, 75)
  sync.sync([{ ...loose, params: { ...loose.params, piks: 120 } }], 8)
  assert.equal(c.pickups[0].owned.ammo, 120, 'the pile waiting takes the new value')
})

test('the Pátio: the enemies\' rule and what the titles give; all default is nothing saved, and Salvar no game takes it', () => {
  const base = { ...P.PIKS_REWARD.enemy, mineTitle: P.PIKS_REWARD.mineTitle }
  assert.deepEqual(base, { chance: 3, min: 1, max: 10, converted: false, mineTitle: 50 })
  assert.equal(S.PATIO_PIKS.chance.step, 1)
  assert.equal(S.normalizePatioPiks(undefined), undefined)
  assert.equal(S.normalizePatioPiks(base), undefined)
  assert.equal(S.normalizePatioPiks({ zombie: 9, alien: 4 }), undefined, 'the fixed values of before this rule are not read')
  assert.deepEqual(S.normalizePatioPiks({ chance: 500, min: -2, max: 'x', mineTitle: 5000 }), { ...base, chance: 100, mineTitle: S.PATIO_PIKS.mineTitle.max })
  assert.deepEqual(S.normalizePatioPiks({ min: 40, max: 12 }), { ...base, min: 40, max: 40 }, 'the max is never under the min')
  assert.deepEqual(S.normalizePatioPiks({ chance: 33.4 }), { ...base, chance: 33 })
  assert.deepEqual(S.patioPiks(undefined), base)
  assert.deepEqual(S.normalizePatioSettings({ piks: { converted: true } }).piks, { ...base, converted: true })
  assert.ok(S.PATIO_DEFAULT_KEYS.includes('piks'))
  const saved = { ...base, chance: 50, max: 25 }
  assert.deepEqual(S.patioSettingsDefaultsFile({ piks: saved }, 8).piks, saved)
})

test('a won song, a Mesa de chickenchess and a Partida have their Piks, with defaults for the ones saved before', () => {
  assert.equal(defaultPlayer().piks, P.PIKS_REWARD.song)
  assert.equal(normalizePlayer({ hearts: 5 }).piks, P.PIKS_REWARD.song)
  assert.equal(normalizePlayer({ piks: 0 }).piks, 0)
  assert.equal(defaultChessTable().piks, P.PIKS_REWARD.chessTable)
  assert.equal(normalizeChessTable({ piks: 33 }).piks, 33)
  assert.equal(M.defaultMatchRules().winPiks, P.PIKS_REWARD.matchWin)
  assert.equal(M.normalizeMatchRules({ winPiks: 5000 }).winPiks, M.MATCH_RANGES.winPiks.max)
  assert.equal(M.normalizeMatchRules({ winPiks: 0 }).winPiks, 0)
})

// ---------- online ----------
test('online: a bill in the air goes with its flutter, in the list and in a drop; a pile keeps its whole value', () => {
  const wire = v => JSON.parse(JSON.stringify(v))
  const fly = { vx: 120.4, t: 1.234, seed: 2.5 }
  const pickups = [
    { id: 1, owned: { item: 'piks', ammo: 3, durability: 0 }, x: 10, y: 20, vy: 40, resting: false, noPick: 0, fly },
    { id: 2, owned: { item: 'piks', ammo: 250000, durability: 0 }, x: 30, y: 40, vy: 0, resting: true, noPick: 0, room: 'house-1' },
  ]
  const list = N.cleanItems(wire(N.exportItems(pickups)), I.DEFAULT_ITEMS)
  assert.deepEqual(list[0].fly, { vx: 120, t: 1.23, seed: 2.5 })
  assert.equal(list[0].room, undefined)
  assert.deepEqual([list[1].fly, list[1].room], [undefined, 'house-1'])
  const mine = []
  let id = 100
  N.importItems(mine, list, new Set(), () => id++, raw => N.ownedIn(raw, I.DEFAULT_ITEMS, () => id++))
  assert.deepEqual(mine.map(p => [p.owned.ammo, !!p.fly]), [[3, true], [250000, false]])
  N.importItems(mine, [{ ...list[0], resting: true, fly: undefined }, list[1]], new Set(), () => id++, raw => N.ownedIn(raw, I.DEFAULT_ITEMS, () => id++))
  assert.equal(mine[0].fly, undefined, 'it landed there: a pile here too')
  const drops = N.cleanDrops(wire([N.dropOut(pickups[0]), N.dropOut(pickups[1])]), I.DEFAULT_ITEMS, () => id++)
  assert.deepEqual(drops.map(d => [d.owned.ammo, d.fly?.vx, d.room]), [[3, 120, undefined], [250000, undefined, 'house-1']])
  // a follower's torn bag is handed to the owner, which lets the bills fly for everyone
  const owner = createCombat(), follower = createCombat()
  owner.setShareRole('owner'); follower.setShareRole('follower')
  step(follower); follower.grantPiks(90); follower.dropAll(50)
  assert.equal(follower.pickups.length, 0)
  assert.equal(follower.itemDrops.length, P.PIKS_BURST_MAX)
  owner.addNetDrops(N.cleanDrops(wire(follower.itemDrops.splice(0, 32).map(N.dropOut)), I.DEFAULT_ITEMS, owner.nextNetId))
  assert.equal(owner.pickups.length, 32)
  assert.ok(owner.pickups.every(p => p.fly))
})

// ---------- the wallet and the globe's Cofre ----------
test('the wallet keeps the Piks brought home, the shop spends from it and never below zero', () => {
  const store = new Map()
  const prev = global.window
  global.window = { localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } }
  try {
    const W = loadTs('lib/chicken/piks-wallet.ts')
    assert.equal(W.getWallet(), 0)
    const none = { piks: 0, eggs: 0 }
    // a Pátio closes with 120 + 30 in two bags; another Pátio opens: the bags went along, nothing comes home
    W.stashHomecoming(150, 3)
    W.clearHomecoming()
    assert.deepEqual(W.takeHomecoming(), none)
    // it closes for the globe: the globe takes it once, the Piks into the wallet (the eggs are the caller's)
    W.stashHomecoming(150, 3)
    assert.deepEqual(W.takeHomecoming(), { piks: 150, eggs: 3 })
    assert.deepEqual(W.takeHomecoming(), none)
    assert.equal(W.getWallet(), 150)
    // an empty bag and cesto clear what was waiting; only eggs come home too
    W.stashHomecoming(40); W.stashHomecoming(0)
    assert.deepEqual(W.takeHomecoming(), none)
    W.stashHomecoming(0, 2)
    assert.deepEqual(W.takeHomecoming(), { piks: 0, eggs: 2 })
    // (what an earlier version wrote: a plain amount of Piks)
    store.set('chickenchess:piks-homecoming:v1', '10')
    assert.deepEqual(W.takeHomecoming(), { piks: 10, eggs: 0 })
    W.spendPiks(10)
    // buying: not enough takes nothing, enough takes the price
    assert.equal(W.spendPiks(250), false)
    assert.equal(W.getWallet(), 150)
    assert.equal(W.spendPiks(120), true)
    assert.equal(W.getWallet(), 30)
    assert.equal(store.get('chickenchess:piks-wallet:v1'), '30')
    assert.equal(W.depositPiks(-5), 0)
    assert.equal(W.depositPiks(W.WALLET_MAX), W.WALLET_MAX - 30)
    assert.equal(W.getWallet(), W.WALLET_MAX)
  } finally { global.window = prev }
})

test('the money flies home into the Cofre as bills that add up to what came, on an arc that ends in its mouth', () => {
  const S = loadTs('lib/chicken/piks-safe.ts')
  assert.deepEqual(S.homeBills(3), [1, 1, 1])
  const big = S.homeBills(1234)
  assert.equal(big.length, S.SAFE_BILLS_MAX)
  assert.equal(sum(big), 1234)
  assert.equal(S.billGap(1), S.SAFE_FLIGHT.gap[1])
  assert.equal(S.billGap(1000), S.SAFE_FLIGHT.gap[0])
  const from = { x: 900, y: 600 }, to = { x: 80, y: 700 }
  const p = S.billPath(from, to, seq(0.5))
  const a = S.billAt(p, to, 0), m = S.billAt(p, to, 0.5), z = S.billAt(p, to, 1)
  assert.deepEqual([a.x, a.y], [p.from.x, p.from.y])
  assert.deepEqual([z.x, z.y], [to.x, to.y])
  assert.ok(m.y < Math.min(from.y, to.y), 'it rises above both ends')
  assert.ok(p.ms >= S.SAFE_FLIGHT.fly[0] && p.ms <= S.SAFE_FLIGHT.fly[1])
  assert.ok(z.scale < 1 && a.scale < 1, 'small leaving her and going in')
})

test('the eggs fly home among the bills, every one of them, spread along the stream', () => {
  const S = loadTs('lib/chicken/piks-safe.ts')
  const list = S.homeFlights(10, 4)
  assert.equal(list.length, 14)
  assert.equal(sum(list.filter(f => !f.egg).map(f => f.value)), 10)
  assert.equal(sum(list.filter(f => f.egg).map(f => f.value)), 4)
  assert.ok(list[0].egg === false || list[list.length - 1].egg === false, 'not all at one end')
  const at = list.map((f, i) => (f.egg ? i : -1)).filter(i => i >= 0)
  assert.ok(at[at.length - 1] - at[0] >= 6, 'spread out')
  assert.deepEqual(S.homeFlights(0, 2).map(f => f.egg), [true, true])
  assert.equal(sum(S.homeFlights(0, 500).map(f => f.value)), 500)
  assert.equal(S.homeFlights(0, 500).length, S.SAFE_EGGS_MAX)
})

test('a profile takes the eggs brought home and as many historic points', () => {
  const G = loadTs('lib/game-progression.ts')
  const p = G.normalizePlayerProfile({ goldenEggs: 10, points: 10 }, 1)
  const q = G.applyGoldenEggDeposit(p, 7, 2)
  assert.deepEqual([q.goldenEggs, q.points], [17, 17])
  assert.equal(G.applyGoldenEggDeposit(p, 0, 2), null)
})

// ---------- ovos de ouro and the cesto ----------
test('an ovo de ouro is money of the floor: picked into the cesto, never the inventory, and it goes along', () => {
  assert.ok(I.isGoldEgg('goldegg') && I.isMoney('goldegg') && I.isMoney('piks') && !I.isMoney('pistol'))
  assert.ok(I.PLACED_ITEM_IDS.includes('goldegg') && !I.RACK_ITEM_IDS.includes('goldegg'))
  assert.equal(I.DEFAULT_ITEMS.goldegg.name, 'Ovo de ouro')
  assert.ok(ITEM_SVG.goldegg && ITEM_BOX.goldegg)
  assert.equal(rackRespawnDelay('goldegg'), 30)
  const c = createCombat()
  c.addPickup(10, 'goldegg', 990)
  settle(c, 30)
  assert.deepEqual([c.purse.eggs, c.purse.basket], [0, null])
  step(c, { grab: true })
  assert.equal(c.purse.eggs, 1)
  assert.equal(c.pickups.length, 0)
  assert.ok(c.purse.basket && c.purse.basket.enterT < 0.1, 'the cesto comes in')
  assert.ok(!c.inventory.some(o => o), 'not an inventory item')
  assert.ok(c.pikFlights.some(f => f.egg), 'seen flying to the cesto')
  c.grantEggs(5); c.give('goldegg'); c.grant('goldegg', 2)
  assert.equal(c.purse.eggs, 9)
  // dying keeps the cesto (only the bag tears)
  const carry = JSON.parse(JSON.stringify(c.exportCarry()))
  assert.equal(carry.p1.eggs, 9)
  const d = createCombat()
  d.importCarry(carry)
  assert.equal(d.purse.eggs, 9)
  assert.ok(d.purse.basket && P.bagEnter(d.purse.basket.enterT).k === 1, 'already hanging')
})

test('the cesto: its eggs one by one, then slowly more; its art: open wires, no plate, the first eggs on its bottom', () => {
  const E = loadTs('lib/pigchicken/egg-art.ts')
  assert.deepEqual([0, 1, 2, 5].map(E.basketEggs), [0, 1, 2, 5])
  assert.ok(E.basketEggs(12) > 5 && E.basketEggs(12) <= E.BASKET_EGGS_MAX)
  assert.equal(E.basketEggs(1e6), E.BASKET_EGGS_MAX)
  const svg = E.eggBasketSvg(3)
  assert.ok(!svg.includes('EGGS'), 'no plate')
  assert.ok(svg.includes('url(#bk-room)'), 'eggs seen inside the open wires')
  assert.equal((svg.match(/scale\(1\.22\)/g) ?? []).length, 3, 'three eggs inside')
  const q = P.newPurse()
  assert.equal(P.addEggs(q, 2.7), 2)
  assert.equal(P.addEggs(q, P.EGGS_MAX), P.EGGS_MAX - 2)
  assert.equal(P.addEggs(q, 1), 0)
})

test('bills that joined a placed pile stay through other edits; a new value of the pile still counts at once', () => {
  const c = createCombat(), s = createLayoutSync(c), el = L.createElement('loose', 400, 900, { item: 'piks', piks: 50 })
  s.sync([el], 1); c.pickups[0].owned.ammo += 30
  s.sync([el, L.createElement('platform', 900, 700)], 1); assert.equal(c.pickups[0].owned.ammo, 80)
  s.sync([{ ...el, params: { ...el.params, piks: 200 } }], 1); assert.equal(c.pickups[0].owned.ammo, 200)
})

test('a Vuvuzela keeps its Desafinação de fábrica over the network and into another Pátio', () => {
  const o = N.ownedIn(JSON.parse(JSON.stringify(N.ownedOut({ item: 'vuvuzela', ammo: 3, durability: 5, tune: -0.4321 }))), I.DEFAULT_ITEMS, () => 1)
  assert.equal(o.tune, -0.432)
  assert.equal(N.ownedIn({ i: 'vuvuzela', a: 1, d: 1, t: 9 }, I.DEFAULT_ITEMS, () => 1).tune, 1)
  const a = createCombat(), b = createCombat()
  a.importCarry({ p1: { inv: [{ item: 'vuvuzela', ammo: 3, durability: 5, tune: 0.25 }], cur: 0, cages: [], loose: [] } })
  a.use('p1'); b.importCarry(a.exportCarry()); b.use('p1')
  assert.equal(b.inventory[0].tune, 0.25)
})

test('two tabs of the game share one wallet and one list of what was bought', t => {
  const kept = new Map(), before = globalThis.window
  const localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) }
  const page = new EventTarget(); globalThis.window = Object.assign(page, { localStorage })
  t.after(() => { if (before === undefined) delete globalThis.window; else globalThis.window = before })
  // each tab has its own copy of the modules
  const at = require.resolve('./helpers/music.cjs')
  const tab = () => { delete require.cache[at]; const load = require(at).loadTs; return { ...load('lib/chicken/piks-wallet.ts'), ...load('lib/chicken/skin-shop.ts') } }
  const a = tab(), b = tab()
  let told = 0
  const off = b.subscribeWallet(() => { told++ })
  a.depositPiks(1000)
  assert.equal(a.getWallet(), 1000)
  page.dispatchEvent(Object.assign(new Event('storage'), { key: 'chickenchess:piks-wallet:v1' }))
  assert.equal(b.getWallet(), 1000); assert.equal(told, 1)
  assert.equal(a.spendPiks(900), true)
  assert.equal(b.spendPiks(900), false, 'already spent in the other tab')
  assert.equal(b.depositPiks(10), 10); assert.equal(kept.get('chickenchess:piks-wallet:v1'), '110')
  a.getBought(); b.getBought()
  a.buySkins(['torso:sedosa']); b.buySkins(['tail:onagadori'])
  assert.deepEqual([...b.getBought()].sort(), ['tail:onagadori', 'torso:sedosa'])
  assert.equal(JSON.parse(kept.get('chickenchess:chicken-vest-bought:v1')).length, 2)
  off()
})
