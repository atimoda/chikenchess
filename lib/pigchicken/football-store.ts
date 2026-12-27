// The Bolas de futebol and the Quadras' scoreboards of the Pátio open in this browser (football.ts has the rules):
// where each ball is, the score and the life of each scoreboard. Runtime only: the layout keeps where a ball starts,
// never where it went, and no score.
//
// Who decides: offline, this browser; online, the lobby's owner, which says where the balls are ~10 times a second and
// the scores (the game server's "share" message, lib/pigchicken/net-world-sync.ts, key `fb`). The other browsers fly the
// same balls between two messages and glide to what the owner says. A ball touched or struck by a player of a browser
// moves there at once, and that browser tells the owner how it left; what hits a scoreboard is told too.
import { newBall, stepBall, strikeBall, touchBall, ballRests, type Ball, type BallBody, type BallPlace, type CourtShape } from './football'

// room: the house, dome or court it is in (null: the Pátio outside)
export type BallHome = { id: string; x: number; y: number; room: string | null }
export type CourtHome = { id: string; shape: CourtShape; life: number }
export type FootballRole = 'local' | 'owner' | 'follower'
export type CourtSeen = CourtHome & { score: [number, number]; hp: number; hitT: number; goalT: number; goalSide: 0 | -1 | 1; resetT: number }
export type BallSeen = { id: string; room: string | null; ball: Ball }
// what the frame has to make heard or seen
export type FootballNews = { kind: 'goal' | 'bounce' | 'reset'; x: number; y: number; hit: number; room: string | null }

let homes: BallHome[] = []
let courts: CourtSeen[] = []
const balls = new Map<string, Ball>()
let role: FootballRole = 'local'
let news: FootballNews[] = []
// a follower's: the balls its players just moved (told to the owner; its own flight is kept for a moment) and the
// damage they gave each scoreboard
const moved = new Set<string>(), mineUntil = new Map<string, number>(), damage = new Map<string, number>()
let clock = 0, dirty = true, sinceSync = 0
const LONG_AGO = 99

export function setFootball(b: BallHome[], c: CourtHome[]) {
  for (const h of b) {
    const was = homes.find(o => o.id === h.id)
    // (a ball moved in the Modo editor starts from its new place)
    if (!balls.has(h.id) || !was || was.x !== h.x || was.y !== h.y || was.room !== h.room) balls.set(h.id, newBall(h.x, h.y))
  }
  homes = b
  for (const id of [...balls.keys()]) if (!b.some(h => h.id === id)) balls.delete(id)
  courts = c.map(h => {
    const was = courts.find(o => o.id === h.id)
    return was ? { ...was, ...h, hp: was.life === h.life ? was.hp : h.life } : { ...h, score: [0, 0], hp: h.life, hitT: LONG_AGO, goalT: LONG_AGO, goalSide: 0, resetT: LONG_AGO }
  })
  dirty = true
}
/** another Pátio opened: nothing of the last one stays */
export function resetFootball() {
  homes = []; courts = []; balls.clear(); news = []; moved.clear(); mineUntil.clear(); damage.clear(); dirty = true
}
export function setFootballRole(next: FootballRole) {
  if (next === role) return
  role = next; moved.clear(); mineUntil.clear(); damage.clear(); dirty = true
}
export const ballsSeen = (): BallSeen[] => homes.flatMap(h => { const ball = balls.get(h.id); return ball ? [{ id: h.id, room: h.room, ball }] : [] })
export const courtsSeen = (): readonly CourtSeen[] => courts
export const takeFootballNews = () => { const n = news; news = []; return n }

