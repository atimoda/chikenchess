const test = require('node:test'), assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const B = loadTs('lib/chicken/beast-gait.ts')

const RAD = Math.PI / 180
// the joints of a leg from the rig's turns: knee, hock and the paw's joint, from the hip's line at the ground
function joints(l, shift) {
  const [thigh, shank, foot] = B.beastLegAngles(l, shift), a = (90 + thigh) * RAD, b = a + shank * RAD, c = b + foot * RAD
  const knee = [30 * Math.cos(a), -88 + shift + 30 * Math.sin(a)], hock = [knee[0] + 32 * Math.cos(b), knee[1] + 32 * Math.sin(b)]
  return { knee, hock, paw: [hock[0] + 40 * Math.cos(c), hock[1] + 40 * Math.sin(c)] }
}
const WALKS = ['pig', 'fox'].flatMap(kind => ['walk', 'run', 'crouch'].map(id => [kind, id]))

test('the paw that is down goes back with the ground: it neither slides nor sinks', () => {
  for (const [kind, id] of WALKS) for (const speed of [120, 400, 900]) {
    const step = B.beastStep(kind, id, speed), ground = p => step.cycle * p
    let from = null
    for (let i = 0; i <= 60; i++) {
      // the flat part of the step: the heel leaves after it, turning over the tip
      const p = i / 60 * step.duty * 0.58, leg = B.beastGait(kind, id, p, step).F
      assert.equal(leg.y, 0)
      from ??= leg.x + ground(p)
      assert.ok(Math.abs(leg.x + ground(p) - from) < 0.01, `${kind} ${id} slides at ${speed}`)
    }
  }
})
test('every leg reaches its paw, with the knee ahead and the hock behind it', () => {
  for (const [kind, id] of WALKS) for (let i = 0; i < 48; i++) {
    const pose = B.beastGait(kind, id, i / 48)
    for (const k of ['F', 'B']) {
      const l = pose[k], j = joints(l, pose.drop), line = j.hock[0] * (j.knee[1] + 88 - pose.drop) / (j.hock[1] + 88 - pose.drop)
      assert.ok(Math.hypot(j.paw[0] - l.x, j.paw[1] + 4 + l.y) < 1.2, `${kind} ${id} ${k} at ${i}: paw off by ${Math.hypot(j.paw[0] - l.x, j.paw[1] + 4 + l.y)}`)
      assert.ok(j.knee[0] >= line - 0.5, `${kind} ${id} ${k} at ${i}: the knee bends back`)
      assert.ok(-4 - l.y <= 0.01, 'no paw under the ground')
    }
  }
})
test('hurried, the steps get longer instead of faster and faster; arms swing against the legs', () => {
  for (const [kind, id] of WALKS) {
    const rate = v => v / B.beastStep(kind, id, v).cycle
    assert.ok(rate(1200) < rate(400) * 2.2)
    const ahead = B.beastGait(kind, id, 0), behind = B.beastGait(kind, id, 0.5)
    assert.ok(ahead.F.x > behind.F.x && ahead.armF.a < behind.armF.a && ahead.armB.a > behind.armB.a)
  }
})
test('Ken walks, runs, jumps and stops with moving legs and arms, and leans back to brake', t => {
  const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
  const e = jumpEngine(t, { width: 9000, look: LOOK_ART.breedLook('raposa-vermelha') })
  const lean = () => Number(e.transforms.body.match(/rotate\(([-\d.]+)/)[1])
  e.tick(30)
  e.key('right', true); e.key('run', true); e.tick(60)
  const legs = new Set(); for (let i = 0; i < 12; i++) { e.tick(); legs.add(e.transforms.legFront) }
  assert.ok(legs.size > 10, 'the thigh moves every frame')
  assert.ok(lean() > 8, 'leaning into the run')
  e.key('right', false); e.key('run', false)
  let back = 0; for (let i = 0; i < 40; i++) { e.tick(); back = Math.min(back, lean()) }
  assert.ok(back < -5, `leans back to stop (${back})`)
  e.tick(60); assert.ok(Math.abs(lean()) < 2, 'and stands up again')
  e.engine.hurt(20, 99999); e.tick(4)
  assert.ok(lean() < -5, 'a blow from ahead bends him back')
  e.tick(30); assert.ok(Math.abs(lean()) < 2)
})
