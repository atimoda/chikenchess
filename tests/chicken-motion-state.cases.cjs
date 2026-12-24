const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { MOVING_SPEED, RUN_SPEED_SHARE, runCrouches, motionState } = loadTs('lib/chicken/motion-state.ts')

const still = { run: true, dir: 0, speed: 0, grounded: true, brooding: false, sliding: false }
const base = { grounded: true, air: null, brooding: false, crouchKey: false, sliding: false, crouching: false, run: false, up: false, speed: 0, walkSpeed: 200 }

test('Correr held standing still crouches her', () => {
  assert.equal(runCrouches(still), true)
  // without Correr she just stands
  assert.equal(runCrouches({ ...still, run: false }), false)
  // (what little she drifts standing does not count as moving)
  assert.equal(runCrouches({ ...still, speed: MOVING_SPEED }), true)
  assert.equal(runCrouches({ ...still, speed: -MOVING_SPEED }), true)
})

test('a direction gets her up into the run, whatever her speed still is', () => {
  assert.equal(runCrouches({ ...still, dir: 1 }), false)
  assert.equal(runCrouches({ ...still, dir: -1 }), false)
  // the first frame of the run, before she has moved at all
  assert.equal(runCrouches({ ...still, dir: 1, speed: 0 }), false)
})

test('still moving (braking from a run, pushed) she does not crouch yet', () => {
  assert.equal(runCrouches({ ...still, speed: MOVING_SPEED + 1 }), false)
  assert.equal(runCrouches({ ...still, speed: -300 }), false)
})

test('in the air, brooding and sliding keep their own pose', () => {
  assert.equal(runCrouches({ ...still, grounded: false }), false)
  assert.equal(runCrouches({ ...still, brooding: true }), false)
  assert.equal(runCrouches({ ...still, sliding: true }), false)
})

test('her state: Correr standing still is crouched, moving it is running', () => {
  const crouching = runCrouches(still)
  assert.equal(motionState({ ...base, run: true, crouching }), 'crouch')
  // she got going: over the run's share of the walk she is running, under it still walking
  const fast = base.walkSpeed * RUN_SPEED_SHARE + 1
  assert.equal(motionState({ ...base, run: true, crouching: runCrouches({ ...still, dir: 1, speed: fast }), speed: fast }), 'run')
  assert.equal(motionState({ ...base, run: true, speed: 60 }), 'walk')
  // Agachar held with Correr and a direction: crouched all the way (the crouched run)
  assert.equal(motionState({ ...base, run: true, crouchKey: true, crouching: true, speed: fast }), 'crouch')
})

test('her state keeps the order it always had', () => {
  assert.equal(motionState(base), 'idle')
  assert.equal(motionState({ ...base, up: true }), 'lookUp')
  assert.equal(motionState({ ...base, speed: 100 }), 'walk')
  // fast without Correr (a boost, a push) is still a walk
  assert.equal(motionState({ ...base, speed: 900 }), 'walk')
  assert.equal(motionState({ ...base, crouching: true, crouchKey: true }), 'crouch')
  assert.equal(motionState({ ...base, sliding: true, crouchKey: true, speed: 500 }), 'slide')
  assert.equal(motionState({ ...base, brooding: true }), 'brood')
  // Agachar over the brood shows the crouch
  assert.equal(motionState({ ...base, brooding: true, crouchKey: true, crouching: true }), 'crouch')
  // Correr standing still does not get her out of a brood
  assert.equal(motionState({ ...base, brooding: true, run: true, crouching: runCrouches({ ...still, brooding: true }) }), 'brood')
  // in the air nothing of the ground counts
  assert.equal(motionState({ ...base, grounded: false, crouching: true, brooding: true }), 'jump')
  assert.equal(motionState({ ...base, grounded: false, air: 'fly' }), 'fly')
  assert.equal(motionState({ ...base, grounded: false, air: 'fastFall' }), 'fastFall')
})

