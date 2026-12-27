// PigChicKen enemies in the Parquinho: half-aliens coming down from the sky in formations, and zombies walking in
// from the screen's sides. They live in the combat's target list (so every weapon hits them); this moves them.
import { msg } from '../i18n'
import type { Target } from './combat'
import type { FoeWay } from './enemy-doors'
import type { ItemDef } from './items'
import { HORDE_CHILD_SPEED, hordeSize, rollHordeBody, type HordeBody, type HordeWear } from '../chicken/humanoid-horde'

// Original pixel aliens: a one-eyed jelly with two tentacle frames. '#' body, 'w' eye, 'o' pupil.
export const ALIEN_FRAMES = [
  [
    '....####....',
    '..########..',
    '.##########.',
    '.###wwww###.',
    '####wwww####',
    '.###woow###.',
    '.##########.',
    '..#.####.#..',
    '.#..#..#..#.',
    '#...#..#...#',
  ],
  [
    '....####....',
    '..########..',
    '.##########.',
    '.###wwww###.',
    '####wwww####',
    '.###woow###.',
    '.##########.',
    '..#.####.#..',
    '..#.#..#.#..',
    '.#..#..#..#.',
  ],
]
export const ALIEN_PIXEL = 4
export const ALIEN_COLORS = ['#c77dff', '#4cc9f0', '#f72585', '#ffd166', '#7bd88f']

// a horde's pattern: its columns, the spacing and, row by row, which alien fills it (lib/pigchicken/alien-patterns.ts
// lists them for the Padrão button). species: drawn as that alien of the temple (else the horde's pixel alien)
export type AlienRowDef = { species?: string; hp: number; w: number; h: number; color: string }
export type AlienPatternDef = { id: string; label: string; cols: number; gap: number; rows: AlienRowDef[] }
export type AlienMoveMode = 'march' | 'wave' | 'swoop' | 'orbit' | 'chase' | 'bounce' | 'still'
export type AlienSpawnSlot = { col: number; row: number; ox: number; oy: number; species?: string; hp: number; w: number; h: number; color: string }
export type AlienSpawnPlan = { notes?: number; reach?: number; move: AlienMoveMode; height?: number; speed: number; cols: number; gap: number; slots: AlienSpawnSlot[] }
export const HORDE_ROW: AlienPatternDef = {
  id: 'row', label: msg("Fileira"), cols: 6, gap: 70,
  rows: [0, 1, 2].map(r => ({ hp: 30, w: ALIEN_FRAMES[0][0].length * ALIEN_PIXEL, h: ALIEN_FRAMES[0].length * ALIEN_PIXEL, color: ALIEN_COLORS[r % ALIEN_COLORS.length] })),
}
/** the temple species an alien is drawn as (the temple's own, the catalogue's, or a horde row of the temple's patterns) */
export function lookSpecies(data: unknown): string | undefined {
  const d = data as { kind?: string; species?: string } | null | undefined
  return (d?.kind === 'temple' || d?.kind === 'alien') && typeof d.species === 'string' && d.species ? d.species : undefined
}

// a formation: every alien of a horde keeps its slot in it
// l, r: the scene it keeps to (where it was called); without them, the part of the world on screen
type Formation = {
  x: number; y: number; dir: number; targetY: number; speed: number; cols: number; gap: number; total: number
  l?: number; r?: number
  // how many notes its aliens fire at the players in each bar of four beats (none: they fire nothing)
  notes?: number
  // how far from a player they still fire (none: ALIEN_HORDE_NOTE_RANGE)
  reach?: number
  // button y this formation was spawned relative to (so sky-island buttons keep vertical bounds near them)
  baseY?: number
  move?: AlienMoveMode; speedMul?: number; t?: number
  cx?: number; cy?: number // centre offset for orbit
  diveT?: number; diveId?: number; diveU?: number; diveDur?: number; diveTx?: number; diveTy?: number; diveSide?: number
}
export type EnemyData =
  | {
    kind: 'alien'; f: Formation; col: number; row: number; color: string; species?: string
    // custom slot offset (shapes other than grid) and free-flight state (chase / bounce)
    ox?: number; oy?: number; phase?: number
    free?: { x: number; y: number; vx: number; vy: number; on: boolean }
  }
  // look, child: who it is, the person its number draws (lib/chicken/humanoid-horde.ts)
  | { kind: 'zombie'; speed: number; bit: boolean; look: number; child?: boolean; wear?: HordeWear }
  // the temple's aliens (lib/pigchicken/temple.ts moves them; here they only blink and die)
  | { kind: 'temple'; species: string; color: string }

