// The Trator com caçamba (lib/pigchicken/tractor.ts, tractor-store.ts): its params, its shape, how it drives by
// itself and driven, the events that start it (the Pátio opening, the match, someone in the trailer), the wheel
// asked of the owner online and the mirrors of the others.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const T = loadTs('lib/pigchicken/tractor.ts')
const St = loadTs('lib/pigchicken/tractor-store.ts')
const Lay = loadTs('lib/pigchicken/layout.ts')

const BOX = { id: 'tr1', x: 1000, y: 630, w: T.TRACTOR_BOX.w, h: T.TRACTOR_BOX.h }
const LIM = { min: -1000, max: 4000 }
const run = (r, p, seconds, steer = 0) => { for (let i = 0; i < seconds * 60; i++) T.tractorStep(r, p, LIM, 1 / 60, steer) }
const fresh = () => { St.resetTractors(); St.setTractorRole('local', -1) }

test('the params read clean; the element is in the palette at its fixed size and lands with its defaults', () => {
  const d = T.defaultTractor()
  assert.deepEqual(d, T.TRACTOR_DEFAULTS); assert.notEqual(d, T.TRACTOR_DEFAULTS)
  assert.equal(d.start, 'off'); assert.equal(d.trigger, 'none'); assert.equal(d.drive, true)
  for (const k of Object.keys(T.TRACTOR_RANGES)) { const r = T.TRACTOR_RANGES[k]; assert.ok(d[k] >= r.min && d[k] <= r.max, k); assert.ok(T.TRACTOR_LABELS[k], k) }
  const n = T.normalizeTractor({ start: 'idle', trigger: 'match', speed: 5000, delay: -3, end: 'nope', gather: 1, flip: true })
  assert.equal(n.start, 'idle'); assert.equal(n.trigger, 'match'); assert.equal(n.speed, T.TRACTOR_RANGES.speed.max); assert.equal(n.delay, 0)
  assert.equal(n.end, 'idle', 'an unknown end is the default'); assert.equal(n.gather, false, 'only a boolean counts'); assert.equal(n.flip, true)
  assert.deepEqual(T.normalizeTractor(null), d)
  const el = Lay.createElement('tractor', 500, 500)
  assert.deepEqual(el.params.tractor, d)
  assert.equal(el.w, T.TRACTOR_BOX.w); assert.equal(el.h, T.TRACTOR_BOX.h)
  assert.equal(Lay.ELEMENT_DEFS.tractor.entity, true)
  const back = Lay.normalizeElement({ ...el, params: { tractor: { trigger: 'riders', speed: 330 } } })
  assert.equal(back.params.tractor.trigger, 'riders'); assert.equal(back.params.tractor.speed, 330)
})

test('the shape: the trailer keeps its riders between its walls, the cab is on the side it faces', () => {
  const c = T.tractorColliders(false), f = T.tractorColliders(true)
  // the floor between the walls is the outline's lowest inner edge; mirrored, the trailer is on the other side
  assert.equal(c.trailer.x, T.TRAILER.l); assert.equal(f.trailer.x, T.TRACTOR_BOX.w - T.TRAILER.r)
  assert.equal(c.trailer.poly.length, 8)
  for (const [x, y] of [...c.trailer.poly, ...f.trailer.poly]) { assert.ok(x >= 0 && x <= c.trailer.w); assert.ok(y >= 0 && y <= c.trailer.h) }
  const seat = T.driverSeat(BOX, false, 0), seatF = T.driverSeat(BOX, true, 0)
  assert.ok(seat.x > BOX.x + T.TRAILER.r, 'facing right, the cab is right of the trailer'); assert.equal(seat.face, 1)
  assert.ok(seatF.x < BOX.x + BOX.w - T.TRAILER.r, 'facing left, left of it'); assert.equal(seatF.face, -1)
  const inside = T.trailerInside(BOX, false, 0)
  assert.ok(T.inTrailer(BOX, false, 0, { x: (inside.l + inside.r) / 2, y: inside.floor }))
  assert.ok(!T.inTrailer(BOX, false, 0, { x: (inside.l + inside.r) / 2, y: BOX.y + BOX.h }), 'on the floor under it is not in it')
  assert.ok(T.inTrailer(BOX, false, 300, { x: (inside.l + inside.r) / 2 + 300, y: inside.floor }), 'it goes with the tractor')
  assert.ok(T.atTractorCab(BOX, false, 0, { x: seat.x, y: BOX.y + BOX.h }))
  assert.ok(!T.atTractorCab(BOX, false, 0, { x: BOX.x + 100, y: BOX.y + BOX.h }), 'by the trailer it does not offer the wheel')
  const spots = T.trailerSpots(BOX, false, 0, 4)
  assert.equal(spots.length, 4)
  for (const s of spots) assert.ok(s.x > inside.l && s.x < inside.r && s.y < inside.floor)
})