// Run the real input, physics and pose loop on a flat floor with a manual frame clock.
function jumpEngine(t, options = {}) {
  const { createChickenEngine } = loadTs('lib/chicken/engine.ts')
  const frames = loadTs('lib/game-frame.ts')
  let frame
  t.mock.method(frames, 'requestGameFrame', cb => { frame = cb; return 1 })
  t.mock.method(frames, 'cancelGameFrame', () => {})
  const transforms = {}
  const node = { style: {}, getCTM: () => null, transform: { baseVal: { consolidate: () => null } }, querySelector(s) {
    const part = s.match(/^\[data-part="(.*)"\]$/)?.[1]
    if (!part) return null
    return { ...node, setAttribute(k, v) { if (k === 'transform') transforms[part] = v },
      removeAttribute(k) { if (k === 'transform') delete transforms[part] } }
  }, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {}, insertAdjacentHTML() {}, setAttribute() {}, removeAttribute() {}, prepend() {}, remove() {} }
  globalThis.window = Object.assign(new EventTarget(), { innerWidth: 1800, innerHeight: 1000 })
  globalThis.document = { createElementNS: () => node, querySelectorAll: () => [] }
  const engine = createChickenEngine({ appendChild() {} }, { groundHeight: 30, fixedScale: true, ...options })
  t.after(() => { engine.destroy(); delete globalThis.document; delete globalThis.window })
  let now = performance.now() // start after the engine has recorded its own initial timestamp
  function tick(count = 1) {
    for (let i = 0; i < count; i++) frame(now += 1000 / 60)
    return engine.getMotionState()
  }
  tick()
  return { engine, tick, key: engine.setVirtual, transforms }
}

function grabJumpWall(t, side, floating) {
  const { engine, tick, key } = jumpEngine(t)
  const { groundY } = engine.getMotionState()
  const left = 600, right = 1000
  if (floating) {
    const el = { dataset: { chickenId: 'test-wall', chickenNearby: '' } }
    const rect = { left, right, top: groundY - 420, bottom: groundY, width: right - left, height: 420 }
    t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => [{ el, rect }])
  } else engine.setBounds({ lo: left, hi: right })
  const wallX = side === 'left' ? left : right
  const sideOfWall = side === 'left' ? -1 : 1
  const reset = () => {
    for (const action of ['left', 'right', 'down', 'crouch', 'up', 'jump']) key(action, false)
    engine.placeAt(wallX + sideOfWall * (floating ? 18 : -21), groundY - 150, 1)
    key('up', true)
    assert.equal(tick().state, 'cling')
    key('up', false)
    key('down', true)
    assert.equal(tick().state, 'cling')
  }
  reset()
  return { tick, key, reset }
}

for (const floating of [false, true]) test('a ' + (floating ? 'floating' : 'hard') + ' wall holds both vertical Brood jumps until Jump is released', t => {
  const { tick, key, reset } = grabJumpWall(t, 'left', floating)
  const launch = direction => {
    key(direction, true)
    key('jump', true)
    const held = tick(6)
    assert.equal(held.state, 'cling')
    assert.equal(held.networkAnimation, 'shockingPrepare')
    assert.equal(held.vx, 0)
    key('jump', false)
    const released = tick()
    assert.notEqual(released.state, 'cling')
    assert.equal(released.vx, 0)
    assert.equal(tick(4).networkAnimation, 'shockingSpread')
    return released.vy
  }
  const up = launch('up')
  reset()
  assert.ok(up < launch('crouch'), 'the selected vertical impulse is decided on release')
  reset()
  key('up', true); key('jump', true)
  assert.equal(tick().networkAnimation, 'shockingPrepare')
  key('down', false)
  assert.equal(tick().state, 'cling')
  key('jump', false)
  assert.equal(tick().state, 'cling', 'letting go of Brood cancels the launch')
  reset()
  key('crouch', true); key('jump', true)
  assert.equal(tick().networkAnimation, 'shockingPrepare')
  key('crouch', false); key('up', true); key('jump', false)
  assert.notEqual(tick().state, 'cling', 'pressing Up on the release aims the jump instead of grabbing the same wall')
})