// nearest: the chicken a zombie goes for (online: any browser's); by default the player at playerX, playerY
export type EnemyEnv = {
  playerX: number; playerY: number; groundY: number; viewL: number; viewR: number
  nearest?: (x: number, y: number) => { x: number; y: number }
  // where it goes for them, by a house's door when a wall is between (lib/pigchicken/enemy-doors.ts), and the walls of
  // the room it is in
  way?: (t: Target, x: number, y: number) => FoeWay | null
  hold?: (t: Target) => { l: number; r: number; t: number; b: number } | null
  onBite: (t: Target, at?: { x: number; y: number }) => void
  // what a zombie of a Casa de ópera goes after instead: a place, or 'stay' where it is (lib/pigchicken/opera.ts)
  prey?: (t: Target) => { x: number; y: number } | 'stay' | null
  // the zombies' wandering draws from here (tests pass a fixed sequence); Math.random by default
  rand?: () => number
}

let nextId = 1_000_000


// count: only that many of its slots, row by row from the top (a horde button in Modo switch); none: all of them
// plan: custom pattern, shape, height and movement resolved from an Aliens button's configuration (lib/pigchicken/horde-aliens.ts)
// anchorY: world Y of the button that spawned this horde (height is measured above it; defaults to ground button height)
export function spawnAlienRow(targets: Target[], env: EnemyEnv, pattern: AlienPatternDef = HORDE_ROW, count?: number, plan?: AlienSpawnPlan, anchorY?: number) {
  const rand = env.rand ?? Math.random
  const baseY = anchorY !== undefined && Number.isFinite(anchorY) ? anchorY : env.groundY - 46
  if (plan) {
    const { slots, cols, gap, move, speed } = plan
    if (!slots.length) return
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const s of slots) { minX = Math.min(minX, s.ox); maxX = Math.max(maxX, s.ox); minY = Math.min(minY, s.oy); maxY = Math.max(maxY, s.oy) }
    const width = Math.max(0, maxX - minX), height = Math.max(0, maxY - minY)
    const startX = (env.viewL + env.viewR) / 2 - width / 2 - minX
    const targetY = baseY - (plan.height ?? 750)
    const startY = targetY - height - 190 - minY
    const f: Formation = {
      x: startX, y: startY, dir: 1, targetY, speed: 80 * speed, cols, gap, total: slots.length,
      l: env.viewL, r: env.viewR, baseY, move, speedMul: speed, t: 0, ...(plan.notes ? { notes: plan.notes, reach: plan.reach } : {}),
      cx: (minX + maxX) / 2, cy: (minY + maxY) / 2,
      diveT: 1.4 / Math.max(0.4, speed),
    }
    const isFree = move === 'chase' || move === 'bounce'
    slots.forEach((s, idx) => {
      const ang = rand() * Math.PI * 2
      const bSpeed = (110 + rand() * 75) * speed
      const x = f.x + s.ox, y = f.y + s.oy
      targets.push({
        id: nextId++, kind: 'alien', home: 0, x, y, w: s.w, h: s.h, hp: s.hp, maxHp: s.hp, flash: 0, wobble: 0, vx: 0, deadT: 0,
        face: 1, state: 'fly', animT: rand(),
        data: {
          kind: 'alien', f, col: s.col, row: s.row, color: s.color,
          ...(s.species ? { species: s.species } : {}),
          ox: s.ox, oy: s.oy, phase: idx * 0.65 + rand() * 0.4,
          ...(isFree ? { free: { x, y, vx: Math.cos(ang) * bSpeed, vy: Math.abs(Math.sin(ang)) * bSpeed * 0.7 + 45 * speed, on: false } } : {}),
        },
      })
    })
    return
  }
  const { cols, gap, rows } = pattern
  const width = (cols - 1) * gap
  const all = cols * rows.length, total = count === undefined ? all : Math.max(0, Math.min(all, Math.round(count)))
  const f: Formation = { x: (env.viewL + env.viewR) / 2 - width / 2, y: -rows.length * gap - 40, dir: 1, targetY: 130, speed: 80, cols, gap, total, l: env.viewL, r: env.viewR }
  rows.forEach((row, r) => {
    for (let c = 0; c < cols && r * cols + c < total; c++) targets.push({
      id: nextId++, kind: 'alien', home: 0, x: f.x + c * gap, y: f.y + r * gap, w: row.w, h: row.h, hp: row.hp, maxHp: row.hp, flash: 0, wobble: 0, vx: 0, deadT: 0,
      face: 1, state: 'fly', animT: rand(), data: { kind: 'alien', f, col: c, row: r, color: row.color, ...(row.species ? { species: row.species } : {}) },
    })
  })
}

