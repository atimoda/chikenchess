const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, WEAPON_IDS, INSTRUMENT_IDS, MELEE_IDS, loadItems } = loadTs('lib/pigchicken/items.ts')

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const step = (c, over = {}, dt = 0.016) => c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...over }, [], 1000, () => {})
const wait = (c, s) => { for (let t = 0; t < s - 1e-9; t += 0.01) step(c, {}, 0.01) }
const press = c => { step(c, { fire: true, firePressed: true }); step(c, {}); wait(c, 0.3) }

test('weapons and instruments never break; instruments and the taco refill gradually, guns do not', () => {
  for (const id of [...MELEE_IDS, ...WEAPON_IDS, ...INSTRUMENT_IDS]) assert.equal(DEFAULT_ITEMS[id].durability, 0, id)
  for (const id of INSTRUMENT_IDS) { assert.ok(DEFAULT_ITEMS[id].refillTime > 0, id); assert.equal(DEFAULT_ITEMS[id].autoReload, true, id) }
  for (const id of WEAPON_IDS) assert.equal(DEFAULT_ITEMS[id].refillTime, 0, id)
  for (const id of [...MELEE_IDS, ...WEAPON_IDS, ...INSTRUMENT_IDS]) assert.ok(DEFAULT_ITEMS[id].refillAmount >= 1, id)
  const bat = DEFAULT_ITEMS.bat
  // (since 19/12 the taco's blows never run out)
  assert.deepEqual([bat.meleeOnly, bat.mag], [true, 0])
})

test('weapon and instrument defaults match the live PigChicken tuning', () => {
  for (const id of ['pistol', 'smg', 'rifle', 'pump', 'sniper', 'launcher', 'flute', 'sax', 'trumpet', 'guitar', 'violin']) {
    assert.equal(DEFAULT_ITEMS[id].chargeTime, 0.1, `${id} charge`)
  }
  assert.equal(DEFAULT_ITEMS.sniper.speed, 4000)
  assert.equal(DEFAULT_ITEMS.grenade.range, 3000)
  assert.deepEqual([DEFAULT_ITEMS.flute.rate, DEFAULT_ITEMS.flute.mag, DEFAULT_ITEMS.flute.throwCharge], [13, 120, 0.3])
  assert.deepEqual([DEFAULT_ITEMS.sax.burst, DEFAULT_ITEMS.sax.recoilPush, DEFAULT_ITEMS.sax.weight, DEFAULT_ITEMS.sax.turnRate], [6, 160, 0.75, 0])
  assert.deepEqual([DEFAULT_ITEMS.trumpet.reloadTime, DEFAULT_ITEMS.trumpet.refillTime, DEFAULT_ITEMS.trumpet.recoilPush], [0.2, 0.25, 260])
  assert.deepEqual([DEFAULT_ITEMS.guitar.rate, DEFAULT_ITEMS.guitar.burst, DEFAULT_ITEMS.guitar.mag, DEFAULT_ITEMS.guitar.reloadTime, DEFAULT_ITEMS.guitar.refillTime, DEFAULT_ITEMS.guitar.refillAmount, DEFAULT_ITEMS.guitar.range, DEFAULT_ITEMS.guitar.pellets, DEFAULT_ITEMS.guitar.spreadBase, DEFAULT_ITEMS.guitar.turnRate], [17, 5, 120, 0.2, 0.55, 4, 850, 1, 20, 0])
  assert.deepEqual([DEFAULT_ITEMS.violin.speed, DEFAULT_ITEMS.violin.weight, DEFAULT_ITEMS.violin.turnRate], [4000, 0.6, 0])
  assert.deepEqual([DEFAULT_ITEMS.keys.rate, DEFAULT_ITEMS.keys.burst, DEFAULT_ITEMS.keys.chargeTime, DEFAULT_ITEMS.keys.mag, DEFAULT_ITEMS.keys.size, DEFAULT_ITEMS.keys.hitscan], [1, 4, 0.25, 66, 12, true])
  assert.deepEqual([DEFAULT_ITEMS.tambourine.range, DEFAULT_ITEMS.tambourine.size], [3000, 12])
})