for (const side of ['left', 'right']) test('horizontal boost is added only outward from the ' + side + ' wall on release', t => {
  const { defaultChickenConfig, normalizeChickenConfig, setChickenConfigPreview } = loadTs('lib/chicken/config.ts')
  const c = defaultChickenConfig()
  assert.equal(normalizeChickenConfig({ params: {} }).params.wallBroodJumpBoost, 300)
  const { tick, key, reset } = grabJumpWall(t, side, false)
  t.after(() => setChickenConfigPreview(null))
  const outward = side === 'left' ? 'right' : 'left'
  const inward = side === 'left' ? 'left' : 'right'
  const launch = direction => {
    key('up', true); key('jump', true)
    assert.equal(tick().networkAnimation, 'shockingPrepare')
    key('up', false); key(direction, true)
    assert.equal(tick().vx, 0)
    key('jump', false)
    return tick()
  }
  const boosted = launch(outward)
  c.params.wallBroodJumpBoost = 0
  setChickenConfigPreview(c)
  reset()
  const base = launch(outward)
  assert.ok(Math.abs(Math.abs(boosted.vx) - Math.abs(base.vx) - 300) < .01)
  assert.ok(Math.abs(boosted.vy - base.vy) < .01)
  reset()
  assert.equal(launch(inward).vx, 0)
})

test('a camera rebase moves the drawn rig immediately without accumulating across renders', t => {
  const { engine, tick, transforms } = jumpEngine(t)
  const initial = engine.getMotionState()
  engine.shift(-8, 6)
  assert.equal(transforms.drawing, 'translate(-8 6)')
  assert.equal(engine.getMotionState().x, initial.x - 8)
  engine.shift(-5, -3)
  assert.equal(transforms.drawing, 'translate(-13 3)')
  tick()
  assert.equal(transforms.drawing, undefined)
  engine.shift(4, 2)
  assert.equal(transforms.drawing, 'translate(4 2)')
})

test('resizing the Pátio viewport keeps a player outside the crop in the same place', t => {
  const { engine, tick } = jumpEngine(t)
  engine.setBounds({ lo: -950, hi: 4200 })
  engine.placeAt(1400, engine.getMotionState().groundY, 1)
  window.innerWidth = 490
  window.dispatchEvent(new Event('resize'))
  assert.equal(tick().x, 1400)
})

test('super jump walks while held, launches once on release with fixed force and jumps immediately in mid-air', t => {
  const { tick, key } = jumpEngine(t)
  key('crouch', true); key('right', true)
  const walk = tick(20)
  key('jump', true)
  const prep = tick(60)
  assert.equal(prep.grounded, true)
  assert.equal(prep.networkAnimation, 'superPrepare')
  assert.ok(prep.x > walk.x && walk.vx > 0)
  assert.equal(prep.vx, walk.vx)
  key('jump', false)
  const launch = tick()
  assert.ok(!launch.grounded && launch.vy < 0)
  assert.equal(launch.networkAnimation, 'shockingAirRelease')
  key('right', false)
  assert.equal(tick(20).networkAnimation, undefined)
  assert.ok(tick(60).grounded)
  key('jump', true); tick()
  key('jump', false)
  const tap = tick()
  assert.ok(Math.abs(tap.vy - launch.vy) < .01)
  const air = tick(23)
  key('jump', true)
  const next = tick()
  assert.ok(next.vy < air.vy && next.vy < 0)
  assert.equal(next.networkAnimation, 'jumpFold')
  key('jump', false)
  assert.ok(tick().vy > next.vy)
  assert.equal(tick(4).networkAnimation, 'shockingAirRelease')
})

test('brood stops on the ground, cancels on early release and still charges in the air', t => {
  const { tick, key } = jumpEngine(t)
  key('right', true)
  const walk = tick(15)
  key('down', true); key('jump', true)
  const prep = tick(30)
  assert.equal(prep.state, 'shockingPrepare')
  assert.equal(prep.x, walk.x)
  assert.equal(prep.vx, 0)
  key('down', false); tick()
  key('jump', false); key('right', false)
  assert.ok(tick().grounded)
  key('down', true); key('jump', true); tick(12)
  key('jump', false)
  const ground = tick()
  assert.ok(ground.vy < 0)
  assert.equal(ground.networkAnimation, 'shockingSpread')
  key('jump', true)
  assert.equal(tick(15).networkAnimation, 'shockingAirPrepare')
  key('jump', false)
  assert.ok(tick().vy < ground.vy)
})

