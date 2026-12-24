// The Espada de esgrima (lib/pigchicken/fencing.ts): the thrusts go straight and the point does more; Atirar parries
// and opens the answer; held, it lunges; and the same through the online Pátio.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, SPORTS_IDS, RACK_ITEM_IDS, isStaff, itemsFileProblem, itemsDefaultsFile, itemsOver } = loadTs('lib/pigchicken/items.ts')
const F = loadTs('lib/pigchicken/fencing.ts')
const S = loadTs('lib/pigchicken/swing.ts')
const A = loadTs('lib/pigchicken/net-acts.ts')
const { heldItemPose } = loadTs('lib/pigchicken/held-pose.ts')
const { ITEM_SVG } = loadTs('lib/pigchicken/art.ts')

const DT = 0.01
const still = (x = 0) => ({ x, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 })
function step(c, input = {}, angle = 0) {
  c.step(DT, c.body, { x: c.body.x, y: c.body.y }, { x: c.body.x, y: c.body.y }, angle,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], 1000, () => {}, { peckOrigin: { x: c.body.x, y: c.body.y }, lunge: (vx, vy) => c.lunges.push([vx, vy]) })
}
const run = (c, s, input = {}, angle = 0) => { for (let t = 0; t < s - 1e-9; t += DT) step(c, input, angle) }
function holding(change = () => {}) {
  const set = structuredClone(DEFAULT_ITEMS)
  change(set.epee)
  const c = createCombat()
  c.body = still(); c.lunges = []
  c.setMusicOut({ note: () => {}, hold: () => null, drum: () => {} })
  c.setItems(set); c.give('epee'); step(c, { slot: 1 })
  return { c, d: set.epee }
}
const press = c => step(c, { fire: true, firePressed: true })
const lunge = (c, s, angle = 0) => { step(c, { fire: true, firePressed: true }, angle); run(c, s, { fire: true }, angle); step(c, {}, angle) }
const foe = (c, x, y = 30, hp = 500) => { const t = { id: 900 + c.targets.length, kind: 'alien', home: 0, x, y, w: 40, h: 60, hp, maxHp: hp, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', state: 'idle' } }; c.targets.push(t); return t }
const said = (c, text) => c.texts.some(t => t.text === text)

test('the Espada de esgrima is a sports staff on the racks, with its own numbers in the defaults file', () => {
  const d = DEFAULT_ITEMS.epee
  assert.ok(SPORTS_IDS.includes('epee') && RACK_ITEM_IDS.includes('epee') && isStaff(d) && d.fencing && ITEM_SVG.epee)
  assert.equal(DEFAULT_ITEMS.bat.fencing, false)
  const file = itemsDefaultsFile(DEFAULT_ITEMS)
  assert.equal(itemsFileProblem(file), null)
  for (const k of ['tipBonus', 'parryTime', 'parryArc', 'riposteTime', 'riposteBonus', 'guardSpeed', 'lungeSpeed', 'flecheMult']) assert.equal(file.epee[k], d[k], k)
  assert.equal(itemsOver({ epee: { lungeSpeed: 900 } }).epee.lungeSpeed, 900)
  assert.deepEqual(itemsOver({ epee: { combo: d.combo } }).epee.combo, d.combo, 'the thrusts are kept when saved')
})

test('a thrust touches what its line meets, and only within its reach', () => {
  const box = { l: 100, r: 140, t: -30, b: 30 }
  assert.equal(F.thrustContact(0, 0, 0, 200, box, 0), 100)
  assert.equal(F.thrustContact(0, 0, 0, 90, box, 0), null)
  assert.equal(F.thrustContact(0, 0, Math.PI, 200, box, 0), null)
  assert.equal(F.thrustContact(0, -60, 0, 200, box, 0), null)
  assert.equal(F.thrustContact(120, 0, 1, 200, box, 0), 0)
})

test('the arm comes in, shoots out and comes back; the disengage goes under the line and lands on it', () => {
  const at = (kind, t) => S.swingPose({ kind, t, time: 1, angle: 0, arc: 0.5, dir: 1, range: 100 })
  assert.ok(at('thrust', 0.24).reach < 40, 'pulled in'); assert.equal(at('thrust', 0.4).reach, 100); assert.equal(at('thrust', 0.4).angle, 0)
  assert.ok(at('disengage', 0.22).angle > 0.25, 'the point goes under'); assert.equal(at('disengage', 0.4).angle, 0)
  assert.equal(at('thrust', 1).blend, 0)
})

test('Golpe goes through the phrase: thrust, disengage, beat, long thrust', () => {
  const { c, d } = holding()
  const kinds = []
  for (let i = 0; i < 4; i++) { step(c, { melee: true }); kinds.push(c.swing.kind); run(c, d.meleeTime * 2) }
  assert.deepEqual(kinds, ['thrust', 'disengage', 'up', 'thrust'])
})

test('the quick thrust stops on the nearest, the lunge goes through both, and the point does more than up close', () => {
  const hit = (x, fn) => { const { c, d } = holding(); const t = foe(c, x); fn(c); run(c, 0.4); return { lost: 500 - t.hp, c, d } }
  const golpe = c => step(c, { melee: true })
  const near = hit(50, golpe), far = hit(150, golpe)
  assert.equal(near.lost, near.d.meleeDamage)
  assert.ok(Math.abs(far.lost - far.d.meleeDamage * far.d.tipBonus) < 1e-6)
  assert.ok(said(far.c, 'Toque!') && !said(near.c, 'Toque!'))
  const pair = fn => { const { c } = holding(); const a = foe(c, 80), b = foe(c, 140); fn(c); run(c, 0.4); return [a.hp < 500, b.hp < 500] }
  assert.deepEqual(pair(golpe), [true, false])
  assert.deepEqual(pair(c => lunge(c, 1)), [true, true])
  const { c } = holding(); const over = foe(c, 120, -40); step(c, { melee: true }); run(c, 0.4)
  assert.equal(over.hp, 500, 'above the line, nothing')
})

test('a tap of Atirar only parries; held longer it lunges, further with the charge and running', () => {
  const tap = holding(); press(tap.c)
  assert.ok(tap.c.parryPose !== null)
  run(tap.c, 0.08, { fire: true }); step(tap.c)
  assert.equal(tap.c.swing, null); assert.equal(tap.c.lunges.length, 0)
  run(tap.c, tap.d.parryTime); assert.equal(tap.c.parryPose, null)

  const { c, d } = holding(); press(c); run(c, 0.1, { fire: true })
  assert.equal(c.footwork, d.guardSpeed)
  lunge(c, d.parryTime + d.heavyCharge + 0.05)
  assert.equal(c.footwork, 1)
  assert.ok(c.swing.heavy && c.swing.kind === 'thrust')
  const push = (s, body = {}, angle = 0) => { const h = holding(); Object.assign(h.c.body, body); lunge(h.c, s, angle); return h.c.lunges[0] }
  const full = d.parryTime + d.heavyCharge + 0.05
  assert.ok(Math.abs(push(full)[0] - d.lungeSpeed) < 1); assert.ok(push(d.parryTime + 0.05)[0] < d.lungeSpeed * 0.6)
  assert.ok(Math.abs(push(full, { state: 'run', vx: 400 })[0] - d.lungeSpeed * d.flecheMult) < 1, 'the flecha')
  assert.ok(Math.abs(push(full, { state: 'run', vx: -400 })[0] - d.lungeSpeed) < 1, 'running away from the aim it is a plain lunge')
  assert.ok(push(full, {}, Math.PI)[0] < 0)
})

// two players, the épée in p1's wing; got: what each one took
function duel(change) {
  const { c, d } = holding(change), got = { p1: [], p2: [] }
  const actor = (id, l) => ({ id, box: { l, r: l + 40, t: -40, b: 60 }, push: (x, y, dmg) => got[id].push(dmg) })
  c.setBlastActors([actor('p1', -20), actor('p2', 120)]); c.setPvp(true)
  return { c, d, got }
}
const blowAt = (x, over = {}) => ({ k: 'sw', s: 0, a: x > 0 ? Math.PI : 0, ar: 1, rg: 80, re: 160, tm: 0.04, w: 0, d: 1, kd: 'down', tr: [9, '#ffffff', 0.1, 0, 1], ox: x, oy: 0, dm: 20, pu: 100, ...over })

test('the parry stops a blow from the front, not one from behind nor a disengage, and only while it is up', () => {
  const take = (act, before) => { const { c, got } = duel(); before(c); c.addRemoteActs([act], 7); run(c, 0.1, { fire: true }); return { hit: got.p1.length, c } }
  assert.equal(take(blowAt(100), () => {}).hit, 1)
  const ok = take(blowAt(100), press)
  assert.equal(ok.hit, 0); assert.ok(ok.c.riposte && said(ok.c, 'Parada!')); assert.ok(ok.c.sounds.some(s => s.kind === 'clash'))
  assert.equal(take(blowAt(-100), press).hit, 1)
  assert.equal(take(blowAt(100, { kd: 'disengage' }), press).hit, 1)
  assert.equal(take(blowAt(100), c => { press(c); run(c, 0.4, { fire: true }) }).hit, 1, 'too late')
})

test('the answer to a parry does more, once; a parry that caught nothing makes her wait', () => {
  const { c, d, got } = duel()
  press(c); c.addRemoteActs([blowAt(100)], 7); run(c, 0.1, { fire: true }); step(c)
  assert.ok(c.riposte)
  step(c, { melee: true }); assert.equal(c.riposte, false); run(c, 0.4)
  assert.ok(Math.abs(got.p2[0] - d.meleeDamage * d.riposteBonus * (F.isTipTouch(120 - F.THRUST_WIDTH, c.def().meleeRange + d.length) ? d.tipBonus : 1)) < 1e-6)
  assert.ok(said(c, 'Resposta!'))
  const empty = holding(); press(empty.c); run(empty.c, empty.d.parryTime + 0.03); press(empty.c)
  assert.equal(empty.c.parryPose, null)
  step(empty.c); run(empty.c, F.PARRY_MISS); press(empty.c); assert.ok(empty.c.parryPose !== null)
})

test('the parry sends a bullet back to whoever fired it', () => {
  const { c, got } = duel()
  press(c); step(c, { fire: true })
  c.bullets.push({ x: 110, y: 0, vx: -1500, vy: 0, dist: 0, damage: 12, pierce: 0, hits: new Set(), size: 2, drop: 0, range: 10000, item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, by: 'p2' })
  run(c, 0.15, { fire: true })
  assert.equal(got.p1.length, 0); assert.deepEqual(got.p2, [12]); assert.ok(c.riposte)
})

test('another item in the wing or empty hands end the parry and the answer', () => {
  const { c } = duel(); press(c); c.addRemoteActs([blowAt(100)], 7); run(c, 0.1, { fire: true }); assert.ok(c.riposte)
  step(c, { deselect: true }); step(c)
  assert.ok(!c.riposte && c.parryPose === null && c.footwork === 1)
})

test('online: the thrust, its point and the parry go out; a thrust lands on its line there', () => {
  const { c, d } = holding(); c.setNetOn(true)
  step(c, { melee: true })
  const act = c.netActs.find(o => o.act.k === 'sw').act
  const clean = A.cleanAct({ ...act, s: 0 }, DEFAULT_ITEMS)
  assert.equal(clean.kd, 'thrust'); assert.equal(clean.tp, d.tipBonus); assert.equal(A.swingOfAct(clean).kind, 'thrust')
  run(c, 0.5); press(c); step(c, { fire: true })
  const hp = c.liveActs('p1').find(a => a.k === 'hp')
  assert.ok(hp.pr > 0 && A.cleanAct({ ...hp, s: 0 }, DEFAULT_ITEMS).pr === hp.pr)
  const { c: o, got } = duel()
  o.addRemoteActs([{ ...clean, ox: -150, oy: 0, a: 0 }], 9); run(o, 0.3)
  assert.equal(got.p1.length, 1); assert.equal(got.p2.length, 0)
  assert.ok(Math.abs(got.p1[0] - d.meleeDamage * d.tipBonus) < 0.01)
})

test('the point stays forward on guard, and the parry takes the blade across', () => {
  const { c, d } = holding()
  const a = () => heldItemPose(c, 0, null, 1).staff
  assert.equal(a().angle, d.staffAngle)
  press(c); run(c, 0.08, { fire: true }); assert.ok(a().angle < -50)
  run(c, 1.2, { fire: true }); assert.ok(Math.abs(a().angle) < 15); assert.ok(a().x < d.staffX - 20, 'the hand drawn back')
})

test('a drag straight out is a thrust drawn by hand: no turn is added, and the point does more', () => {
  const { c, d } = holding(), t = foe(c, 150)
  const path = S.sketchPath([0, 1, 2, 3].map(i => ({ t: i * 0.03, a: 0, x: 60 + i * 60, y: 0 })), d.meleeRange + d.length, false, d.drawnMinArc)
  assert.ok(path && !path.expanded && path.a.every(a => Math.abs(a) < 1e-6))
  step(c, { melee: true, meleePath: path }); run(c, 0.4)
  assert.ok(Math.abs(500 - t.hp - d.meleeDamage * d.tipBonus) < 1e-6)
})

test('the parry stops a zombie\'s teeth and opens the answer', () => {
  const bitten = parry => {
    const { c } = holding(d => { d.parryTime = 60 }); let hurt = 0
    c.setHurt(() => { hurt++ })
    c.spawnZombies(0, 0, 1, { l: -400, r: 400 })
    const z = c.targets.find(t => t.kind === 'zombie')
    for (let i = 0; i < 3000 && !hurt && !c.riposte; i++) {
      const angle = z.x >= c.body.x ? 0 : Math.PI
      step(c, parry ? { fire: true, firePressed: i === 0 } : {}, angle)
    }
    return { hurt, riposte: c.riposte }
  }
  assert.equal(bitten(false).hurt, 1)
  assert.deepEqual(bitten(true), { hurt: 0, riposte: true })
})