// A new zombie: a person drawn from the Vestiário's zombie parts by a number of its own (the lobby shares the number,
// so every browser draws the same zombie), adult or child (smaller and slower).
function newZombie(x: number, groundY: number, home: number, face: number, body: HordeBody = rollHordeBody()): Target {
  const speed = (55 + Math.random() * 30) * (body.child ? HORDE_CHILD_SPEED : 1)
  return {
    id: nextId++, kind: 'zombie', home, x, y: groundY, ...hordeSize(body.child), hp: 60, maxHp: 60, flash: 0, wobble: 0, vx: 0, deadT: 0,
    face, state: 'walk', animT: Math.random(), data: { kind: 'zombie', speed, bit: false, look: body.look, ...(body.child ? { child: true } : {}), ...(body.wear ? { wear: body.wear } : {}) },
  }
}
/** A zombie of a known body at a place; its id. */
export function spawnZombieBody(targets: Target[], x: number, y: number, body: HordeBody, face: number) {
  const t = newZombie(x, y, x, face, body)
  targets.push(t)
  return t.id
}
export function spawnZombies(targets: Target[], env: EnemyEnv, count: number) {
  for (let i = 0; i < count; i++) {
    const left = i % 2 === 0
    const x = left ? env.viewL - 60 - Math.floor(i / 2) * 90 : env.viewR + 60 + Math.floor(i / 2) * 90
    targets.push(newZombie(x, env.groundY, 0, left ? 1 : -1))
  }
}

export function spawnZombieAt(targets: Target[], x: number, groundY: number) {
  targets.push(newZombie(x, groundY, x, Math.random() < 0.5 ? 1 : -1))
}

// The numbers of a zombie's bite, as the Itens panel has them (Mordida do zumbi): tuneZombies puts them here.
export const ZOMBIE_TIMES = { attack: 0.7, bite: 0.45, hurt: 0.35, dead: 1.2 }
/** What a bite takes of the health, and how near a zombie starts one (px). */
export const ZOMBIE_BITE = { damage: 15, start: 62 }
/** How near someone's feet are to its own when a bite lands (px). */
export const ZOMBIE_REACH = { x: 90, y: 120 }
/** How a bite pushes whom it gets: away from the zombie and a little off the floor (px/s). */
export const ZOMBIE_PUSH = { x: 240, y: 130 }
export function tuneZombies(d: Pick<ItemDef, 'biteDamage' | 'bitePush' | 'biteLift' | 'biteStart' | 'biteReach' | 'biteHeight' | 'biteWind' | 'biteTime' | 'biteStagger'>) {
  const height = d.biteHeight ?? 120, attack = Math.max(0.1, d.biteTime ?? 0.7)
  Object.assign(ZOMBIE_BITE, { damage: d.biteDamage ?? 15, start: d.biteStart ?? 62 })
  // (the mouth closes before the blow is over, and reaches at least whom it was aimed at)
  Object.assign(ZOMBIE_TIMES, { attack, bite: Math.min(d.biteWind ?? 0.45, attack - 0.05), hurt: d.biteStagger ?? 0.35 })
  Object.assign(ZOMBIE_REACH, { x: Math.max(d.biteReach ?? 90, ZOMBIE_BITE.start), y: height })
  Object.assign(ZOMBIE_PUSH, { x: d.bitePush ?? 240, y: d.biteLift ?? 130 })
  ZOMBIE_ROAM.reachY = height
}