test('a short shocking jump folds first, holds the open, straight legs, then returns to the air pose', t => {
  const { engine, tick, key, transforms } = jumpEngine(t)
  const angle = part => Number(transforms[part].match(/^rotate\((\S+)/)[1])
  const isSpread = () => angle('legFront') < -72 && angle('legBack') > 72 &&
    ['tibFront', 'tibBack', 'shinFront', 'shinBack'].every(part => Math.abs(angle(part)) < 8)
  engine.placeAt(900, 400, 1)
  tick()
  key('down', true); key('jump', true); tick()
  key('jump', false)
  assert.equal(tick().networkAnimation, 'jumpFold')
  assert.ok(angle('tibFront') > 35)
  assert.equal(tick(9).networkAnimation, 'shockingSpread')
  assert.ok(isSpread())
  assert.equal(tick(6).networkAnimation, 'shockingSpread')
  assert.ok(isSpread())
  const after = tick(10)
  assert.ok(!after.grounded)
  assert.equal(after.networkAnimation, undefined)
  assert.ok(!isSpread())
})

test('remote shocking release opens the legs and gives way to the next animation state', t => {
  const { engine, tick, transforms } = jumpEngine(t)
  const { stateByte, stateName } = loadTs('lib/chicken/net-protocol.ts')
  let state = stateByte('shockingSpread')
  engine.setRemote(() => ({ x: 900, y: 400, vx: 0, vy: -300, face: 1, state: stateName(state) }))
  assert.equal(tick(10).grounded, false)
  const angle = part => Number(transforms[part].match(/^rotate\((\S+)/)[1])
  assert.ok(angle('legFront') < -72 && angle('legBack') > 72)
  state = stateByte('jump')
  tick(10)
  assert.ok(angle('legFront') > -72 && angle('legBack') < 72)
})

test('the super jump can be cancelled and a tap entirely between frames still launches', t => {
  const { tick, key, engine } = jumpEngine(t)
  key('crouch', true); key('jump', true); tick()
  key('crouch', false); tick()
  key('jump', false)
  assert.ok(tick().grounded)
  key('crouch', true); key('jump', true); tick()
  window.dispatchEvent(new Event('blur'))
  assert.ok(tick().grounded)
  key('crouch', true); engine.tapAction('jump')
  assert.ok(tick().vy < 0)
})

test('floating floor: drop on press, keep a directed super jump on release, cancel if the floor disappears', t => {
  const { engine, tick, key } = jumpEngine(t)
  const platform = { el: { dataset: { chickenId: 'test' } }, rect: { left: 500, right: 1300, top: 700, bottom: 730, width: 800, height: 30 } }
  let floors = [platform]
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => floors)
  function land() {
    key('jump', false); key('crouch', false); key('right', false)
    engine.placeAt(900, 690)
    assert.equal(tick(12).y, 700)
    key('crouch', true)
  }
  land()
  key('jump', true)
  assert.ok(tick().vy > 0)
  tick(20) // the floor becomes solid to her again after the 0.3 s drop-through window
  land()
  key('right', true); key('jump', true)
  assert.equal(tick(10).networkAnimation, 'superPrepare')
  key('right', false); key('jump', false)
  assert.ok(tick().vy < 0)
  land()
  key('right', true); key('jump', true)
  assert.equal(tick(10).networkAnimation, 'superPrepare')
  floors = []
  key('jump', false)
  assert.ok(tick().vy > 0)
})

test('ordinary jump stays on press and a grounded super jump can switch to Brood', t => {
  const { key, tick } = jumpEngine(t)
  key('jump', true)
  assert.ok(tick().vy < 0)
  key('jump', false)
  assert.ok(tick(60).grounded)
  key('crouch', true); key('jump', true)
  assert.equal(tick(5).networkAnimation, 'superPrepare')
  key('down', true)
  assert.equal(tick().state, 'shockingPrepare')
  key('down', false); tick()
  key('jump', false)
  assert.ok(tick().grounded)
})

test('looking up uses each class pivot, follows the draft and releases without changing locomotion', t => {
  const { engine, key, tick, transforms } = jumpEngine(t)
  const { defaultChickenConfig, setChickenConfigPreview } = loadTs('lib/chicken/config.ts')
  const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
  const { stateByte, stateName } = loadTs('lib/chicken/net-protocol.ts')
  const config = defaultChickenConfig()
  t.after(() => setChickenConfigPreview(null))
  config.lookUp.pig = { angle: 45, x: 8, y: 7 }
  setChickenConfigPreview(config)
  engine.setLook(LOOK_ART.breedLook('porco-rosa'))
  key('up', true)
  assert.equal(tick(90).state, 'lookUp')
  const angle = () => -Number(transforms.head.match(/^rotate\(([^ ]+)/)[1])
  assert.ok(Math.abs(angle() - 45) < .01)
  assert.match(transforms.head, / -12 -156\)/)
  engine.setLook(LOOK_ART.breedLook('raposa-vermelha'))
  tick(90)
  assert.ok(Math.abs(angle() - config.lookUp.ken.angle) < .01)
  assert.match(transforms.head, / -3 -151\)/)
  key('right', true)
  const walking = tick(15)
  assert.equal(walking.state, 'walk')
  assert.equal(stateName(stateByte(walking.networkAnimation)), 'walkUp')
  key('up', false)
  assert.equal(tick(45).networkAnimation, undefined)
  assert.equal(transforms.artNeck, undefined)
  let state = 'walkUp'
  engine.setRemote(() => ({ x: 100, y: 300, vx: 80, vy: 0, face: 1, state }))
  assert.equal(tick(60).state, 'walk')
  assert.ok(Math.abs(angle() - config.lookUp.ken.angle * 40 / 52) < .01)
  state = 'jumpUp'
  assert.equal(tick().grounded, false)
  config.lookUp.ken.angle = 0
  setChickenConfigPreview(config)
  tick(60)
  assert.equal(transforms.artNeck, undefined)
})