test('every weapon and wind instrument pushes her back in the air; the wind instruments push the hardest, the others not at all', () => {
  const wind = ['flute', 'sax', 'trumpet', 'tripleflute', 'horn', 'iberian', 'elgar', 'cimbasso', 'vuvuzela', 'bassoon', 'didgeridoo', 'trombone', 'basstrombone']
  const blown = [...wind, 'oboe', 'clarinet', 'harmonica']
  for (const id of [...WEAPON_IDS, ...blown]) assert.ok(DEFAULT_ITEMS[id].recoilPush > 0, id)
  for (const id of INSTRUMENT_IDS.filter(id => !blown.includes(id))) assert.equal(DEFAULT_ITEMS[id].recoilPush, 0, id)
  const weakestWind = Math.min(...wind.map(id => DEFAULT_ITEMS[id].recoilPush))
  // (the Oboé and the Clarinete spend little air: they push less, as the plan set them)
  for (const id of [...WEAPON_IDS, ...INSTRUMENT_IDS].filter(id => !wind.includes(id) && id !== 'oboe' && id !== 'clarinet')) assert.ok(DEFAULT_ITEMS[id].recoilPush < weakestWind, id)
  assert.deepEqual(['bassoon', 'oboe', 'clarinet'].map(id => DEFAULT_ITEMS[id].recoilPush), [180, 120, 140])
  // the trumpet: a third of the 790 it had
  assert.equal(DEFAULT_ITEMS.trumpet.recoilPush, 260)
})

