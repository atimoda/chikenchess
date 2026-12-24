// Parquinho toys (lib/pigchicken/playground.ts, playground-store.ts) and character body weight
// (lib/chicken/params.ts, species.ts): layout defaults/clamping, swing standing push + seated
// inertia pumping + 360° loops + jump launch, seesaw weight torque + resting tilt + catapult,
// slide chute slope, monkeybars geometry and online sync.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const Pg = loadTs('lib/pigchicken/playground.ts')
const Sf = loadTs('lib/pigchicken/starflyer.ts')
const Fw = loadTs('lib/pigchicken/ferriswheel.ts')
const Rc = loadTs('lib/pigchicken/rollercoaster.ts')
const St = loadTs('lib/pigchicken/playground-store.ts')
const Lay = loadTs('lib/pigchicken/layout.ts')
const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
const { speciesParams, defaultClasses, CLASS_FACTOR_KEYS } = loadTs('lib/chicken/species.ts')

const fresh = () => { St.resetPlayground(); St.setPlaygroundRole('local', -1) }

test('weight parameter scales cleanly across all character classes', () => {
  assert.ok(CLASS_FACTOR_KEYS.includes('weight'))
  const classes = defaultClasses()
  const wChick = speciesParams('chick', CHICKEN_PARAMS, classes).weight
  const wChi = speciesParams('chicken', CHICKEN_PARAMS, classes).weight
  const wFox = speciesParams('fox', CHICKEN_PARAMS, classes).weight
  const wHuman = speciesParams('human', CHICKEN_PARAMS, classes).weight
  const wPig = speciesParams('pig', CHICKEN_PARAMS, classes).weight

  assert.equal(wChi, 20)
  assert.ok(wChick < wChi && wChi < wFox && wFox < wHuman && wHuman < wPig,
    `expected strict weight ordering: ${wChick} < ${wChi} < ${wFox} < ${wHuman} < ${wPig}`)
  assert.equal(wChick, 5)
  assert.equal(wPig, 80)
})

test('playground elements normalize, clamp swing count (1..4, default 2) and create cleanly in layout', () => {
  const swDef = Pg.defaultSwing()
  assert.equal(swDef.count, 2)
  assert.equal(swDef.color, 'classic')
  assert.equal(swDef.stiffness, 50)
  assert.equal(Pg.normalizeSwing({ count: 0, stiffness: -10 }).count, 1)
  assert.equal(Pg.normalizeSwing({ count: 0, stiffness: -10 }).stiffness, 0)
  assert.equal(Pg.normalizeSwing({ count: 9, stiffness: 140 }).count, 4)
  assert.equal(Pg.normalizeSwing({ count: 9, stiffness: 140 }).stiffness, 100)
  assert.equal(Pg.normalizeSwing({ count: 3, color: 'ocean', stiffness: 73 }).stiffness, 75)
  assert.equal(Pg.normalizeSwing({ count: 3, color: 'ocean' }).count, 3)
  assert.equal(Pg.normalizeSwing({ count: 3, color: 'invalid' }).color, 'classic')
  assert.equal(Pg.defaultSeesaw().stiffness, 50)
  assert.equal(Pg.normalizeSeesaw({ stiffness: 82 }).stiffness, 80)

  for (const kind of ['swing', 'seesaw', 'slide', 'monkeybars']) {
    const el = Lay.createElement(kind, 500, 500)
    assert.equal(el.kind, kind)
    assert.equal(Lay.ELEMENT_DEFS[kind].group, 'Parquinho')
    assert.equal(Lay.ELEMENT_DEFS[kind].entity, true)
    assert.equal(Lay.ELEMENT_DEFS[kind].resizable, true)
    const back = Lay.normalizeElement(el)
    assert.ok(back && back.kind === kind)
  }

  const swEl = Lay.normalizeElement({ ...Lay.createElement('swing', 500, 500), params: { swing: { count: 4, color: 'meadow' } } })
  assert.equal(swEl.params.swing.count, 4)
  assert.equal(swEl.params.swing.color, 'meadow')
})

test('swing: standing push moves in walk direction; seated pumping builds gradually to 360° loops while holding one key never loops', () => {
  const rope = 188

  // 1. Standing push (not seated): walking right swings right; walking left swings left
  const sWalk = Pg.newSwingSeatRun()
  assert.equal(sWalk.angle, 0)
  for (let i = 0; i < 20; i++) Pg.swingSeatStep(sWalk, rope, 1 / 60, { walkers: [{ vx: 260, weight: 20 }] })
  assert.ok(sWalk.angle > 0.08, 'walking right should push swing to the right')
  const sWalkLeft = Pg.newSwingSeatRun()
  for (let i = 0; i < 20; i++) Pg.swingSeatStep(sWalkLeft, rope, 1 / 60, { walkers: [{ vx: -260, weight: 20 }] })
  assert.ok(sWalkLeft.angle < -0.08, 'walking left should push swing to the left')

  // 2. Seated: holding only Right continuously should NEVER complete a 360° loop
  const sHold = Pg.newSwingSeatRun()
  sHold.rider = '0:p1'
  let maxHold = 0
  for (let i = 0; i < 60 * 10; i++) {
    Pg.swingSeatStep(sHold, rope, 1 / 60, { pump: 1, riderWeight: 20 })
    maxHold = Math.max(maxHold, Math.abs(sHold.angle))
  }
  assert.ok(maxHold < Math.PI, `holding one direction should not cross 180°, got ${maxHold}`)

  // 3. Seated: alternating left/right in rhythm builds gradually with inertia and completes 360° loops
  const sPump = Pg.newSwingSeatRun()
  sPump.rider = '0:p1'
  let maxAfter1s = 0
  let loopedAt = -1
  for (let i = 0; i < 60 * 12; i++) {
    // Push in the direction of horizontal motion (cos(angle) * omega)
    const dir = Math.abs(sPump.omega) < 0.05 ? 1 : (sPump.omega * Math.cos(sPump.angle) >= 0 ? 1 : -1)
    Pg.swingSeatStep(sPump, rope, 1 / 60, { pump: dir, riderWeight: 20 })
    if (i < 60) maxAfter1s = Math.max(maxAfter1s, Math.abs(sPump.angle))
    if (loopedAt < 0 && Math.abs(sPump.angle) >= Math.PI * 2) loopedAt = i / 60
  }
  assert.ok(maxAfter1s < Math.PI, 'swing should build up gradually, not loop in the first second')
  assert.ok(loopedAt > 1.5 && loopedAt < 10, `pumping in rhythm should achieve a full 360° loop, loopedAt=${loopedAt}`)

  // 4. Heavier rider has more inertia (slower initial buildup than a light rider)
  const sLight = Pg.newSwingSeatRun(), sHeavy = Pg.newSwingSeatRun()
  sLight.rider = '0:p1'; sHeavy.rider = '0:p2'
  for (let i = 0; i < 60 * 2; i++) {
    const d1 = Math.abs(sLight.omega) < 0.05 ? 1 : (sLight.omega * Math.cos(sLight.angle) >= 0 ? 1 : -1)
    const d2 = Math.abs(sHeavy.omega) < 0.05 ? 1 : (sHeavy.omega * Math.cos(sHeavy.angle) >= 0 ? 1 : -1)
    Pg.swingSeatStep(sLight, rope, 1 / 60, { pump: d1, riderWeight: 5 })
    Pg.swingSeatStep(sHeavy, rope, 1 / 60, { pump: d2, riderWeight: 80 })
  }
  assert.ok(Math.abs(sLight.omega) + Math.abs(sLight.angle) > Math.abs(sHeavy.omega) + Math.abs(sHeavy.angle))

  // 5. Stiffness (Dureza): stiffer swing takes noticeably longer to build up to a 360° loop (yet still reaches 360°)
  const timeToLoop = (stiffness) => {
    const seat = Pg.newSwingSeatRun()
    seat.rider = '0:p1'
    for (let i = 0; i < 60 * 35; i++) {
      const dir = Math.abs(seat.omega) < 0.05 ? 1 : (seat.omega * Math.cos(seat.angle) >= 0 ? 1 : -1)
      Pg.swingSeatStep(seat, rope, 1 / 60, { pump: dir, riderWeight: 20, stiffness })
      if (Math.abs(seat.angle) >= Math.PI * 2) return i / 60
    }
    return -1
  }
  const tLoose = timeToLoop(0), tMid = timeToLoop(50), tStiff = timeToLoop(100)
  assert.ok(tLoose > 0 && tMid > tLoose && tStiff > tMid + 2,
    `expected stiffer swing to take longer to loop 360°: loose=${tLoose}s, mid=${tMid}s, stiff=${tStiff}s`)

  // 6. Jump launch preserves tangential velocity (rising right launches up and right)
  const v = Pg.swingJumpVelocity(rope, Math.PI / 4, 6)
  assert.ok(v.vx > 400 && v.vy < -500, `expected strong up-right launch, got (${v.vx}, ${v.vy})`)
})