// A zombie that cannot reach her (she is up on a platform, or below one) prowls around her instead of piling up
// under her: after `lost` seconds out of reach, each one keeps its own spot `near`..`far` from her (to either side,
// often crossing under her), walks there at its own slower pace, stands a moment looking at her and picks another.
// `reachY`: how far above or below her a zombie still bites (the same reach as before).
export const ZOMBIE_ROAM = { reachY: 120, lost: 0.5, near: 60, far: 260, cross: 0.65, waitMin: 0.35, waitMax: 1.8, paceMin: 0.4, paceMax: 0.75, rush: 420 }
// owner-side only (not part of the zombie's shared data): where it is heading around her, how long it still waits
type Roam = { lostT: number; off: number; wait: number; pace: number }
const roams = new WeakMap<Target, Roam>()
function roamSpot(prev: number, rand: () => number) {
  const side = prev === 0 ? (rand() < 0.5 ? -1 : 1) : rand() < ZOMBIE_ROAM.cross ? -Math.sign(prev) : Math.sign(prev)
  return side * (ZOMBIE_ROAM.near + rand() * (ZOMBIE_ROAM.far - ZOMBIE_ROAM.near))
}
/** the spot around her a roaming zombie is heading to (offset from her x), or null while it is chasing her */
export function zombieRoamSpot(t: Target): number | null {
  const r = roams.get(t)
  return r && r.lostT >= ZOMBIE_ROAM.lost ? r.off : null
}
export const ALIEN_DEATH = 0.35
// how near a door's middle an enemy goes through it (px)
const DOOR_AT = 14
// how high over a door's sill a flying one passes
const DOOR_FLY = 60

