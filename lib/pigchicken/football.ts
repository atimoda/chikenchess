// The Quadra de futebol and the Bola de futebol (docs/mechanics/patio/football.md): the measures of the court (its
// fence, its goals, its scoreboard) and how a ball flies, bounces and rolls. Pure rules, in world units (px, seconds,
// y down). Who is inside the court is house-rooms.ts (it is a room, like a house), what each ball and scoreboard is
// doing now is football-store.ts, the frame's loop components/pigchicken/football-play.ts.
import type { Box } from './combat'
import { landing } from './box-tops'

// ---------- the court ----------

export type CourtParams = {
  gate: number // where the gate's middle is, in % of the court's width
  life: number // the scoreboard's life: at 0 the score starts again
}
export const COURT_SIZE = { w: 1900, h: 640 }
export const COURT_MIN = { w: 1100, h: 480 }
export const COURT_GATE = { min: 20, max: 80, default: 28 }
export const COURT_LIFE = { min: 20, max: 2000, default: 200 }
/** the posts at the sides and the beam on top, and the gate's opening (world px) */
export const COURT_POST = 12
export const GATE_SIZE = { w: 120, h: 236 }
export const GOAL_SIZE = { depth: 130, h: 236, bar: 7 }
export const SCOREBOARD_SIZE = { w: 236, h: 96, drop: 34 }

export const defaultCourt = (): CourtParams => ({ gate: COURT_GATE.default, life: COURT_LIFE.default })
const between = (v: unknown, r: { min: number; max: number; default: number }) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(r.min, Math.min(r.max, v))) : r.default
export function normalizeCourt(raw: unknown): CourtParams {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CourtParams, unknown>>
  return { gate: between(p.gate, COURT_GATE), life: between(p.life, COURT_LIFE) }
}

type Rect = { l: number; t: number; r: number; b: number }
type Seg = [number, number, number, number]
export type CourtShape = {
  room: Rect // the inside, between the posts and under the net on top
  gate: Rect
  goals: { line: number; bar: number; side: -1 | 1 }[] // the left one and the right one: the goal line (x) and the crossbar (y)
  board: Rect
}
/** the court's measures, for its element's box */
export function courtShape(el: { x: number; y: number; w: number; h: number }, p: Pick<CourtParams, 'gate'>): CourtShape {
  const room = { l: el.x + COURT_POST, t: el.y + COURT_POST, r: el.x + el.w - COURT_POST, b: el.y + el.h }
  const cx = el.x + el.w * p.gate / 100, mid = el.x + el.w / 2
  const gh = Math.min(GATE_SIZE.h, el.h - 60), h = Math.min(GOAL_SIZE.h, el.h - 160)
  const bt = room.t + SCOREBOARD_SIZE.drop
  return {
    room,
    gate: { l: cx - GATE_SIZE.w / 2, t: room.b - gh, r: cx + GATE_SIZE.w / 2, b: room.b },
    goals: [{ line: room.l + GOAL_SIZE.depth, bar: room.b - h, side: -1 }, { line: room.r - GOAL_SIZE.depth, bar: room.b - h, side: 1 }],
    board: { l: mid - SCOREBOARD_SIZE.w / 2, t: bt, r: mid + SCOREBOARD_SIZE.w / 2, b: bt + SCOREBOARD_SIZE.h },
  }
}
/** the net on top of a goal, from the crossbar up to the fence behind it: what falls on it rolls off onto the pitch */
export const goalTop = (c: CourtShape, i: 0 | 1): Seg => {
  const g = c.goals[i]
  return [g.line, g.bar, g.side < 0 ? c.room.l : c.room.r, g.bar - 34]
}

// ---------- the ball ----------

export const BALL_R = 21
export const BALL_BOX = { w: BALL_R * 2, h: BALL_R * 2 }
export const BALL = {
  gravity: 1300,
  bounce: 0.72, // of the speed it hits the floor or a wall with, what it leaves with
  net: 0.12, // the same inside a goal's net
  still: 70, // slower than this against the floor it stops bouncing
  roll: 0.55, drag: 46, // how it slows as it rolls: a part of its speed and a fixed amount, each second
  air: 0.06,
  touch: 0.4, // how much it springs off a body that walks into it
  held: 1.2, // seconds in the net after a goal before it rolls back
  back: 260, // the speed it rolls back at
  max: 1900,
}
export type Ball = {
  x: number; y: number; vx: number; vy: number
  a: number; spin: number // how it is turned, and how fast (radians)
  ground: boolean
  goal: 0 | -1 | 1 // in this goal since it was scored (it counts again only after coming out)
  held: number // seconds left in the net
}
export const newBall = (x: number, y: number): Ball => ({ x, y, vx: 0, vy: 0, a: 0, spin: 0, ground: false, goal: 0, held: 0 })
/** lying still on a floor */
export const ballRests = (b: Ball) => b.ground && b.vx === 0 && b.vy === 0 && b.held === 0