test('seesaw: tilts toward heavier character, stays tilted when empty, and catapults lighter rider on heavy slam', () => {
  const box = { x: 1000, y: 500, w: Pg.SEESAW_BOX.w, h: Pg.SEESAW_BOX.h }
  const g = Pg.seesawGeometry(box)

  // 1. Pig on right easily tips down against Chicken on left
  const r1 = { angle: -g.maxAngle, omega: 0 }
  for (let i = 0; i < 60 * 2; i++) {
    Pg.seesawStep(r1, g, 1 / 60, [
      { id: 'p1', dx: -g.halfLen * 0.85, weight: 20 },
      { id: 'p2', dx: g.halfLen * 0.85, weight: 80 },
    ])
  }
  assert.ok(r1.angle > g.maxAngle * 0.9, 'heavier right side (Pig) must push right side down')

  // 2. Weight controls descent speed (Pig tips faster than Kids)
  const rKids = { angle: -g.maxAngle, omega: 0 }
  const rPig = { angle: -g.maxAngle, omega: 0 }
  for (let i = 0; i < 25; i++) {
    Pg.seesawStep(rKids, g, 1 / 60, [{ id: 'k', dx: g.halfLen * 0.85, weight: 5 }])
    Pg.seesawStep(rPig, g, 1 / 60, [{ id: 'p', dx: g.halfLen * 0.85, weight: 80 }])
  }
  assert.ok(rPig.angle > rKids.angle + 0.08, `Pig should descend faster than Kids (${rPig.angle} vs ${rKids.angle})`)

  // 3. Empty seesaw stays resting on the side it stopped (never springs back to level)
  const rRest = { angle: g.maxAngle, omega: 0 }
  for (let i = 0; i < 60 * 3; i++) Pg.seesawStep(rRest, g, 1 / 60, [])
  assert.ok(Math.abs(rRest.angle - g.maxAngle) < 0.001, 'empty seesaw must remain tilted where it stopped')

  // 4. Heavy slam on raised side catapults lighter character on the opposite side
  const rCat = { angle: -g.maxAngle, omega: 0 }
  let launched = []
  for (let i = 0; i < 60; i++) {
    const out = Pg.seesawStep(rCat, g, 1 / 60, [
      { id: 'chick', dx: -g.halfLen * 0.85, weight: 5 },
      { id: 'pig', dx: g.halfLen * 0.85, weight: 80, landVy: i === 0 ? 750 : 0 },
    ])
    if (out.length) { launched = out; break }
  }
  assert.ok(launched.some(c => c.id === 'chick' && c.vy < -250), 'heavy slam should catapult lighter opposite rider upward')

  // 5. Chocar super-fall scales effective weight proportionally to drop height & lever arm from center
  assert.ok(Pg.seesawDiveWeightMult(400) > Pg.seesawDiveWeightMult(100) && Pg.seesawDiveWeightMult(100) > 1)
  const rNear = { angle: 0, omega: 0 }, rFar = { angle: 0, omega: 0 }
  Pg.seesawStep(rNear, g, 1 / 60, [{ id: 'chi', dx: g.halfLen * 0.2, weight: 20, landVy: 600, diveDropH: 360 }])
  Pg.seesawStep(rFar, g, 1 / 60, [{ id: 'chi', dx: g.halfLen * 0.85, weight: 20, landVy: 600, diveDropH: 360 }])
  assert.ok(rFar.omega > rNear.omega * 2.5, `outer lever arm should produce much larger impulse (${rFar.omega} vs ${rNear.omega})`)

  // High Chocar super-fall by light Chi (20 kg) beats heavy Pig (80 kg) on the opposite tip and catapults Pig
  const rSuper = { angle: -g.maxAngle, omega: 0 }
  let pigLaunched = []
  for (let i = 0; i < 60; i++) {
    const out = Pg.seesawStep(rSuper, g, 1 / 60, [
      { id: 'pig', dx: -g.halfLen * 0.85, weight: 80 },
      { id: 'chi', dx: g.halfLen * 0.85, weight: 20, landVy: i === 0 ? 700 : 0, diveDropH: i === 0 ? 480 : 0 },
    ])
    if (out.length) { pigLaunched = out; break }
  }
  assert.ok(pigLaunched.some(c => c.id === 'pig' && c.vy < -240), 'high Chocar super-fall by Chi should catapult Pig')

  // Super-fall onto a swing seat kicks its angular velocity strongly
  const swDive = Pg.newSwingSeatRun()
  Pg.swingSeatStep(swDive, 188, 1 / 60, { walkers: [{ vx: 120, weight: 20, diveDropH: 300, dx: 12 }] })
  assert.ok(swDive.omega > 2.5, `super-fall onto swing seat should kick omega strongly, got ${swDive.omega}`)

  // 6. Seesaw stiffness (Dureza): stiffer seesaw tilts noticeably slower under the same weight
  const rLoose = { angle: -g.maxAngle, omega: 0 }, rStiff = { angle: -g.maxAngle, omega: 0 }
  for (let i = 0; i < 25; i++) {
    Pg.seesawStep(rLoose, g, 1 / 60, [{ id: 'chi', dx: g.halfLen * 0.85, weight: 20 }], 0)
    Pg.seesawStep(rStiff, g, 1 / 60, [{ id: 'chi', dx: g.halfLen * 0.85, weight: 20 }], 100)
  }
  assert.ok(rLoose.angle > rStiff.angle + 0.08, `loose seesaw should tilt faster than stiff (${rLoose.angle} vs ${rStiff.angle})`)
})

test('slide and monkeybars produce valid colliders and slope detection', () => {
  const slideBox = { x: 200, y: 400, w: Pg.SLIDE_BOX.w, h: Pg.SLIDE_BOX.h }
  const gR = Pg.slideGeometry(slideBox.w, slideBox.h, false)
  const gL = Pg.slideGeometry(slideBox.w, slideBox.h, true)
  assert.equal(gR.chute.length, 9)
  assert.equal(gL.chute.length, 9)
  // Stairs bottom stays well above `h - 4` so engine.ts never clips it against groundY; steps, handrail and walls exist
  assert.ok(Math.max(gR.stairs[0][1], gR.stairs[1][1]) < slideBox.h - 6, 'stairs collider must sit above groundY - 4')
  assert.ok(gR.stepLines.length >= 4 && gR.stepLines.length === gR.steps.length, 'each stair tread has its own collider')
  assert.equal(gR.handrail.length, 3, 'handrail covers sloped stair rail and top safety rail')
  assert.ok(gR.walls.length >= 4, 'slide has climbable stair stringer and support post walls')
  // Standing on mid-chute gives downhill slope in the chute's direction
  const midR = gR.chute[4]
  const slopeR = Pg.slideChuteSlopeAt(slideBox, false, { x: slideBox.x + midR[0], y: slideBox.y + midR[1], grounded: true, weight: 20 })
  assert.ok(slopeR && slopeR.dir === 1 && slopeR.accel > 300)
  const midL = gL.chute[4]
  const slopeL = Pg.slideChuteSlopeAt(slideBox, true, { x: slideBox.x + midL[0], y: slideBox.y + midL[1], grounded: true, weight: 20 })
  assert.ok(slopeL && slopeL.dir === -1 && slopeL.accel > 300)
  // Airborne character does not get slide boost
  assert.equal(Pg.slideChuteSlopeAt(slideBox, false, { x: slideBox.x + midR[0], y: slideBox.y + midR[1], grounded: false, weight: 20 }), null)

  for (const style of ['bridge', 'arch', 'pyramid']) {
    const m = Pg.monkeyBarsGeometry(Pg.MONKEY_BOX.w, Pg.MONKEY_BOX.h, style)
    assert.ok(m.wires.length >= 2, `${style} should have two-sided monkey bar wires`)
    assert.ok(m.rungs.length >= 4, `${style} should have step rungs`)
    assert.ok(m.poles.length >= 4, `${style} should have climbable poles`)
    const lineStr = Pg.formatColliderLines(m.wires)
    assert.ok(lineStr.includes('|'), 'multiple polylines use | separator')
  }
})

