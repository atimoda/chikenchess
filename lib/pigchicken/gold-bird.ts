// The hummingbirds of the Pátio and their flowers. First the Beija-flor-dourado: a golden hummingbird that lives loose in a Pátio and is very hard to catch, like the golden
// snitch of a broom game. An element of the layout (Modo editor → Almas) is its flower: it is born there, wanders
// the Pátio hovering from spot to spot and darts away from any player that comes near. Only a Passaguá catches it,
// and then it is a soul like the others (species 'gold', lib/pigchicken/souls.ts) that counts as many.
//
// Everything about how it flies and runs is the element's params, so each Pátio tunes its own. Pure: the params, the
// bird and its step; the runtime (who flies it, online) is in gold-bird-store.ts, the frame in
// components/pigchicken/gold-bird-play.ts and the drawing in components/pigchicken/draw/gold-bird.ts.
import { msg } from '../i18n'
import { SOUL_HUNTS, type SoulActParams, type SoulHunt } from './soul-acts'

// ---------- which hummingbird ----------

// A flower says which hummingbird lives by it (`kind`): the Beija-flor-dourado or one of the rare ones, by its id in
// the Biblioteca de almas (lib/pigchicken/soul-library.ts). The flower wears its colours. They all fly loose the same way.
export const HUMMER_IDS = ['gold', 'rare.beija-flor-de-papel', 'rare.brilho-de-fogo', 'rare.tesoura', 'rare.ametista', 'rare.besourinho', 'rare.papo-branco', 'rare.beija-flor-preto'] as const
export type HummerId = (typeof HUMMER_IDS)[number]
export const isHummer = (v: unknown): v is HummerId => HUMMER_IDS.includes(v as HummerId)

// ---------- params ----------

