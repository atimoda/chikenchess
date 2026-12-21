// The bots' brain: a local player of the lobby handed to the AI (the Players panel's Bot / Level column). Pure (no
// engine, no DOM): it reads where the bot, the player it follows, the items on the ground and the enemies are (world
// px, feet; y grows down) and returns the actions it holds this step, like a person on a controller, plus where it
// aims. The engine and the combat then do everything with their normal mechanics.
//
// - follow: it trails the first player like the chicks do (lib/chicken/chick-follow.ts), keeping more distance and
//   being more random about it (steps of its own, a hop now and then), and jumps and flies to get where they are.
// - musical: the same, and it goes for the instruments it finds on the way, equips them and plays phrases of notes at
//   the enemies it sees (notes convert them); with no enemy in sight it keeps quiet (unless its params say otherwise).
// - damage: the same, and it goes for the firearms it finds, equips them and shoots the aliens and zombies in sight.
//
// The level (1 to 5) sets how quick it is at everything: how long it takes to react, when it bothers to run, how
// often it jumps, how far it sees, how well it aims and how much it shoots. 1 takes it easy; 5 is a ninja.
// Every number is a BotParams (the levels, how it follows, and the general ones): the code's are CODE_BOT_PARAMS,
// and the Bots editor (lib/chicken/bot-params.ts) puts the game's, the Pátio's and this browser's over them.
import type { ChickenAction } from './controls'
import type { BotMode } from './lobby'
import { msg } from '../i18n'

// vy: its vertical speed (px/s, down positive; none: 0)
export type BotBody = { x: number; y: number; vx: number; vy?: number; grounded: boolean }
export type BotActions = Partial<Record<ChickenAction, boolean>>
export type BotSense = {
  me: BotBody
  leader: BotBody
  // the main ground (world y): standing on it there is nothing to drop through
  ground: number
  // the items on the ground of the kind its mode wants and that it does not carry; offered: Pegar would take it now
  items: readonly { x: number; y: number; offered: boolean }[]
  // the enemies alive (their middle), nearest first, and whether a shot from its item reaches them with nothing in the way
  foes: readonly { id: number; x: number; y: number; clear: boolean }[]
  // it holds an item of the kind its mode wants (an instrument, a firearm)
  armed: boolean
  // that item has no shot left (it reloads)
  empty: boolean
  // where its shots leave from
  origin: { x: number; y: number }
  // how far the held item's shots go (px) and the least time Atirar has to stay down for it to shoot (a charged one)
  range: number
  minHold: number
  // the held item goes on shooting while Atirar is down (an automatic one); else each press is one shot, and it taps
  auto?: boolean
  // the solid thing over it at x between its head and the height it is going to, and the solid floor it stands on
  // (their ends, world x; null: none, or a floating one it passes through): it goes round those
  roofOver?: (x: number, from: number, to: number) => { l: number; r: number } | null
  floorUnder?: (x: number, y: number) => { l: number; r: number } | null
  // its owner rides a toy and its time to follow them on is over: the free seat it goes to (world feet) and whether
  // Usar takes it there now (it goes there before anything else, and presses Pegar/Usar like on an item)
  ride?: { x: number; y: number; near: boolean } | null
}
export type BotOut = { actions: BotActions; aim: number | null; lost: boolean }