test('Andando automático: speeds up, brakes and stops at the end of the way, then does what `end` says', () => {
  const p = { ...T.defaultTractor(), distance: 1200, speed: 300 }
  const r = T.newTractorRun(p)
  assert.equal(r.mode, 'off')
  T.armTractor(r, p)
  assert.equal(r.mode, 'idle', 'the event turns it on'); assert.equal(r.wait, p.delay)
  run(r, p, p.delay - 0.1)
  assert.equal(r.mode, 'idle', 'it waits the delay'); assert.equal(r.off, 0)
  run(r, p, 0.5)
  assert.equal(r.mode, 'auto'); assert.ok(r.vx > 0 && r.vx <= p.speed)
  run(r, p, 2)
  assert.ok(r.vx <= p.speed + 1e-9, 'never faster than its speed')
  run(r, p, 10)
  assert.equal(r.off, 1200); assert.equal(r.vx, 0); assert.equal(r.mode, 'idle', 'stops on')
  // back: it drives back to its place
  const b = T.newTractorRun({ ...p, end: 'back' }); T.armTractor(b, { ...p, end: 'back' }); run(b, { ...p, end: 'back' }, 30)
  assert.equal(b.off, 0); assert.equal(b.mode, 'idle')
  // off: it turns off where it stopped
  const o = T.newTractorRun({ ...p, end: 'off' }); T.armTractor(o, { ...p, end: 'off' }); run(o, { ...p, end: 'off' }, 30)
  assert.equal(o.off, 1200); assert.equal(o.mode, 'off')
  // up to the end of the Pátio (distance 0), and the other way when it faces left
  const w = T.newTractorRun(p); T.armTractor(w, { ...p, distance: 0 }); run(w, { ...p, distance: 0 }, 60)
  assert.equal(w.off, LIM.max)
  const l = T.newTractorRun(p); T.armTractor(l, { ...p, flip: true }); run(l, { ...p, flip: true }, 60)
  assert.equal(l.off, LIM.min, 'facing left it drives left, never past the wall')
})

test('Dirigido: left and right drive it, letting go brakes; nobody else gets in, and getting out leaves it on', () => {
  const p = T.defaultTractor()
  const r = T.newTractorRun(p)
  assert.ok(T.canDrive(r, p))
  assert.ok(!T.canDrive(r, { ...p, drive: false }), 'unless the Editar says it is not driven')
  T.enterTractor(r, '-1:p1')
  assert.equal(r.mode, 'drive'); assert.ok(!T.canDrive(r, p), 'one driver at a time')
  run(r, p, 2, 1)
  assert.ok(r.off > 300); assert.equal(Math.round(r.vx), p.driveSpeed)
  run(r, p, 2, 0)
  assert.equal(r.vx, 0, 'no direction: it brakes to a stop')
  const at = r.off
  run(r, p, 1, -1)
  assert.ok(r.off < at, 'left drives back')
  T.armTractor(r, p)
  assert.equal(r.wait, -1, 'an event does not take the wheel from her')
  T.leaveTractor(r)
  assert.equal(r.driver, null); assert.equal(r.mode, 'idle'); assert.ok(T.canDrive(r, p))
  // while it drives by itself, nobody gets in
  const a = T.newTractorRun(p); T.armTractor(a, { ...p, delay: 0 }); run(a, p, 0.2)
  assert.equal(a.mode, 'auto'); assert.ok(!T.canDrive(a, p))
})

test('the look: off is still and quiet, on it shakes and smokes, more as it goes', () => {
  assert.equal(T.tractorShake('off', 1.23), 0); assert.equal(T.smokeRate('off', 0), 0)
  const shakes = Array.from({ length: 50 }, (_, i) => T.tractorShake('idle', i / 50))
  assert.ok(shakes.some(v => v !== 0) && shakes.every(v => Math.abs(v) <= 2), 'a little shake')
  assert.ok(T.smokeRate('idle', 0) > 0); assert.ok(T.smokeRate('drive', 400) > T.smokeRate('idle', 0))
})