/** where a ball flies: the planes round it, the lines it bounces on and the boxes of the Pátio */
export type BallPlace = Rect & {
  segs?: readonly Seg[]
  floors?: readonly number[] // floors it goes up through (a house's storeys)
  boxes?: readonly Box[]
  court?: CourtShape
}
export const courtPlace = (c: CourtShape): BallPlace => ({ ...c.room, segs: [goalTop(c, 0), goalTop(c, 1)], court: c })

function bounceOff(b: Ball, nx: number, ny: number, e: number) {
  const vn = b.vx * nx + b.vy * ny
  if (vn >= 0) return 0
  const back = -vn < BALL.still ? 0 : e
  b.vx -= (1 + back) * vn * nx; b.vy -= (1 + back) * vn * ny
  return -vn
}
/** the ball against a round-ended line */
function meetLine(b: Ball, [ax, ay, bx, by]: Seg, thick: number, e: number) {
  const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy || 1)))
  const ox = b.x - ax - k * dx, oy = b.y - ay - k * dy, d = Math.hypot(ox, oy), R = BALL_R + thick
  if (d >= R || d === 0) return 0
  b.x += ox / d * (R - d); b.y += oy / d * (R - d)
  return bounceOff(b, ox / d, oy / d, e)
}
/** the ball against a block, from any side */
function meetBlock(b: Ball, box: Rect, e: number) {
  const qx = Math.max(box.l, Math.min(box.r, b.x)), qy = Math.max(box.t, Math.min(box.b, b.y))
  let ox = b.x - qx, oy = b.y - qy, d = Math.hypot(ox, oy)
  if (d >= BALL_R) return 0
  if (d === 0) {
    // its middle is inside: out by the nearest side
    const s = [b.x - box.l, box.r - b.x, b.y - box.t, box.b - b.y], i = s.indexOf(Math.min(...s))
    ox = i === 0 ? -1 : i === 1 ? 1 : 0; oy = i === 2 ? -1 : i === 3 ? 1 : 0; d = -s[i]
    b.x += ox * (BALL_R - d); b.y += oy * (BALL_R - d)
    if (oy < 0) b.ground = true
    return bounceOff(b, ox, oy, e)
  }
  const nx = ox / d, ny = oy / d
  b.x += nx * (BALL_R - d); b.y += ny * (BALL_R - d)
  const hit = bounceOff(b, nx, ny, e)
  if (ny < -0.7 && Math.abs(b.vy) < BALL.still) b.ground = true
  return hit
}

export type BallNews = { goal: 0 | -1 | 1; hit: number } // hit: how hard it met something (px/s)