// moves every enemy; returns false for the ones to remove
export function stepEnemy(t: Target, dt: number, env: EnemyEnv): boolean {
  const stays = moveEnemy(t, dt, env), walls = t.kind === 'zombie' ? env.hold?.(t) : null
  if (walls) t.x = Math.max(walls.l, Math.min(walls.r, t.x))
  return stays
}
function moveEnemy(t: Target, dt: number, env: EnemyEnv): boolean {
  const d = t.data as EnemyData | undefined
  if (!d) return true
  t.animT += dt
  t.flash = Math.max(0, t.flash - dt)
  if (d.kind === 'temple') {
    if (t.deadT > 0) { t.deadT -= dt; return t.deadT > 0 }
    t.vx *= Math.pow(0.01, dt)
    return true
  }
  if (d.kind === 'alien') {
    if (t.deadT > 0) { t.deadT -= dt; return t.deadT > 0 }
    const f = d.f
    const move = f.move ?? 'march'
    const mul = f.speedMul ?? 1
    const ox = d.ox ?? d.col * f.gap
    const oy = d.oy ?? d.row * f.gap
    if (d.free?.on) {
      t.x = d.free.x + t.vx * 0.05
      t.y = d.free.y + t.h
    } else if (move === 'orbit') {
      const cx = f.cx ?? 0, cy = f.cy ?? 0
      const a = (f.t ?? 0) * 1.15 * mul
      const rx = ox - cx, ry = oy - cy
      const cos = Math.cos(a), sin = Math.sin(a)
      t.x = f.x + cx + rx * cos - ry * sin + t.vx * 0.05
      t.y = f.y + cy + rx * sin + ry * cos + t.h
    } else if (move === 'swoop' && f.diveId === t.id && f.diveU !== undefined) {
      const hx = f.x + ox, hy = f.y + oy
      const u = f.diveU, s = Math.sin(u * Math.PI)
      const tx = f.diveTx ?? hx, ty = f.diveTy ?? (hy + 220)
      const side = (f.diveSide ?? 1) * Math.sin(u * Math.PI * 2) * 90
      t.x = hx + (tx - hx) * s + side + t.vx * 0.05
      t.y = hy + (ty - hy) * s + t.h
    } else if (move === 'wave') {
      const bob = Math.sin((f.t ?? 0) * 3.2 * mul + (d.phase ?? d.col * 0.7 + d.row * 0.5)) * 28
      t.x = f.x + ox + t.vx * 0.05
      t.y = f.y + oy + bob + t.h
    } else if (move === 'still') {
      const bob = Math.sin((f.t ?? 0) * 1.8 * mul + (d.phase ?? d.col * 0.5)) * 6
      t.x = f.x + ox + t.vx * 0.05
      t.y = f.y + oy + bob + t.h
    } else {
      t.x = f.x + ox + t.vx * 0.05
      t.y = f.y + oy + t.h
    }
    t.vx *= Math.pow(0.01, dt)
    return true
  }
  // zombie
  if (t.state === 'dead' || t.state === 'converted') { t.deadT -= dt; return t.deadT > 0 }
  t.x += t.vx * dt; t.vx *= Math.pow(0.02, dt)
  // held still by a note (the violin keeps it still while it plays)
  if ((t.stun ?? 0) > 0) return true
  const prey = env.prey?.(t) ?? null
  if (prey === 'stay') {
    if (t.state === 'hurt' && t.animT <= ZOMBIE_TIMES.hurt) return true
    if (t.state !== 'idle') { t.state = 'idle'; t.animT = 0 }
    return true
  }
  const way = prey ? null : env.way?.(t, t.x, t.y) ?? null
  const her = prey ?? way ?? (env.nearest ? env.nearest(t.x, t.y) : { x: env.playerX, y: env.playerY })
  const dx = her.x - t.x
  if (t.state === 'hurt') { if (t.animT > ZOMBIE_TIMES.hurt) { t.state = 'walk'; t.animT = 0 } return true }
  if (t.state === 'attack') {
    if (!d.bit && t.animT > ZOMBIE_TIMES.bite) { d.bit = true; if (!way?.pass && Math.abs(dx) < ZOMBIE_REACH.x && Math.abs(her.y - t.y) < ZOMBIE_REACH.y) env.onBite(t, her) }
    if (t.animT > ZOMBIE_TIMES.attack) { t.state = 'walk'; t.animT = 0 }
    return true
  }
  const rand = env.rand ?? Math.random
  if (Math.abs(her.y - t.y) >= ZOMBIE_ROAM.reachY) {
    let r = roams.get(t)
    if (!r) { r = { lostT: 0, off: 0, wait: 0, pace: ZOMBIE_ROAM.paceMin + rand() * (ZOMBIE_ROAM.paceMax - ZOMBIE_ROAM.paceMin) }; roams.set(t, r) }
    r.lostT += dt
    // a jump does not make it give up: it keeps walking at her for a moment
    if (r.lostT >= ZOMBIE_ROAM.lost) return roam(t, d, r, dx, dt, rand, env.hold?.(t) ?? null)
  } else roams.delete(t)
  // a door between them: it walks up to it and goes through when its turn comes
  if (way?.pass) {
    const there = Math.abs(dx) <= DOOR_AT, state = there && !way.pass() ? 'idle' : 'walk'
    if (t.state !== state) { t.state = state; t.animT = 0 }
    t.face = Math.sign(dx) || t.face
    if (!there) t.x += t.face * Math.min(Math.abs(dx), d.speed * dt)
    return true
  }
  if (t.state === 'idle') { t.state = 'walk'; t.animT = 0 }
  t.face = Math.sign(dx) || t.face
  if (Math.abs(dx) < ZOMBIE_BITE.start && Math.abs(her.y - t.y) < ZOMBIE_ROAM.reachY) { t.state = 'attack'; t.animT = 0; d.bit = false; return true }
  t.x += t.face * d.speed * dt
  return true
}

function roam(t: Target, d: EnemyData & { kind: 'zombie' }, r: Roam, dx: number, dt: number, rand: () => number, walls: { l: number; r: number } | null) {
  // the first spot is on the side it came from
  if (r.off === 0) r.off = (-Math.sign(dx) || 1) * (ZOMBIE_ROAM.near + rand() * (ZOMBIE_ROAM.far - ZOMBIE_ROAM.near))
  if (r.wait > 0) {
    // standing, looking at her
    if (t.state !== 'idle') { t.state = 'idle'; t.animT = 0 }
    t.face = Math.sign(dx) || t.face
    r.wait -= dt
    if (r.wait <= 0) r.off = roamSpot(r.off, rand)
    return true
  }
  // (indoors, a spot past the wall is the wall)
  const goal = t.x + dx + r.off, gx = (walls ? Math.max(walls.l, Math.min(walls.r, goal)) : goal) - t.x
  if (Math.abs(gx) < 4) { r.wait = ZOMBIE_ROAM.waitMin + rand() * (ZOMBIE_ROAM.waitMax - ZOMBIE_ROAM.waitMin); return true }
  if (t.state !== 'walk') { t.state = 'walk'; t.animT = 0 }
  t.face = Math.sign(gx)
  // she went far: it hurries back at its full speed
  const pace = Math.abs(gx) > ZOMBIE_ROAM.rush ? 1 : r.pace
  t.x += t.face * Math.min(Math.abs(gx), d.speed * pace * dt)
  // the steps slow down with it
  t.animT -= dt * (1 - pace)
  return true
}