test('the events: the Pátio opening, the match going "Valendo!", someone in the trailer; the Modo editor holds it', () => {
  fresh()
  const noMatch = { match: null, riders: () => 0 }
  St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: { ...T.defaultTractor(), trigger: 'open', delay: 0 } }])
  St.stepTractors(1 / 60, noMatch); St.stepTractors(1 / 60, noMatch)
  assert.equal(St.tractorsSeen()[0].mode, 'auto', 'Ao abrir o Pátio')
  // the Modo editor: back at its place as the Pátio opens; out of it, the Pátio opens again
  St.stepTractors(1 / 60, { ...noMatch, editing: true })
  assert.equal(St.tractorsSeen()[0].off, 0); assert.equal(St.tractorsSeen()[0].mode, 'off')
  St.stepTractors(1 / 60, noMatch); St.stepTractors(1 / 60, noMatch)
  assert.equal(St.tractorsSeen()[0].mode, 'auto')

  // the match: a match already on when the Pátio opens is no event; a new one takes it back to its place and
  // "Valendo!" starts it; the players of the match go into its trailer
  fresh(); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: { ...T.defaultTractor(), trigger: 'match', gather: true, delay: 0 } }])
  St.stepTractors(1 / 60, { match: { phase: 'playing', round: 3 }, riders: () => 0 })
  assert.equal(St.tractorsSeen()[0].mode, 'off'); assert.equal(St.takeTractorGather(), null)
  St.stepTractors(1 / 60, { match: { phase: 'idle', round: 3 }, riders: () => 0 })
  St.stepTractors(1 / 60, { match: { phase: 'countdown', round: 4 }, riders: () => 0 })
  assert.equal(St.takeTractorGather()?.id, 'tr1', 'the match began: its players go into the trailer')
  assert.equal(St.takeTractorGather(), null, 'said once')
  assert.equal(St.tractorsSeen()[0].mode, 'off', 'the countdown does not start it')
  St.stepTractors(1 / 60, { match: { phase: 'playing', round: 4 }, riders: () => 0 })
  St.stepTractors(1 / 60, { match: { phase: 'playing', round: 4 }, riders: () => 0 })
  assert.equal(St.tractorsSeen()[0].mode, 'auto', 'Valendo!')

  // someone in the trailer, at its place: it goes; it does not go again until it is back and someone gets in
  fresh(); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: { ...T.defaultTractor(), trigger: 'riders', delay: 0, distance: 100 } }])
  let riders = 0
  const env = { match: null, riders: () => riders }
  St.stepTractors(1 / 60, env)
  assert.equal(St.tractorsSeen()[0].mode, 'off')
  riders = 2
  St.stepTractors(1 / 60, env); St.stepTractors(1 / 60, env)
  assert.equal(St.tractorsSeen()[0].mode, 'auto')
  for (let i = 0; i < 600; i++) St.stepTractors(1 / 60, env)
  assert.equal(St.tractorsSeen()[0].off, 100); assert.equal(St.tractorsSeen()[0].mode, 'idle')
})

