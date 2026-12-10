const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const A = loadTs('lib/pigchicken/avatar-anchor.ts')

const box = { l: 0, r: 800, t: 60, b: 600 }, home = { x: 771, y: 81 }, R = 17
const run = (at, p, seconds, h = home) => { for (let i = 0; i < seconds * 60; i++) at = A.stepAvatar(at, h, p, box, R, 1 / 60); return at }

test('on the screen the avatar rests at its place in the corner, with no arrow', () => {
  const at = A.stepAvatar(undefined, home, { x: 400, y: 300 }, box, R, 1 / 60)
  assert.deepEqual({ x: at.x, y: at.y, out: at.out, arrow: at.arrow, rest: at.rest }, { x: 771, y: 81, out: false, arrow: 0, rest: true })
  // at rest it stays on its place when the place moves (a resize, the inventory row dragged), with no glide
  const moved = A.stepAvatar(at, { x: 500, y: 120 }, { x: 400, y: 300 }, box, R, 1 / 60)
  assert.deepEqual([moved.x, moved.y, moved.rest], [500, 120, true])
})

test('off the screen it glides to the edge on the side of the character, the arrow towards them', () => {
  const p = { x: -300, y: 400 }
  const first = A.stepAvatar(A.stepAvatar(undefined, home, { x: 400, y: 300 }, box, R, 1 / 60), home, p, box, R, 1 / 60)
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
  const out = run(undefined, { x: -40, y: 300 }, 1)
  assert.equal(out.out, true)
  // just inside the edge is not back yet
  assert.equal(A.stepAvatar(out, home, { x: A.AVATAR_FOLLOW.back - 1, y: 300 }, box, R, 1 / 60).out, true)
  const coming = A.stepAvatar(out, home, { x: A.AVATAR_FOLLOW.back + 1, y: 300 }, box, R, 1 / 60)
  assert.equal(coming.out, false)
  assert.equal(coming.rest, false)
  // and once in, leaving takes crossing the edge itself
  assert.equal(A.stepAvatar(coming, home, { x: 2, y: 300 }, box, R, 1 / 60).out, false)
  const back = run(coming, { x: 200, y: 300 }, 1.5)
  assert.deepEqual({ x: back.x, y: back.y, arrow: back.arrow, rest: back.rest }, { x: 771, y: 81, arrow: 0, rest: true })
})

test('a new avatar starts where it belongs, and a frame of no time does not move it', () => {
  const at = A.stepAvatar(undefined, home, { x: 1500, y: 300 }, box, R, 1 / 60)
  assert.deepEqual([at.x, at.y, at.out, at.arrow], [800 - R - A.AVATAR_FOLLOW.margin, 300, true, 1])
  const mid = A.stepAvatar(at, home, { x: 400, y: 300 }, box, R, 1 / 60)
  const same = A.stepAvatar(mid, home, { x: 400, y: 300 }, box, R, 0)
  assert.deepEqual([same.x, same.y], [mid.x, mid.y])
})