export type GoldBirdParams = {
  kind: HummerId // which hummingbird lives by this flower
  speed: number // px/s from one spot to the next while nobody bothers it
  fleeSpeed: number // px/s running from a player
  alert: number // px: a player nearer than this scares it
  react: number // s it takes to notice a player inside that distance
  hover: number // s it hovers at each spot (0.6 to 1.4 times this)
  range: number // px it wanders from its flower; 0: the whole Pátio
  stamina: number // s it can keep running before it tires; 0: it never tires
  rest: number // s it stays tired: slow, and it does not run
  height: number // px it keeps over the floor at least
  respawn: number // s after it was caught until another one is born at the flower; 0: never (until the Pátio opens again)
  worth: number // the souls it counts as in a Gaiola
  // the Beija-flor-dourado, caught and let out of the Gaiola, hunts souls for its owner (lib/pigchicken/soul-acts.ts, "Caçar almas"):
  hunt: SoulHunt // what it goes for
  huntSpeed: number // px/s it flies at its prey
  huntEvery: number // s between two catches
  huntRange: number // px: how far from itself it sees a prey
}
export type GoldNumber = Exclude<keyof GoldBirdParams, 'hunt' | 'kind'>
export const GOLD_BIRD_DEFAULTS: GoldBirdParams = { kind: 'gold', speed: 260, fleeSpeed: 900, alert: 420, react: 0.12, hover: 1.2, range: 0, stamina: 6, rest: 1.5, height: 140, respawn: 0, worth: 25, hunt: 'free', huntSpeed: 700, huntEvery: 4, huntRange: 700 }
export const GOLD_BIRD_RANGES: Record<GoldNumber, { min: number; max: number; step: number }> = {
  speed: { min: 60, max: 800, step: 10 }, fleeSpeed: { min: 200, max: 2000, step: 20 }, alert: { min: 80, max: 1200, step: 10 },
  react: { min: 0, max: 1, step: 0.02 }, hover: { min: 0.2, max: 6, step: 0.1 }, range: { min: 0, max: 6000, step: 100 },
  stamina: { min: 0, max: 30, step: 0.5 }, rest: { min: 0.2, max: 10, step: 0.1 }, height: { min: 40, max: 600, step: 10 },
  respawn: { min: 0, max: 600, step: 5 }, worth: { min: 1, max: 99, step: 1 },
  huntSpeed: { min: 100, max: 1500, step: 10 }, huntEvery: { min: 1, max: 30, step: 0.5 }, huntRange: { min: 50, max: 2000, step: 10 },
}
export const GOLD_BIRD_LABELS: Record<GoldNumber, { label: string; hint: string }> = {
  speed: { label: msg('Velocidade de passeio'), hint: msg('A velocidade dele de um ponto a outro enquanto ninguém o incomoda.') },
  fleeSpeed: { label: msg('Velocidade de fuga'), hint: msg('A velocidade dele fugindo de um player. A galinha corre a cerca de 510.') },
  alert: { label: msg('Distância de alerta'), hint: msg('Um player mais perto do que isto o assusta e ele foge.') },
  react: { label: msg('Tempo de reação'), hint: msg('Quanto ele demora para notar um player dentro da distância de alerta. Maior: mais fácil de pegar.') },
  hover: { label: msg('Pausa pairando'), hint: msg('Quanto tempo ele paira em cada ponto antes de ir para o próximo.') },
  range: { label: msg('Raio de passeio'), hint: msg('Até onde ele se afasta da flor. No começo da barra: o Pátio inteiro.') },
  stamina: { label: msg('Fôlego'), hint: msg('Quanto tempo ele aguenta fugindo sem parar antes de cansar. No começo da barra: nunca cansa.') },
  rest: { label: msg('Descanso'), hint: msg('Quanto tempo ele fica cansado: lento e sem fugir. É a hora de pegá-lo.') },
  height: { label: msg('Altura mínima'), hint: msg('A altura que ele mantém acima do chão, no mínimo.') },
  respawn: { label: msg('Nasce de novo após'), hint: msg('Depois de capturado, quanto tempo até outro nascer na flor. No começo da barra: não nasce de novo enquanto o Pátio está aberto.') },
  worth: { label: msg('Vale por (almas)'), hint: msg('Quantas almas ele conta na gaiola de quem o captura, nos Baús de Merecimento.') },
  huntSpeed: { label: msg('Velocidade da caça'), hint: msg('A velocidade com que ele voa até a presa. A galinha corre a cerca de 510.') },
  huntEvery: { label: msg('Intervalo entre capturas'), hint: msg('Quanto tempo ele espera entre uma captura e a próxima.') },
  huntRange: { label: msg('Alcance da caça'), hint: msg('Até onde ele enxerga uma presa, contado de onde ele está.') },
}
// the numbers, in the order the Editar shows them: loose in the Pátio, then caught
export const GOLD_WILD_KEYS: GoldNumber[] = ['speed', 'fleeSpeed', 'alert', 'react', 'hover', 'range', 'stamina', 'rest', 'height', 'respawn']
export const GOLD_CAUGHT_KEYS: GoldNumber[] = ['worth', 'huntSpeed', 'huntEvery', 'huntRange']
export const GOLD_BIRD_KEYS: GoldNumber[] = [...GOLD_WILD_KEYS, ...GOLD_CAUGHT_KEYS]

export const defaultGoldBird = (): GoldBirdParams => ({ ...GOLD_BIRD_DEFAULTS })
const snap = (v: number, r: { min: number; max: number; step: number }) => Math.round(Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) * 1000) / 1000
/** what comes from storage, the database or another player, cleaned (a missing number: the default) */
export function normalizeGoldBird(raw: unknown): GoldBirdParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, out = defaultGoldBird()
  for (const k of GOLD_BIRD_KEYS) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, GOLD_BIRD_RANGES[k]) }
  if (typeof r.hunt === 'string' && Object.prototype.hasOwnProperty.call(SOUL_HUNTS, r.hunt)) out.hunt = r.hunt as SoulHunt
  if (isHummer(r.kind)) out.kind = r.kind
  return out
}
/** what a Beija-flor-dourado's soul does let out of a Gaiola, over its sheet in the library: this flower's hunt */
export const goldSoulAct = (p: GoldBirdParams): Partial<SoulActParams> => ({ help: 'hunt', hunt: p.hunt, huntSpeed: p.huntSpeed, every: p.huntEvery, range: p.huntRange })

// ---------- shape ----------

// its flower in the layout (world units): the bird is born over it
export const GOLD_BIRD_BOX = { w: 70, h: 110 } as const
// where it is born: over the flower's head
export const goldNest = (el: { x: number; y: number; w: number }) => ({ x: el.x + el.w / 2, y: el.y - 30 })
// how near a Passaguá's arc has to pass (px)
export const GOLD_BIRD_R = 22

