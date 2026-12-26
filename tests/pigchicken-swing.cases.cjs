const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const swing = loadTs('lib/pigchicken/swing.ts')
const temple = loadTs('lib/pigchicken/temple.ts')
const music = loadTs('lib/pigchicken/music.ts')

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
function step(c, input = {}, angle = 0, dt = 0.016) {
  c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, angle,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
}
const run = (c, s) => { for (let t = 0; t < s; t += 0.016) step(c) }
// a combo blow with the plain duration, block and reach
const blow = (kind, arc, more = {}) => ({ ...swing.comboBlow(kind, arc), ...more })

test('a swing goes through preparação, golpe, continuação and recuperação', () => {
  const time = 0.4
  assert.equal(swing.swingPhase(0.05, time).phase, 'prep')
  assert.equal(swing.swingPhase(0.11, time).phase, 'strike')
  assert.equal(swing.swingPhase(0.15, time).phase, 'follow')
  assert.equal(swing.swingPhase(0.3, time).phase, 'recover')
  assert.equal(swing.swingPhase(0.41, time).phase, 'done')
  const sweep = Math.PI / 2
  assert.ok(swing.swingProgress(0.09, time, sweep) < 0, 'winds back first')
  assert.ok(Math.abs(swing.swingProgress(0.14, time, sweep) - sweep) < 1e-9, 'the golpe covers the arc')
  assert.ok(swing.swingProgress(0.3, time, sweep) > sweep, 'and carries on past it')
  const sw = { angle: 0, arc: sweep, dir: 1, kind: 'down', t: 0.02, time, range: 80 }
  assert.ok(swing.swingPose(sw).blend > 0 && swing.swingPose(sw).blend < 1)
  assert.equal(swing.swingPose({ ...sw, t: 0.12 }).blend, 1)
  assert.equal(swing.swingPose({ ...sw, t: 0.5 }).blend, 0)
})

test('the horizontal blow passes behind her and then in front', () => {
  const sw = { angle: 0, arc: Math.PI / 2, dir: 1, kind: 'flat', time: 0.4, range: 80 }
  assert.equal(swing.swingPose({ ...sw, t: 0.1 }).behind, true)
  assert.equal(swing.swingPose({ ...sw, t: 0.3 }).behind, false)
})

test('the blow hits when the golpe starts, not when the button is pressed', () => {
  const c = createCombat(); c.addTarget(60, 30)
  const t = c.targets[0], hp = t.hp
  step(c, { melee: true })
  assert.equal(t.hp, hp)
  assert.equal(c.swing.hit, false)
  run(c, DEFAULT_ITEMS.wing.meleeTime * swing.SWING_PHASES.prep + 0.02)
  assert.equal(t.hp, hp - DEFAULT_ITEMS.wing.meleeDamage)
  assert.ok(c.swing.hits === 1 && c.swing.impacts.length === 1)
})

test('blows in a row go down, up, horizontal and spin, and start over after a pause', () => {
  const c = createCombat()
  const kinds = []
  for (let i = 0; i < 5; i++) { step(c, { melee: true }); kinds.push(c.swing.kind); run(c, DEFAULT_ITEMS.wing.meleeCooldown + 0.02) }
  assert.deepEqual(kinds, ['down', 'up', 'flat', 'spin', 'down'])
  run(c, 1.5)
  step(c, { melee: true })
  assert.equal(c.swing.kind, 'down')
})

test('the spin hits all around her', () => {
  const c = createCombat()
  for (let i = 0; i < 3; i++) { step(c, { melee: true }); run(c, DEFAULT_ITEMS.wing.meleeCooldown + 0.02) }
  c.addTarget(-60, 30)
  const t = c.targets[0], hp = t.hp
  step(c, { melee: true })
  assert.equal(c.swing.kind, 'spin')
  run(c, 0.1)
  assert.equal(t.hp, hp - DEFAULT_ITEMS.wing.meleeDamage)
})

test("the trail is the item's: thickness, colour, duration, curls; an instrument tints it with the chord", () => {
  const c = createCombat()
  c.give('pistol'); step(c, { slot: 1 })
  step(c, { melee: true })
  assert.equal(c.swing.trail.color, DEFAULT_ITEMS.pistol.trailColor)
  assert.equal(c.swing.trail.width, DEFAULT_ITEMS.pistol.trailWidth)
  const g = createCombat(); g.give('guitar'); step(g, { slot: 1 })
  step(g, { melee: true })
  assert.notEqual(g.swing.trail.color, DEFAULT_ITEMS.guitar.trailColor)
  // the swing stays until the trail has dissolved, but the wing is back at rest when the move ends
  assert.equal(c.swing.life, swing.swingLife(c.swing.time, c.swing.trail.time))
})

test('a peck cancels a damaging projectile in its cone, in a little cloud', () => {
  const c = createCombat()
  assert.equal(c.parry(50, 0), false)
  step(c, { fire: true, firePressed: true })
  for (let i = 0; i < 8; i++) step(c, { fire: true })
  step(c) // let go: the beak goes out
  step(c); step(c)
  assert.equal(c.parry(-60, 0), false, 'not behind her')
  assert.equal(c.parry(60, 0), true)
  run(c, 0.02)
  assert.equal(c.puffs.length, 1)
  run(c, 0.6)
  assert.equal(c.puffs.length, 0)
  assert.equal(c.parry(60, 0), false, 'only while the beak is out')
})

test('a temple bomb a peck cancels does not hurt her', () => {
  const t = temple.createTemple(7)
  const conductor = music.createConductor()
  const targets = [], sounds = []
  let hurt = 0
  const io = (over = {}) => ({
    targets, music: conductor, sceneL: 1920, groundY: 930, inside: true, body: { x: 2220, y: 930, scale: 1 }, boxes: [],
    gongHit: false, firePressed: false, beats: [], fx: { burst() {}, text() {} }, hurt() { hurt++ }, sound: s => sounds.push(s), ...over,
  })
  for (let i = 0; i < 5; i++) { conductor.step(1 / 60); t.step(1 / 60, io({ gongHit: true })) }
  for (let i = 0; i < 60 * 4; i++) { conductor.step(1 / 60); t.step(1 / 60, io({ parry: () => false })) }
  t.state.bombs.length = 0; t.state.invuln = 0
  const hearts = t.state.hearts
  t.state.bombs.push({ x: 2220, y: 900, vx: 0, vy: 0, kind: 'orb', t: 0 })
  t.step(1 / 60, io({ parry: () => true }))
  assert.equal(t.state.bombs.length, 0)
  assert.equal(t.state.hearts, hearts)
  assert.equal(hurt, 0)
})

