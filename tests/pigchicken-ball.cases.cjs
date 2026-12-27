// The Quadra de futebol and its ball (lib/pigchicken/football.ts, football-store.ts): how it bounces and rolls, the
// blows and the bodies that move it, the goals, the scoreboard's life, and the same match online.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const F = loadTs('lib/pigchicken/football.ts')
const S = loadTs('lib/pigchicken/football-store.ts')
const { houseRooms, elementRoom, atDoor, withinRoom, roomShotWalls } = loadTs('lib/pigchicken/house-rooms.ts')
const { normalizeElement, createElement, layoutBoxes } = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const court = (x = 0) => normalizeElement({ ...createElement('court', 0, 0), id: 'q', x, y: 290 })
const shape = F.courtShape(court(), F.defaultCourt()), place = F.courtPlace(shape)
const floor = shape.room.b - F.BALL_R, mid = 950
const run = (b, seconds, p = place, each) => { let goals = 0; for (let t = 0; t < seconds; t += 1 / 60) { const n = F.stepBall(b, p, 1 / 60); if (n.goal) goals++; each?.(b) } return goals }

test('a ball falls, bounces lower each time and lies still on the floor', () => {
  const b = F.newBall(mid, 500), tops = []
  let last = b.vy
  run(b, 8, place, x => { if (last < 0 && x.vy >= 0) tops.push(x.y); last = x.vy })
  assert.ok(tops.length >= 3 && tops[0] > 500, 'the first bounce is lower than the drop')
  for (let i = 1; i < 3; i++) assert.ok(tops[i] > tops[i - 1])
  assert.ok(F.ballRests(b) && Math.abs(b.y - floor) < 0.01)
})

test('a blow sends it the way it went; downward against the floor it bounces and goes up', () => {
  const lying = () => ({ ...F.newBall(mid, floor), ground: true })
  const flat = lying(); F.strikeBall(flat, 0, 10, 200)
  assert.ok(flat.vx > 400 && Math.abs(flat.vy) < 1)
  const up = F.newBall(mid, floor); F.strikeBall(up, -Math.PI / 4, 10, 200); run(up, 0.2)
  assert.ok(up.y < floor - 40 && up.x > mid + 40)
  const down = lying(); F.strikeBall(down, Math.PI / 4, 10, 200)
  let top = floor; run(down, 0.6, place, b => { top = Math.min(top, b.y) })
  assert.ok(top < floor - 60, 'it went up after the floor'); assert.ok(down.x > mid + 60)
  const soft = F.newBall(mid, floor), hard = F.newBall(mid, floor)
  F.strikeBall(soft, 0, 2, 50); F.strikeBall(hard, 0, 60, 600)
  assert.ok(hard.vx > soft.vx)
})

test('a body that walks into it moves it a little, and it stops by itself', () => {
  const b = F.newBall(mid, floor), body = { x: mid - 70, y: shape.room.b, vx: 260, vy: 0, scale: 1 }
  let moved = false
  for (let i = 0; i < 40 && !moved; i++) { body.x += body.vx / 60; moved = F.touchBall(b, body) }
  assert.ok(moved && b.vx > 260 && b.vx < 700)
  run(b, 8)
  assert.equal(b.vx, 0); assert.ok(b.x > mid + 60 && b.x < shape.goals[1].line, `${b.x}`)
})

test('it never leaves the court, however hard it is hit', () => {
  for (let k = 0; k < 24; k++) {
    const b = F.newBall(mid, floor - 100)
    for (let n = 0; n < 4; n++) { F.strikeBall(b, k * Math.PI / 12 + n, 400, 900); run(b, 1, place, x => assert.ok(x.x >= shape.room.l && x.x <= shape.room.r && x.y >= shape.room.t && x.y <= shape.room.b)) }
  }
})

test('under the crossbar it is a goal, once; it waits in the net and rolls back. Over it, it is not', () => {
  const g = shape.goals[1], b = F.newBall(mid, floor)
  F.strikeBall(b, 0, 60, 500)
  assert.equal(run(b, 1.4), 1)
  assert.ok(b.x > g.line, 'in the net')
  assert.equal(run(b, 5), 0, 'coming out is no goal')
  assert.ok(b.x < g.line - F.BALL_R && b.goal === 0 && F.ballRests(b))
  F.strikeBall(b, 0, 60, 500); assert.equal(run(b, 1), 1, 'and it can go in again')
  const over = F.newBall(g.line - 200, g.bar - 150); over.vx = 500
  assert.equal(run(over, 0.4), 0)
  assert.equal(run(over, 6), 0, 'what falls on the net rolls off it')
  assert.ok(over.x < g.line)
  const left = F.newBall(mid, floor); F.strikeBall(left, Math.PI, 60, 500); assert.equal(run(left, 1.4), 1)
})