test('playground store online sync: follower requests swing seat from owner and seesaw state replicates', () => {
  fresh()
  const swBox = { id: 'sw1', x: 500, y: 400, w: Pg.SWING_BOX.w, h: Pg.SWING_BOX.h, params: { count: 3, color: 'classic' } }
  const ssBox = { id: 'ss1', x: 1000, y: 500, w: Pg.SEESAW_BOX.w, h: Pg.SEESAW_BOX.h, params: { color: 'ocean' } }

  // Follower requests seat 1 on sw1
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [swBox], seesaws: [ssBox], slides: [], monkeys: [] })
  St.getOnSwing('sw1', 1, 'p1', 1)
  const askMsg = St.playgroundNetOut()
  assert.ok(askMsg && Array.isArray(askMsg.u) && askMsg.u.length === 1)
  assert.deepEqual(askMsg.u[0], ['sw1', 1, '2:p1', 1])

  // Owner receives ask, grants seat, and broadcasts updated state
  fresh()
  St.setPlaygroundRole('owner', 1)
  St.setPlaygroundElements({ swings: [swBox], seesaws: [ssBox], slides: [], monkeys: [] })
  St.receivePlaygroundNet(2, askMsg, false)
  assert.equal(St.swingsSeen()[0].seats[1].rider, '2:p1')
  const ownerMsg = St.playgroundNetOut()
  assert.ok(ownerMsg && ownerMsg.sw && ownerMsg.sw.length === 3 && ownerMsg.ss && ownerMsg.ss.length === 1)

  // Follower receives owner's grant and now owns seat 1 locally
  fresh()
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [swBox], seesaws: [ssBox], slides: [], monkeys: [] })
  St.receivePlaygroundNet(1, ownerMsg, true)
  const ridden = St.swingRiddenBy('p1')
  assert.ok(ridden && ridden.box.id === 'sw1' && ridden.index === 1)
})

test('Star Flyer: defaults (760x1800, 8 double pairs), clamping, layout round-trip and 2.5D double-seat projection', () => {
  const d = Sf.defaultStarFlyer()
  assert.equal(d.mode, 'auto')
  assert.equal(d.pairs, 8)
  assert.equal(d.chainLength, 240)
  assert.equal(d.riderInfluence, 15)
  assert.equal(d.manualResponse, 100)
  assert.equal(d.cameraZoomOut, 22)
  assert.equal(d.theme, 'edinburgh')

  const n = Sf.normalizeStarFlyer({ mode: 'manual', pairs: 99, chainLength: 999, riderInfluence: -5, manualResponse: 500, cameraZoomOut: 95, theme: 'nope' })
  assert.equal(n.mode, 'manual')
  assert.equal(n.pairs, 12)
  assert.equal(n.chainLength, 500)
  assert.equal(Sf.normalizeStarFlyer({ chainLength: 10 }).chainLength, 60)
  assert.equal(n.riderInfluence, 0)
  assert.equal(n.manualResponse, 200)
  assert.equal(n.cameraZoomOut, 70)
  assert.equal(n.theme, 'edinburgh')

  const el = Lay.createElement('starflyer', 1000, 1000)
  assert.equal(el.w, 760)
  assert.equal(el.h, 1800)
  assert.equal(Lay.ELEMENT_DEFS.starflyer.group, 'Parquinho')
  assert.equal(Lay.ELEMENT_DEFS.starflyer.resizable, true)
  const back = Lay.normalizeElement({ ...el, params: { starflyer: { mode: 'manual', pairs: 10, chainLength: 360, cameraZoomOut: 34 } } })
  assert.equal(back.params.starflyer.mode, 'manual')
  assert.equal(back.params.starflyer.pairs, 10)
  assert.equal(back.params.starflyer.chainLength, 360)
  assert.equal(back.params.starflyer.cameraZoomOut, 34)

  const g = Sf.starFlyerGeometry(el, d.chainLength)
  const gShort = Sf.starFlyerGeometry(el, 100)
  const gLong = Sf.starFlyerGeometry(el, 420)
  assert.ok(gLong.chainLen > g.chainLen && g.chainLen > gShort.chainLen, 'chainLength parameter controls chainLen')
  // Double chairs have two clearly separated seats and flare further outward as omega increases
  const still = Sf.starFlyerChairPose(g, 8, 0, 0, 0, 0, 0)
  const fastFlare = Sf.targetStarFlyerFlare(2.5, g.chainLen)
  const spinning = Sf.starFlyerChairPose(g, 8, 0, 1, 0, 2.5, fastFlare)
  const spinningLong = Sf.starFlyerChairPose(gLong, 8, 0, 1, 0, 2.5, fastFlare)
  assert.ok(Math.hypot(still.slots[0].x - still.slots[1].x, still.slots[0].y - still.slots[1].y) >= 24, 'double seat slots stay separated')
  assert.ok(fastFlare > 0.6, 'high spin produces substantial centrifugal flare')
  assert.ok(spinning.chairX > still.chairX + 80, 'centrifugal flare swings chairs outward')
  assert.ok(spinningLong.chairX > spinning.chairX + 80, 'longer chains swing chairs wider outward')
  assert.ok(spinning.chairY < still.chairY - 900, 'height=1 lifts chairs high up the tower')
  assert.ok(spinning.rot < -0.3, 'right-side chair tilts inward toward the mast')

  // Top chain anchors lie exactly on the circular crown lower rim ellipse without crossing
  const crownYTop = Sf.starFlyerCrownY(g, 1)
  const rimY = crownYTop + g.rimDrop
  for (let i = 0; i < 8; i++) {
    const pose = Sf.starFlyerChairPose(g, 8, i, 1, 0.37, 2.2, fastFlare)
    assert.ok(pose.attachLX <= pose.attachRX + 1e-9, 'left/right rim anchors stay screen-ordered')
    for (const [ax, ay] of [[pose.attachLX, pose.attachLY], [pose.attachRX, pose.attachRY]]) {
      const ell = ((ax - g.cx) / g.ringR) ** 2 + ((ay - rimY) / g.ringRy) ** 2
      assert.ok(Math.abs(ell - 1) < 1e-9, `chain anchor must sit exactly on crown rim ellipse (got ${ell})`)
    }
  }

  // Static colliders sit well above groundY - 4
  const col = Sf.starFlyerColliders(el.w, el.h)
  assert.ok(col.floors.length >= 4 && col.walls.length >= 2)
  for (const line of col.floors) for (const [, y] of line) assert.ok(y < el.h - 4)
})