test('each item has its own combo: order, window and the hit arc of each blow', () => {
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.combo = [blow('spin', 360), blow('flat', 300)]
  items.wing.comboWindow = 0.1
  c.setItems(items)
  const kinds = []
  for (let i = 0; i < 3; i++) { step(c, { melee: true }); kinds.push(c.swing.kind); run(c, items.wing.meleeTime + 0.15) }
  // 0.15 s after each blow ends: longer than the 0.1 s window, so every blow starts over
  assert.deepEqual(kinds, ['spin', 'spin', 'spin'])
  items.wing.comboWindow = 0.5; c.setItems(items)
  run(c, 1)
  kinds.length = 0
  for (let i = 0; i < 3; i++) { step(c, { melee: true }); kinds.push([c.swing.kind, Math.round(c.swing.arc * 180 / Math.PI)]); run(c, items.wing.meleeCooldown + 0.02) }
  assert.deepEqual(kinds, [['spin', 360], ['flat', 300], ['spin', 360]])
})

test('two blows of the same direction can cover different angles', () => {
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.combo = [blow('down', 45), blow('down', 270), blow('up', 90)]
  c.setItems(items)
  const got = []
  for (let i = 0; i < 4; i++) { step(c, { melee: true }); got.push([c.swing.kind, Math.round(c.swing.arc * 180 / Math.PI)]); run(c, 0.02) }
  assert.deepEqual(got, [['down', 45], ['down', 270], ['up', 90], ['down', 45]])
})

test('the default combos keep the arcs the blows had before each one had its own', () => {
  const code = loadTs('lib/pigchicken/items.ts').itemsOver({})
  assert.deepEqual(DEFAULT_ITEMS.passagua.combo, require('../data/pigchicken/default-items.json').passagua.combo)
  const arcs = id => code[id].combo.map(s => `${s.kind}:${s.arc}`).join()
  assert.equal(arcs('wing'), 'down:120,up:120,flat:120,spin:360')
  assert.equal(arcs('pistol'), 'down:110,up:110,flat:110,spin:360')
  assert.equal(arcs('bat'), 'down:150,up:150,flat:200,spin:360')
  assert.equal(arcs('passagua'), 'down:150,up:150,flat:190,spin:360')
  assert.equal(arcs('mjolnir'), 'down:150,up:150,flat:200,spin:360')
  for (const d of Object.values(DEFAULT_ITEMS)) assert.ok(!('meleeArcUp' in d) && !('meleeArcFlat' in d), d.id)
})

test('the combo is saved and checked when loading; older saves get their arcs per direction', () => {
  const { loadItems } = loadTs('lib/pigchicken/items.ts')
  const previous = globalThis.window
  try {
    let saved = { _v: 4, pistol: { combo: ['up', 'spin', 'down'], comboWindow: 0.8, meleeArc: 60, meleeArcUp: 200 }, smg: { combo: ['up', 'nope'] }, rifle: { combo: [] }, bat: { meleeArcFlat: 250 } }
    globalThis.window = { localStorage: { getItem: () => JSON.stringify(saved) } }
    let it = loadItems()
    assert.deepEqual(it.pistol.combo, [blow('up', 200), blow('spin', 360), blow('down', 60)])
    assert.equal(it.pistol.comboWindow, 0.8)
    assert.deepEqual(it.smg.combo, DEFAULT_ITEMS.smg.combo)
    assert.deepEqual(it.rifle.combo, DEFAULT_ITEMS.rifle.combo)
    assert.deepEqual(it.bat.combo.map(s => s.arc), [150, 150, 250, 360], 'an old arc with no combo saved goes to the default order')
    saved = { _v: 10, pistol: { combo: [{ kind: 'flat', arc: 500 }, { kind: 'spin', arc: 90 }, { kind: 'up', arc: 135 }] }, smg: { combo: [{ kind: 'up' }] }, rifle: { combo: ['up'] } }
    it = loadItems()
    assert.deepEqual(it.pistol.combo, [blow('flat', 360), blow('spin', 360), blow('up', 135)])
    assert.deepEqual(it.smg.combo, DEFAULT_ITEMS.smg.combo, 'a blow with no angle is not a combo')
    assert.deepEqual(it.rifle.combo, [blow('up', 110)], 'a bare direction takes the item\'s arc for it')
  } finally { globalThis.window = previous }
})

test('golpes have no interval: a new blow interrupts the one still going and starts right away', () => {
  for (const id of Object.keys(DEFAULT_ITEMS)) if (id !== 'peck') assert.equal(DEFAULT_ITEMS[id].meleeCooldown, 0, id)
  const c = createCombat(); c.addTarget(60, 30)
  const t = c.targets[0], hp = t.hp
  step(c, { melee: true })
  const first = c.swing
  step(c, { melee: true })
  assert.notEqual(c.swing, first, 'a new swing, in the middle of the first one')
  assert.equal(c.swing.kind, 'up', 'and the combo carries on')
  assert.ok(c.swing.t < 0.02)
  run(c, DEFAULT_ITEMS.wing.meleeTime * swing.SWING_PHASES.prep + 0.02)
  assert.equal(t.hp, hp - DEFAULT_ITEMS.wing.meleeDamage, 'only the new blow lands')
})

test('items saved with an interval between blows go back to none (the Bicada keeps its own)', () => {
  const { loadItems } = loadTs('lib/pigchicken/items.ts')
  const previous = globalThis.window
  try {
    let saved = { _v: 4, pistol: { meleeCooldown: 0.45 }, wing: { meleeCooldown: 0.8 }, peck: { meleeCooldown: 0.3 } }
    globalThis.window = { localStorage: { getItem: () => JSON.stringify(saved) } }
    let it = loadItems()
    assert.deepEqual([it.pistol.meleeCooldown, it.wing.meleeCooldown, it.peck.meleeCooldown], [0, 0, 0.3])
    saved = { ...saved, _v: 5 }
    it = loadItems()
    assert.deepEqual([it.pistol.meleeCooldown, it.wing.meleeCooldown], [0.45, 0.8], 'set again after the change, it stays')
  } finally { globalThis.window = previous }
})