// ---------- the bird ----------

// hover: at a spot; dart: on its way to the next one; flee: running from a player; tired: out of breath
export type GoldMode = 'hover' | 'dart' | 'flee' | 'tired'
export type GoldBird = {
  x: number; y: number; vx: number; vy: number; face: 1 | -1
  mode: GoldMode
  t: number // s left hovering or tired
  tx: number; ty: number // where it is going (dart, flee)
  seen: number // s a player has been inside its alert
  breath: number // s of running it still has
}
export type GoldBox = { l: number; r: number; t: number; b: number } // the air it keeps inside (b: the floor)
export type GoldEnv = { nest: { x: number; y: number }; box: GoldBox; threats: readonly { x: number; y: number }[] }

export const newGoldBird = (nest: { x: number; y: number }, p: GoldBirdParams): GoldBird =>
  ({ x: nest.x, y: nest.y, vx: 0, vy: 0, face: 1, mode: 'hover', t: p.hover, tx: nest.x, ty: nest.y, seen: 0, breath: p.stamina })

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
// a point inside the air it may be in: the Pátio's box, over the floor by its height, and within its range of the flower
function inside(x: number, y: number, p: GoldBirdParams, env: GoldEnv) {
  const b = env.box, pad = 30, floor = b.b - p.height
  let nx = Math.max(b.l + pad, Math.min(b.r - pad, x)), ny = Math.max(Math.min(b.t + pad, floor), Math.min(floor, y))
  if (p.range > 0) {
    const dx = nx - env.nest.x, dy = ny - env.nest.y, d = Math.hypot(dx, dy)
    if (d > p.range) { nx = env.nest.x + (dx / d) * p.range; ny = Math.min(floor, env.nest.y + (dy / d) * p.range) }
  }
  return { x: nx, y: ny }
}
const nearest = (x: number, y: number, threats: GoldEnv['threats']) => {
  let best = Infinity, at: { x: number; y: number } | null = null
  for (const t of threats) { const d = Math.hypot(t.x - x, t.y - y); if (d < best) { best = d; at = t } }
  return { d: best, at }
}
// how near the straight way from a to b passes a point
function wayDist(ax: number, ay: number, bx: number, by: number, px: number, py: number) {
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy
  const k = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0
  return Math.hypot(ax + dx * k - px, ay + dy * k - py)
}
/** the next spot of its walk: anywhere in its air, not too near where it is */
export function goldWanderSpot(b: GoldBird, p: GoldBirdParams, env: GoldEnv, rand: () => number = Math.random) {
  const box = env.box
  let best = inside(b.x, b.y, p, env), far = -1
  for (let i = 0; i < 6; i++) {
    const reach = lerp(250, 1100, rand()), a = rand() * Math.PI * 2
    // (when it wanders the whole Pátio, now and then somewhere far along it)
    const wide = p.range <= 0 && rand() < 0.25
    const s = inside(wide ? lerp(box.l, box.r, rand()) : b.x + Math.cos(a) * reach, wide ? lerp(box.t, box.b, rand()) : b.y + Math.sin(a) * reach * 0.6, p, env)
    const d = Math.hypot(s.x - b.x, s.y - b.y), near = nearest(s.x, s.y, env.threats).d
    // away from the players, and somewhere else
    const score = Math.min(d, 700) + Math.min(near, p.alert * 2) * 1.5
    if (score > far) { far = score; best = s }
  }
  return best
}
/** where it runs to: the spot of a few tries that ends farthest from every player, by a way that passes none of them */
export function goldEscapeSpot(b: GoldBird, p: GoldBirdParams, env: GoldEnv, rand: () => number = Math.random) {
  const from = nearest(b.x, b.y, env.threats).at
  const away = from ? Math.atan2(b.y - from.y, b.x - from.x) : rand() * Math.PI * 2
  const reach = Math.max(500, p.alert * 1.6)
  let best = inside(b.x, b.y, p, env), top = -Infinity
  for (let i = 0; i < 14; i++) {
    // most tries go away from the player; a few anywhere, so a corner is no trap (it goes over their head)
    const a = i < 9 ? away + (rand() - 0.5) * Math.PI * 0.9 : rand() * Math.PI * 2
    const s = inside(b.x + Math.cos(a) * reach * lerp(0.8, 1.8, rand()), b.y + Math.sin(a) * reach * lerp(0.5, 1.2, rand()), p, env)
    let score = Math.min(nearest(s.x, s.y, env.threats).d, p.alert * 3)
    // (a spot the walls squeezed back near where it is does not take it anywhere)
    score += Math.min(Math.hypot(s.x - b.x, s.y - b.y), reach) * 0.35
    for (const t of env.threats) if (wayDist(b.x, b.y, s.x, s.y, t.x, t.y) < p.alert * 0.45) score -= p.alert * 2
    if (score > top) { top = score; best = s }
  }
  return best
}

