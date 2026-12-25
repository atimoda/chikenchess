// The Casa de ópera with the real chicken in it (no browser): the way in, the stair and the gold line, the boxes, the
// climbing, and the walls and ceilings nobody goes through.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const O = loadTs('lib/pigchicken/opera.ts')
const { ZOMBIE_REACH } = loadTs('lib/pigchicken/enemies.ts')

const LEFT = 700, KEYS = ['left', 'right', 'up', 'down', 'crouch', 'jump', 'run']
/** The building with its floor on the ground: `at` gives where she is, in px from its left side and over its floor. */
function enter(t) {
  const { engine, tick, key } = jumpEngine(t, { width: 5400, height: 1700 })
  const { groundY } = engine.getMotionState(), top = groundY - O.OPERA_SIZE.h
  const shape = (id, outline, more = {}) => {
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]), l = Math.min(...xs), t = Math.min(...ys)
    return { el: { dataset: { chickenId: id, chickenNearby: '', chickenHard: '', chickenShape: outline.map(([x, y]) => `${(x - l).toFixed(2)},${(y - t).toFixed(2)}`).join(' '), ...more } }, rect: rect(LEFT + l, top + t, Math.max(...xs) - l, Math.max(...ys) - t) }
  }
  const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height })
  const lines = O.operaLines(), whole = rect(LEFT + O.OPERA_AWNING.l, top, O.OPERA_SIZE.w - O.OPERA_AWNING.l, O.OPERA_SIZE.h)
  const parts = [
    shape('op:shell', O.operaShellOutline(), { chickenShut: '' }), shape('op:stage', O.operaStageOutline()),
    { el: { dataset: { chickenId: 'op:floors', chickenNearby: '', chickenLine: lines.hung, chickenWalls: lines.sides, chickenWire: '' } }, rect: whole },
    { el: { dataset: { chickenId: 'op:pedestal', chickenNearby: '', chickenLine: lines.plain } }, rect: whole },
  ]
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => parts)
  engine.setBounds({ lo: 0, hi: 5400 })
  const at = () => { const s = engine.getMotionState(); return { x: s.x - LEFT, high: groundY - s.y, state: s.state, grounded: s.grounded } }
  const free = () => KEYS.forEach(k => key(k, false))
  return {
    at, key, free, tick,
    put(x, high, face = 1) { free(); engine.placeAt(LEFT + x, groundY - high, face); tick(2) },
    /** Holds these keys for so many seconds, or until `done`. */
    hold(keys, seconds, done = () => false) {
      free(); keys.forEach(k => key(k, true))
      for (let i = 0; i < seconds * 60; i++) { tick(); if (done(at())) break }
      free(); return at()
    },
  }
}

test('from the street one walks in and under the stair to the hall, and Up with the direction takes the stair', t => {
  const her = enter(t)
  her.put(-160, 0)
  const hall = her.hold(['right'], 6, p => p.x > 1100)
  assert.ok(hall.x > 1100 && hall.high < 1, `in the hall, on its floor (${hall.x | 0}, ${hall.high | 0})`)
  her.put(380, 0)
  const up = her.hold(['right', 'up'], 8, p => p.x > 1100)
  assert.ok(up.x > 1100 && Math.abs(up.high - O.OPERA_LEDGE.high) < 1, `on the gold line (${up.x | 0}, ${up.high | 0})`)
  // and on along it, straight to the stage
  const stage = her.hold(['right'], 14, p => p.x > 2900)
  assert.ok(stage.x > 2900 && Math.abs(stage.high - O.OPERA_STAGE.h) < 1, `on the stage (${stage.x | 0}, ${stage.high | 0})`)
})

test('a jump towards the stair lands on it, and it is walked down again to the floor', t => {
  const her = enter(t)
  her.put(380, 0)
  her.hold(['right', 'jump'], 0.4)
  const on = her.hold(['right'], 4, p => p.x > 760)
  assert.ok(Math.abs(on.high - O.OPERA_LEDGE.high) < 1, `up the stair after the jump (${on.x | 0}, ${on.high | 0})`)
  const down = her.hold(['left'], 5, p => p.x < 340)
  assert.ok(down.x < 340 && down.high < 1, `back on the floor (${down.x | 0}, ${down.high | 0})`)
})

test('no zombie of the hall or of the stage bites whoever is on the gold line, and the boxes are over it', () => {
  assert.ok(O.OPERA_LEDGE.high - O.OPERA_STAGE.h > ZOMBIE_REACH.y)
  assert.ok(O.OPERA_PARAPET.high > O.OPERA_BRACKET.high && O.OPERA_BRACKET.high > O.OPERA_LEDGE.high)
})