test('an item can turn the interruption off: a blow pressed mid-move then waits for it to end', () => {
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.meleeInterrupt === true))
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.meleeInterrupt = false
  c.setItems(items)
  step(c, { melee: true })
  const first = c.swing
  step(c, { melee: true })
  assert.equal(c.swing, first, 'still the first blow')
  run(c, items.wing.meleeTime)
  step(c, { melee: true })
  assert.notEqual(c.swing, first, 'once it is over, the next one goes')
})

// Golpe with Atirar held: the blow interrupts firing and a held Atirar fires again once it ends
const armedWith = (id) => { const c = createCombat(); c.give(id); step(c, { slot: 1 }); return c }

test('point-and-click Golpe: on by default, the reach of the next blow, null when the item turns it off', () => {
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.pointClick === true))
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  c.setItems(items)
  step(c)
  const w = items.wing, first = w.combo[0]
  assert.equal(c.pointClickReach(1), w.meleeRange * first.reach, 'empty hand: the wing alone')
  const armed = armedWith('pistol')
  const p = DEFAULT_ITEMS.pistol
  assert.equal(armed.pointClickReach(2), p.meleeRange * p.combo[0].reach + p.length * 2 * p.combo[0].reach, 'the item reaches its length further')
  items.wing.pointClick = false
  c.setItems(items)
  assert.equal(c.pointClickReach(1), null)
})

test('Simplificar raio do golpe: off by default, kept by the defaults file and the saved items', () => {
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.drawnSimple === false))
  const { itemsOver } = loadTs('lib/pigchicken/items.ts')
  assert.equal(itemsOver({ bat: { drawnSimple: true } }).bat.drawnSimple, true)
  assert.equal(itemsOver({ bat: { drawnSimple: 'yes' } }).bat.drawnSimple, false, 'only a boolean is taken')
})

test('drawn blow preview: a miniature of the drawing that starts on the reach', () => {
  const near = (p, x, y) => assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9, `${p.x},${p.y} ≠ ${x},${y}`)
  // started 200 px to her right, reach 50: a quarter of the size, starting on the reach
  const far = swing.drawnSketch([{ x: 200, y: 0 }, { x: 200, y: 100 }, { x: 100, y: 100 }], 0, 50)
  near(far[0], 50, 0); near(far[1], 50, 25); near(far[2], 25, 25)
  // a circle around her drawn far away is the reach itself, as the blow
  const circle = swing.drawnSketch([{ x: 0, y: -300 }, { x: 300, y: 0 }, { x: 0, y: 300 }], -Math.PI / 2, 60)
  near(circle[0], 0, -60); near(circle[1], 60, 0); near(circle[2], 0, 60)
  // started inside the reach: the drawing keeps its own size (never grows), still starting on the reach
  const close = swing.drawnSketch([{ x: 10, y: 0 }, { x: 10, y: 30 }], 0, 50)
  near(close[0], 50, 0); near(close[1], 50, 30)
  // the touch Punch's: it grows so its start lands on the reach
  const punch = swing.drawnSketch([{ x: 0, y: 25 }, { x: 25, y: 0 }], Math.PI / 2, 100, true)
  near(punch[0], 0, 100); near(punch[1], 100, 0)
  assert.deepEqual(swing.drawnSketch([], 0, 50), [])
})

const ammo = (c) => c.inventory[0].ammo
const hold = (c, s, extra = {}) => { for (let t = 0; t < s; t += 0.016) step(c, { fire: true, ...extra }) }

test('a Golpe pressed while an automatic weapon fires stops the shots until it ends, then they go on', () => {
  const c = armedWith('smg')
  step(c, { fire: true, firePressed: true }); hold(c, 0.1)
  assert.ok(ammo(c) < DEFAULT_ITEMS.smg.mag, 'firing')
  step(c, { fire: true, melee: true })
  assert.ok(c.swing, 'the blow starts with Atirar held')
  const during = ammo(c)
  hold(c, DEFAULT_ITEMS.smg.meleeTime - 0.04)
  assert.equal(ammo(c), during, 'no shot while the blow moves')
  hold(c, 0.2)
  assert.ok(ammo(c) < during, 'still held when it ends: firing again')
})

test('after the Golpe a held semi-automatic shoots again once; letting go during the blow does not', () => {
  const c = armedWith('pistol')
  step(c, { fire: true, firePressed: true })
  const first = ammo(c)
  step(c, { fire: true, melee: true }); hold(c, DEFAULT_ITEMS.pistol.meleeTime + 0.05)
  assert.equal(ammo(c), first - 1, 'one new shot when the blow ends')
  hold(c, 0.3)
  assert.equal(ammo(c), first - 1, 'held, it does not keep shooting (semi)')
  const g = armedWith('pistol')
  step(g, { fire: true, firePressed: true })
  const left = ammo(g)
  step(g, { fire: true, melee: true }); hold(g, 0.05)
  run(g, DEFAULT_ITEMS.pistol.meleeTime + 0.1)
  assert.equal(ammo(g), left, 'released during the blow: nothing fires')
})

test('a Golpe cancels a charge without shooting it, and a held button charges again afterwards', () => {
  // (the Pandeiro: the Granada never runs out, so its ammo would not tell a throw)
  const c = armedWith('tambourine')
  step(c, { fire: true, firePressed: true }); hold(c, 0.3)
  assert.ok(c.fireCharge > 0)
  const before = ammo(c)
  step(c, { fire: true, melee: true }); step(c, { fire: true })
  assert.equal(c.fireCharge, 0, 'charge called off')
  assert.equal(ammo(c), before, 'and nothing thrown')
  hold(c, DEFAULT_ITEMS.tambourine.meleeTime + 0.1)
  assert.ok(c.fireCharge > 0, 'charging again')
  step(c)
  assert.equal(ammo(c), before - 1, 'let go: it throws')
})

// Atirar pressed with Golpe held: the shot goes first, and the blows wait until it is over
const drag = (a) => ({ meleeHeld: 'draw', meleeLive: { a, r: 1 } })