type Range = readonly [number, number]
export type BotLevel = {
  react: Range // s before it goes after the player
  runFar: number // px from its spot beyond which it runs
  hopCool: Range // s on the ground between two tries to jump up
  seek: number // px around it where it goes for an item
  sight: number // px around it where it sees an enemy
  notice: Range // s between seeing an enemy and the first shot
  aimErr: number // rad, how far off each shot may be
  turn: number // rad/s the aim turns at
  shotHold: Range // s Atirar stays down each time (a firearm)
  shotRest: Range // s between two of those
  phrase: Range // notes in a row (an instrument)
  noteRest: Range // s between two notes of a phrase
  phraseRest: Range // s between two phrases
  dodge: number // px from an enemy at which it jumps away (0: it does not bother)
}
// (react: how long before it goes after the player; 20/12 a fifth slower than at first, so it trails less eagerly)
export const BOT_LEVELS: readonly BotLevel[] = [
  { react: [1.08, 2.4], runFar: 900, hopCool: [1.6, 3], seek: 260, sight: 520, notice: [0.9, 1.8], aimErr: 0.22, turn: 2.2, shotHold: [0.06, 0.09], shotRest: [1.6, 3], phrase: [1, 3], noteRest: [0.7, 1.4], phraseRest: [2.5, 5], dodge: 0 },
  { react: [0.72, 1.68], runFar: 560, hopCool: [1, 2.2], seek: 380, sight: 650, notice: [0.6, 1.2], aimErr: 0.15, turn: 3.5, shotHold: [0.07, 0.14], shotRest: [1, 1.9], phrase: [2, 4], noteRest: [0.45, 0.9], phraseRest: [1.6, 3.2], dodge: 0 },
  { react: [0.42, 1.08], runFar: 380, hopCool: [0.6, 1.4], seek: 520, sight: 800, notice: [0.35, 0.7], aimErr: 0.09, turn: 6, shotHold: [0.1, 0.3], shotRest: [0.5, 1], phrase: [3, 6], noteRest: [0.28, 0.55], phraseRest: [1, 2], dodge: 110 },
  { react: [0.18, 0.6], runFar: 260, hopCool: [0.3, 0.8], seek: 680, sight: 950, notice: [0.15, 0.35], aimErr: 0.05, turn: 10, shotHold: [0.15, 0.5], shotRest: [0.22, 0.5], phrase: [4, 9], noteRest: [0.16, 0.3], phraseRest: [0.5, 1.2], dodge: 140 },
  { react: [0.036, 0.144], runFar: 150, hopCool: [0.05, 0.2], seek: 900, sight: 1200, notice: [0.02, 0.08], aimErr: 0.012, turn: 30, shotHold: [0.3, 0.9], shotRest: [0.05, 0.1], phrase: [8, 16], noteRest: [0.07, 0.14], phraseRest: [0.25, 0.7], dodge: 170 },
]
const levelIndex = (level: number) => Math.max(1, Math.min(BOT_LEVELS.length, Math.round(level) || 1))
export const botLevelOf = (level: number, p: BotParams = CODE_BOT_PARAMS) => p.levels[String(levelIndex(level)) as BotLevelKey]

// how it trails the player (the chicks keep 45 to 170 px and a spot up to 70 px aside)
export const BOT_FOLLOW = {
  gap: [130, 360] as Range,
  goAt: 1.5, // × its gap: the player that far goes after them
  offset: 180,
  restStay: [0.5, 2.6] as Range,
  wander: [0.3, 1] as Range, // s of a step of its own while resting
  wanderRate: 0.6, // such steps per second, about
  hopRate: 0.08, // hops for nothing per second, about
  climbRise: 40, // the place it goes to is at least this much higher (px) to jump up to it
  itemRise: 30, // the same for an item it is going for, and how much lower it has to be to go down to it
  itemBelow: 24,
  climbReach: 460, // and this close sideways
  jumpPress: [0.2, 0.34] as Range,
  // in the air each press is a wing beat: a small jump that only adds height once the last one is spent, so it
  // beats as it starts to fall (short presses, one after the other)
  flapPress: [0.05, 0.08] as Range,
  flapRelease: [0.04, 0.06] as Range,
  flapAt: -40, // px/s: its vertical speed from which the next beat is worth it
  dropBelow: 70,
  dropReach: 420,
  dropCool: [1.2, 3] as Range,
  sameHeight: 24, // px: a try that starts this close to the last one's height got it nowhere
  jumpTries: 3, // tries to jump up from the same height before it walks aside
  dropTries: 2, // tries to drop through the floor before it walks to its edge
  aside: [0.7, 1.3] as Range, // s it walks aside the first time (each time in a row, that much longer)
  edge: 80, // px past the end of something solid it goes to get round it
  head: 60, // px from its feet up to where a roof stops it
  riseOver: 30, // px above the place it gets, going straight up after an aside, before it goes over to it
  stall: 1, // s in the air on the way up without getting any higher: something solid is over it
  lostDist: 1700,
  lostTime: 3,
  grabPress: 0.12, // s Pegar stays down on the item it wants, and the pause before it presses again
  grabRest: 0.35,
  // its owner got on a toy (a swing, a Star Flyer, a Ferris wheel): it gets on too, after a random time from 0 to
  // this (s); past RIDE_OFF it does not. Its owner off the toy, it gets off after rideLeave
  rideDelay: 10,
  rideLeave: [0.3, 1.5] as Range,
}
export const RIDE_OFF = 10.5
export type BotFollow = { -readonly [K in keyof typeof BOT_FOLLOW]: (typeof BOT_FOLLOW)[K] extends Range ? [number, number] : number }