/** a frame of one ball. A goal is told once, as the ball goes over the line under the crossbar from the pitch's side */
export function stepBall(b: Ball, place: BallPlace, dt: number): BallNews {
  const news: BallNews = { goal: 0, hit: 0 }
  const speed = Math.hypot(b.vx, b.vy + BALL.gravity * dt)
  const near = place.boxes?.filter(x => x.r > b.x - BALL_R - speed * dt - 4 && x.l < b.x + BALL_R + speed * dt + 4)
  const n = Math.max(1, Math.min(24, Math.ceil(speed * dt / (BALL_R * 0.5)))), h = dt / n
  for (let i = 0; i < n; i++) {
    const px = b.x, py = b.y, { court } = place
    const inNet = !!court && court.goals.some(g => (b.x - g.line) * g.side > 0 && b.y > g.bar)
    const e = inNet ? BALL.net : BALL.bounce
    b.ground = false
    b.vy += BALL.gravity * h
    const air = Math.exp(-(inNet ? 3 : BALL.air) * h)
    b.vx *= air
    b.x += b.vx * h; b.y += b.vy * h
    // the goals first: over the line, its net has it
    if (court) for (const g of court.goals) {
      const over = (b.x - g.line) * g.side, was = (px - g.line) * g.side
      if (b.goal === g.side && over < -BALL_R) b.goal = 0
      if (b.goal === 0 && over > 0 && was <= 0 && b.y > g.bar) {
        b.goal = g.side; b.held = BALL.held; news.goal = g.side
        b.vx *= 0.45; b.vy *= 0.6
      }
    }
    for (const s of place.segs ?? []) news.hit = Math.max(news.hit, meetLine(b, s, GOAL_SIZE.bar, e))
    for (const box of near ?? []) {
      if (box.shots && box.solid !== false && !box.topsAt && !box.occludedAt) news.hit = Math.max(news.hit, meetBlock(b, box, e))
      else if (box.solid !== false && b.vy > 0) {
        const at = landing([box], b.x, py + BALL_R - 1, b.y + BALL_R)
        if (!at) continue
        // (a sloped one: along how it leans there)
        const lo = box.topsAt?.(b.x - 6).find(t => Math.abs(t - at.y) < 12) ?? at.y, hi = box.topsAt?.(b.x + 6).find(t => Math.abs(t - at.y) < 12) ?? at.y
        const len = Math.hypot(12, hi - lo)
        b.y = at.y - BALL_R
        news.hit = Math.max(news.hit, bounceOff(b, (hi - lo) / len, -12 / len, e))
        if (Math.abs(b.vy) < BALL.still) b.ground = true
      }
    }
    if (b.vy > 0) for (const f of place.floors ?? []) if (py + BALL_R <= f + 1 && b.y + BALL_R >= f) {
      b.y = f - BALL_R; news.hit = Math.max(news.hit, bounceOff(b, 0, -1, e))
      if (b.vy === 0) b.ground = true
    }
    if (b.x < place.l + BALL_R) { b.x = place.l + BALL_R; news.hit = Math.max(news.hit, bounceOff(b, 1, 0, e)) }
    if (b.x > place.r - BALL_R) { b.x = place.r - BALL_R; news.hit = Math.max(news.hit, bounceOff(b, -1, 0, e)) }
    if (b.y < place.t + BALL_R) { b.y = place.t + BALL_R; news.hit = Math.max(news.hit, bounceOff(b, 0, 1, e)) }
    if (b.y >= place.b - BALL_R) {
      b.y = place.b - BALL_R; news.hit = Math.max(news.hit, bounceOff(b, 0, -1, e))
      if (b.vy === 0) b.ground = true
    }
    if (b.ground) {
      const slow = BALL.drag * h
      b.vx *= Math.exp(-BALL.roll * h)
      b.vx = Math.abs(b.vx) <= slow ? 0 : b.vx - Math.sign(b.vx) * slow
      b.spin = b.vx / BALL_R
    }
    b.a += b.spin * h
    // out of the net again: it rolls back onto the pitch by itself
    if (b.goal) {
      if (b.held > 0) b.held = Math.max(0, b.held - h)
      else if (b.ground && b.vx * -b.goal < BALL.back) b.vx += -b.goal * BALL.back * 3 * h
    }
  }
  if (b.ground && !b.goal && Math.abs(b.vx) < 3) b.vx = 0
  return news
}

/** a blow in a direction (radians, y down): the ball leaves that way, harder for a harder blow. Against the floor it
 * bounces and goes up (stepBall) */
export function strikeBall(b: Ball, angle: number, damage: number, push: number) {
  const v = Math.max(420, Math.min(1700, 420 + push * 0.9 + damage * 7))
  b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v
  // (squeezed against the floor it is on, it jumps off it with nearly all of it)
  if (b.ground && b.vy > 0) b.vy *= -0.92
  b.spin = b.vx / BALL_R; b.ground = false; b.held = 0
}

export type BallBody = { x: number; y: number; vx: number; vy: number; scale: number }
/** a body walks into the ball (or the ball flies into it): it goes a little the way it was pushed. True: it moved */
export function touchBall(b: Ball, body: BallBody): boolean {
  const hw = 34 * body.scale, top = body.y - 172 * body.scale
  const qx = Math.max(body.x - hw, Math.min(body.x + hw, b.x)), qy = Math.max(top, Math.min(body.y, b.y))
  let nx = b.x - qx, ny = b.y - qy
  const d = Math.hypot(nx, ny)
  if (d >= BALL_R) return false
  if (d > 1) { nx /= d; ny /= d } else { nx = b.x >= body.x ? 1 : -1; ny = 0 }
  // against the floor a foot on top of it squeezes it out to the side
  if (b.ground && ny > 0.3) { nx = b.x >= body.x ? 1 : -1; ny = 0 }
  const vn = (b.vx - body.vx) * nx + (b.vy - body.vy) * ny
  if (vn >= 0) return false
  const was = b.vx, wy = b.vy
  b.vx -= (1 + BALL.touch) * vn * nx; b.vy -= (1 + BALL.touch) * vn * ny
  // a walk gives it a little hop
  if (b.ground && Math.abs(b.vx - was) > 160) b.vy -= 90
  const s = Math.hypot(b.vx, b.vy)
  if (s > BALL.max) { b.vx *= BALL.max / s; b.vy *= BALL.max / s }
  b.spin = b.vx / BALL_R
  return Math.abs(b.vx - was) > 12 || Math.abs(b.vy - wy) > 12
}