const mark = (id: string) => { dirty = true; if (role === 'follower') { moved.add(id); mineUntil.set(id, clock + 0.35) } }
/** a weapon, a peck or a punch hit the ball */
export function kickBall(id: string, angle: number, dmg: number, push: number) {
  const b = balls.get(id)
  if (!b || !Number.isFinite(angle)) return
  strikeBall(b, angle, dmg, push); mark(id)
  news.push({ kind: 'bounce', x: b.x, y: b.y, hit: 900, room: homes.find(h => h.id === id)?.room ?? null })
}
function hurt(c: CourtSeen, dmg: number) {
  c.hp = Math.max(0, c.hp - dmg); c.hitT = 0; dirty = true
  if (c.hp > 0) return
  c.score = [0, 0]; c.hp = c.life; c.resetT = 0
  news.push({ kind: 'reset', x: (c.shape.board.l + c.shape.board.r) / 2, y: (c.shape.board.t + c.shape.board.b) / 2, hit: 0, room: c.id })
}
/** a blow on a scoreboard: at the end of its life the score starts again */
export function hitScoreboard(id: string, dmg: number) {
  const c = courts.find(o => o.id === id)
  if (!c || !(dmg > 0)) return
  if (role === 'follower') { damage.set(id, (damage.get(id) ?? 0) + dmg); c.hitT = 0; c.hp = Math.max(1, c.hp - dmg) } else hurt(c, dmg)
}

export type FootballEnv = {
  /** where the balls of a room fly (null: the Pátio outside) */
  place: (room: string | null) => BallPlace | null
  /** this browser's bodies, each with the room it is in */
  bodies: readonly (BallBody & { room: string | null })[]
  editing: boolean
}
export function stepFootball(dt: number, env: FootballEnv) {
  clock += dt; sinceSync += dt
  for (const c of courts) { c.hitT += dt; c.goalT += dt; c.resetT += dt }
  for (const h of homes) {
    const b = balls.get(h.id)!
    // in the Modo editor each one waits at its place
    if (env.editing) { if (b.x !== h.x || b.y !== h.y) { balls.set(h.id, newBall(h.x, h.y)); dirty = true } continue }
    const place = env.place(h.room)
    if (!place) continue
    let touched = false
    for (const body of env.bodies) if (body.room === h.room && touchBall(b, body)) touched = true
    if (touched) mark(h.id)
    if (ballRests(b) && !touched && clock % 0.5 > dt) continue
    const was = !ballRests(b), at = stepBall(b, place, dt)
    if (!Number.isFinite(b.x + b.y + b.vx + b.vy)) { balls.set(h.id, newBall(h.x, h.y)); dirty = true; continue }
    if (was !== !ballRests(b)) dirty = true
    if (at.hit > 160) news.push({ kind: 'bounce', x: b.x, y: b.y, hit: at.hit, room: h.room })
    if (at.goal && role !== 'follower') {
      const c = courts.find(o => o.id === h.room)
      if (c) goal(c, at.goal, b)
    }
  }
}
// the ball in the right goal is the left side's point
function goal(c: CourtSeen, side: -1 | 1, at: { x: number; y: number }) {
  c.score = side > 0 ? [Math.min(99, c.score[0] + 1), c.score[1]] : [c.score[0], Math.min(99, c.score[1] + 1)]
  c.goalT = 0; c.goalSide = side; dirty = true
  news.push({ kind: 'goal', x: at.x, y: at.y, hit: 0, room: c.id })
}

// ---------- over the network ----------

// [the element's id, x, y, vx, vy, the goal it is in, seconds left in its net]
export type NetBall = [string, number, number, number, number, number, number]
// b: the balls (the owner's all, a follower's the ones its players moved); c: the scoreboards [id, left, right, life];
// h: a follower's damage to them [id, damage]
export type NetFootball = { b?: NetBall[]; c?: [string, number, number, number][]; h?: [string, number][] }
export const NET_BALL_MAX = 16

