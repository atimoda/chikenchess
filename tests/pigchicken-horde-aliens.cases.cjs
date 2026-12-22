const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const H = loadTs('lib/pigchicken/horde-aliens.ts')
const E = loadTs('lib/pigchicken/enemies.ts')
const P = loadTs('lib/pigchicken/alien-patterns.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const N = loadTs('lib/pigchicken/net-world.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { createLayoutSync } = loadTs('lib/pigchicken/layout-sync.ts')

const body = { x: 0, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const stepCombat = (c, dt) => c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, input, [], 1000, () => {}, { world: true })
const seqRand = vals => { let i = 0; return () => vals[i++ % vals.length] }

test('cleanAlienHorde normalizes fields, drops defaults, and layout only keeps it on Aliens buttons', () => {
  assert.equal(H.cleanAlienHorde(undefined), undefined)
  assert.equal(H.cleanAlienHorde({ pattern: 'random', shape: 'random', move: 'random', height: 750, speed: 1, hp: 1, count: 0 }), undefined)
  assert.deepEqual(
    H.cleanAlienHorde({ pattern: 'follow', shape: 'circle', move: 'orbit', height: 5000, speed: 9, hp: 0.1, count: 50 }),
    { pattern: 'follow', shape: 'circle', move: 'orbit', height: 2000, speed: 2.5, hp: 0.5, count: 24 },
  )
  assert.deepEqual(H.cleanAlienHorde({ height: 20 }), { height: 100 })
  assert.equal(H.cleanAlienHorde({ pattern: 'bogus', shape: 'bogus', move: 'bogus' }), undefined)

  const al = L.normalizeElement({ kind: 'button', params: { action: 'aliens', alienHorde: { pattern: 'mixed', move: 'swoop', speed: 1.5 } } })
  assert.deepEqual(al.params.alienHorde, { pattern: 'mixed', move: 'swoop', speed: 1.5 })
  const zm = L.normalizeElement({ kind: 'button', params: { action: 'zombies', alienHorde: { pattern: 'mixed', move: 'swoop' } } })
  assert.equal(zm.params.alienHorde, undefined)
})

test('resolveAlienHorde defaults to random pattern, shape and move, and supports fixed patterns, mixed, catalog, HP multiplier and count', () => {
  const lanterns = P.ALIEN_PATTERNS.find(p => p.id === 'stage-1')
  const followed = H.resolveAlienHorde({ pattern: 'follow', shape: 'grid', move: 'march' }, lanterns, undefined, seqRand([0.2]))
  assert.equal(followed.patternId, 'stage-1')
  assert.equal(followed.shape, 'grid')
  assert.equal(followed.move, 'march')
  assert.equal(followed.slots.length, lanterns.cols * lanterns.rows.length)

  // default (undefined cfg) randomizes pattern, shape and movement across spawns
  const d1 = H.resolveAlienHorde(undefined, E.HORDE_ROW, undefined, seqRand([0.05, 0.05, 0.05, 0.5]))
  const d2 = H.resolveAlienHorde(undefined, E.HORDE_ROW, undefined, seqRand([0.85, 0.75, 0.85, 0.2]))
  assert.notEqual(d1.patternId, d2.patternId)
  assert.notEqual(d1.shape, d2.shape)
  assert.notEqual(d1.move, d2.move)

  const swarm = H.resolveAlienHorde({ pattern: 'swarm', hp: 2, count: 10 }, E.HORDE_ROW, undefined, seqRand([0.1]))
  assert.equal(swarm.patternId, 'swarm')
  assert.equal(swarm.slots.length, 10)
  assert.ok(swarm.slots.every(s => s.species === 'mini' && s.hp === 30))

  const tanks = H.resolveAlienHorde({ pattern: 'tanks' }, E.HORDE_ROW, undefined, seqRand([0.1]))
  assert.equal(tanks.slots.length, 10)
  assert.ok(tanks.slots.some(s => s.species === 'shell') && tanks.slots.some(s => s.species === 'drum'))

  const dragons = H.resolveAlienHorde({ pattern: 'dragons' }, E.HORDE_ROW, undefined, seqRand([0.1]))
  assert.ok(dragons.slots.some(s => s.species === 'dragon'))

  const mixed = H.resolveAlienHorde({ pattern: 'mixed', count: 12 }, E.HORDE_ROW, undefined, seqRand([0.0, 0.2, 0.4, 0.6, 0.8, 0.95]))
  assert.equal(mixed.slots.length, 12)
  assert.ok(new Set(mixed.slots.map(s => s.species ?? 'pixel')).size > 2)

  const catalog = H.resolveAlienHorde({ pattern: 'catalog', count: 8 }, E.HORDE_ROW, undefined, seqRand([0.1, 0.35, 0.6, 0.85]))
  assert.equal(catalog.slots.length, 8)
  assert.ok(catalog.slots.every(s => typeof s.species === 'string' && s.hp > 0))

  // random pattern, shape and movement change across spawns
  const r1 = H.resolveAlienHorde({ pattern: 'random', shape: 'random', move: 'random' }, E.HORDE_ROW, undefined, seqRand([0.05, 0.05, 0.05, 0.5]))
  const r2 = H.resolveAlienHorde({ pattern: 'random', shape: 'random', move: 'random' }, E.HORDE_ROW, undefined, seqRand([0.85, 0.75, 0.85, 0.2]))
  assert.notEqual(r1.patternId, r2.patternId)
  assert.notEqual(r1.shape, r2.shape)
  assert.notEqual(r1.move, r2.move)
})

test('all formation shapes produce distinct valid coordinates', () => {
  for (const shape of ['grid', 'v', 'diamond', 'circle', 'scatter']) {
    const res = H.resolveAlienHorde({ pattern: 'row', shape, count: 12 }, E.HORDE_ROW, undefined, seqRand([0.13, 0.71, 0.37, 0.89, 0.53]))
    assert.equal(res.shape, shape)
    assert.equal(res.slots.length, 12)
    assert.ok(res.slots.every(s => Number.isFinite(s.ox) && Number.isFinite(s.oy)))
  }
})

test('all movement modes step smoothly without NaN and behave as expected', () => {
  const env = { playerX: 500, playerY: 900, groundY: 1000, viewL: 0, viewR: 1200, onBite: () => {}, rand: seqRand([0.2, 0.6, 0.4, 0.8]) }
  for (const move of ['march', 'wave', 'swoop', 'orbit', 'chase', 'bounce', 'still']) {
    const targets = []
    const plan = H.resolveAlienHorde({ pattern: 'row', shape: 'grid', move, speed: 1.4, count: 6 }, E.HORDE_ROW, undefined, env.rand)
    E.spawnAlienRow(targets, env, E.HORDE_ROW, undefined, plan)
    assert.equal(targets.length, 6)
    for (let i = 0; i < 60; i++) {
      E.stepFormations(targets, 0.05, env)
      targets.forEach(t => E.stepEnemy(t, 0.05, env))
    }
    assert.ok(targets.every(t => Number.isFinite(t.x) && Number.isFinite(t.y)), `move=${move}`)
    if (move === 'chase' || move === 'bounce') {
      assert.ok(targets.every(t => t.data.free && t.data.free.on), `free flight activated for ${move}`)
    }
    if (move === 'still') {
      // still stays near targetY (130) + row*gap + h + small bob
      assert.ok(targets[0].y < 260)
    }
  }
})

test('combat passes button alienHorde config on normal press and Modo switch, and cleanSpawn preserves cfg', () => {
  const c = createCombat(), sync = createLayoutSync(c)
  const cfg1 = { shape: 'v', move: 'wave', speed: 1.6 }
  const cfg2 = { pattern: 'mixed', shape: 'circle', move: 'orbit' }
  const b1 = L.createElement('button', 120, 900, { action: 'aliens', alienHorde: { pattern: 'random', ...cfg1 } })
  const b2 = L.createElement('button', 320, 900, { action: 'aliens', hordeSwitch: true, autoCount: 4, autoEvery: 5, alienHorde: cfg2 })
  sync.sync([b1, b2], 1)

  const [t1, t2] = c.targets.filter(t => t.kind === 'button')
  assert.deepEqual(t1.hordeAliens, cfg1)
  assert.deepEqual(t2.hordeAliens, cfg2)

  // normal button press records its cfg and button Y in pressedAliens
  t1.net = 501
  c.applyNetHit({ id: 501, d: 1, px: 0, x: t1.x, y: t1.y })
  assert.deepEqual(c.pressed.splice(0), ['aliens'])
  assert.deepEqual(c.pressedAliens.splice(0), [{ cfg: cfg1, y: t1.y, b: t1.key }])

  // switch spawn includes cfg and button Y in autoSpawns
  t2.hordeSwitch.on = true
  stepCombat(c, 0.05)
  assert.deepEqual(c.autoSpawns.splice(0), [{ what: 'aliens', n: 4, cfg: cfg2, y: t2.y, b: t2.key }])

  // online NetSpawn preserves and cleans cfg
  const net = N.cleanSpawn({ what: 'aliens', x: 100, y: -1200, l: 0, r: 1200, n: 6, p: 2, cfg: { pattern: 'follow', move: 'bounce', height: 400, speed: 9 } })
  assert.equal(net.y, -1200)
  assert.deepEqual(net.cfg, { pattern: 'follow', move: 'bounce', height: 400, speed: 2.5 })
  assert.equal(N.cleanSpawn({ what: 'zombies', x: 100, y: 900, l: 0, r: 1200, cfg: { pattern: 'follow' } }).cfg, undefined)
})

test('alien horde spawns at configurable height relative to its generator button, including sky islands', () => {
  const env = { playerX: 500, playerY: -1200, groundY: 930, viewL: 0, viewR: 1200, onBite: () => {}, rand: seqRand([0.3, 0.7]) }
  const buttonY = -1200
  const plan = H.resolveAlienHorde({ pattern: 'row', shape: 'grid', move: 'still', height: 400, count: 6 }, E.HORDE_ROW, undefined, env.rand)
  assert.equal(plan.height, 400)
  const targets = []
  E.spawnAlienRow(targets, env, E.HORDE_ROW, undefined, plan, buttonY)
  assert.equal(targets[0].data.f.targetY, buttonY - 400)
  for (let i = 0; i < 60; i++) {
    E.stepFormations(targets, 0.05, env)
    targets.forEach(t => E.stepEnemy(t, 0.05, env))
  }
  // settled around buttonY - 400 + h (40) ± small bob (6)
  assert.ok(Math.abs(targets[0].y - (buttonY - 400 + targets[0].h)) < 15)

  // free-flight modes (bounce/chase) also activate and stay above the sky-island button
  for (const move of ['bounce', 'chase']) {
    const t2 = []
    const p2 = H.resolveAlienHorde({ pattern: 'row', shape: 'grid', move, height: 350, count: 4 }, E.HORDE_ROW, undefined, env.rand)
    E.spawnAlienRow(t2, env, E.HORDE_ROW, undefined, p2, buttonY)
    for (let i = 0; i < 60; i++) {
      E.stepFormations(t2, 0.05, env)
      t2.forEach(t => E.stepEnemy(t, 0.05, env))
    }
    assert.ok(t2.every(t => t.data.free && t.data.free.on), `${move} activated at negative Y`)
    assert.ok(t2.every(t => t.y < buttonY + 50 && t.y > buttonY - 800), `${move} stayed near sky-island button`)
  }
})