test('Boneco exposes every movement setting through the existing class tuning and shared settings', () => {
  const { defaultChickenConfig, normalizeChickenConfig, sameChickenConfig } = loadTs('lib/chicken/config.ts')
  const { CHICKEN_PARAM_META } = loadTs('lib/chicken/param-meta.ts')
  const { MOVE_IDS, movementFields, movementValue, setMovementValue, MOVEMENT_SPECIES } = loadTs('lib/chicken/movement-editor.ts')
  const { speciesParams } = loadTs('lib/chicken/species.ts')
  const fields = MOVE_IDS.flatMap(movementFields)
  const groups = ['Movimento', 'Agarrar', 'Arremesso', 'Corrida', 'Andar (rig das pernas)', 'Andar (corpo e cabeça)', 'Agachar e slide', 'Chocar', 'Pulo e queda', 'Combinações', 'Voo', 'Idle']
  assert.deepEqual(new Set(fields.map(f => f.key)), new Set(CHICKEN_PARAM_META.filter(f => groups.includes(f.group)).map(f => f.key)))
  for (const id of MOVE_IDS) assert.equal(new Set(movementFields(id)).size, movementFields(id).length)
  const saved = defaultChickenConfig(), c = structuredClone(saved)
  for (const cls of ['chi', 'pig', 'ken', 'baby']) {
    const effective = () => speciesParams(MOVEMENT_SPECIES[cls], c.params, c.classes)
    setMovementValue(c, cls, 'walkSpeed', cls === 'chi' ? 200 : 1.25)
    assert.equal(effective().walkSpeed, cls === 'chi' ? 200 : 255 * 1.25)
    setMovementValue(c, cls, 'airJumps', 7)
    assert.equal(effective().airJumps, 7)
    setMovementValue(c, cls, 'broodStandOnMove', true)
    assert.equal(c.params.broodStandOnMove, true)
    assert.ok(sameChickenConfig(normalizeChickenConfig(c), c))
    for (const k of ['walkSpeed', 'airJumps', 'broodStandOnMove']) setMovementValue(c, cls, k, movementValue(saved, cls, k))
    assert.deepEqual(c, saved)
  }
})