test('a shot pushes her opposite the aim, by the item\'s Recuo no ar', () => {
  const c = createCombat(); c.give('flute')
  const pushes = []
  c.step(0.016, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, { fire: true, firePressed: true, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, (vx, vy) => pushes.push([vx, vy]))
  assert.equal(pushes.length, 1)
  assert.ok(Math.abs(pushes[0][0] + DEFAULT_ITEMS.flute.recoilPush) < 1e-6, 'aiming right pushes left')
  assert.ok(Math.abs(pushes[0][1]) < 1e-6)
})

test('strings, keys and percussion never push her, whatever an old save says: a note, or the violin\'s beam', () => {
  for (const id of ['guitar', 'violin', 'keys', 'hangdrum']) {
    const c = createCombat(), pushes = []
    c.setItems({ ...DEFAULT_ITEMS, [id]: { ...DEFAULT_ITEMS[id], recoilPush: 100 } }); c.give(id)
    const full = c.held.ammo
    let least = full
    for (let i = 0; i < 50; i++) {
      c.step(0.02, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, { fire: i < 40, firePressed: i === 0, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, (vx, vy) => pushes.push([vx, vy]))
      least = Math.min(least, c.held.ammo)
    }
    assert.ok(least < full, `${id} played`)
    assert.deepEqual(pushes, [], id)
  }
})

test('gradual auto reload: one shot back per interval while not playing, firing restarts the count', () => {
  const c = createCombat(); c.give('flute')
  const mag = DEFAULT_ITEMS.flute.mag
  press(c); press(c); press(c)
  // three shots, each followed by 0.3 s of rest: not enough for a refill in between
  assert.equal(c.held.ammo, mag - 3)
  wait(c, 0.25); assert.equal(c.held.ammo, mag - 2)
  wait(c, 0.5); assert.equal(c.held.ammo, mag - 1)
  wait(c, 2); assert.equal(c.held.ammo, mag)
})

test('guns keep their manual magazine: no gradual reload by default', () => {
  const c = createCombat(); c.give('pistol')
  press(c); press(c)
  wait(c, 3)
  assert.equal(c.held.ammo, DEFAULT_ITEMS.pistol.mag - 2)
})

test('a taco tuned with blows spends one per swing; empty it clicks dry and reloads on its own', () => {
  const items = structuredClone(DEFAULT_ITEMS); items.bat.mag = 8; items.bat.refillTime = 0
  const c = createCombat(); c.setItems(items); c.give('bat')
  for (let i = 0; i < 8; i++) { step(c, { melee: true }); wait(c, 0.4) }
  assert.equal(c.held.ammo, 0)
  assert.ok(c.reloading > 0)
  c.sounds.length = 0
  step(c, { fire: true, firePressed: true })
  assert.ok(c.sounds.some(s => s.kind === 'dry'))
  assert.ok(!c.sounds.some(s => s.kind === 'swing'), 'no new swing while reloading')
  wait(c, items.bat.reloadTime + 0.1)
  assert.equal(c.held.ammo, 8)
})

test('items saved before v6 take the new defaults unless they were tuned', () => {
  const previous = globalThis.window
  let saved = { _v: 5, pistol: { durability: 40 }, flute: { durability: 30 }, bat: { mag: 0, reloadTime: 1.1 } }
  globalThis.window = { localStorage: { getItem: () => JSON.stringify(saved) } }
  try {
    const out = loadItems()
    assert.equal(out.pistol.durability, 0)
    assert.equal(out.flute.durability, 30)
    assert.equal(out.bat.mag, DEFAULT_ITEMS.bat.mag); assert.equal(out.bat.reloadTime, DEFAULT_ITEMS.bat.reloadTime)
    saved = { _v: 6, pistol: { durability: 40 }, bat: { mag: 0 } }
    const now = loadItems()
    assert.equal(now.pistol.durability, 40); assert.equal(now.bat.mag, 0)
  } finally { globalThis.window = previous }
})

test('a burst only goes on while Atirar is held; with the option off one press fires it whole', () => {
  const fired = (hold, frames) => {
    const items = structuredClone(DEFAULT_ITEMS)
    items.trumpet.burstHold = hold
    items.trumpet.sustain = false // (the burst itself; the Trompete sustains its notes by default: pigchicken-sustain-note)
    const c = createCombat(); c.setItems(items); c.give('trumpet')
    const h = c.inventory[c.current], full = h.ammo
    let low = full // the notes come back on their own after a rest: count by the lowest it got
    const go = over => { step(c, over); low = Math.min(low, h.ammo) }
    go({ fire: true, firePressed: true })
    for (let i = 1; i < frames; i++) go({ fire: true })
    for (let i = 0; i < 60; i++) go({})
    return full - low
  }
  for (const id of [...WEAPON_IDS, ...INSTRUMENT_IDS]) assert.equal(DEFAULT_ITEMS[id].burstHold, true, id)
  assert.equal(DEFAULT_ITEMS.trumpet.fireMode, 'burst')
  assert.equal(fired(true, 1), 1) // a tap: one note
  assert.equal(fired(true, 12), 2) // let go in the middle: the rest stays in
  assert.equal(fired(true, 120), DEFAULT_ITEMS.trumpet.burst) // held to the end: the whole burst, and no second one
  assert.equal(fired(false, 1), DEFAULT_ITEMS.trumpet.burst) // option off: one press, the whole burst
  assert.equal(loadItems().trumpet.burstHold, true)
})

test('Atirar while reloading clicks dry and shakes the reticle; empty without a reload only clicks', () => {
  const set = loadItems(); set.pistol = { ...DEFAULT_ITEMS.pistol, mag: 1, autoReload: false, reloadTime: 1 }
  const c = createCombat(); c.setItems(set); c.give('pistol'); step(c, { slot: 1 })
  press(c)
  assert.equal(c.held.ammo, 0)
  c.sounds.length = 0
  step(c, { fire: true, firePressed: true }); step(c)
  assert.ok(c.sounds.some(s => s.kind === 'dry'))
  assert.equal(c.fireDeny, 0, 'empty, not reloading: no shake')
  step(c, { reload: true }); step(c)
  assert.ok(c.reloading > 0)
  step(c, { fire: true, firePressed: true })
  assert.ok(c.fireDeny > 0.9, 'reloading: the reticle shakes')
  wait(c, 0.15)
  assert.ok(c.fireDeny > 0 && c.fireDeny < 0.6, 'and it fades out')
  wait(c, 0.2)
  assert.equal(c.fireDeny, 0)
})