test('Star Flyer: auto boarding cycle, riderInfluence boost/brake, manual Shift boost & reversal response, camera targets', () => {
  const box = { id: 'sf1', x: 1000, y: -900, w: Sf.STARFLYER_BOX.w, h: Sf.STARFLYER_BOX.h }
  const g = Sf.starFlyerGeometry(box)

  // 1. Auto cycle: idle -> boarding -> rising -> top -> lowering -> idle
  const pAuto = { ...Sf.defaultStarFlyer(), boardDelay: 1, topTime: 2, climbSpeed: 400 }
  const run = Sf.newStarFlyerRun(pAuto)
  assert.equal(run.phase, 'idle')
  run.riders[0] = '0:p1'
  Sf.starFlyerStep(run, pAuto, g, 0.1)
  assert.equal(run.phase, 'boarding')
  for (let i = 0; i < 60 * 2; i++) Sf.starFlyerStep(run, pAuto, g, 1 / 60)
  assert.equal(run.phase, 'rising')
  for (let i = 0; i < 60 * 8 && run.phase === 'rising'; i++) Sf.starFlyerStep(run, pAuto, g, 1 / 60)
  assert.equal(run.phase, 'top')
  assert.equal(run.height, 1)
  assert.ok(run.omega > 1.5 && run.flare > 0.4)
  for (let i = 0; i < 60 * 14 && run.phase !== 'idle'; i++) Sf.starFlyerStep(run, pAuto, g, 1 / 60)
  assert.equal(run.phase, 'idle')
  assert.equal(run.height, 0)

  // 2. Side-aware rider influence in automatic mode:
  //    - Moving left->right (-sin(phi) > 0): Right accelerates, Left brakes
  //    - Moving right->left (-sin(phi) < 0): Left accelerates, Right brakes
  const pInf = { ...Sf.defaultStarFlyer(), mode: 'always', riderInfluence: 25, spinSpeed: 100 }
  const steerForDir = (runRef, wantAccel) => {
    // Chair 0 has phi = runRef.spin; horizontal motion for omega >= 0 has sign(-sin(phi))
    const travelSign = -Math.sin(runRef.spin) >= 0 ? 1 : -1
    return wantAccel ? travelSign : -travelSign
  }
  const rBoost = Sf.newStarFlyerRun(pInf), rBrake = Sf.newStarFlyerRun(pInf), rNone = Sf.newStarFlyerRun({ ...pInf, riderInfluence: 0 })
  rBoost.riders[0] = '0:p1'; rBrake.riders[0] = '0:p1'; rNone.riders[0] = '0:p1'
  rBoost.phase = rBrake.phase = rNone.phase = 'top'; rBoost.height = rBrake.height = rNone.height = 1; rBoost.timer = rBrake.timer = rNone.timer = 10
  for (let i = 0; i < 60 * 4; i++) {
    Sf.starFlyerStep(rBoost, pInf, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rBoost, true), climb: 0, boost: true }]]))
    Sf.starFlyerStep(rBrake, pInf, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rBrake, false), climb: 0, boost: false }]]))
    Sf.starFlyerStep(rNone, { ...pInf, riderInfluence: 0 }, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rNone, true), climb: 0, boost: true }]]))
  }
  assert.ok(rBoost.omega > rNone.omega + 0.3 && rBrake.omega < rNone.omega - 0.3,
    `expected boost > none > brake (${rBoost.omega}, ${rNone.omega}, ${rBrake.omega})`)

  // Explicit single-side check: same key (+1 Right) accelerates on back half (moving L->R) and brakes on front half (moving R->L)
  const rBackR = Sf.newStarFlyerRun(pInf), rFrontR = Sf.newStarFlyerRun(pInf)
  const rBackL = Sf.newStarFlyerRun(pInf), rFrontL = Sf.newStarFlyerRun(pInf)
  for (const r of [rBackR, rFrontR, rBackL, rFrontL]) {
    r.riders[0] = '0:p1'; r.phase = 'top'; r.height = 1; r.timer = 10; r.omega = (100 * Math.PI) / 180
  }
  rBackR.spin = rBackL.spin = -Math.PI / 2 // sin = -1 -> moving left to right
  rFrontR.spin = rFrontL.spin = Math.PI / 2 // sin = +1 -> moving right to left
  for (let i = 0; i < 15; i++) {
    Sf.starFlyerStep(rBackR, pInf, g, 1 / 60, new Map([['0:p1', { steer: 1, climb: 0, boost: false }]]))
    Sf.starFlyerStep(rBackL, pInf, g, 1 / 60, new Map([['0:p1', { steer: -1, climb: 0, boost: false }]]))
    Sf.starFlyerStep(rFrontR, pInf, g, 1 / 60, new Map([['0:p1', { steer: 1, climb: 0, boost: false }]]))
    Sf.starFlyerStep(rFrontL, pInf, g, 1 / 60, new Map([['0:p1', { steer: -1, climb: 0, boost: false }]]))
  }
  assert.ok(rBackR.omega > rBackL.omega + 0.15, `moving L->R: Right should accelerate and Left brake (${rBackR.omega} vs ${rBackL.omega})`)
  assert.ok(rFrontL.omega > rFrontR.omega + 0.15, `moving R->L: Left should accelerate and Right brake (${rFrontL.omega} vs ${rFrontR.omega})`)

  // 3. Manual mode: side-aware spin, climb, Shift boost > normal speed, inversion speed governed by manualResponse, empty returns to deck
  const pManFast = { ...Sf.defaultStarFlyer(), mode: 'manual', spinSpeed: 100, manualResponse: 180 }
  const pManSlow = { ...Sf.defaultStarFlyer(), mode: 'manual', spinSpeed: 100, manualResponse: 30 }
  const rFast = Sf.newStarFlyerRun(pManFast), rSlow = Sf.newStarFlyerRun(pManSlow)
  rFast.riders[0] = '0:p1'; rFast.pilot = '0:p1'; rFast.spin = -Math.PI / 2
  rSlow.riders[0] = '0:p1'; rSlow.pilot = '0:p1'; rSlow.spin = -Math.PI / 2
  // Spin up in positive omega by matching travel direction on each half + Shift boost + climb
  for (let i = 0; i < 60 * 3; i++) {
    Sf.starFlyerStep(rFast, pManFast, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rFast, true), climb: 1, boost: true }]]))
  }
  const baseRad = (100 * Math.PI) / 180
  assert.ok(rFast.omega > baseRad * 1.4, `Shift boost should exceed base speed (${rFast.omega} vs ${baseRad})`)
  assert.ok(rFast.height > 0.15, 'manual climb raises the crown')
  // Compare direction reversal speed: braking/reversing against travel reverses much faster with high manualResponse
  rSlow.omega = rFast.omega; rSlow.spin = rFast.spin
  for (let i = 0; i < 60 * 1.2; i++) {
    Sf.starFlyerStep(rFast, pManFast, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rFast, false), climb: 0, boost: false }]]))
    Sf.starFlyerStep(rSlow, pManSlow, g, 1 / 60, new Map([['0:p1', { steer: steerForDir(rSlow, false), climb: 0, boost: false }]]))
  }
  assert.ok(rFast.omega < 0 && rSlow.omega > rFast.omega + 1.5,
    `higher manualResponse should reverse much more abruptly (${rFast.omega} vs ${rSlow.omega})`)

  // Empty manual ride gently returns toward deck after 2s
  rFast.riders[0] = null; rFast.pilot = null
  const hBefore = rFast.height
  for (let i = 0; i < 60 * 4; i++) Sf.starFlyerStep(rFast, pManFast, g, 1 / 60)
  assert.ok(rFast.height < hBefore, 'empty manual Star Flyer should descend back toward deck')

  // 4. Camera targets scale with height and camera parameters
  const camLow = Sf.starFlyerCameraTarget(pAuto, g, 0, 0, g.cx + 200)
  const camHigh = Sf.starFlyerCameraTarget(pAuto, g, 1, 2, g.cx + 200)
  assert.equal(camLow.zoomMult, 1)
  assert.ok(Math.abs(camHigh.zoomMult - (1 - 0.22)) < 0.001)
  assert.ok(Math.abs(camHigh.focusX - (g.cx + 70)) < 0.01, '35% follow shifts focusX 35% of chair offset')
  assert.equal(camHigh.lookDown, 80)
})