test('outside, it rolls on the Pátio and bounces on its platforms and walls', () => {
  const out = { l: 0, r: 4000, t: -2000, b: 930, boxes: [{ l: 1000, r: 1300, t: 600, b: 632, solid: true, shots: false }, { l: 2000, r: 2100, t: 700, b: 930, solid: true, shots: true }] }
  const on = F.newBall(1150, 400); run(on, 6, out)
  assert.ok(Math.abs(on.y - (600 - F.BALL_R)) < 0.1 && F.ballRests(on))
  const wall = F.newBall(1700, 909); wall.vx = 900; run(wall, 1, out)
  assert.ok(wall.x < 2000 - F.BALL_R + 0.1 && wall.vx < 0)
})

test('the court is a room like a house: in and out by its gate, its fence stops what is fired inside', () => {
  const el = court(1000), [room] = houseRooms([el])
  assert.ok(room && room.court && !room.dome)
  const gate = { x: (room.door.l + room.door.r) / 2, y: 930, scale: 1 }
  assert.ok(atDoor(room, gate)); assert.ok(!atDoor(room, { ...gate, x: gate.x + 400 }))
  assert.ok(withinRoom(room, { ...gate, y: room.room.t + 5 }))
  const ball = normalizeElement({ ...createElement('ball', 0, 0), x: 1900, y: 888 })
  assert.equal(elementRoom([room], ball), 'q'); assert.equal(elementRoom([room], { ...ball, x: 100 }), null)
  assert.equal(roomShotWalls(room).boxes.length, 3)
  // from outside, only the net on top holds what falls
  const boxes = layoutBoxes([el]); assert.equal(boxes.length, 1); assert.equal(boxes[0].t, el.y); assert.equal(boxes[0].shots, false)
})

const env = { place: room => (room === 'q' ? place : null), bodies: [], editing: false }
const open = () => { S.resetFootball(); S.setFootballRole('local'); S.setFootball([{ id: 'b', x: mid, y: floor, room: 'q' }], [{ id: 'q', shape, life: 200 }]) }
const steps = s => { for (let t = 0; t < s; t += 1 / 60) S.stepFootball(1 / 60, env) }

test('the score counts for the side that attacks, and the scoreboard starts it again when its life ends', () => {
  open()
  S.kickBall('b', 0, 60, 500); steps(6)
  S.kickBall('b', 0, 60, 500); steps(6)
  S.kickBall('b', Math.PI, 60, 500); steps(3)
  assert.deepEqual(S.courtsSeen()[0].score, [2, 1])
  assert.ok(S.takeFootballNews().filter(n => n.kind === 'goal').length === 3)
  assert.ok(S.courtsSeen()[0].hitT > 10, 'its life is not seen until it is hit')
  S.hitScoreboard('q', 120)
  assert.equal(S.courtsSeen()[0].hp, 80); assert.equal(S.courtsSeen()[0].hitT, 0); assert.deepEqual(S.courtsSeen()[0].score, [2, 1])
  S.hitScoreboard('q', 90)
  assert.deepEqual(S.courtsSeen()[0].score, [0, 0]); assert.equal(S.courtsSeen()[0].hp, 200)
})

test('every weapon reaches the ball and the scoreboard through the game\'s own hits', () => {
  const combat = createCombat(), hits = []
  combat.addButton(400, 200, 'football:b', 60, 60); combat.targets.at(-1).struck = h => hits.push(h)
  combat.explode?.(340, 170, 200, 50)
  combat.targets.at(-1).struck({ damage: 5, push: 10, angle: 1, x: 0, y: 0 })
  assert.ok(hits.length >= 1 && !combat.pressed.length)
})

test('online: a player elsewhere kicks, the owner decides the goal, and everyone sees the same score', () => {
  // (one module: the two browsers take turns, what each says kept between them)
  open(); S.setFootballRole('follower')
  S.kickBall('b', 0, 60, 500); S.hitScoreboard('q', 30)
  const said = JSON.parse(JSON.stringify(S.footballNetOut()))
  assert.equal(said.b[0][0], 'b'); assert.deepEqual(said.h, [['q', 30]])
  assert.equal(S.footballNetOut(), null, 'only what its players did')
  open(); S.setFootballRole('owner')
  S.receiveFootballNet(said, false)
  assert.equal(S.courtsSeen()[0].hp, 170); assert.ok(S.ballsSeen()[0].ball.vx > 500)
  steps(2)
  assert.deepEqual(S.courtsSeen()[0].score, [1, 0])
  const all = JSON.parse(JSON.stringify(S.footballNetOut()))
  open(); S.setFootballRole('follower')
  S.receiveFootballNet(all, false); assert.deepEqual(S.courtsSeen()[0].score, [0, 0], 'only the owner is believed')
  S.receiveFootballNet(all, true)
  assert.deepEqual(S.courtsSeen()[0].score, [1, 0]); assert.equal(S.courtsSeen()[0].hp, 170)
  assert.ok(Math.abs(S.ballsSeen()[0].ball.x - all.b[0][1]) < 1)
  for (const bad of [null, 5, { b: [[1, 2]] }, { b: [['b', NaN, 0, 0, 0]] }, { c: [['q', 'x', 1, 1]] }]) S.receiveFootballNet(bad, true)
  S.resetFootball(); S.setFootballRole('local')
})