// ---------- every number of a bot, as the Bots editor shows and saves them ----------
export type BotLevelKey = '1' | '2' | '3' | '4' | '5'
export const BOT_LEVEL_KEYS: readonly BotLevelKey[] = ['1', '2', '3', '4', '5']
export type BotParams = {
  levels: Record<BotLevelKey, BotLevel>
  follow: BotFollow
  // its reticle shows (like a person's)
  showAim: boolean
  // the musical one plays with no enemy in sight too (phrases for nothing, as before 20/12)
  idleNotes: boolean
}
const cloneRange = (r: Range): [number, number] => [r[0], r[1]]
const cloneObj = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? cloneRange(v as unknown as Range) : v])) as T
export const CODE_BOT_PARAMS: BotParams = {
  levels: Object.fromEntries(BOT_LEVELS.map((l, i) => [String(i + 1), cloneObj(l)])) as Record<BotLevelKey, BotLevel>,
  follow: cloneObj(BOT_FOLLOW) as BotFollow,
  showAim: false,
  idleNotes: false,
}

// How the editor shows each number: in the unit people think in (degrees for the aim), its limits and step
// off: the slider's last stop is Desativado (the behaviour is off)
export type BotParamMeta = { key: string; label: string; min: number; max: number; step: number; unit?: string; scale?: number; hint?: string; off?: number }
const DEG = 180 / Math.PI
export const BOT_LEVEL_META: readonly { group: string; fields: readonly BotParamMeta[] }[] = [
  { group: msg('Seguir'), fields: [
    { key: 'react', label: msg('Reação antes de ir atrás'), min: 0, max: 5, step: 0.01, unit: 's' },
    { key: 'runFar', label: msg('Corre a partir de'), min: 0, max: 2000, step: 10, unit: 'px' },
    { key: 'hopCool', label: msg('Pausa entre tentativas de subir'), min: 0, max: 5, step: 0.01, unit: 's' },
    { key: 'seek', label: msg('Raio em que busca um item'), min: 0, max: 2000, step: 10, unit: 'px' },
  ] },
  { group: msg('Inimigos'), fields: [
    { key: 'sight', label: msg('Raio em que vê um inimigo'), min: 0, max: 2500, step: 10, unit: 'px' },
    { key: 'notice', label: msg('Reação a um inimigo novo'), min: 0, max: 5, step: 0.01, unit: 's' },
    { key: 'aimErr', label: msg('Erro de mira'), min: 0, max: 45, step: 0.1, unit: '°', scale: DEG },
    { key: 'turn', label: msg('Giro da mira'), min: 10, max: 3000, step: 1, unit: '°/s', scale: DEG },
    { key: 'dodge', label: msg('Pula quando um inimigo chega a'), min: 0, max: 400, step: 5, unit: 'px', hint: msg('0: não pula') },
  ] },
  { group: msg('Danoso'), fields: [
    { key: 'shotHold', label: msg('Atirar apertado (arma automática)'), min: 0.02, max: 3, step: 0.01, unit: 's' },
    { key: 'shotRest', label: msg('Pausa entre apertos'), min: 0, max: 6, step: 0.01, unit: 's' },
  ] },
  { group: msg('Musical'), fields: [
    { key: 'phrase', label: msg('Notas por frase'), min: 1, max: 32, step: 1 },
    { key: 'noteRest', label: msg('Pausa entre notas'), min: 0.02, max: 3, step: 0.01, unit: 's' },
    { key: 'phraseRest', label: msg('Pausa entre frases'), min: 0, max: 10, step: 0.05, unit: 's' },
  ] },
]
// the following numbers shared by every level
export const BOT_FOLLOW_META: readonly BotParamMeta[] = [
  { key: 'gap', label: msg('Distância do dono'), min: 20, max: 1200, step: 5, unit: 'px' },
  { key: 'goAt', label: msg('Vai atrás a partir de (× a distância)'), min: 1, max: 4, step: 0.05, unit: '×' },
  { key: 'offset', label: msg('Ponto ao lado do dono, até'), min: 0, max: 600, step: 5, unit: 'px' },
  { key: 'restStay', label: msg('Segue pelo menos'), min: 0, max: 6, step: 0.05, unit: 's' },
  { key: 'wanderRate', label: msg('Passos à toa por segundo'), min: 0, max: 3, step: 0.01 },
  { key: 'wander', label: msg('Duração de um passo à toa'), min: 0, max: 3, step: 0.05, unit: 's' },
  { key: 'hopRate', label: msg('Pulinhos à toa por segundo'), min: 0, max: 1, step: 0.01 },
  { key: 'climbRise', label: msg('Pula para subir a partir de'), min: 5, max: 300, step: 5, unit: 'px' },
  { key: 'climbReach', label: msg('Sobe até a uma distância de lado de'), min: 50, max: 1500, step: 10, unit: 'px' },
  { key: 'dropBelow', label: msg('Desce a partir de'), min: 5, max: 400, step: 5, unit: 'px' },
  { key: 'dropReach', label: msg('Desce até a uma distância de lado de'), min: 50, max: 1500, step: 10, unit: 'px' },
  { key: 'jumpTries', label: msg('Tentativas de pulo antes de desviar'), min: 1, max: 10, step: 1 },
  { key: 'rideDelay', label: msg('Entra no brinquedo depois de até'), min: 0, max: RIDE_OFF, step: 0.5, unit: 's', off: RIDE_OFF, hint: msg('Quando o dono entra num brinquedo, o bot entra também, num tempo sorteado de 0 até este. No fim do slider: Desativado.') },
  { key: 'rideLeave', label: msg('Sai do brinquedo depois do dono'), min: 0, max: 5, step: 0.05, unit: 's' },
  { key: 'lostDist', label: msg('Perdido a partir de'), min: 300, max: 6000, step: 50, unit: 'px' },
  { key: 'lostTime', label: msg('Cai do céu ao lado do dono depois de'), min: 0.5, max: 20, step: 0.5, unit: 's' },
]

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
function readNumber(raw: unknown, fallback: number, m?: BotParamMeta) {
  if (!finite(raw)) return fallback
  if (!m) return raw
  const lo = m.min / (m.scale ?? 1), hi = m.max / (m.scale ?? 1)
  return Math.min(hi, Math.max(lo, raw))
}
function readFields<T extends object>(raw: unknown, base: T, metas: readonly BotParamMeta[]): T {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = cloneObj(base) as Record<string, unknown>
  for (const [k, v] of Object.entries(out)) {
    const m = metas.find(x => x.key === k)
    if (Array.isArray(v)) {
      const got = r[k]
      if (Array.isArray(got) && got.length === 2) {
        const a = readNumber(got[0], v[0], m), b = readNumber(got[1], v[1], m)
        out[k] = [Math.min(a, b), Math.max(a, b)]
      }
    } else out[k] = readNumber(r[k], v as number, m)
  }
  return out as T
}
const LEVEL_FIELDS = BOT_LEVEL_META.flatMap(g => g.fields)
/** Only the fields of raw that metas know, each a number (or a range) inside its limits: a diff over some BotParams
 * part (an NPC's own AI, lib/pigchicken/npc.ts, keeps just what was changed on it). */