test('Atirar pressed while the blade follows the drag: the blow stops, the weapon shoots, and the blade comes back after', () => {
  const c = armedWith('smg')
  for (let i = 0; i < 6; i++) step(c, drag(i * 0.2))
  assert.ok(c.swing?.live?.held, 'the blade is out')
  const full = ammo(c)
  step(c, { ...drag(1.4), fire: true, firePressed: true })
  assert.equal(c.swing, null, 'the blow is cut')
  assert.equal(ammo(c), full - 1, 'and the shot leaves in the same frame')
  for (let i = 0; i < 20; i++) { step(c, { ...drag(1.4 + i * 0.1), fire: true }); assert.equal(c.swing, null, 'no blow while it fires') }
  assert.ok(ammo(c) < full - 1, 'an automatic goes on')
  step(c, drag(0)); step(c, drag(0.2))
  assert.equal(c.fireFirst, false)
  assert.ok(c.swing?.live?.held, 'Atirar let go, Golpe still held: the blade is back')
})

test('Atirar cuts a flick blow and drops the ones drawn while it is held; a charge is thrown before the blows come back', () => {
  const path = { t: [0, 0.2], a: [0, 2], flick: true }
  const c = armedWith('tambourine')
  step(c, { melee: true, meleeHeld: 'draw', meleePath: path, meleeOut: true })
  assert.ok(c.swing?.path)
  step(c, { meleeHeld: 'draw', fire: true, firePressed: true })
  hold(c, 0.3, { meleeHeld: 'draw', melee: true, meleePath: path })
  assert.equal(c.swing, null)
  assert.ok(c.fireCharge > 0, 'the charge goes on')
  const before = ammo(c)
  step(c, { meleeHeld: 'draw', melee: true, meleePath: path })
  assert.equal(ammo(c), before - 1, 'let go: it throws')
  assert.equal(c.swing, null)
  step(c, { meleeHeld: 'draw', melee: true, meleePath: path })
  assert.ok(c.swing?.path, 'then the blows come back')
})

test('a pressed Golpe cut by Atirar before it hits comes again after the shot, only if still held', () => {
  for (const still of [true, false]) {
    const c = armedWith('pistol'), full = ammo(c)
    step(c, { melee: true, meleeHeld: 'press' })
    step(c, { meleeHeld: 'press', fire: true, firePressed: true })
    assert.equal(c.swing, null); assert.equal(ammo(c), full - 1)
    const held = { meleeHeld: still ? 'press' : null }
    step(c, held); step(c, held)
    assert.equal(!!c.swing, still)
  }
})

test('with Golpe let go, or an item that does not shoot, Atirar does not cut the blow', () => {
  const c = armedWith('pistol'), full = ammo(c)
  step(c, { melee: true, meleeHeld: 'press' })
  step(c, { fire: true, firePressed: true })
  assert.ok(c.swing); assert.equal(ammo(c), full)
  const b = armedWith('bat')
  step(b, { melee: true, meleeHeld: 'press' })
  step(b, { meleeHeld: 'press', fire: true, firePressed: true })
  assert.ok(b.swing); assert.equal(b.fireFirst, false)
})

test('each combo blow has its own duration, reach and block on the next blow', () => {
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.combo = [blow('down', 90, { time: 2, reach: 1.5 }), blow('up', 90, { cooldown: 0.5 }), blow('flat', 90)]
  c.setItems(items)
  step(c, { melee: true })
  assert.ok(Math.abs(c.swing.time - items.wing.meleeTime * 2) < 1e-9, 'twice as slow')
  assert.ok(Math.abs(c.swing.reach - items.wing.meleeRange * 1.5) < 1e-9, 'and reaching further')
  step(c, { melee: true })
  assert.equal(c.swing.kind, 'up')
  assert.ok(Math.abs(c.swing.time - items.wing.meleeTime) < 1e-9 && Math.abs(c.swing.reach - items.wing.meleeRange) < 1e-9)
  // blocked for 0.5 s from the start of the second blow: pressing does nothing, and the window does not run out meanwhile
  run(c, 0.3); step(c, { melee: true })
  assert.equal(c.swing?.kind ?? 'up', 'up')
  assert.equal(c.swing?.combo ?? 1, 1)
  run(c, 0.25); step(c, { melee: true })
  assert.equal(c.swing.kind, 'flat', 'the combo carries on once the block ends')
})

test('an item\'s reach multiplier stretches the wing and the item together', () => {
  const c = createCombat(); c.give('bat')
  const items = structuredClone(DEFAULT_ITEMS)
  items.bat.combo = [blow('down', 150, { reach: 2 })]
  c.setItems(items)
  step(c, { melee: true })
  assert.ok(Math.abs(c.swing.reach - (items.bat.meleeRange + items.bat.length) * 2) < 1e-9)
})

test('a blow relative to the aim goes up when she aims above the horizon and down otherwise', () => {
  assert.equal(swing.blowKind('aim', -0.4), 'up')
  assert.equal(swing.blowKind('aim', 0.4), 'down')
  assert.equal(swing.blowKind('aim', 0), 'down')
  assert.equal(swing.blowKind('aim', Math.PI + 0.3), 'up', 'aiming left and up')
  assert.equal(swing.blowKind('flat', -1), 'flat')
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.combo = [blow('aim', 100)]
  c.setItems(items)
  step(c, {}, -0.5); step(c, { melee: true }, -0.5)
  assert.deepEqual([c.swing.kind, c.swing.dir], ['up', -1])
  step(c, {}, 0.5); step(c, { melee: true }, 0.5)
  assert.deepEqual([c.swing.kind, c.swing.dir], ['down', 1])
})

test('the strong blow can be relative to the aim too', () => {
  const c = createCombat(); c.give('bat')
  const items = structuredClone(DEFAULT_ITEMS)
  items.bat.heavyKind = 'aim'
  c.setItems(items)
  step(c, { fire: true, firePressed: true }, -0.6)
  for (let t = 0; t < 0.3; t += 0.016) step(c, { fire: true }, -0.6)
  step(c, {}, -0.6)
  assert.ok(c.swing?.heavy, 'the strong blow left')
  assert.equal(c.swing.kind, 'up')
})

