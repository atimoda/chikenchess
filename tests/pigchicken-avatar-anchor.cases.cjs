const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const A = loadTs('lib/pigchicken/avatar-anchor.ts')

// the screen, where the avatar may be at its edge (under a header 60 px tall), its place in the corner
const screen = { l: 0, r: 800, t: 0, b: 600 }, box = { l: 0, r: 800, t: 60, b: 600 }, home = { x: 771, y: 81 }, R = 17
// a character's body, 80 x 120, around (x, y)
const body = (x, y) => ({ l: x - 40, r: x + 40, t: y - 60, b: y + 60 })
const step = (at, p, h = home, dt = 1 / 60) => A.stepAvatar(at, h, body(p.x, p.y), screen, box, R, dt)
const run = (at, p, seconds, h = home) => { for (let i = 0; i < seconds * 60; i++) at = step(at, p, h); return at }

test('on the screen the avatar rests at its place in the corner, with no arrow', () => {
  const at = step(undefined, { x: 400, y: 300 })
  assert.deepEqual({ x: at.x, y: at.y, out: at.out, arrow: at.arrow, rest: at.rest }, { x: 771, y: 81, out: false, arrow: 0, rest: true })
  // at rest it stays on its place when the place moves (a resize, the inventory row dragged), with no glide
  const moved = step(at, { x: 400, y: 300 }, { x: 500, y: 120 })
  assert.deepEqual([moved.x, moved.y, moved.rest], [500, 120, true])
})

test('any part of the character showing counts as on the screen, behind the header too', () => {
  // only a sliver of her at each edge of the screen
  for (const p of [{ x: -38, y: 300 }, { x: 838, y: 300 }, { x: 400, y: -58 }, { x: 400, y: 658 }, { x: -38, y: -58 }]) {
    assert.equal(A.avatarAway(undefined, body(p.x, p.y), screen), false, JSON.stringify(p))
    assert.equal(step(undefined, p).rest, true, JSON.stringify(p))
  }
  // at the top of the screen with most of her behind the header (her middle above its foot): still in the corner
  assert.equal(step(undefined, { x: 300, y: 20 }).rest, true)
  // whole off the screen: away
  for (const p of [{ x: -41, y: 300 }, { x: 841, y: 300 }, { x: 400, y: -61 }, { x: 400, y: 661 }]) assert.equal(A.avatarAway(undefined, body(p.x, p.y), screen), true, JSON.stringify(p))
})

test('off the screen it glides to the edge on the side of the character, the arrow towards them', () => {
  const p = { x: -300, y: 400 }
  const first = step(step(undefined, { x: 400, y: 300 }), p)
  assert.equal(first.out, true)
  assert.equal(first.rest, false)
  assert.ok(first.x < 771 && first.x > 600 && first.arrow > 0 && first.arrow < 1, 'the first frame is only the start of the way')
  const at = run(first, p, 1.5)
  const m = R + A.AVATAR_FOLLOW.margin
  assert.deepEqual([at.x, at.y, at.arrow], [m, 400, 1])
  assert.ok(Math.abs(Math.abs(at.angle) - Math.PI) < 1e-9, 'pointing left')
  // every side, and a corner: always inside the screen, below the header
  for (const [q, want] of [[{ x: 1200, y: 200 }, [800 - m, 200]], [{ x: 300, y: -500 }, [300, 60 + m]], [{ x: 300, y: 900 }, [300, 600 - m]], [{ x: 2000, y: 2000 }, [800 - m, 600 - m]]]) {
    const e = A.edgeSpot(q, box, R)
    assert.deepEqual([e.x, e.y], want)
  }
  // it follows them along the edge
  const lower = run(at, { x: -300, y: 500 }, 1.5)
  assert.deepEqual([lower.x, lower.y], [m, 500])
})

test('back on the screen it returns to the corner; at the very edge it does not flicker', () => {
  const out = run(undefined, { x: -100, y: 300 }, 1)
  assert.equal(out.out, true)
  // still whole off the screen: not back yet
  assert.equal(step(out, { x: -41, y: 300 }).out, true)
  // the first sliver of her on the screen brings it back
  const coming = step(out, { x: -39, y: 300 })
  assert.equal(coming.out, false)
  assert.equal(coming.rest, false)
  // and once back, she has to be a little past the edge for it to leave again
  assert.equal(step(coming, { x: -40 - A.AVATAR_FOLLOW.away + 1, y: 300 }).out, false)
  assert.equal(step(coming, { x: -40 - A.AVATAR_FOLLOW.away - 1, y: 300 }).out, true)
  const back = run(coming, { x: 200, y: 300 }, 1.5)
  assert.deepEqual({ x: back.x, y: back.y, arrow: back.arrow, rest: back.rest }, { x: 771, y: 81, arrow: 0, rest: true })
})

test('a new avatar starts where it belongs, and a frame of no time does not move it', () => {
  const at = step(undefined, { x: 1500, y: 300 })
  assert.deepEqual([at.x, at.y, at.out, at.arrow], [800 - R - A.AVATAR_FOLLOW.margin, 300, true, 1])
  const mid = step(at, { x: 400, y: 300 })
  const same = step(mid, { x: 400, y: 300 }, home, 0)
  assert.deepEqual([same.x, same.y], [mid.x, mid.y])
})

test('the avatars in the corner stay together: the ones that left give their place to the next ones', () => {
  assert.deepEqual(A.stackSlots([false, false, false, false]), [0, 1, 2, 3])
  // the second one left: the third and the fourth move up, and its own row goes under them
  assert.deepEqual(A.stackSlots([false, true, false, false]), [0, 3, 1, 2])
  assert.deepEqual(A.stackSlots([false, true, false, true]), [0, 2, 1, 3])
  assert.deepEqual(A.stackSlots([true, true, true, true]), [0, 1, 2, 3])
  // the first player's left (the camera taken away from them): the others move up...
  assert.deepEqual(A.stackSlots([true, false, false]), [2, 0, 1])
  // ...unless the first player's inventory row is in the stack too (a phone held upright): it stays at the top
  assert.deepEqual(A.stackSlots([true, false, false], true), [0, 1, 2])
  assert.deepEqual(A.stackSlots([true, false, true, false], true), [0, 1, 3, 2])
  // every place is taken once
  for (const away of [[true, false, true], [false, true, true, false], [true]]) for (const keep of [false, true]) assert.deepEqual([...A.stackSlots(away, keep)].sort(), away.map((_, i) => i))
  assert.deepEqual(A.stackSlots([]), [])
})

test('a place in the stack glides to the next one', () => {
  assert.equal(A.easeSlot(undefined, 2, 1 / 60), 2)
  const one = A.easeSlot(2, 1, 1 / 60)
  assert.ok(one < 2 && one > 1.5)
  let v = 2
  for (let i = 0; i < 60; i++) v = A.easeSlot(v, 1, 1 / 60)
  assert.equal(v, 1)
  assert.equal(A.easeSlot(2, 1, 0), 2)
})