export function botFieldsDiff(raw: unknown, metas: readonly BotParamMeta[], shape: object): Record<string, number | [number, number]> {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: Record<string, number | [number, number]> = {}
  for (const m of metas) {
    const v = r[m.key], range = Array.isArray((shape as Record<string, unknown>)[m.key])
    if (range && Array.isArray(v) && v.length === 2 && finite(v[0]) && finite(v[1])) {
      const a = readNumber(v[0], 0, m), b = readNumber(v[1], 0, m)
      out[m.key] = [Math.min(a, b), Math.max(a, b)]
    } else if (!range && finite(v)) out[m.key] = readNumber(v, 0, m)
  }
  return out
}
export const BOT_LEVEL_FIELDS: readonly BotParamMeta[] = LEVEL_FIELDS
/** How long after its owner got on a toy a bot gets on too (s), drawn now; null: it does not (Desativado). */
export const botRideDelay = (f: BotFollow, rand: () => number = Math.random): number | null =>
  f.rideDelay >= RIDE_OFF ? null : rand() * f.rideDelay
/** The code's numbers with a saved or edited BotParams over them (anything missing or broken stays the code's). */
export function botParamsOver(raw: unknown, base: BotParams = CODE_BOT_PARAMS): BotParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const levels = (r.levels && typeof r.levels === 'object' ? r.levels : {}) as Record<string, unknown>
  return {
    levels: Object.fromEntries(BOT_LEVEL_KEYS.map(k => [k, readFields(levels[k], base.levels[k], LEVEL_FIELDS)])) as Record<BotLevelKey, BotLevel>,
    follow: readFields(r.follow, base.follow, BOT_FOLLOW_META),
    showAim: typeof r.showAim === 'boolean' ? r.showAim : base.showAim,
    idleNotes: typeof r.idleNotes === 'boolean' ? r.idleNotes : base.idleNotes,
  }
}

