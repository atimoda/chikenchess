// Where every instrument's note goes against the reticle: the barrel line through the cursor (aimThrough), a held note
// that stays on it with the aim still, and a note alone on a chord instrument. docs/mechanics/patio/held-items.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS } = loadTs('lib/pigchicken/items.ts')
const { AIM_NEAR, aimThrough } = loadTs('lib/pigchicken/aim.ts')
const { slideBend, steerBend, bendVelocity } = loadTs('lib/pigchicken/sustain-note.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const DEG = Math.PI / 180
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e

// an item held as the engine holds it: turned round its pivot, on her mouth or shoulder, mirrored when she faces left
const SHOULDER = { x: 0, y: 0 }, MOUTH = { x: 32, y: -38 }, SCALE = 0.6
const rig = (d, face) => {
  const at = d.pivotAt === 'mouth' ? { x: MOUTH.x * face, y: MOUTH.y } : SHOULDER
  const point = (a, x, y) => {
    const px = (x - d.pivotX) * SCALE, py = (y - d.pivotY) * SCALE * face
    return { x: at.x + px * Math.cos(a) - py * Math.sin(a), y: at.y + px * Math.sin(a) + py * Math.cos(a) }
  }
  return { at, point, line: (a, muzzle) => (muzzle ? point(a, d.muzzleX, d.muzzleY) : point(a, d.pivotX, d.pivotY)) }
}

test('every instrument shoots through the cursor, at every height and distance, on both sides', () => {
  for (const id of INSTRUMENT_IDS) {
    const d = DEFAULT_ITEMS[id]
    const arm = Math.hypot(d.muzzleX - d.pivotX, d.muzzleY - d.pivotY) * SCALE
    for (const face of [1, -1]) for (let el = -80; el <= 80; el += 20) for (const far of [AIM_NEAR + 0.01, 2, 3, 8]) {
      const r = rig(d, face), dir = face > 0 ? el * DEG : Math.PI - el * DEG
      const target = { x: r.at.x + Math.cos(dir) * arm * far, y: r.at.y + Math.sin(dir) * arm * far }
      const a = aimThrough(target, Math.atan2(target.y, target.x), r.line), m = r.line(a, true)
      const off = Math.atan2(target.y - m.y, target.x - m.x) - a
      assert.ok(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 1e-6, `${id} at ${el}°, ${far} arms, facing ${face}: ${off / DEG}°`)
    }
  }
})

test('a cursor almost on her never swings a bell round, and the turn is continuous on the way in', () => {
  for (const id of ['sax', 'iberian', 'elgar']) {
    const r = rig(DEFAULT_ITEMS[id], 1), max = Math.asin(1 / AIM_NEAR)
    let last = null
    for (let dist = 200; dist > 1; dist--) {
      const a = aimThrough({ x: r.at.x + dist, y: r.at.y }, 0, r.line)
      assert.ok(Math.abs(a) <= max + 1e-9, `${id} ${dist}px`)
      if (last !== null) assert.ok(Math.abs(a - last) < 3 * DEG, `${id} jumps at ${dist}px`)
      last = a
    }
  }
})

test('a small bend does not steer a held note, a whole one does in full; by the edge a hair\'s move bends little', () => {
  assert.equal(steerBend(0.25), 0); assert.equal(steerBend(-0.2), 0)
  assert.equal(steerBend(1), 1); assert.equal(steerBend(-2), -2)
  assert.ok(steerBend(0.5) > 0 && steerBend(0.5) < 0.5)
  assert.deepEqual(bendVelocity(100, 0, 0.2), { vx: 100, vy: 0 })
  // (her breathing moves the reach by about 0.006)
  for (const r0 of [0.3, 0.6, 0.9, 0.95, 0.99, 1]) for (const by of [0.006, -0.006]) assert.equal(steerBend(slideBend(r0, r0 + by)), 0, `${r0}`)
})

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = (fire, pressed) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, moves: { run: false, crouch: false, brood: false, jump: false, walk: false } })
const go = (c, fire, pressed, angle, b = body) => c.step(0.016, b, { x: 0, y: -40 }, { x: 20, y: -40 }, angle, input(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })

test('the Violão: a note alone goes right where she aims, its cone shut; a chord still fans out round the aim', () => {
  for (const angle of [0, -0.6, 2.5]) for (let k = 0; k < 10; k++) {
    const c = createCombat()
    c.give('guitar'); c.setAimReach(0.5, 'point')
    go(c, false, false, angle); go(c, true, true, angle)
    const b = c.bullets.find(x => x.note)
    assert.ok(b && near(Math.cos(Math.atan2(b.vy, b.vx) - angle), 1), `${angle}`)
    assert.equal(c.spread(body), 0)
  }
  const c = createCombat(), low = { ...body, state: 'crouch' }
  c.give('guitar'); c.setAimReach(0.5, 'point')
  go(c, false, false, 0, low)
  assert.ok(c.spread(low) > 0)
})

test('the Trombone: the lips\' flip to another partial never leaves a pitch that is not a number', () => {
  const c = createCombat(), pitches = [], out = m => { pitches.push(m); return { setPitch: p => { pitches.push(p) }, setVolume() {}, setMute() {}, stop() {} } }
  c.setItems({ ...DEFAULT_ITEMS, trombone: { ...DEFAULT_ITEMS.trombone, quantize: false } })
  c.setMusicOut({ note() {}, hold: (_v, m) => out(m), drum() {} })
  c.give('trombone'); c.setAimReach(0.2, 'point')
  for (let k = 0; k < 10; k++) go(c, false, false, 0)
  go(c, true, true, 0)
  // (a new partial on every frame, then still)
  for (let k = 0; k < 12; k++) go(c, true, false, (k % 2 ? -1 : 1) * 0.5)
  const flipped = pitches.length
  for (let k = 0; k < 5; k++) go(c, true, false, 0.5)
  assert.ok(pitches.length > 6 && pitches.every(Number.isFinite), 'every pitch a number')
  assert.ok(pitches.length > flipped, 'and it settles on the slide\'s pitch after the flip')
})