test('Star Flyer online sync: follower boards double seat, owner grants and broadcasts state', () => {
  fresh()
  const sfBox = { id: 'sf1', x: 800, y: -900, w: Sf.STARFLYER_BOX.w, h: Sf.STARFLYER_BOX.h, params: Sf.defaultStarFlyer() }

  // Follower asks for seat 3 (pair 1, slot 1)
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], flyers: [sfBox] })
  St.getOnStarFlyer('sf1', 3, 'p1')
  const askMsg = St.playgroundNetOut()
  assert.ok(askMsg && Array.isArray(askMsg.fu) && askMsg.fu.length === 1)
  assert.deepEqual(askMsg.fu[0], ['sf1', 3, '2:p1'])

  // Owner grants seat and broadcasts Star Flyer state
  fresh()
  St.setPlaygroundRole('owner', 1)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], flyers: [sfBox] })
  St.receivePlaygroundNet(2, askMsg, false)
  assert.equal(St.starFlyersSeen()[0].run.riders[3], '2:p1')
  const ownerMsg = St.playgroundNetOut()
  assert.ok(ownerMsg && ownerMsg.sf && ownerMsg.sf.length === 1)

  // Follower receives grant and sees itself seated in pair 1, slot 1
  fresh()
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], flyers: [sfBox] })
  St.receivePlaygroundNet(1, ownerMsg, true)
  const riding = St.starFlyerRiddenBy('p1')
  assert.ok(riding && riding.box.id === 'sf1' && riding.pairIndex === 1 && riding.slot === 1)
})

test('playground live editing: updating Star Flyer params preserves active ride state and reacts immediately', () => {
  fresh()
  const sfBox = { id: 'sf1', x: 800, y: -900, w: Sf.STARFLYER_BOX.w, h: Sf.STARFLYER_BOX.h, params: { ...Sf.defaultStarFlyer(), mode: 'always', spinSpeed: 100, topTime: 20 } }
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], flyers: [sfBox] })
  St.getOnStarFlyer('sf1', 0, 'p1')
  for (let i = 0; i < 60 * 3; i++) St.stepPlayground(1 / 60, { swingWalkers: () => [], seesawRiders: () => [] })
  const mid = St.starFlyersSeen()[0].run
  const hBefore = mid.height, spinBefore = mid.spin
  assert.ok(hBefore > 0.1 && spinBefore > 1, 'Star Flyer should be climbing and spinning')

  // Live-edit parameters (e.g. from Editor panel while ride is running): state & rider must stay intact
  St.setPlaygroundElements({
    swings: [], seesaws: [], slides: [], monkeys: [],
    flyers: [{ ...sfBox, params: { ...sfBox.params, chainLength: 360, spinSpeed: 200, pairs: 10 } }],
  })
  const after = St.starFlyersSeen()[0]
  assert.equal(after.run.height, hBefore)
  assert.equal(after.run.spin, spinBefore)
  assert.equal(after.run.riders[0], St.playgroundWho('p1'))
  assert.equal(after.box.params.chainLength, 360)
  assert.equal(after.run.riders.length, 20)
  // Continuing to step accelerates smoothly toward the new higher spinSpeed
  const wBefore = after.run.omega
  for (let i = 0; i < 60 * 2; i++) St.stepPlayground(1 / 60, { swingWalkers: () => [], seesawRiders: () => [] })
  assert.ok(St.starFlyersSeen()[0].run.omega > wBefore + 0.5, 'live spinSpeed increase speeds up the running ride')

  // Jump launch throws stronger than Usar (E) dismount, both carrying the ride's momentum
  const g = Sf.starFlyerGeometry(sfBox, 240)
  const pose = Sf.starFlyerChairPose(g, 8, 0, 1, -Math.PI / 2, 2.2, Sf.targetStarFlyerFlare(2.2, g.chainLen))
  const vJump = Sf.starFlyerJumpVelocity(pose, 2.2)
  const vUse = Sf.starFlyerDismountVelocity(pose, 2.2)
  assert.ok(vJump.vx > vUse.vx && vUse.vx > 200, `Jump should throw farther horizontally than E (${vJump.vx} vs ${vUse.vx})`)
  assert.ok(vJump.vy < vUse.vy && vUse.vy < -100, `Jump should throw higher than E (${vJump.vy} vs ${vUse.vy})`)

  // flipOnTurn defaults to false on Star Flyer & Ferris Wheel (keeps boarding face); when true, flips on horizontal turns
  assert.equal(Sf.defaultStarFlyer().flipOnTurn, false)
  assert.equal(Sf.normalizeStarFlyer({ flipOnTurn: true }).flipOnTurn, true)
  const sfLeftNoFlip = Sf.starFlyerChairPose(g, 8, 0, 1, Math.PI / 2, 2.2, 0.3, 0, false, 1)
  const sfLeftFlip = Sf.starFlyerChairPose(g, 8, 0, 1, Math.PI / 2, 2.2, 0.3, 0, true, 1)
  assert.equal(sfLeftNoFlip.slots[0].face, 1, 'Star Flyer keeps boarding face when flipOnTurn is off')
  assert.equal(sfLeftFlip.slots[0].face, -1, 'Star Flyer flips face on leftward turn when flipOnTurn is on')

  assert.equal(Fw.defaultFerris().flipOnTurn, false)
  assert.equal(Fw.normalizeFerris({ flipOnTurn: true }).flipOnTurn, true)
  const fwG = Fw.ferrisGeometry({ x: 0, y: 0, w: Fw.FERRIS_BOX.w, h: Fw.FERRIS_BOX.h })
  const fwBotNoFlip = Fw.ferrisCabinPose(fwG, 12, 0, 0, 1.0, 0, 0, false, 1)
  const fwBotFlip = Fw.ferrisCabinPose(fwG, 12, 0, 0, 1.0, 0, 0, true, 1)
  assert.equal(fwBotNoFlip.slots[0].face, 1, 'Ferris wheel keeps boarding face when flipOnTurn is off')
  assert.equal(fwBotFlip.slots[0].face, -1, 'Ferris wheel flips face on leftward bottom pass when flipOnTurn is on')
})