export type BotBrain = {
  move: 'rest' | 'go'
  gap: number // how close to its spot it wants to get (px) before resting
  offset: number // its spot beside the player (px, signed)
  wait: number // s before it reacts (rest) or before it may rest again (go)
  wander: number // s left of a step of its own (sign: direction)
  // tries, y: the jumps from about the same height in a row (it is not getting anywhere)
  // best, stall: the highest it got on this way up and for how long it has not got any higher
  jump: { press: number; release: number; cool: number; idle: number; tries: number; y: number; best: number; stall: number }
  drop: { press: number; cool: number; tries: number; y: number }
  // walking aside for a while (sign: direction; s left): what it does when jumping up or dropping down got it nowhere
  // (something solid above or below it), before trying again from another place
  // asideFly: it holds Pular on the way (a slow fall under what stopped it). search: how many times in a row it
  // had to, and which way the next one goes (each one farther than the last, to one side and then the other)
  aside: number
  asideFly: boolean
  search: { n: number; dir: number }
  // after going aside on a way up: straight up from here until it is above the place, and only then over to it
  // (walking back at once would put it under the same thing again)
  rise: boolean
  // going round something solid: to this x (past one of its ends), and then up (rise) or off the edge
  route: { x: number; up: boolean } | null
  grab: { press: number; rest: number }
  stuck: number // s pushing with something in the way
  far: number // s far away (lost)
  aim: number // where it aims now (rad; 0 right, -PI/2 up)
  aimTo: number // where the aim is going
  tune: number // the direction of its last note (an instrument walks its aim in steps: a melody)
  foe: number | null // the enemy it is on
  notice: number // s left before it shoots at that enemy
  fire: { hold: number; rest: number; left: number }
  reload: number // s with an empty item in the hand
}

const pick = (r: () => number, [a, b]: Range) => a + r() * (b - a)
const TAP = 0.07 // s Atirar stays down for one shot of an item that shoots once per press
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export function createBotBrain(rand: () => number = Math.random, follow: BotFollow = CODE_BOT_PARAMS.follow): BotBrain {
  return {
    move: 'rest', gap: pick(rand, follow.gap), offset: (rand() * 2 - 1) * follow.offset, wait: 0.4 + rand() * 0.8, wander: 0,
    jump: { press: 0, release: 0, cool: 0, idle: 0, tries: 0, y: 0, best: 0, stall: 0 }, drop: { press: 0, cool: pick(rand, follow.dropCool), tries: 0, y: 0 }, grab: { press: 0, rest: 0 }, aside: 0, asideFly: false, search: { n: 0, dir: 0 }, rise: false, route: null,
    stuck: 0, far: 0, aim: -Math.PI / 2, aimTo: -Math.PI / 2, tune: -Math.PI / 2 + (rand() * 2 - 1), foe: null, notice: 0, fire: { hold: 0, rest: 0.6 + rand(), left: 0 }, reload: 0,
  }
}