test('saved blows keep their duration, block and reach inside the limits; older ones get the plain numbers', () => {
  const { loadItems } = loadTs('lib/pigchicken/items.ts')
  const previous = globalThis.window
  try {
    const saved = { _v: 10, pistol: { heavyKind: 'aim', combo: [{ kind: 'aim', arc: 90, time: 9, cooldown: -1, reach: 1.5 }, { kind: 'up', arc: 135 }, { kind: 'down', arc: 60, time: 'x' }] } }
    globalThis.window = { localStorage: { getItem: () => JSON.stringify(saved) } }
    const it = loadItems()
    assert.deepEqual(it.pistol.combo, [blow('aim', 90, { time: 4, cooldown: 0, reach: 1.5 }), blow('up', 135), blow('down', 60)])
    assert.equal(it.pistol.heavyKind, 'aim')
    // (the Espada de esgrima's phrase and the Batuta's three have their own times)
    for (const d of Object.values(DEFAULT_ITEMS)) if (!d.fencing && !d.conducts) for (const s of d.combo) assert.deepEqual([s.time, s.cooldown, s.reach], [1, 0, 1], d.id)
  } finally { globalThis.window = previous }
})

test('the combo window bar hears the main player\'s blows only while something listens', () => {
  const c = createCombat()
  const items = structuredClone(DEFAULT_ITEMS)
  items.wing.combo = [blow('down', 90, { cooldown: 0.6 })]; items.wing.comboWindow = 0.7
  c.setItems(items)
  const heard = []
  const stop = swing.subscribeComboBlow(e => heard.push(e))
  step(c, { melee: true })
  assert.deepEqual(heard, [{ busy: 0.6, window: 0.7 }])
  stop()
  run(c, 1); step(c, { melee: true })
  assert.equal(heard.length, 1)
})

// ---------- Golpe desenhado ----------
const DEG = Math.PI / 180
// a drawing from a to b (degrees) over secs, sampled every frame
const drawn = (a, b, secs, t0 = 10) => {
  const n = Math.max(2, Math.round(secs / 0.016))
  return Array.from({ length: n + 1 }, (_, i) => ({ t: t0 + secs * i / n, a: (a + (b - a) * i / n) * DEG }))
}

test('Golpe desenhado: a drawing under 20° is a click; the move keeps its angles and its speed', () => {
  assert.equal(swing.drawnPath(drawn(0, 15, 0.2)), null, 'too little: a click')
  assert.equal(swing.drawnPath([{ t: 0, a: 0 }]), null)
  const p = swing.drawnPath(drawn(-90, 90, 0.3))
  assert.ok(Math.abs(swing.pathEnd(p) - 0.3) < 1e-6, 'the same duration')
  assert.ok(Math.abs(swing.pathAngle(p, 0.15) - 0) < 1e-6, 'halfway, halfway')
  assert.equal(swing.pathAngle(p, 5), p.a[p.a.length - 1], 'held at the end')
})

test('Golpe desenhado: past ±180° the angle goes on (a turn and a half is 540°), and the rests around it do not count', () => {
  const samples = [...drawn(150, 150, 0.3, 0), ...drawn(150, 690, 0.6, 0.31), ...drawn(690, 690, 0.4, 0.92)]
    .map(s => ({ t: s.t, a: Math.atan2(Math.sin(s.a), Math.cos(s.a)) }))
  const p = swing.drawnPath(samples)
  assert.ok(Math.abs(p.a[p.a.length - 1] - p.a[0] - 540 * DEG) < 1e-6)
  assert.ok(swing.pathEnd(p) < 0.65, 'the pointer resting before and after is not part of the move')
})

test('Golpe desenhado: a slow drawing is replayed in 2 s at most; a flick takes at least 0.05 s', () => {
  assert.ok(Math.abs(swing.pathEnd(swing.drawnPath(drawn(0, 180, 5))) - swing.DRAWN_MAX_TIME) < 1e-6)
  assert.ok(Math.abs(swing.pathEnd(swing.drawnPath([{ t: 0, a: 0 }, { t: 0.01, a: 1 }])) - swing.DRAWN_MIN_TIME) < 1e-6)
})

test('Golpe desenhado: the wing follows the drawing and hits each thing once, when it passes over it', () => {
  const c = createCombat()
  c.addTarget(60, 30); c.addTarget(-60, 30)
  const [front, back] = c.targets, hp = front.hp
  const path = swing.drawnPath(drawn(-100, 80, 0.3))
  step(c, { melee: true, meleePath: path })
  assert.ok(c.swing.path, 'a drawn blow')
  run(c, 0.05)
  assert.equal(front.hp, hp, 'not yet: the wing has not got there')
  assert.ok(Math.abs(swing.swingPose(c.swing).angle - swing.pathAngle(path, c.swing.t)) < 1e-9, 'the wing on the drawing')
  run(c, 0.25)
  assert.equal(front.hp, hp - DEFAULT_ITEMS.wing.meleeDamage, 'hit as it passed')
  run(c, 0.3)
  assert.equal(front.hp, hp - DEFAULT_ITEMS.wing.meleeDamage, 'once')
  assert.equal(back.hp, back.maxHp, 'what it never passed is left alone')
})

test('Golpe desenhado: it always strikes, even with a new item at her feet, and the next blow starts the combo over', () => {
  const c = createCombat()
  step(c, { melee: true }); run(c, 0.1)
  assert.equal(c.swing.combo, 0)
  step(c, { melee: true, meleePath: swing.drawnPath(drawn(0, 120, 0.2)) }); run(c, 0.5)
  step(c, { melee: true })
  assert.equal(c.swing.combo, 0, 'the combo starts over after a drawn blow')
})

test('a straight drag towards the shoulder is a sketch, resting or trembling is a click', () => {
  const draw = x => swing.sketchPath([{ t: 0, a: 0, x: 100, y: 0 }, { t: 0.1, a: 0, x, y: 0 }], 100)
  assert.equal(draw(99), null)
  const path = draw(40)
  assert.deepEqual(path.r, [1, 0.4])
  assert.equal(swing.pathPoint(path, 0.05).r, 0.7)
  const c = createCombat()
  step(c, { melee: true, meleePath: path })
  assert.equal(c.swing.path, path)
  assert.equal(swing.pathTrail({ ...c.swing, t: 0.1 }).radii[1], 0.4)
})

test('arco mínimo amplia só arrastes válidos, preserva o centro, a volta e os raios', () => {
  const rad = Math.PI / 180
  const samples = [170, -160, 170].map((a, i) => ({ a: a * rad, t: i / 10 }))
  const draw = min => swing.drawnPath(samples, undefined, min)
  assert.deepEqual(draw(60).a.map(a => Math.round(a / rad)), [155, 215, 155])
  assert.deepEqual(draw(25), draw(0))
  assert.equal(swing.drawnPath([{ a: 0, t: 0 }, { a: 0.01, t: 1 }], undefined, 60), null)
  const radial = x => swing.sketchPath([{ t: 0, a: 0, x: 100, y: 0 }, { t: 0.1, a: 0, x, y: 0 }], 100, false, 60)
  assert.equal(radial(99), null)
  assert.deepEqual(radial(70).r, [1, 0.7])
  assert.deepEqual(radial(70).a.map(a => Math.round(a / rad)), [-30, 30])
})