// how fast it turns to the speed it wants (1/s): a hummingbird stops and starts at once
const SNAP = 12
/** a frame of its life. Returns the bird (the same object, moved) */
export function goldBirdStep(b: GoldBird, p: GoldBirdParams, env: GoldEnv, dt: number, rand: () => number = Math.random): GoldBird {
  const near = nearest(b.x, b.y, env.threats)
  // tired: it drifts where it is until its breath is back, whoever comes
  if (b.mode === 'tired') {
    b.t -= dt
    b.vx = lerp(b.vx, 0, Math.min(1, dt * 4)); b.vy = lerp(b.vy, 0, Math.min(1, dt * 4))
    if (b.t <= 0) { b.mode = 'hover'; b.t = 0; b.breath = p.stamina; b.seen = p.react }
  } else {
    // a player inside its alert: after its reaction, it runs
    b.seen = near.d < p.alert ? b.seen + dt : 0
    const scared = near.d < p.alert && b.seen >= p.react
    if (b.mode === 'flee') {
      b.breath -= dt
      // somebody in its way (or right on it): another way out
      const ahead = near.at && near.d < p.alert * 0.5 && (near.at.x - b.x) * b.vx + (near.at.y - b.y) * b.vy > 0
      if (p.stamina > 0 && b.breath <= 0) { b.mode = 'tired'; b.t = p.rest }
      else if (ahead) { const s = goldEscapeSpot(b, p, env, rand); b.tx = s.x; b.ty = s.y }
    } else {
      // its breath comes back while nobody chases it
      b.breath = Math.min(p.stamina, b.breath + dt)
      if (scared) { const s = goldEscapeSpot(b, p, env, rand); b.mode = 'flee'; b.tx = s.x; b.ty = s.y }
    }
    if (b.mode === 'hover') {
      b.t -= dt
      b.vx = lerp(b.vx, 0, Math.min(1, dt * SNAP)); b.vy = lerp(b.vy, 0, Math.min(1, dt * SNAP))
      if (b.t <= 0) { const s = goldWanderSpot(b, p, env, rand); b.mode = 'dart'; b.tx = s.x; b.ty = s.y }
    } else if (b.mode === 'dart' || b.mode === 'flee') {
      const speed = b.mode === 'flee' ? p.fleeSpeed : p.speed
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy)
      if (d <= Math.max(10, speed * dt)) {
        // there: running, it goes on while a player is still near; else it hovers (a short while after a scare)
        if (b.mode === 'flee' && scared) { const s = goldEscapeSpot(b, p, env, rand); b.tx = s.x; b.ty = s.y }
        else { b.t = p.hover * lerp(0.6, 1.4, rand()) * (b.mode === 'flee' ? 0.5 : 1); b.mode = 'hover' }
      } else {
        const k = Math.min(1, dt * SNAP)
        b.vx = lerp(b.vx, (dx / d) * speed, k); b.vy = lerp(b.vy, (dy / d) * speed, k)
      }
    }
  }
  b.x += b.vx * dt; b.y += b.vy * dt
  // (the walls and the floor: it never leaves its air)
  const box = env.box, floor = box.b - Math.min(p.height, 40)
  if (b.x < box.l + 10) { b.x = box.l + 10; b.vx = Math.max(0, b.vx) } else if (b.x > box.r - 10) { b.x = box.r - 10; b.vx = Math.min(0, b.vx) }
  if (b.y < box.t + 10) { b.y = box.t + 10; b.vy = Math.max(0, b.vy) } else if (b.y > floor) { b.y = floor; b.vy = Math.min(0, b.vy) }
  if (Math.abs(b.vx) > 20) b.face = b.vx > 0 ? 1 : -1
  return b
}