test('the wheel: Usar gets her in (offline at once; a follower asks the owner), Usar or Pular gets her out', () => {
  fresh(); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: T.defaultTractor() }])
  St.getInTractor('tr1', 'p1')
  assert.equal(St.drivenBy('p1')?.box.id, 'tr1'); assert.equal(St.drivenBy('p1').mode, 'drive')
  St.getInTractor('tr1', 'p2')
  assert.equal(St.drivenBy('p2'), null, 'one driver')
  St.steerTractor('p1', 1)
  for (let i = 0; i < 60; i++) St.stepTractors(1 / 60, { match: null, riders: () => 0 })
  assert.ok(St.tractorsSeen()[0].off > 100)
  St.getOutOfTractor('p1')
  assert.equal(St.drivenBy('p1'), null); assert.equal(St.tractorsSeen()[0].mode, 'idle')

  // online: the owner (pid 1) moves it and says so; a follower (pid 2) asks for the wheel, gets it, drives it and
  // says where it is; the owner passes it on
  fresh(); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: T.defaultTractor() }])
  St.setTractorRole('follower', 2)
  St.getInTractor('tr1', 'p1')
  assert.equal(St.drivenBy('p1'), null, 'not until the owner says so')
  const ask = St.tractorNetOut()
  assert.deepEqual(ask.u, [['tr1', '2:p1']])
  // the owner's side
  St.resetTractors(); St.setTractorRole('owner', 1); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: T.defaultTractor() }])
  St.receiveTractorNet(3, ask, false)
  assert.equal(St.tractorsSeen()[0].driver, null, 'an ask in another browser’s name is not taken')
  St.receiveTractorNet(2, ask, false)
  assert.equal(St.tractorsSeen()[0].driver, '2:p1')
  const said = St.tractorNetOut()
  assert.equal(said.l[0][4], '2:p1')
  // the driver's browser says where it drove it: the owner glides there
  St.receiveTractorNet(2, { l: [['tr1', 250, 300, 4, '2:p1']] }, false)
  for (let i = 0; i < 30; i++) St.stepTractors(1 / 60, { match: null, riders: () => 0 })
  assert.ok(St.tractorsSeen()[0].off > 200)
  St.receiveTractorNet(3, { l: [['tr1', 900, 0, 1, '']] }, false)
  assert.equal(St.tractorsSeen()[0].driver, '2:p1', 'only the driver’s browser moves it')
  St.receiveTractorNet(2, { l: [['tr1', 400, 0, 1, '']] }, false)
  assert.equal(St.tractorsSeen()[0].driver, null); assert.equal(St.tractorsSeen()[0].off, 400, 'she got out: it is the owner’s again')
  // a driver whose browser left: the wheel is free
  St.receiveTractorNet(2, { u: [['tr1', '2:p1']] }, false)
  assert.equal(St.tractorsSeen()[0].driver, '2:p1')
  St.stepTractors(1 / 60, { match: null, riders: () => 0, present: pid => pid !== 2 })
  assert.equal(St.tractorsSeen()[0].driver, null)

  // the follower's side: the owner gives the wheel to its player, from then on it moves it
  fresh(); St.setTractorRole('follower', 2); St.setTractorWalls(0, 10000)
  St.setTractors([{ ...BOX, params: T.defaultTractor() }])
  St.receiveTractorNet(1, { l: [['tr1', 50, 0, 1, '']] }, true)
  for (let i = 0; i < 60; i++) St.stepTractors(1 / 60, { match: null, riders: () => 0 })
  assert.ok(Math.abs(St.tractorsSeen()[0].off - 50) < 1, 'a mirror glides to where the owner says')
  St.receiveTractorNet(1, { l: [['tr1', 50, 0, 4, '2:p1']] }, true)
  assert.equal(St.drivenBy('p1')?.box.id, 'tr1')
  St.steerTractor('p1', 1)
  for (let i = 0; i < 30; i++) St.stepTractors(1 / 60, { match: null, riders: () => 0 })
  const out = St.tractorNetOut()
  assert.equal(out.l.length, 1); assert.equal(out.l[0][4], '2:p1'); assert.ok(out.l[0][1] > 50)
  St.receiveTractorNet(1, { l: [['tr1', 50, 0, 4, '2:p1']] }, true)
  assert.ok(St.tractorsSeen()[0].off > 50, 'the owner’s late word does not pull back what this browser drives')
  St.getOutOfTractor('p1')
  assert.equal(St.tractorNetOut().l[0][4], '', 'the owner hears the wheel is free')
  St.receiveTractorNet(1, { l: [['tr1', 60, 0, 4, '2:p1']] }, true)
  assert.equal(St.drivenBy('p1'), null, 'a stale word of the owner does not sit her back at the wheel')
  St.receiveTractorNet(1, { l: [['tr1', 'x', 0, 4, '']] }, true)
  St.resetTractors(); St.setTractorRole('local', -1)
})

test('going online keeps the driver; a follower asks again; a new owner does not start "Ao abrir o Pátio" or "riders" anew', () => {
  const env = { match: null, riders: () => 1, present: () => true }, go = n => { for (let i = 0; i < n; i++) St.stepTractors(1 / 60, env) }
  const box = params => ({ ...BOX, params: { ...T.defaultTractor(), delay: 0, distance: 800, ...params } })
  fresh(); St.setTractors([box({})]); St.getInTractor('tr1', 'p1')
  St.setTractorRole('owner', 4); assert.ok(St.drivenBy('p1')); assert.equal(St.tractorsSeen()[0].driver, '4:p1')
  St.setTractorRole('local', -1); assert.ok(St.drivenBy('p1'))
  St.setTractorRole('follower', 2); assert.equal(St.drivenBy('p1'), null); assert.deepEqual(St.tractorNetOut().u, [['tr1', '2:p1']])
  fresh(); St.setTractorRole('owner', 1); St.setTractors([box({})]); St.receiveTractorNet(7, { u: [['tr1', '7:p1']] }, false)
  assert.equal(St.tractorsSeen()[0].driver, '7:p1'); St.setTractorRole('local', -1); assert.equal(St.tractorsSeen()[0].driver, null)
  for (const [trigger, off] of [['open', 300], ['riders', 0]]) {
    fresh(); St.setTractorRole('follower', 2); St.setTractors([box({ trigger })])
    St.receiveTractorNet(1, { l: [['tr1', off, 0, T.TRACTOR_MODES.indexOf('idle'), '']] }, true); go(30)
    St.setTractorRole('owner', 2); go(120)
    assert.equal(St.tractorsSeen()[0].off, off, trigger); assert.equal(St.tractorsSeen()[0].mode, 'idle')
  }
})