// ---------- Golpe seguindo o arraste (Arraste do golpe: live) ----------
// a drag around her shoulder at 60 fps: deg(t) the pointer's angle at t (s), r(t) its distance
const around = (secs, deg, r = () => 100) => Array.from({ length: Math.round(secs * 60) + 1 }, (_, i) => {
  const t = i / 60, a = deg(t) * Math.PI / 180
  return { t, a, x: Math.cos(a) * r(t), y: Math.sin(a) * r(t) }
})
// holds the drag for `secs`, the pointer at deg(t) on the reach
function liveHold(c, secs, deg, r = () => 1) {
  for (let t = 0; t < secs - 1e-9; t += 0.016) step(c, { meleeLive: { a: deg(t) * DEG, r: r(t) } })
}

test('live: the blade is where the pointer is, once the drag is a move', () => {
  assert.equal(swing.liveTarget(around(0.05, () => 30), 100), null, 'a drag that did not move yet')
  const tg = swing.liveTarget(around(0.2, t => t * 300), 100)
  assert.ok(Math.abs(tg.a - 60 * DEG) < 1e-9, 'pointing at the pointer')
  assert.equal(tg.r, 1)
  // started far: pulling in to half its distance pulls the blade in to half the reach (never less than the minimum)
  assert.ok(Math.abs(swing.liveTarget(around(0.2, t => t * 300, t => 300 - t * 750), 100).r - 0.5) < 1e-6)
  assert.equal(swing.liveTarget(around(0.2, t => t * 300, t => 300 - t * 1400), 100).r, swing.LIVE_RADIUS_MIN)
  assert.equal(swing.liveTarget(around(0.2, t => t * 300, t => 300 - t * 750), 100, false, false).r, 1, 'without following the drawing it stays on the reach')
})

test('live: the blade goes after the pointer a little smoothed, the short way round', () => {
  const next = swing.followBlade({ a: 0, r: 1 }, { a: 1, r: 0.5 }, 0.016)
  assert.ok(next.a > 0.3 && next.a < 0.6, `partway: ${next.a}`)
  assert.ok(next.r < 1 && next.r > 0.5)
  const across = swing.followBlade({ a: 3, r: 1 }, { a: -3, r: 1 }, 1)
  assert.ok(across.a > 3 && Math.abs(across.a - (2 * Math.PI - 3)) < 1e-6, 'through ±180°, not back round')
  assert.equal(swing.liveLevel(0), 0); assert.equal(swing.liveLevel(5000), 1)
})

test('live: while held it hits what the moving blade sweeps (slow too), not what it rests on, and lets go back to rest', () => {
  const c = createCombat()
  c.addTarget(70, 40); c.addTarget(-70, 40)
  const [front, back] = c.targets, hp = front.hp
  // the blade rests pointing down at the target in front: nothing
  liveHold(c, 0.3, () => -60)
  assert.ok(c.swing.live.held, 'the blade is out')
  assert.equal(front.hp, hp)
  // a slow turn down over it (60°/s): hit once as it passes
  liveHold(c, 1.5, t => -60 + t * 60)
  assert.equal(front.hp, hp - DEFAULT_ITEMS.wing.meleeDamage, 'hit, slow as it went')
  assert.ok(Math.abs(swing.swingPose(c.swing).angle - 30 * DEG) < 0.05, 'the wing right behind the pointer')
  // back up over it: a new stroke hits it again
  liveHold(c, 1, t => 30 - t * 90)
  assert.equal(front.hp, hp - 2 * DEFAULT_ITEMS.wing.meleeDamage, 'the stroke back hits again')
  assert.equal(back.hp, back.maxHp, 'what it never swept is left alone')
  assert.ok(c.swing.path.t.length < 100, 'a long hold keeps only the last of its move')
  step(c, { meleeLive: null })
  assert.equal(c.swing.live.held, false)
  run(c, 0.3)
  assert.equal(c.swing, null, 'let go, it goes back to rest')
})

test('live: the air follows the speed; the light wedge is what the blade swept in the last instant', () => {
  const c = createCombat()
  liveHold(c, 0.2, () => 0)
  assert.equal(c.liveSweep.level, 0, 'resting: silent')
  liveHold(c, 0.1, t => t * 1500)
  assert.ok(c.liveSweep.level > 0.5, 'a flick is loud')
  assert.equal(c.liveSweep.glow, null, 'the wing does not glow')
  const w = swing.liveWedge(c.swing.path, c.swing.t)
  assert.ok(w && w.length >= 2)
  assert.ok(Math.abs(w[w.length - 1].a - w[0].a) > 0.2, 'a wide wedge for a fast move')
  liveHold(c, 0.2, () => 150)
  assert.equal(swing.liveWedge(c.swing.path, c.swing.t), null, 'none once the blade rests')
  step(c, { meleeLive: null })
  assert.equal(c.liveSweep, null)
})

test('live: online, the move goes out in pieces that take over one another', () => {
  const c = createCombat()
  c.setNetOn(true)
  liveHold(c, 0.5, t => t * 200)
  step(c, { meleeLive: null })
  const acts = c.netActs.splice(0).map(e => e.act).filter(a => a.k === 'sw')
  assert.ok(acts.length >= 4, `pieces: ${acts.length}`)
  assert.ok(acts.every(a => a.lv === 1 && a.pt), 'each a piece of the live move')
  assert.ok(acts.slice(1).every(a => a.lc === 1), 'taking over the one before')
})

test('the Bastão Jedi: longer than the Taco, the best rebate, and its blade glows; the Taco never runs out of blows', () => {
  const j = DEFAULT_ITEMS.lightstaff, bat = DEFAULT_ITEMS.bat
  assert.ok(j.length > bat.length)
  assert.ok(j.rebateSpeed >= bat.rebateSpeed && j.rebateSnapForce >= bat.rebateSnapForce)
  assert.ok(j.glow && j.meleeOnly && j.mag === 0)
  assert.equal(bat.mag, 0)
  const c = createCombat()
  c.give('lightstaff')
  liveHold(c, 0.2, t => t * 400)
  assert.equal(c.swing.glow, j.glow)
  assert.equal(c.liveSweep.glow, j.glow)
})