test('Boneco demos drive the real movement states and never send the rig outside its preview', async t => {
  const { playMovement } = loadTs('lib/chicken/movement-preview.ts')
  const { MOVE_IDS } = loadTs('lib/chicken/movement-editor.ts')
  const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
  const expected = {
    walk: ['walk'], run: ['run'], idle: ['idle'], lookUp: ['lookUp'], crouch: ['crouch'], crouchWalk: ['crouch'],
    slide: ['slide'], brood: ['brood'], broodWalk: ['brood'], jump: ['jump'], airJump: ['jump'],
    superJump: ['superPrepare', 'shockingAirRelease'], broodJump: ['shockingPrepare', 'shockingSpread'],
    airBroodJump: ['shockingAirPrepare', 'shockingSpread'], fly: ['fly'], fastFall: ['fastFall'],
    cling: ['cling', 'jump'], seat: ['seat'], held: ['held'], throw: ['walk', 'jump'], push: ['jump'],
  }
  for (const id of MOVE_IDS) await t.test(id, t => {
    const { engine, tick, transforms } = jumpEngine(t, { rigPreview: 'motion', ghost: true })
    playMovement(engine, id, () => CHICKEN_PARAMS)
    const seen = new Set()
    for (let i = 0; i < 220; i++) {
      const s = tick()
      seen.add(s.state)
      if (s.networkAnimation) seen.add(s.networkAnimation)
      assert.match(transforms.root, /^translate\(0\.0 /)
      assert.ok(!transforms.root.includes('NaN'))
    }
    for (const name of expected[id]) assert.ok(seen.has(name), id + ' missing ' + name + ' in ' + [...seen])
  })
})

test('training ghost superJump demo prepares with crouch+jump and launches a real super jump on jump release', t => {
  const { createGhostPlayback, resolveGhost } = loadTs('lib/pigchicken/ghosts.ts')
  const playback = createGhostPlayback(resolveGhost(undefined, 'superJump'))
  const { engine, tick } = jumpEngine(t, { ghost: true })
  engine.setBot(dt => playback.advance(dt, true))
  const startY = engine.getMotionState().y, startX = engine.getMotionState().x
  const seen = new Set()
  let minY = startY, maxX = startX
  const dt = 1 / 60
  for (let i = 0; i < Math.ceil(playback.total / dt); i++) {
    const s = tick()
    seen.add(s.state)
    if (s.networkAnimation) seen.add(s.networkAnimation)
    if (s.y < minY) minY = s.y
    if (s.x > maxX) maxX = s.x
  }
  assert.ok(seen.has('superPrepare'), 'must enter superPrepare while holding crouch+jump; got ' + [...seen])
  assert.ok(seen.has('shockingAirRelease'), 'must launch super jump when releasing jump; got ' + [...seen])
  assert.ok(startY - minY > 220, `super jump height must clear the 220px training box, got ${startY - minY}`)
  assert.ok(maxX - startX > 100, `must steer right in the air onto the training box, got dx=${maxX - startX}`)
})

function domeEngine(t, inside) {
  const rig = jumpEngine(t)
  const { defaultDome, domeWorldOutline } = loadTs('lib/pigchicken/dome.ts')
  const { groundY } = rig.engine.getMotionState()
  const rect = { left: 400, right: 1400, top: groundY - 500, bottom: groundY, width: 1000, height: 500 }
  const outline = domeWorldOutline(defaultDome(), { x: 0, y: 0, w: rect.width, h: rect.height })
  const el = { dataset: { chickenId: 'shell', chickenNearby: '', chickenShape: outline.map(p => p.join(',')).join(' '),
    ...(inside && { chickenRoom: 'dome', chickenHard: '', chickenHollow: '' }) } }
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => [{ el, rect }])
  rig.engine.setRoom(inside ? 'dome' : null)
  return { ...rig, groundY }
}

for (const dir of ['left', 'right']) test('inside the dome, running and jumping against the ' + dir + ' edge never turns or releases the player', t => {
  const { engine, tick, key, groundY } = domeEngine(t, true)
  engine.placeAt(900, groundY, 1)
  key(dir, true); key('run', true); key('up', true)
  for (let i = 0; i < 180; i++) {
    if (i === 120) key('jump', true)
    const st = tick()
    assert.equal(st.angle, 0)
    assert.ok(st.x > 400 && st.x < 1400 && st.y > groundY - 480)
    if (i === 119) assert.ok(Math.abs(st.x - 900) > 350)
  }
})