test('Ferris wheel defaults, clamping, layout round-trip and colliders', () => {
  const el = Lay.createElement('ferriswheel', 1200, 400)
  assert.equal(el.kind, 'ferriswheel')
  assert.equal(el.w, Fw.FERRIS_BOX.w)
  assert.equal(el.h, Fw.FERRIS_BOX.h)
  assert.equal(el.params.ferriswheel.cabins, 12)
  assert.equal(el.params.ferriswheel.mode, 'auto')
  assert.equal(el.params.ferriswheel.riderInfluence, 15)
  assert.equal(el.params.ferriswheel.cabinSwing, 50)
  assert.equal(el.params.ferriswheel.cameraZoomOut, 24)
  assert.equal(Lay.ELEMENT_DEFS.ferriswheel.group, 'Parquinho')
  assert.equal(Lay.ELEMENT_DEFS.ferriswheel.resizable, true)

  const clamped = Fw.normalizeFerris({
    mode: 'bogus',
    theme: 'unknown',
    cabins: 99,
    spinSpeed: 999,
    turns: 0,
    boardDelay: -5,
    riderInfluence: 200,
    manualResponse: 5,
    cabinSwing: -10,
    cameraZoomOut: 95,
    cameraFollowCabin: 150,
    cameraLookDown: 500,
    cameraSmooth: 0.01,
  })
  assert.equal(clamped.mode, 'auto')
  assert.equal(clamped.theme, 'edinburgh')
  assert.equal(clamped.cabins, 20)
  assert.equal(clamped.spinSpeed, 120)
  assert.equal(clamped.turns, 1)
  assert.equal(clamped.boardDelay, 0)
  assert.equal(clamped.riderInfluence, 100)
  assert.equal(clamped.manualResponse, 10)
  assert.equal(clamped.cabinSwing, 0)
  assert.equal(clamped.cameraZoomOut, 70)
  assert.equal(clamped.cameraFollowCabin, 100)
  assert.equal(clamped.cameraLookDown, 300)
  assert.equal(clamped.cameraSmooth, 0.2)

  // Cabin 0 rests directly at the bottom boarding station when spin = 0; opposite cabin is at the peak
  const g = Fw.ferrisGeometry(el)
  const botPose = Fw.ferrisCabinPose(g, 12, 0, 0, 0)
  const topPose = Fw.ferrisCabinPose(g, 12, 6, 0, 0)
  assert.ok(Math.abs(botPose.pinX - g.cx) < 0.01)
  assert.ok(Math.abs(botPose.pinY - (g.hubY + g.wheelR)) < 0.01)
  assert.ok(botPose.heightFrac < 0.01, 'cabin 0 at spin=0 has heightFrac 0')
  assert.ok(topPose.heightFrac > 0.99, 'opposite cabin at spin=0 has heightFrac 1')
  assert.ok(botPose.slots[0].x < botPose.slots[1].x, 'double cabin has two side-by-side seat slots')

  // Static colliders stay above ground (h - 4) so they don't clip into world ground
  const col = Fw.ferrisColliders(el.w, el.h)
  assert.ok(col.floors.length >= 4 && col.walls.length >= 2)
  for (const seg of [...col.floors, ...col.walls]) {
    for (const [, y] of seg) assert.ok(y <= el.h - 4, `collider point y=${y} must stay above box bottom`)
  }
})

test('Ferris wheel auto cycle, 2D tangential rider influence, manual control, pendulum sway, launches and camera', () => {
  const box = { x: 400, y: -400, w: Fw.FERRIS_BOX.w, h: Fw.FERRIS_BOX.h }
  const g = Fw.ferrisGeometry(box)

  // 1. Auto mode: idle -> boarding -> turning for configured turns -> stopping cleanly -> idle
  const pAuto = { ...Fw.defaultFerris(), mode: 'auto', boardDelay: 1, turns: 1, spinSpeed: 90 }
  const run = Fw.newFerrisRun(pAuto)
  assert.equal(run.phase, 'idle')
  Fw.ferrisStep(run, pAuto, g, 0.2)
  assert.equal(run.phase, 'idle')

  run.riders[0] = '0:p1'
  Fw.ferrisStep(run, pAuto, g, 0.1)
  assert.equal(run.phase, 'boarding')
  for (let i = 0; i < 12; i++) Fw.ferrisStep(run, pAuto, g, 0.1)
  assert.equal(run.phase, 'turning')

  // Complete full revolution and park cleanly at station
  for (let i = 0; i < 60 * 10; i++) {
    Fw.ferrisStep(run, pAuto, g, 1 / 60)
    if (run.phase === 'idle' && i > 60) break
  }
  assert.equal(run.phase, 'idle', 'auto cycle should return cleanly to idle after parking')
  assert.equal(run.omega, 0)

  // 2. Manual mode: 2D tangential controls around the wheel + Shift boost + direction reversal
  const pMan = { ...Fw.defaultFerris(), mode: 'manual', spinSpeed: 40, manualResponse: 150, cabinSwing: 80 }
  const mRun = Fw.newFerrisRun(pMan)
  mRun.riders[0] = '0:p1' // cabin 0 starts at bottom (theta = +PI/2)
  mRun.pilot = '0:p1'
  // At bottom (+PI/2), moving Left pushes positive omega (clockwise on screen: bottom moves left, top moves right)
  for (let i = 0; i < 60; i++) {
    Fw.ferrisStep(mRun, pMan, g, 1 / 60, new Map([['0:p1', { steer: -1, climb: 0, boost: false }]]))
  }
  const wNormal = mRun.omega
  assert.ok(wNormal > 0.3, `pushing Left at bottom should drive positive omega, got ${wNormal}`)
  assert.ok(Math.abs(mRun.rock[0]) > 0.005, 'accelerating + steering should rock the hanging gondola')

  // Holding Shift boosts angular speed above normal baseOmega
  const baseRad = pMan.spinSpeed * (Math.PI / 180)
  for (let i = 0; i < 120; i++) {
    Fw.ferrisStep(mRun, pMan, g, 1 / 60, new Map([['0:p1', { steer: 0, climb: 0, boost: true }]]))
  }
  assert.ok(Math.abs(mRun.omega) > baseRad * 1.35, `Shift should boost omega above base (${mRun.omega} vs ${baseRad})`)

  // Reversing at bottom (steer Right) reverses wheel spin cleanly
  mRun.spin = 0
  for (let i = 0; i < 120; i++) {
    Fw.ferrisStep(mRun, pMan, g, 1 / 60, new Map([['0:p1', { steer: 1, climb: 0, boost: false }]]))
  }
  assert.ok(mRun.omega < -0.3, `pushing Right at bottom should reverse to negative omega, got ${mRun.omega}`)

  // 3. Jump launch throws stronger than Usar (E) dismount, both preserving wheel momentum
  const topMoving = Fw.ferrisCabinPose(g, 12, 6, 0, 1.2, 0.05, 0)
  const vJump = Fw.ferrisJumpVelocity(topMoving)
  const vUse = Fw.ferrisDismountVelocity(topMoving)
  assert.ok(vJump.vx > vUse.vx && vUse.vx > 200, `Jump should throw farther than E (${vJump.vx} vs ${vUse.vx})`)
  assert.ok(vJump.vy < vUse.vy && vUse.vy < -100, `Jump should throw higher than E (${vJump.vy} vs ${vUse.vy})`)

  // 4. Scenic camera target scales with heightFrac
  const botPose = Fw.ferrisCabinPose(g, 12, 0, 0, 0)
  const topPose = Fw.ferrisCabinPose(g, 12, 6, 0, 0)
  const camLow = Fw.ferrisCameraTarget(pAuto, g, botPose)
  const camHigh = Fw.ferrisCameraTarget(pAuto, g, topPose)
  assert.ok(Math.abs(camLow.zoomMult - 1) < 0.001)
  assert.ok(Math.abs(camHigh.zoomMult - (1 - 0.24)) < 0.001)
  assert.ok(Math.abs(camHigh.lookDown - 90) < 0.01)
})

test('Ferris wheel online sync and live editing preserve state across param updates', () => {
  fresh()
  const fwBox = { id: 'fw1', x: 600, y: -400, w: Fw.FERRIS_BOX.w, h: Fw.FERRIS_BOX.h, params: { ...Fw.defaultFerris(), mode: 'always', spinSpeed: 30 } }

  // Live editing preserves active spin and seated rider
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], ferris: [fwBox] })
  St.getOnFerris('fw1', 2, 'p1')
  for (let i = 0; i < 60 * 2; i++) St.stepPlayground(1 / 60, { swingWalkers: () => [], seesawRiders: () => [] })
  const spinBefore = St.ferrisWheelsSeen()[0].run.spin
  assert.ok(spinBefore > 0.3)

  St.setPlaygroundElements({
    swings: [], seesaws: [], slides: [], monkeys: [],
    ferris: [{ ...fwBox, params: { ...fwBox.params, cabins: 16, spinSpeed: 80 } }],
  })
  const after = St.ferrisWheelsSeen()[0]
  assert.equal(after.run.spin, spinBefore)
  assert.equal(after.run.riders[2], St.playgroundWho('p1'))
  assert.equal(after.run.riders.length, 32)

  // Online sync: follower asks for cabin 2 slot 1 (seat 5), owner grants & broadcasts
  fresh()
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], ferris: [fwBox] })
  St.getOnFerris('fw1', 5, 'p1')
  const askMsg = St.playgroundNetOut()
  assert.ok(askMsg && Array.isArray(askMsg.fwu) && askMsg.fwu.length === 1)
  assert.deepEqual(askMsg.fwu[0], ['fw1', 5, '2:p1'])

  fresh()
  St.setPlaygroundRole('owner', 1)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], ferris: [fwBox] })
  St.receivePlaygroundNet(2, askMsg, false)
  assert.equal(St.ferrisWheelsSeen()[0].run.riders[5], '2:p1')
  const ownerMsg = St.playgroundNetOut()
  assert.ok(ownerMsg && ownerMsg.fw && ownerMsg.fw.length === 1)

  fresh()
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], ferris: [fwBox] })
  St.receivePlaygroundNet(1, ownerMsg, true)
  const riding = St.ferrisRiddenBy('p1')
  assert.ok(riding && riding.box.id === 'fw1' && riding.cabinIndex === 2 && riding.slot === 1)
})