test('flick is every item\'s default but the Bastão Jedi\'s, played once let go; a saved live or replay stays', () => {
  const items = loadTs('lib/pigchicken/items.ts')
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.drawnMode === (d.id === 'lightstaff' || d.id === 'baton' ? 'replay' : 'flick')))
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.drawnFlickMin === 0.08 && d.drawnFlickMax === 0.5))
  assert.equal(items.itemsOver({ bat: { drawnMode: 'replay' } }).bat.drawnMode, 'replay')
  assert.equal(items.itemsOver({ bat: { drawnMode: 'live' } }).bat.drawnMode, 'live')
  assert.equal(items.itemsOver({ bat: { drawnMode: 'other' } }).bat.drawnMode, 'flick')
  const saved = items.itemsOver({ bat: { drawnFlickMin: 0.2, drawnFlickMax: 1.5 } }).bat
  assert.deepEqual([saved.drawnFlickMin, saved.drawnFlickMax], [0.2, 1.5])
  const file = items.itemsDefaultsFile(DEFAULT_ITEMS)
  assert.ok('drawnFlickMin' in file.bat && 'drawnFlickMax' in file.bat, 'Salvar no game keeps them')
})

// a pointer at 60 frames/s: x(t), y(t) in px
const pointer = (secs, at) => Array.from({ length: Math.round(secs * 60) + 1 }, (_, i) => {
  const t = i / 60, p = at(t)
  return { t, a: Math.atan2(p.y, p.x), x: p.x, y: p.y }
})

test('a flick is found once it slows down, not while it goes on, and a slow drawing has none', () => {
  // slow (300 px/s) for 0.5 s
  assert.equal(swing.flickEnd(pointer(0.5, t => ({ x: 100 + 300 * t, y: 0 }))), null)
  // slow, then a flick of 0.1 s at 2400 px/s, then still
  const move = t => t < 0.4 ? { x: 100, y: 300 * t } : t < 0.5 ? { x: 100 + 2400 * (t - 0.4), y: 120 } : { x: 340, y: 120 }
  const all = pointer(0.8, move)
  const end = swing.flickEnd(all)
  assert.ok(end !== null)
  assert.ok(all[end].t >= 0.5 && all[end].t <= 0.55, 'it ends when the pointer stops: ' + all[end].t)
  // while still flicking: none yet
  assert.equal(swing.flickEnd(all.filter(s => s.t <= 0.47)), null)
  // from after it: none
  assert.equal(swing.flickEnd(all, end), null)
  // a tremor (a quick 10 px) is no flick
  assert.equal(swing.flickEnd(pointer(0.3, t => ({ x: 100 + (t > 0.1 && t < 0.105 ? 10 : 0), y: 0 }))), null)
  // a flick that turns back ends where it turned
  const back = pointer(0.4, t => t < 0.1 ? { x: 100 + 2000 * t, y: 0 } : { x: 300 - 2000 * (t - 0.1), y: 0 })
  const turned = swing.flickEnd(back)
  assert.ok(turned !== null && Math.abs(back[turned].t - 0.1) < 0.02, 'turned at ' + back[turned]?.t)
})

test('the flick\'s piece plays the drawing within the item\'s minimum and maximum duration', () => {
  const R = 100
  // a piece drawn in 1.5 s plays in the maximum
  const slow = pointer(1.5, t => ({ x: Math.cos(t * 1.5) * 120, y: Math.sin(t * 1.5) * 120 }))
  const p1 = swing.sketchPath(slow, R, false, 0, { min: 0.08, max: 0.5 })
  assert.ok(Math.abs(swing.pathEnd(p1) - 0.5) < 1e-6)
  // a quick one plays in the minimum
  const quick = pointer(0.03, t => ({ x: Math.cos(t * 30) * 120, y: Math.sin(t * 30) * 120 }))
  const p2 = swing.sketchPath(quick, R, false, 0, { min: 0.2, max: 0.5 })
  assert.ok(Math.abs(swing.pathEnd(p2) - 0.2) < 1e-6)
  // one in between keeps its own time
  const mid = pointer(0.3, t => ({ x: Math.cos(t * 4) * 120, y: Math.sin(t * 4) * 120 }))
  assert.ok(Math.abs(swing.pathEnd(swing.sketchPath(mid, R, false, 0, { min: 0.08, max: 0.5 })) - 0.3) < 1e-6)
  // without bounds, the usual 0.05 to 2 s
  assert.ok(swing.pathEnd(swing.sketchPath(slow, R)) > 1.4)
})

test('flick blows: the next one waits for the move before it and takes over without the wing going back', () => {
  const c = createCombat(); c.give('bat'); step(c, { slot: 1 })
  const piece = (a0, a1, secs = 0.2) => ({ t: [0, secs / 2, secs], a: [a0, (a0 + a1) / 2, a1], r: [1, 1, 1], flick: true })
  assert.equal(c.drawnReady, true)
  step(c, { melee: true, meleePath: piece(0, 1.5) })
  assert.equal(c.drawnReady, false, 'the flick\'s move is going')
  run(c, 0.21)
  assert.equal(c.drawnReady, true, 'its move is over (the wing going back)')
  step(c, { melee: true, meleePath: piece(1.5, 3) })
  assert.equal(c.swing.path.chain, true, 'it takes over from the wing still out')
  assert.ok(c.swing.prev, 'and the air of the one before keeps dissolving')
})

// ---------- Golpe a cada flick: the wing held out, the item's weight, the bigger hit area ----------
const flickPiece = (a0, a1, secs = 0.2, r = 1) => ({ t: [0, secs / 4, secs / 2, secs * 3 / 4, secs], a: [0, 1, 2, 3, 4].map(i => a0 + (a1 - a0) * i / 4), r: [r, r, r, r, r], flick: true })