test('outside the dome Up still grabs the side', t => {
  const { engine, tick, key, groundY } = domeEngine(t, false)
  engine.placeAt(400, groundY, 1)
  key('up', true)
  assert.notEqual(tick(3).angle, 0)
})

test('the dome crown stops a rising player even with Up held', t => {
  const { engine, tick, key, groundY } = domeEngine(t, true)
  engine.placeAt(900, groundY, 1)
  key('up', true)
  engine.launch(0, -5000)
  let highest = groundY
  for (let i = 0; i < 30; i++) {
    const st = tick()
    assert.equal(st.angle, 0)
    highest = Math.min(highest, st.y)
  }
  assert.ok(highest > groundY - 480 && highest < groundY - 200)
})

test('a sideways impulse in midair cannot skip over the sloping dome faces', t => {
  const { engine, tick, groundY } = domeEngine(t, true)
  engine.placeAt(900, groundY - 300, 1)
  engine.launch(40000, 0)
  const st = tick()
  assert.ok(st.x > 900 && st.x < 1290, 'stopped inside the sloping roof')
  assert.equal(st.vx, 0)
  assert.equal(st.angle, 0)
})

test('seated camera groundHeight shifts do not snap to ground, and launch from seat preserves airborne projection even with Jump held', t => {
  const { engine, tick, key, groundY } = domeEngine(t, false)
  const highY = groundY - 420
  engine.setGame({ seat: { x: 450, y: highY, face: 1, keepJump: true } })
  const seated = tick(2)
  assert.equal(seated.y, highY)

  // Moving camera updates groundHeight each frame while seated — must never snap feet back down to groundY
  engine.setGroundHeight(10)
  const stillHigh = engine.getMotionState()
  assert.equal(stillHigh.y, highY, 'setGroundHeight while seated must not teleport feet to groundY')

  // Pressing Jump to eject from an elevated seat must launch in an arc from seat position, not snap to ground or trigger an extra air-jump
  key('jump', true)
  engine.launch(620, -340, { x: 450, y: highY })
  const air1 = tick(1)
  assert.equal(air1.grounded, false)
  assert.ok(air1.y < highY, `should rise from seat height (${air1.y} vs ${highY})`)
  assert.ok(air1.vx > 500, `should preserve horizontal launch momentum (${air1.vx})`)
  const air6 = tick(5)
  assert.equal(air6.grounded, false)
  assert.ok(air6.x > 450 + 35, `should travel horizontally through the air (${air6.x})`)
  assert.ok(air6.y < groundY - 250, `should stay airborne high above ground (${air6.y} vs ${groundY})`)
})

test('slide chute: holding Up climbs uphill against opposing resistance, while pushing uphill without Up still slides downhill', t => {
  const { engine, tick, key, groundY } = domeEngine(t, false)
  // Measure flat walk speed left
  engine.placeAt(600, groundY, -1)
  key('left', true)
  const flat = tick(25)
  const flatSpeed = Math.abs(flat.vx)
  assert.ok(flatSpeed > 150, `baseline flat walk speed should be substantial (${flatSpeed})`)

  // On a slide sloping down to the right (dir = +1): holding Left + Up climbs left, slowed by opposing slope resistance
  engine.placeAt(600, groundY, -1)
  engine.setGame({ slideSlope: { dir: 1, accel: 900, maxSpeed: 760, slope: 0.9 } })
  key('up', true)
  const climb = tick(25)
  assert.ok(climb.vx < -40, `holding Up + Left should climb uphill (${climb.vx})`)
  assert.ok(Math.abs(climb.vx) < flatSpeed * 0.72, `opposing slope force should noticeably slow uphill climb (${Math.abs(climb.vx)} vs ${flatSpeed})`)

  // Releasing Up while still holding Left lets the slippery chute pull back downhill (+X)
  key('up', false)
  const slip = tick(35)
  assert.ok(slip.vx > 20, `without Up, chute gravity should pull back downhill (${slip.vx})`)
})