test('Roller coaster defaults, presets, 360° clothoid loop inversion, piece stamping and walkable colliders', () => {
  const el = Lay.createElement('rollercoaster', 1500, 300)
  assert.equal(el.kind, 'rollercoaster')
  assert.equal(el.w, Rc.COASTER_BOX.w)
  assert.equal(el.h, Rc.COASTER_BOX.h)
  assert.equal(el.params.rollercoaster.cars, 4)
  assert.equal(el.params.rollercoaster.style, 'wooden')
  assert.equal(el.params.rollercoaster.mode, 'auto')
  assert.equal(el.params.rollercoaster.closed, true)
  assert.equal(Lay.ELEMENT_DEFS.rollercoaster.group, 'Parquinho')
  assert.equal(Lay.ELEMENT_DEFS.rollercoaster.resizable, true)

  const clamped = Rc.normalizeCoaster({
    style: 'bogus',
    mode: 'bogus',
    cars: 99,
    liftSpeed: 9999,
    boostSpeed: 10,
    gravity: 5000,
    laps: 99,
    boardDelay: -2,
    riderInfluence: 200,
    manualResponse: 1,
    cameraZoomOut: 99,
    cameraFollowCar: 200,
    cameraLookAhead: 999,
    cameraSmooth: 99,
    nodes: [{ x: 0, y: 0.5, seg: 'bad' }, { x: 0.5, y: 0.2, seg: 'lift' }, { x: 1, y: 0.8, seg: 'brake' }],
  })
  assert.equal(clamped.style, 'wooden')
  assert.equal(clamped.mode, 'auto')
  assert.equal(clamped.cars, 6)
  assert.equal(clamped.liftSpeed, 360)
  assert.equal(clamped.boostSpeed, 360)
  assert.equal(clamped.gravity, 1200)
  assert.equal(clamped.laps, 5)
  assert.equal(clamped.boardDelay, 0)
  assert.equal(clamped.riderInfluence, 100)
  assert.equal(clamped.manualResponse, 10)
  assert.equal(clamped.cameraZoomOut, 70)
  assert.equal(clamped.cameraFollowCar, 100)
  assert.equal(clamped.cameraLookAhead, 320)
  assert.equal(clamped.cameraSmooth, 4)
  assert.equal(clamped.nodes[0].seg, 'station', 'normalize guarantees at least one station segment')

  // Default coaster is a complete showcase circuit: station + lift + boost + round 360° loop + airtime hills + brake
  assert.equal(el.params.rollercoaster.loopShape, 'round')
  const defSegs = new Set(el.params.rollercoaster.nodes.map(n => n.seg))
  assert.ok(defSegs.has('station') && defSegs.has('lift') && defSegs.has('boost') && defSegs.has('brake'), 'default circuit showcases all track segment kinds')
  const defTrack = Rc.buildCoasterTrack(el, el.params.rollercoaster)
  const defFront = defTrack.samples.filter(s => !s.inBack)
  assert.ok(defFront.some(s => s.tx < -0.9), 'default coaster includes a genuine 360° upside-down loop')

  // Round loop ring is geometrically circular (width ≈ height), whereas teardrop is narrower & taller
  const roundRing = Rc.makeLoopRing(500, 700, 140, 'round')
  const rW = Math.max(...roundRing.map(p => p.x)) - Math.min(...roundRing.map(p => p.x))
  const rH = Math.max(...roundRing.map(p => p.y)) - Math.min(...roundRing.map(p => p.y))
  assert.ok(Math.abs(rW - rH) <= 2, `round 360° loop should be circular (${rW}x${rH})`)
  const tearRing = Rc.makeLoopRing(500, 700, 140, 'teardrop')
  const tW = Math.max(...tearRing.map(p => p.x)) - Math.min(...tearRing.map(p => p.x))
  const tH = Math.max(...tearRing.map(p => p.y)) - Math.min(...tearRing.map(p => p.y))
  assert.ok(tW < tH * 0.85, `teardrop loop should be taller than wide (${tW}x${tH})`)

  // Live loop reshaping morphs round <-> teardrop in place without losing nodes or drifting radius
  const world = Rc.coasterWorldNodes(el, el.params.rollercoaster.nodes)
  const morphedTear = Rc.reshapeCoasterLoops(world, 'teardrop')
  assert.equal(morphedTear.length, world.length)
  const morphedBack = Rc.reshapeCoasterLoops(morphedTear, 'round')
  assert.equal(morphedBack.length, world.length)
  for (let i = 0; i < world.length; i++) {
    assert.ok(Math.abs(morphedBack[i].x - world[i].x) <= 3 && Math.abs(morphedBack[i].y - world[i].y) <= 3, `node ${i} should round-trip without drift`)
  }

  // Double-loop preset produces upside-down apexes AND two-sided wire colliders on loop ceilings
  const loopPre = Rc.coasterPreset('loop', 'round')
  const loopBox = { x: 100, y: 0, w: loopPre.w, h: loopPre.h }
  const loopTrack = Rc.buildCoasterTrack(loopBox, loopPre.params)
  const frontSamples = loopTrack.samples.filter(s => !s.inBack)
  assert.ok(frontSamples.some(s => s.tx < -0.9), '360° loop must invert track tangent cleanly at the apex')
  assert.ok(loopTrack.samples.some(s => s.inBack), 'closed circuit builds a 2.5D rear return track')

  const col = Rc.coasterColliders(loopBox.w, loopBox.h, loopPre.params)
  assert.ok(col.floors.length >= 2, 'station + upright track runs are walkable floors')
  assert.ok(col.wires.length >= 2, 'double-loop preset creates two inverted loop ceiling wires')
  for (const seg of [...col.floors, ...col.wires]) {
    for (const [, y] of seg) assert.ok(y <= loopBox.h - 4, `collider point y=${y} must stay above box bottom`)
  }

  // Piece stamping + box refitting adds round 9-node loop + runout (+10 nodes) and keeps valid spline
  const stamped = Rc.stampCoasterPiece(world, world.length - 1, 'loop', 'round')
  assert.ok(stamped && stamped.nodes.length === world.length + 10)
  const fitted = Rc.fitCoaster(stamped.nodes)
  assert.ok(fitted.w > el.w && fitted.nodes.length === stamped.nodes.length)
})