test('the wing stays where a flick\'s blow ended while the drag goes on, and goes back once it is let go', () => {
  const c = createCombat(); c.give('bat'); step(c, { slot: 1 })
  step(c, { melee: true, meleePath: flickPiece(0, 1.5), meleeOut: true })
  for (let t = 0; t < 1.5; t += 0.016) step(c, { meleeOut: true })
  let pose = swing.swingPose(c.swing)
  assert.equal(pose.blend, 1, 'fully out, long after the blow')
  assert.ok(Math.abs(pose.angle - 1.5) < 1e-9)
  assert.equal(c.drawnReady, true, 'the next one can start')
  // the next blow starts from there, though it was drawn from somewhere else, and ends as drawn
  step(c, { melee: true, meleePath: flickPiece(2.2, 3), meleeOut: true })
  assert.ok(Math.abs(c.swing.path.a[0] - 1.5) < 1e-9, 'from ' + c.swing.path.a[0])
  assert.ok(Math.abs(c.swing.path.a.at(-1) - 3) < 1e-9)
  for (let t = 0; t < 0.6; t += 0.016) step(c, { meleeOut: true })
  assert.equal(swing.swingPose(c.swing).blend, 1)
  // let go
  for (let t = 0; t < 0.08; t += 0.016) step(c)
  pose = swing.swingPose(c.swing)
  assert.ok(pose.blend > 0 && pose.blend < 1, 'on its way back, not at once')
  run(c, 0.3)
  assert.equal(c.swing, null)
})

test('a wing held out hits nothing, and firing or a Throw lets it go', () => {
  for (const let_go of [{ fire: true }, { throwHeld: true }]) {
    const c = createCombat(); c.give('pistol'); step(c, { slot: 1 })
    step(c, { melee: true, meleePath: flickPiece(0, 1.5), meleeOut: true })
    for (let t = 0; t < 0.5; t += 0.016) step(c, { meleeOut: true })
    assert.equal(c.swing.hit, true)
    assert.equal(c.swing.held, true)
    for (let t = 0; t < 0.3; t += 0.016) step(c, { meleeOut: true, ...let_go })
    assert.ok(!c.swing || c.swing.t >= c.swing.time, JSON.stringify(let_go))
  }
})

test('an item that does not let a blow be cut still takes the next flick from the wing held out', () => {
  const c = createCombat(), items = structuredClone(DEFAULT_ITEMS)
  items.bat.meleeInterrupt = false; c.setItems(items); c.give('bat'); step(c, { slot: 1 })
  step(c, { melee: true, meleePath: flickPiece(0, 1.5), meleeOut: true })
  step(c, { meleeOut: true })
  assert.equal(c.drawnReady, false)
  for (let t = 0; t < 0.4; t += 0.016) step(c, { meleeOut: true })
  assert.equal(c.drawnReady, true)
  const before = c.swing
  step(c, { melee: true, meleePath: flickPiece(1.5, 0), meleeOut: true })
  assert.notEqual(c.swing, before)
})

test('a heavier item plays the same flick slower, past the limits too', () => {
  const slow = pointer(1.5, t => ({ x: Math.cos(t * 1.5) * 120, y: Math.sin(t * 1.5) * 120 }))
  const mid = pointer(0.3, t => ({ x: Math.cos(t * 4) * 120, y: Math.sin(t * 4) * 120 }))
  const play = (samples, d) => swing.pathEnd(swing.sketchPath(samples, 100, false, 0, swing.flickTimes(d).flick))
  const bat = DEFAULT_ITEMS.bat, launcher = DEFAULT_ITEMS.launcher
  assert.equal(bat.drawnWeight, 1); assert.equal(launcher.drawnWeight, 1.4)
  // by how heavy the thing is, not by the walking speed it leaves
  assert.ok(DEFAULT_ITEMS.violin.weight < launcher.weight && DEFAULT_ITEMS.violin.drawnWeight === 1)
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.drawnWeight >= 1 && d.drawnWeight <= 1.5))
  assert.ok(Math.abs(play(mid, bat) - 0.3) < 1e-6)
  assert.ok(Math.abs(play(mid, launcher) - 0.42) < 1e-6)
  assert.ok(Math.abs(play(slow, launcher) - 0.7) < 1e-6)
})

test('a flick hits 20% further than the wing goes, by the item\'s own number, and a replayed drawing does not', () => {
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.drawnFat === 20))
  let reach = 0
  // the furthest a dummy straight ahead is hit
  const furthest = (fat, flick) => {
    let far = 0
    for (let x = 100; x < 400; x += 4) {
      const c = createCombat(), items = structuredClone(DEFAULT_ITEMS)
      items.bat.drawnFat = fat; c.setItems(items); c.give('bat'); step(c, { slot: 1 })
      reach = c.drawnReach(1)
      c.addTarget(0, 0)
      const g = c.targets.at(-1), p = flickPiece(-0.6, 0.6)
      g.x = x; g.y = g.h / 2
      const hp = g.hp
      if (!flick) delete p.flick
      // (it walks toward her: held in its place)
      step(c, { melee: true, meleePath: p })
      for (let t = 0; t < 0.3; t += 0.016) { g.x = x; step(c) }
      if (g.hp < hp) far = x
    }
    return far
  }
  const plain = furthest(0, true), near = v => Math.abs(v - 0.2 * reach) <= 4
  assert.ok(near(furthest(20, true) - plain), 'a fifth of the reach further')
  assert.equal(furthest(20, false), plain)
})

test('one drag: each flick waits its turn, what is left comes last, and two drags never join', () => {
  const { createFlickDrag } = loadTs('lib/pigchicken/flick-drag.ts')
  const f = createFlickDrag(), time = { min: 0.08, max: 0.5 }, rest = { min: 0.05, max: 2 }
  // still 0.2 s, a flick of 0.1 s, still again
  const drag = pointer(0.5, t => ({ x: 100 + 2400 * Math.max(0, Math.min(0.1, t - 0.2)), y: 0 }))
  f.start()
  for (let n = 2; n <= drag.length; n++) f.hold(drag.slice(0, n), time)
  assert.equal(f.gave, true)
  assert.equal(f.out(true), true)
  assert.equal(f.next(false), null, 'not before the blow before it is over')
  f.finish(drag, rest)
  const one = f.next(true)
  assert.equal(one.samples.length, drag.length, 'what was left joined the flick still waiting')
  assert.equal(f.next(true), null)
  assert.equal(f.out(false), false)
  // another drag while the last one's piece waits
  for (let i = 0; i < 2; i++) { f.start(); assert.equal(f.gave, false); for (let n = 2; n <= drag.length; n++) f.hold(drag.slice(0, n), time) }
  assert.ok(f.next(true) && f.next(true) && !f.next(true), 'two pieces, one of each')
})