test('from the gold line she gets on a box with plain jumps, by its bracket', t => {
  const her = enter(t)
  for (const { x } of O.OPERA_BOXES) {
    her.put(x + 20, O.OPERA_LEDGE.high + 2)
    // (jump and jump again: on the bracket, then on the rail)
    const climb = goal => { for (let i = 0; i < 9 && !(her.at().grounded && her.at().high > goal - 1); i++) { her.hold(['jump'], 0.2); her.hold([], 0.06); if (her.at().grounded) continue; if (i % 3 === 2) her.hold([], 1, p => p.grounded) } return her.hold([], 1, p => p.grounded) }
    const plate = climb(O.OPERA_BRACKET.high)
    assert.ok(Math.abs(plate.high - O.OPERA_BRACKET.high) < 1, `on the bracket (${plate.high | 0})`)
    const rail = climb(O.OPERA_PARAPET.high)
    assert.ok(Math.abs(rail.high - O.OPERA_PARAPET.high) < 1, `on the rail (${rail.high | 0})`)
  }
})

test('the walls are climbed up to the ceilings, inside and out', t => {
  const her = enter(t)
  her.put(905, O.OPERA_GATES.divider - 40)
  her.hold(['up', 'jump'], 0.25)
  const vault = her.hold(['left', 'up'], 6, p => p.x > 1200 && p.high > 700)
  assert.ok(vault.x > 1200 && vault.high > 700, `hanging from the vault (${vault.x | 0}, ${vault.high | 0})`)
  her.put(3440, O.OPERA_STAGE.h + O.OPERA_GATES.stage + 60)
  const loft = her.hold(['right', 'up'], 8, p => p.x < 3300)
  assert.ok(loft.high > 900, `up the tower, under its roof (${loft.x | 0}, ${loft.high | 0})`)
  her.put(3620, 400, -1)
  const roof = her.hold(['left', 'up'], 8, p => p.x < 3540)
  assert.ok(Math.abs(roof.high - (O.OPERA_SIZE.h - O.OPERA_WALLS.loft[0])) < 1, `on the tower's roof (${roof.x | 0}, ${roof.high | 0})`)
})

test('the roofs are walked from the street side to the tower, over the copper', t => {
  const her = enter(t)
  her.put(100, O.OPERA_SIZE.h - O.OPERA_WALLS.roof[0] + 40)
  const top = her.hold(['right'], 14, p => p.x > 1700)
  assert.ok(top.grounded && Math.abs(top.high - (O.OPERA_SIZE.h - O.operaShell(top.x))) < 6, `on the shell (${top.x | 0}, ${top.high | 0})`)
  const tower = her.hold(['right'], 14, p => p.x > 2570)
  assert.ok(tower.x > 2570 && tower.grounded, `at the tower's wall (${tower.x | 0}, ${tower.high | 0})`)
})

test('whatever she does inside, she only leaves by the two doors', t => {
  const her = enter(t), front = O.OPERA_WALLS.front[1], back = O.OPERA_WALLS.back[0]
  let seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const starts = [[200, 2], [600, 300], [1000, 2], [1750, 300], [1750, 700], [2500, 500], [2900, 90], [3300, 600]]
  let left = 0
  for (const [x, high] of starts) {
    her.put(x, high)
    for (let i = 0; i < 45; i++) {
      const was = her.at(), keys = [rnd() < 0.5 ? 'left' : 'right', ...(rnd() < 0.55 ? ['up'] : []), ...(rnd() < 0.6 ? ['jump'] : []), ...(rnd() < 0.3 ? ['run'] : [])]
      const p = her.hold(keys, 0.15 + rnd() * 0.5, p => {
        if (p.x < front || p.x > back) return true
        // (climbing she is counted by her feet, on the wall or the ceiling itself)
        assert.ok(p.high <= Math.max(O.operaCeiling(p.x - 3), O.operaCeiling(p.x + 3)) + 2, `through the ceiling at ${p.x | 0}, ${p.high | 0} (${keys})`)
        return false
      })
      if (p.x < front) { assert.ok(p.high <= O.OPERA_GATES.front + 2, `through the front wall at ${p.high | 0} from ${was.x | 0}, ${was.high | 0}`); left++; her.put(x, high) }
      else if (p.x > back) { assert.ok(p.high <= O.OPERA_STAGE.h + O.OPERA_GATES.stage + 2, `through the back wall at ${p.high | 0}`); left++; her.put(x, high) }
    }
  }
  assert.ok(left > 0, 'the doors are open')
})