// one step: the actions it holds now, where it aims (null: nowhere in particular) and whether it is lost (the caller
// drops it beside the player)
export function botStep(b: BotBrain, s: BotSense, mode: BotMode, level: number, dt: number, rand: () => number = Math.random, P: BotParams = CODE_BOT_PARAMS): BotOut {
  const L = botLevelOf(level, P), F = P.follow
  const actions: BotActions = {}
  const { me, leader } = s

  // lost: too far for too long (the player went through a portal, it fell off the world)
  b.far = Math.hypot(leader.x - me.x, leader.y - me.y) > F.lostDist ? b.far + dt : 0
  if (b.far > F.lostTime) { b.far = 0; b.move = 'rest'; b.wait = pick(rand, L.react); return { actions, aim: null, lost: true } }

  // ---------- where it goes: an item of the kind it wants, else its spot beside the player ----------
  let item: BotSense['items'][number] | null = null
  // (a seat on its owner's toy comes first: it goes there and takes it like an item)
  if (s.ride) item = { x: s.ride.x, y: s.ride.y, offered: s.ride.near }
  else if (mode !== 'follow' && !s.armed) {
    let best = L.seek
    for (const it of s.items) { const d = Math.hypot(it.x - me.x, (it.y - me.y) * 0.6); if (d < best) { best = d; item = it } }
  }
  const dest = item ?? leader
  const lead = Math.abs(dest.x - me.x)
  const rise = me.y - dest.y // > 0: it is higher than the bot
  let walking = false
  b.wait = Math.max(0, b.wait - dt)
  // how much higher or lower the place has to be for it to go up or down: an item is only taken from right beside
  // it, so a little is enough (standing on the table over it, it gets down; under the table it lies on, it gets up)
  const upBy = item ? F.itemRise : F.climbRise, downBy = item ? F.itemBelow : F.dropBelow

  if (item) {
    // straight onto it, and Pegar once it is offered (a press, then a pause: one press takes it and equips it)
    b.move = 'go'; b.wander = 0
    const dx = item.x - me.x
    if (Math.abs(dx) > 6) { actions[dx > 0 ? 'right' : 'left'] = true; walking = true; if (Math.abs(dx) > L.runFar) actions.run = true }
    const g = b.grab
    if (g.press > 0) { g.press -= dt; actions.grab = true; if (g.press <= 0) g.rest = F.grabRest }
    else if (g.rest > 0) g.rest -= dt
    else if (item.offered) { g.press = F.grabPress; actions.grab = true }
  } else {
    b.grab.press = 0
    const dx = leader.x + b.offset - me.x, dist = Math.abs(dx)
    if (b.move === 'rest') {
      // the player went beyond its gap (or up where it can reach): after them once its reaction delay is over
      if (lead > b.gap * F.goAt || (rise > F.climbRise * 2 && lead < F.climbReach)) {
        if (b.wait <= 0) { b.move = 'go'; b.wait = pick(rand, F.restStay) }
      } else if (b.wait <= 0 && !b.wander && rand() < dt * F.wanderRate) {
        // a step of its own, now and then (the faster ones fidget a little more)
        b.wander = (rand() < 0.5 ? -1 : 1) * pick(rand, F.wander)
      }
      if (b.wander) {
        actions[b.wander > 0 ? 'right' : 'left'] = true
        b.wander = b.wander > 0 ? Math.max(0, b.wander - dt) : Math.min(0, b.wander + dt)
      }
    }
    if (b.move === 'go') {
      if (dist < b.gap * 0.4 || (lead < b.gap && rise < F.climbRise)) {
        // close enough: rest, with a new gap, spot and reaction for the next time
        b.move = 'rest'; b.gap = pick(rand, F.gap); b.offset = (rand() * 2 - 1) * F.offset; b.wait = pick(rand, L.react)
      } else {
        actions[dx > 0 ? 'right' : 'left'] = true; walking = true
        if (dist > L.runFar) actions.run = true
      }
    }
  }
  // something in the way: it pushes but does not move
  b.stuck = walking && me.grounded && Math.abs(me.vx) < 8 ? b.stuck + dt : 0

  // ---------- round something solid: under a roof it can not jump through, on a floor it can not drop through ----------
  if (b.route && (b.aside || (b.route.up ? rise <= upBy : -rise <= downBy || !me.grounded))) b.route = null
  if (!b.route && !b.aside && !b.rise && me.grounded) {
    const span = rise > upBy && lead < F.climbReach ? s.roofOver?.(me.x, me.y - F.head, dest.y)
      : -rise > downBy && lead < F.dropReach && me.y < s.ground - 4 ? s.floorUnder?.(me.x, me.y) : null
    if (span) {
      // the end that makes the shorter way: to it, and from it to the place
      const ends = [span.l - F.edge, span.r + F.edge]
      const x = ends.reduce((a, c) => (Math.abs(c - me.x) + Math.abs(c - dest.x) < Math.abs(a - me.x) + Math.abs(a - dest.x) ? c : a))
      b.route = { x, up: rise > 0 }
    }
  }
  if (b.route) {
    const dx = b.route.x - me.x
    // (a wall before the end: the other way round is left to the tries below)
    if (Math.abs(dx) < 14 || b.stuck > 0.6) { if (b.route.up && Math.abs(dx) < 14) b.rise = true; b.route = null }
    else {
      delete actions.left; delete actions.right; delete actions.run
      actions[dx > 0 ? 'right' : 'left'] = true
      if (Math.abs(dx) > L.runFar) actions.run = true
      b.stuck = me.grounded && Math.abs(me.vx) < 8 ? b.stuck + dt : 0
      return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false }
    }
  }

  // ---------- aside: jumping or dropping got it nowhere (a solid floor above or below): it walks on, then tries again ----------
  const wantDown = -rise > downBy && lead < F.dropReach
  if (b.aside) {
    // (a wall in its way turns it round; falling off the edge ends it)
    if (b.stuck > 0.3) { b.aside = -b.aside; b.stuck = 0 }
    delete actions.left; delete actions.right
    actions[b.aside > 0 ? 'right' : 'left'] = true
    if (b.asideFly && !me.grounded) actions.jump = true
    if (!me.grounded && wantDown) { actions.crouch = true; b.aside = 0 }
    else b.aside = b.aside > 0 ? Math.max(0, b.aside - dt) : Math.min(0, b.aside + dt)
    if (!b.aside) { b.jump.best = me.y; b.jump.stall = 0; b.jump.press = 0; b.jump.release = 0.06; b.rise = rise > upBy }
    return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false }
  }
  // (the first time toward the place when it is to one side, else either way; then the other way, farther each time)
  const goAside = (fly: boolean) => {
    const q = b.search
    if (!q.n || !q.dir) q.dir = lead > 60 ? Math.sign(dest.x - me.x) : rand() < 0.5 ? -1 : 1
    b.aside = q.dir * pick(rand, F.aside) * (1 + q.n * 0.8)
    b.asideFly = fly; b.rise = false
    q.n++; q.dir = -q.dir
  }

  // ---------- down: hold Agachar falling (through the floating floors); on one above the place, drop through it ----------
  const dr = b.drop
  dr.cool = Math.max(0, dr.cool - dt)
  if (wantDown && !me.grounded) actions.crouch = true
  else if (wantDown && me.y < s.ground - 4) {
    if (dr.press > 0) {
      dr.press -= dt
      actions.crouch = true; actions.jump = dr.press < 0.06; delete actions.left; delete actions.right; delete actions.run
      if (dr.press <= 0) dr.cool = pick(rand, F.dropCool) * 0.4
      return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false }
    }
    if (dr.cool <= 0) {
      // still on the floor it tried to drop through: a solid one. It walks to its edge
      if (Math.abs(me.y - dr.y) < F.sameHeight) dr.tries++; else { dr.tries = 1; dr.y = me.y }
      if (dr.tries > F.dropTries) { dr.tries = 0; goAside(false) }
      else { dr.press = 0.14; actions.crouch = true; delete actions.left; delete actions.right; delete actions.run; return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false } }
    }
  } else if (dr.press > 0) dr.press = 0

  // ---------- up: jump, and in the air jump again and hold it (the wings: more jumps, then a slow fall) ----------
  const j = b.jump
  // an enemy right beside it: the sharper ones jump away
  const pressed = L.dodge > 0 && s.foes.some(f => Math.abs(f.x - me.x) < L.dodge && Math.abs(f.y - me.y) < 120)
  if (b.rise && rise <= -F.riseOver) b.rise = false
  const climb = b.rise || (rise > upBy && lead < F.climbReach)
  if (b.rise) { delete actions.left; delete actions.right; delete actions.run }
  // (only the way up goes on jumping in the air; the rest is one jump off the ground, and never on its way down)
  const wantUp = climb || (!wantDown && me.grounded && (b.stuck > 0.35 || pressed))
  // (it got level with the place: the next time it has to go round something starts afresh)
  if (!climb && !wantDown && me.grounded) b.search.n = 0
  // in the air on the way up and not getting any higher: something solid is over it. It glides aside and tries there
  if (climb && !me.grounded) {
    if (me.y < j.best - 12) { j.best = me.y; j.stall = 0 } else j.stall += dt
    if (j.stall > F.stall) { j.stall = 0; goAside(true); actions.jump = true; return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false } }
  } else { j.best = me.y; j.stall = 0 }
  if (me.grounded) j.cool = Math.max(0, j.cool - dt)
  // (a hop for nothing while it rests)
  if (!wantUp && me.grounded && b.move === 'rest' && j.press <= 0 && j.idle <= 0 && rand() < dt * F.hopRate) j.idle = pick(rand, F.jumpPress)
  if (j.idle > 0) { j.idle -= dt; actions.jump = true }
  else if (j.press > 0) {
    j.press -= dt; actions.jump = true
    if (j.press <= 0) j.release = pick(rand, F.flapRelease)
  } else if (j.release > 0) j.release -= dt
  else if (wantUp && (me.grounded ? j.cool <= 0 || b.rise : (me.vy ?? 0) > F.flapAt)) {
    if (me.grounded && climb) {
      // from the same height again and again: something solid is over it. It walks aside before the next try
      if (Math.abs(me.y - j.y) < F.sameHeight) j.tries++; else { j.tries = 1; j.y = me.y }
      if (j.tries > F.jumpTries) { j.tries = 0; goAside(false); return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false } }
    }
    j.press = pick(rand, me.grounded ? F.jumpPress : F.flapPress); actions.jump = true
    if (me.grounded) { j.cool = pick(rand, L.hopCool); b.stuck = 0 }
  }
  return { actions, aim: aimAndFire(b, s, mode, L, P, actions, dt, rand), lost: false }
}