export function footballNetOut(): NetFootball | null {
  if (role === 'local' || (!homes.length && !courts.length)) return null
  const out = (id: string): NetBall[] => {
    const b = balls.get(id)
    return b ? [[id, Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10, Math.round(b.vx), Math.round(b.vy), b.goal, Math.round(b.held * 100) / 100]] : []
  }
  if (role === 'follower') {
    if (!moved.size && !damage.size) return null
    const msg: NetFootball = {}
    if (moved.size) msg.b = [...moved].slice(0, NET_BALL_MAX).flatMap(out)
    if (damage.size) msg.h = [...damage].slice(0, NET_BALL_MAX).map(([id, d]) => [id, Math.round(d * 10) / 10])
    moved.clear(); damage.clear()
    return msg
  }
  if (!dirty && sinceSync < 1 && ballsSeen().every(o => ballRests(o.ball))) return null
  dirty = false; sinceSync = 0
  return {
    b: homes.slice(0, NET_BALL_MAX).flatMap(h => out(h.id)),
    c: courts.slice(0, NET_BALL_MAX).map(c => [c.id, c.score[0], c.score[1], Math.round(c.hp * 10) / 10]),
  }
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const lim = (v: number, m: number) => Math.max(-m, Math.min(m, v))
export function receiveFootballNet(raw: unknown, fromOwner: boolean) {
  const m = raw as NetFootball | null
  if (role === 'local' || !m || typeof m !== 'object' || (role === 'follower' && !fromOwner)) return
  if (Array.isArray(m.b)) for (const e of m.b.slice(0, NET_BALL_MAX)) {
    if (!Array.isArray(e) || typeof e[0] !== 'string' || ![e[1], e[2], e[3], e[4]].every(num)) continue
    const b = balls.get(e[0])
    if (!b) continue
    const [, x, y] = e, vx = lim(e[3], 2000), vy = lim(e[4], 2000)
    if (role === 'owner') {
      // (a player elsewhere moved it: from about where it is here)
      if (Math.hypot(x - b.x, y - b.y) < 500) { b.x = x; b.y = y }
      b.vx = vx; b.vy = vy; b.held = 0; b.ground = false; dirty = true
      continue
    }
    if ((mineUntil.get(e[0]) ?? 0) > clock) continue
    const far = Math.hypot(x - b.x, y - b.y) > 160, k = far ? 1 : 0.35
    b.x += (x - b.x) * k; b.y += (y - b.y) * k
    b.vx = vx; b.vy = vy
    b.goal = e[5] === 1 ? 1 : e[5] === -1 ? -1 : 0; b.held = num(e[6]) ? Math.max(0, Math.min(3, e[6])) : 0
  }
  if (role === 'owner' && Array.isArray(m.h)) for (const e of m.h.slice(0, NET_BALL_MAX)) {
    if (Array.isArray(e) && typeof e[0] === 'string' && num(e[1]) && e[1] > 0) hitScoreboard(e[0], Math.min(e[1], 5000))
  }
  if (role === 'follower' && Array.isArray(m.c)) for (const e of m.c.slice(0, NET_BALL_MAX)) {
    if (!Array.isArray(e) || ![e[1], e[2], e[3]].every(num)) continue
    const c = courts.find(o => o.id === e[0])
    if (!c) continue
    const score: [number, number] = [Math.max(0, Math.min(99, Math.round(e[1]))), Math.max(0, Math.min(99, Math.round(e[2])))]
    const side = score[0] > c.score[0] ? 1 : score[1] > c.score[1] ? -1 : 0
    const mid = { x: (c.shape.board.l + c.shape.board.r) / 2, y: c.shape.board.b }
    if (side) { c.goalT = 0; c.goalSide = side; news.push({ kind: 'goal', ...mid, hit: 0, room: c.id }) }
    else if (!score[0] && !score[1] && c.score[0] + c.score[1] > 0) { c.resetT = 0; news.push({ kind: 'reset', ...mid, hit: 0, room: c.id }) }
    if (e[3] < c.hp - 0.5) c.hitT = 0
    c.score = score; c.hp = Math.max(0, Math.min(c.life, e[3]))
  }
}