test('Roller coaster physics: auto laps, gravity/lift/boost, shuttle rollback, knockback, launches and online sync', () => {
  // 1. Auto cycle on default complete showcase track (with round 360° loop): idle -> boarding -> running -> clears loop -> parks
  const pre = Rc.coasterPreset('complete', 'round')
  const box = { x: 200, y: 0, w: pre.w, h: pre.h }
  const pAuto = { ...pre.params, mode: 'auto', boardDelay: 0.5, laps: 1, liftSpeed: 260 }
  const track = Rc.buildCoasterTrack(box, pAuto)
  const run = Rc.newCoasterRun(pAuto, track)
  assert.equal(run.phase, 'idle')
  run.riders[0] = '0:p1'
  Rc.coasterStep(run, pAuto, track, 0.1)
  assert.equal(run.phase, 'boarding')
  for (let i = 0; i < 10; i++) Rc.coasterStep(run, pAuto, track, 0.1)
  assert.equal(run.phase, 'running')

  let sawFastDrop = false
  let sawInvertedLoop = false
  let sawRearReturn = false
  for (let i = 0; i < 60 * 35; i++) {
    Rc.coasterStep(run, pAuto, track, 1 / 60)
    const pt = Rc.sampleCoasterTrack(track, run.s)
    if (run.v > 650) sawFastDrop = true
    if (!pt.inBack && pt.tx < -0.85) sawInvertedLoop = true
    if (pt.inBack) sawRearReturn = true
    if (run.phase === 'idle' && i > 60) break
  }
  assert.ok(sawFastDrop, 'gravity + boost on the first drop should accelerate the train strongly')
  assert.ok(sawInvertedLoop, 'train should smoothly clear the upside-down top of the default 360° loop')
  assert.ok(sawRearReturn, 'closed coaster should traverse the 2.5D rear return track back into the station')
  assert.equal(run.phase, 'idle', 'auto cycle should park cleanly back at the station after configured laps')

  // 2. Open shuttle preset: launches forward through boost, climbs spike and reverses backward cleanly
  const shPre = Rc.coasterPreset('shuttle')
  const shBox = { x: 0, y: 0, w: shPre.w, h: shPre.h }
  const shParams = { ...shPre.params, mode: 'always', boostSpeed: 1050 }
  const shTrack = Rc.buildCoasterTrack(shBox, shParams)
  const shRun = Rc.newCoasterRun(shParams, shTrack)
  let sawForward = false
  let sawReverse = false
  for (let i = 0; i < 60 * 12; i++) {
    Rc.coasterStep(shRun, shParams, shTrack, 1 / 60)
    if (shRun.v > 600) sawForward = true
    if (shRun.v < -250) { sawReverse = true; break }
  }
  assert.ok(sawForward && sawReverse, 'shuttle coaster should launch forward and reverse back after climbing spike')

  // 3. Train knockback & Jump vs Usar (E) launches
  const fastCars = Rc.coasterCarPoses(track, pAuto, track.frontLen * 0.45, 700)
  const hit = Rc.coasterHitVelocity(fastCars[0], fastCars[0].x + 12, fastCars[0].y)
  assert.ok(Math.abs(hit.vx) >= 480 && hit.vy <= -240, 'moving coaster car shoves non-seated characters strongly')
  const vJump = Rc.coasterJumpVelocity(fastCars[0])
  const vUse = Rc.coasterDismountVelocity(fastCars[0])
  assert.ok(Math.abs(vJump.vx) > Math.abs(vUse.vx), 'Jump throws harder horizontally than E')
  assert.ok(vJump.vy < vUse.vy, 'Jump pops higher than E')

  // 4. Online sync: follower boards car 2, owner grants & broadcasts state
  fresh()
  const rcBox = { id: 'rc1', x: 200, y: 0, w: pre.w, h: pre.h, params: pAuto }
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], coasters: [rcBox] })
  St.getOnCoaster('rc1', 2, 'p1')
  const askMsg = St.playgroundNetOut()
  assert.ok(askMsg && Array.isArray(askMsg.rcu) && askMsg.rcu.length === 1)
  assert.deepEqual(askMsg.rcu[0], ['rc1', 2, '2:p1'])

  fresh()
  St.setPlaygroundRole('owner', 1)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], coasters: [rcBox] })
  St.receivePlaygroundNet(2, askMsg, false)
  assert.equal(St.coastersSeen()[0].run.riders[2], '2:p1')
  const ownerMsg = St.playgroundNetOut()
  assert.ok(ownerMsg && ownerMsg.rc && ownerMsg.rc.length === 1)

  fresh()
  St.setPlaygroundRole('follower', 2)
  St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], coasters: [rcBox] })
  St.receivePlaygroundNet(1, ownerMsg, true)
  const riding = St.coasterRiddenBy('p1')
  assert.ok(riding && riding.box.id === 'rc1' && riding.carIndex === 2)
})

test('going online or dropping: riders keep their seats under the new pid, a follower asks for its own again, ghosts leave', () => {
  const swBox = { id: 'sw1', x: 0, y: 0, w: 400, h: 300, params: Pg.defaultSwing() }
  const sfBox = { id: 'sf1', x: 800, y: -900, w: Sf.STARFLYER_BOX.w, h: Sf.STARFLYER_BOX.h, params: Sf.defaultStarFlyer() }
  const fwBox = { id: 'fw1', x: 3000, y: -500, w: Fw.FERRIS_BOX.w, h: Fw.FERRIS_BOX.h, params: Fw.defaultFerris() }
  const rcBox = { id: 'rc1', x: 6000, y: 0, w: Rc.COASTER_BOX.w, h: Rc.COASTER_BOX.h, params: Rc.defaultCoaster() }
  const set = () => St.setPlaygroundElements({ swings: [swBox], seesaws: [], slides: [], monkeys: [], flyers: [sfBox], ferris: [fwBox], coasters: [rcBox] })
  const sit = () => { fresh(); set(); St.getOnSwing('sw1', 0, 'p1', -1); St.getOnStarFlyer('sf1', 3, 'p2'); St.getOnFerris('fw1', 2, 'p3'); St.getOnCoaster('rc1', 1, 'p4') }
  const seated = () => [St.swingRiddenBy('p1'), St.starFlyerRiddenBy('p2'), St.ferrisRiddenBy('p3'), St.coasterRiddenBy('p4')].map(Boolean)
  sit(); assert.deepEqual(seated(), [true, true, true, true])
  St.setPlaygroundRole('owner', 4)
  assert.deepEqual(seated(), [true, true, true, true]); assert.equal(St.starFlyersSeen()[0].run.pilot, '4:p2')
  St.receivePlaygroundNet(7, { u: [['sw1', 1, '7:p1', 1]] }, false)
  assert.equal(St.swingsSeen()[0].seats[1].rider, '7:p1')
  St.setPlaygroundRole('local', -1)
  assert.deepEqual(seated(), [true, true, true, true]); assert.equal(St.swingsSeen()[0].seats[1].rider, null, 'the other browser is gone')
  // joining somebody's lobby: the owner gives the seats
  St.setPlaygroundRole('follower', 2)
  assert.deepEqual(seated(), [false, false, false, false])
  const ask = St.playgroundNetOut()
  assert.deepEqual([ask.u, ask.fu, ask.fwu, ask.rcu], [[['sw1', 0, '2:p1', -1]], [['sf1', 3, '2:p2']], [['fw1', 2, '2:p3']], [['rc1', 1, '2:p4']]])
  fresh(); set(); St.setPlaygroundRole('owner', 1); St.receivePlaygroundNet(2, ask, false)
  assert.equal(St.swingsSeen()[0].seats[0].rider, '2:p1'); assert.equal(St.coastersSeen()[0].run.riders[1], '2:p4')
})

test('online Star Flyer: a released key reaches the owner', () => {
  const sfBox = { id: 'sf1', x: 800, y: -900, w: Sf.STARFLYER_BOX.w, h: Sf.STARFLYER_BOX.h, params: { ...Sf.defaultStarFlyer(), mode: 'always' } }
  fresh(); St.setPlaygroundRole('follower', 2); St.setPlaygroundElements({ swings: [], seesaws: [], slides: [], monkeys: [], flyers: [sfBox] })
  St.starFlyersSeen()[0].run.riders[3] = '2:p1'
  St.inputStarFlyer('p1', { steer: 1, climb: 0, boost: true }); assert.deepEqual(St.playgroundNetOut().fi, [['2:p1', 1, 1]])
  St.inputStarFlyer('p1', { steer: 0, climb: 0, boost: false }); assert.deepEqual(St.playgroundNetOut().fi, [['2:p1', 0, 0]])
})