// What its hands do: an instrument plays phrases (each note a step of the aim away from the last one, a melody; at an
// enemy in sight when there is one), a firearm shoots the nearest enemy it can hit. Returns where it aims.
function aimAndFire(b: BotBrain, s: BotSense, mode: BotMode, L: BotLevel, P: BotParams, actions: BotActions, dt: number, rand: () => number): number | null {
  const f = b.fire
  if (mode === 'follow' || !s.armed) { b.foe = null; f.hold = 0; b.reload = 0; return null }
  // out of shots: Recarregar, after the time it takes to notice (and again if nothing came of it)
  if (s.empty) {
    f.hold = 0
    const before = b.reload
    b.reload += dt
    const at = L.notice[1] + 0.1
    if (before < at && b.reload >= at) actions.reload = true
    if (b.reload > at + 2.5) b.reload = 0
    return b.aim
  }
  b.reload = 0
  const reach = Math.min(L.sight, s.range)
  const foe = s.foes.find(o => o.clear && Math.hypot(o.x - s.origin.x, o.y - s.origin.y) <= reach) ?? null
  const toFoe = foe ? Math.atan2(foe.y - s.origin.y, foe.x - s.origin.x) : 0

  if (mode === 'musical') {
    // nobody to play at: it keeps quiet (the note already down ends, and so does the phrase), unless it plays for nothing
    if (!foe && !P.idleNotes) {
      b.foe = null
      if (f.hold > 0) { f.hold -= dt; actions.fire = true; return b.aim }
      f.left = 0; f.rest = 0
      return null
    }
    // an enemy it had not seen: it takes the time of its level to notice, then starts a phrase at it
    if (foe && b.foe !== foe.id) { b.foe = foe.id; b.notice = pick(rand, L.notice); if (f.hold <= 0) { f.left = 0; f.rest = 0 } }
    if (!foe) b.foe = null
    if (foe && b.notice > 0) { b.notice = Math.max(0, b.notice - dt); if (f.hold <= 0) { b.aim = b.aimTo = toFoe; return b.aim } }
    if (f.hold > 0) { f.hold -= dt; actions.fire = true; if (f.hold <= 0) { f.left--; f.rest = f.left > 0 ? pick(rand, L.noteRest) : pick(rand, L.phraseRest) } }
    else if (f.rest > 0) f.rest -= dt
    else {
      if (f.left <= 0) f.left = Math.round(pick(rand, L.phrase))
      // the next note: at the enemy (a little around it, so the notes vary), else (playing for nothing) a step from
      // the last note, kept in the upper half (notes fly over the heads, not into the ground)
      if (foe) b.tune = toFoe + (rand() * 2 - 1) * (0.06 + L.aimErr)
      else {
        const step = (rand() < 0.5 ? -1 : 1) * (rand() < 0.18 ? pick(rand, [0.8, 1.5]) : pick(rand, [0.15, 0.55]))
        let next = b.tune + step
        if (next > 0.3 || next < -Math.PI - 0.3) next = b.tune - step
        b.tune = Math.max(-Math.PI - 0.3, Math.min(0.3, next))
      }
      b.aim = b.aimTo = wrap(b.tune)
      // now and then a longer note
      f.hold = Math.max(s.minHold, pick(rand, [0.08, 0.16]) * (rand() < 0.2 ? 3 : 1)); actions.fire = true
    }
    return b.aim
  }

  // a firearm
  if (!foe) { b.foe = null; f.hold = 0; return null }
  if (b.foe !== foe.id) { b.foe = foe.id; b.notice = pick(rand, L.notice); b.aimTo = toFoe + (rand() * 2 - 1) * L.aimErr }
  b.notice = Math.max(0, b.notice - dt)
  // the aim turns to it; each shot is a little off, less so the sharper it is
  const off = wrap(b.aimTo - toFoe)
  const goal = toFoe + Math.max(-L.aimErr, Math.min(L.aimErr, off))
  const d = wrap(goal - b.aim), stepMax = L.turn * dt
  b.aim = wrap(Math.abs(d) <= stepMax ? goal : b.aim + Math.sign(d) * stepMax)
  if (f.hold > 0) { f.hold -= dt; actions.fire = true; if (f.hold <= 0) { f.rest = pick(rand, L.shotRest); b.aimTo = toFoe + (rand() * 2 - 1) * L.aimErr } }
  else if (f.rest > 0) f.rest -= dt
  else if (b.notice <= 0 && Math.abs(wrap(goal - b.aim)) < 0.1) { f.hold = Math.max(s.minHold, s.auto === false ? TAP : pick(rand, L.shotHold)); actions.fire = true }
  return b.aim
}