// the formations move once per frame (not once per alien): sideways, a step down at the screen's sides
// (or wave, swoop, orbit, chase, bounce, still according to f.move).
// timeAt: the share of the frame a point of the map lives (a Zona's slow motion, zone-physics.ts); a formation moves
// on the time of where its first alien is
export function stepFormations(targets: Target[], frameDt: number, env: EnemyEnv, timeAt?: (x: number, y: number) => number) {
  const groups = new Map<Formation, Target[]>()
  targets.forEach(t => { const d = t.data as EnemyData | undefined; if (d?.kind === 'alien' && t.deadT <= 0) { const g = groups.get(d.f) ?? []; g.push(t); groups.set(d.f, g) } })
  const rand = env.rand ?? Math.random
  groups.forEach((list, f) => {
    const dt = frameDt * (timeAt?.(list[0].x, list[0].y - list[0].h / 2) ?? 1)
    const move = f.move ?? 'march'
    const mul = f.speedMul ?? 1
    f.t = (f.t ?? 0) + dt
    const leftEdge = (f.l ?? env.viewL) + 30
    const rightEdge = (f.r ?? env.viewR) - 30

    const refFloor = f.baseY !== undefined ? f.baseY + 46 : env.groundY

    // entering: come down from above targetY first
    if (f.y < f.targetY - 1) {
      f.y = Math.min(f.targetY, f.y + 160 * Math.max(0.7, mul) * dt)
      if (f.y < f.targetY - 130) return
    } else if (f.y < f.targetY) {
      f.y = f.targetY
    }

    if (move === 'still') return

    if (move === 'chase' || move === 'bounce') {
      const ceilY = Math.min(f.targetY - 60, refFloor - 220)
      const floorY = Math.max(ceilY + 120, refFloor - 110)
      list.forEach(t => {
        const d = t.data as EnemyData & { kind: 'alien' }
        const ox = d.ox ?? d.col * f.gap, oy = d.oy ?? d.row * f.gap
        if (!d.free) d.free = { x: f.x + ox, y: f.y + oy, vx: 100 * mul, vy: 80 * mul, on: false }
        if (!d.free.on) {
          d.free.x = f.x + ox; d.free.y = f.y + oy
          if (f.y >= f.targetY - 2) d.free.on = true
          return
        }
        if (move === 'bounce') {
          d.free.x += d.free.vx * dt
          d.free.y += d.free.vy * dt
          if (d.free.x - t.w / 2 < leftEdge) { d.free.x = leftEdge + t.w / 2; d.free.vx = Math.abs(d.free.vx) }
          else if (d.free.x + t.w / 2 > rightEdge) { d.free.x = rightEdge - t.w / 2; d.free.vx = -Math.abs(d.free.vx) }
          if (d.free.y < ceilY) { d.free.y = ceilY; d.free.vy = Math.abs(d.free.vy) }
          else if (d.free.y > floorY) { d.free.y = floorY; d.free.vy = -Math.abs(d.free.vy) }
        } else {
          // chase: gently steer toward the nearest chicken with soft hover and zigzag
          // (a house's door between them: straight to it, and through when its turn comes)
          const way = env.way?.(t, d.free.x, d.free.y) ?? null
          const her = way ?? (env.nearest ? env.nearest(d.free.x, d.free.y) : { x: env.playerX, y: env.playerY })
          if (way?.pass && Math.hypot(way.x - d.free.x, way.y - DOOR_FLY - t.h / 2 - d.free.y) < DOOR_AT * 2) way.pass()
          const walls = env.hold?.(t) ?? null
          const top = walls ? walls.t : ceilY, low = Math.max(top, walls ? walls.b - t.h - 10 : way?.pass ? Math.max(floorY, way.y - DOOR_FLY - t.h / 2) : floorY)
          const lo = walls ? walls.l : leftEdge, hi = walls ? walls.r : rightEdge
          const ph = d.phase ?? 0
          const tx = way?.pass ? way.x : her.x + Math.sin(f.t! * 1.7 + ph) * 110
          const ty = Math.min(low, Math.max(top, way?.pass ? way.y - DOOR_FLY - t.h / 2 : her.y - 120 + Math.cos(f.t! * 1.3 + ph) * 55))
          const dx = tx - d.free.x, dy = ty - d.free.y
          const dist = Math.hypot(dx, dy) || 1
          const maxSp = 125 * mul
          const desiredVx = (dx / dist) * maxSp, desiredVy = (dy / dist) * maxSp
          const k = Math.min(1, dt * 2.6)
          d.free.vx += (desiredVx - d.free.vx) * k
          d.free.vy += (desiredVy - d.free.vy) * k
          d.free.x = Math.max(lo, Math.min(hi, d.free.x + d.free.vx * dt))
          d.free.y = Math.max(top, Math.min(low, d.free.y + d.free.vy * dt))
        }
      })
      return
    }

    // compute current horizontal bounds
    let lo = Infinity, hi = -Infinity, maxOy = 0
    list.forEach(t => {
      const d = t.data as EnemyData & { kind: 'alien' }
      const ox = d.ox ?? d.col * f.gap, oy = d.oy ?? d.row * f.gap
      maxOy = Math.max(maxOy, oy)
      const x = move === 'orbit' ? t.x : f.x + ox
      lo = Math.min(lo, x - t.w / 2); hi = Math.max(hi, x + t.w / 2)
    })

    if (move === 'swoop') {
      f.x += f.dir * (f.speed * 0.65) * dt
      if ((f.dir > 0 && hi >= rightEdge) || (f.dir < 0 && lo <= leftEdge)) {
        f.dir = -f.dir
        f.x += f.dir * (f.speed * 0.65) * dt * 2
      }
      if (f.diveId !== undefined && f.diveU !== undefined) {
        const dur = f.diveDur ?? 2.2
        f.diveU += dt / dur
        if (f.diveU >= 1 || !list.some(t => t.id === f.diveId)) {
          f.diveId = undefined; f.diveU = undefined
          f.diveT = Math.max(0.6, (1.8 + rand() * 1.0) / Math.max(0.4, mul))
        }
      } else {
        f.diveT = (f.diveT ?? 1.5) - dt
        if (f.diveT <= 0 && list.length) {
          const diver = list[Math.floor(rand() * list.length)]
          const her = env.nearest ? env.nearest(diver.x, diver.y) : { x: env.playerX, y: env.playerY }
          f.diveId = diver.id
          f.diveU = 0
          f.diveDur = Math.max(1.1, 2.3 / Math.max(0.5, mul))
          f.diveTx = Math.max(leftEdge, Math.min(rightEdge, her.x))
          const diveMin = f.targetY + 30
          const diveMax = Math.max(diveMin + 80, refFloor - 90)
          f.diveTy = Math.max(diveMin, Math.min(diveMax, her.y - 40))
          f.diveSide = rand() < 0.5 ? -1 : 1
        }
      }
      return
    }

    if (move === 'orbit') {
      f.x += f.dir * (f.speed * 0.7) * dt
      if ((f.dir > 0 && hi >= rightEdge) || (f.dir < 0 && lo <= leftEdge)) {
        f.dir = -f.dir
        f.x += f.dir * (f.speed * 0.7) * dt * 2
      }
      return
    }

    // march and wave: sideways, a step down at the scene's sides, faster as fewer remain
    f.x += f.dir * f.speed * dt
    const floor = Math.max(f.targetY, refFloor - 230 - (maxOy + f.gap))
    if ((f.dir > 0 && hi >= rightEdge) || (f.dir < 0 && lo <= leftEdge)) {
      f.dir = -f.dir
      f.x += f.dir * f.speed * dt * 2
      if (f.targetY < floor) f.targetY = Math.min(floor, f.targetY + 36)
      // fewer aliens left: the rest speed up
      f.speed = (80 + (f.total - list.length) * 6) * mul
    }
  })
}