test('inverted crouch: hanging upside down under the ceiling, Up crouches both still and while walking at crouch speed', t => {
  const { engine, tick, key, groundY } = domeEngine(t, false)
  engine.placeAt(500, groundY, 1)
  // Launch upward holding Up to grab the top ceiling upside-down
  key('up', true)
  engine.launch(0, -2400)
  let st = tick(1)
  for (let i = 0; i < 60 && Math.abs(st.angle) < 2.5; i++) st = tick(1)
  st = tick(2)
  assert.ok(Math.abs(st.angle) > 2.5, `should be hanging upside-down on ceiling (angle=${st.angle})`)
  assert.equal(st.networkAnimation, 'crouch', 'holding Up while hanging still should enter inverted crouch')

  // Walk right while still holding Up: stays crouched and moves slower than normal ceiling walk
  key('right', true)
  const crouchWalk = tick(20)
  assert.equal(crouchWalk.networkAnimation, 'crouch', 'walking upside-down with Up held must stay in crouch pose')
  const crouchSpeed = Math.abs(crouchWalk.vx)
  assert.ok(crouchSpeed > 30, `inverted crouch walk should still move (${crouchSpeed})`)

  // Release Up while walking right: switches to walk and speeds up
  key('up', false)
  const normalWalk = tick(20)
  assert.equal(normalWalk.networkAnimation, 'walk')
  assert.ok(Math.abs(normalWalk.vx) > crouchSpeed * 1.6, `normal ceiling walk (${Math.abs(normalWalk.vx)}) should be faster than inverted crouch (${crouchSpeed})`)

  // Run upside-down on the ceiling, then press Up to invoke inverted slide
  key('run', true)
  const running = tick(20)
  assert.equal(running.networkAnimation, 'run')
  key('up', true)
  const sliding = tick(2)
  assert.equal(sliding.networkAnimation, 'slide', 'pressing Up while running upside-down must trigger inverted slide')
  assert.ok(Math.abs(sliding.vx) > crouchSpeed * 1.5, 'inverted slide preserves run momentum while gliding')

  // Turning back mid-inverted-slide kicks off in the opposite direction and exits slide
  key('right', false); key('left', true)
  const turned = tick(2)
  assert.notEqual(turned.networkAnimation, 'slide', 'reversing direction exits inverted slide')
  assert.ok(turned.vx * sliding.vx < 0, 'slide turn kicks off in the opposite direction along the ceiling')
})

for (const model of ['trelica', 'gato', 'alta']) test('Torre como plataforma (' + model + '): Up climbs a leg to the top bar, and the bars hold her', t => {
  const { engine, tick, key } = jumpEngine(t)
  const { groundY } = engine.getMotionState()
  const { towerColliders } = loadTs('lib/pigchicken/power-towers.ts'), { POWER_MODELS } = loadTs('lib/pigchicken/power-lines.ts')
  const { formatColliderLines } = loadTs('lib/pigchicken/playground.ts')
  const m = POWER_MODELS[model], w = m.w, h = 800, left = 700, top = groundY - h
  const c = towerColliders(model, w, h)
  const el = { dataset: { chickenId: 'tower', chickenNearby: '', chickenWire: '', chickenLine: formatColliderLines(c.rungs), chickenWalls: formatColliderLines(c.legs) } }
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => [{ el, rect: { left, top, right: left + w, bottom: groundY, width: w, height: h } }])
  // from the ground, outside the left leg
  engine.placeAt(left + c.legs[0][0][0] - 5, groundY, 1)
  tick(2)
  key('up', true)
  let state = tick(2)
  assert.equal(state.state, 'cling')
  let ticks = 0
  while (state.state === 'cling' && ticks++ < 3000) state = tick()
  key('up', false)
  state = tick(30)
  // standing on the top bar (or the low peak over it)
  const topBar = groundY - h + c.legs[0].at(-1)[1]
  assert.equal(state.grounded, true)
  assert.ok(Math.abs(state.y - topBar) < 25, `${state.y} ${topBar}`)
  // dropped onto the middle of the tower she lands on a bar, and walks along it
  engine.placeAt(left + w / 2 - 10, groundY - h * 0.3, 1)
  state = tick(60)
  assert.equal(state.grounded, true)
  assert.ok(state.y < groundY - 50)
  const y = state.y, x = state.x
  key('right', true); state = tick(8); key('right', false)
  assert.ok(state.x > x)
  assert.ok(Math.abs(state.y - y) < 1)
})
