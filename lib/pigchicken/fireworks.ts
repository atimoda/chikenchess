// Realistic fireworks simulation for the Pátio: choreographed salvos (solos, fan trios, grand finale), mortar muzzle
// flashes, helical/wobbling rising rockets with glowing charcoal tails, 3D-projected Hanabi shells (Chrysanthemum
// double-shell with color-shift, 3-layer Peony with strobe tips, Kamuro Willow, Palm with rising gold tail, 3D Saturn
// Double Ring, Brocade Crown Crackle, Crossette 4-way splits), aerodynamic drag, glitter sparks and smoke puffs.
// Pure: no DOM, canvas or Web Audio; components/pigchicken/draw/fireworks.ts draws it and lib/pigchicken/sfx.ts plays it.
import { msg } from '../i18n'

export type FireworkStyle =
  | 'off'
  | 'auto'
  | 'chrysanthemum'
  | 'peony'
  | 'willow'
  | 'palm'
  | 'ring'
  | 'crackle'
  | 'crossette'

export type ActiveFireworkStyle = Exclude<FireworkStyle, 'off' | 'auto'>

export const FIREWORK_STYLES: readonly { value: FireworkStyle; label: string }[] = [
  { value: 'off', label: msg('Desligado') },
  { value: 'auto', label: msg('Show variado') },
  { value: 'chrysanthemum', label: msg('Crisântemo') },
  { value: 'peony', label: msg('Peônia') },
  { value: 'willow', label: msg('Salgueiro') },
  { value: 'palm', label: msg('Palmeira') },
  { value: 'ring', label: msg('Anel duplo') },
  { value: 'crackle', label: msg('Estalo') },
  { value: 'crossette', label: msg('Crossette') },
]

export const ACTIVE_FIREWORK_STYLES: readonly ActiveFireworkStyle[] = [
  'chrysanthemum', 'peony', 'willow', 'palm', 'ring', 'crackle', 'crossette',
]

export type FireworkPalette = 'festive' | 'gold' | 'neon' | 'sunset' | 'ice' | 'rainbow' | 'event'

export const FIREWORK_PALETTES: readonly { value: FireworkPalette; label: string }[] = [
  { value: 'festive', label: msg('Festivo') },
  { value: 'gold', label: msg('Dourado e prata') },
  { value: 'neon', label: msg('Neon') },
  { value: 'sunset', label: msg('Pôr do sol') },
  { value: 'ice', label: msg('Gelo e safira') },
  { value: 'rainbow', label: msg('Arco-íris') },
  { value: 'event', label: msg('Cor do evento') },
]

// Pyrotechnic mineral-salt colors (strontium ruby, barium emerald, copper blue, sodium gold, cesium violet)
export const PALETTE_COLORS: Record<Exclude<FireworkPalette, 'event'>, readonly string[]> = {
  festive: ['#ff335c', '#ffd166', '#2ec4ff', '#38e878', '#b86bff', '#ff8c2b'],
  gold: ['#ffe8a3', '#ffc845', '#ff9f2e', '#fff6e0', '#d9e6f2', '#ffda75'],
  neon: ['#ff1f8e', '#00f5d4', '#aaff00', '#9b5de5', '#00b4ff', '#ffe600'],
  sunset: ['#ff3b4e', '#ff7b29', '#ffcc33', '#ff4d94', '#ffa86b', '#d91e85'],
  ice: ['#7ce8ff', '#28a8ff', '#bdf4ff', '#62ffe4', '#94b8ff', '#ffffff'],
  rainbow: ['#ff2e55', '#ff8c1a', '#ffd93b', '#3ae374', '#18dcff', '#7d5fff', '#ff4dd2'],
}

// Game events that a Lançador de fogos (element `firework`) can listen to
export type FireworkTrigger =
  | 'hit'
  | 'patioOpen'
  | 'chestOpen'
  | 'bossDone'
  | 'songWin'
  | 'matchStart'
  | 'matchWin'
  | 'mineWin'
  | 'chessWin'
  | 'gameWin'

export const FIREWORK_TRIGGERS: readonly { value: FireworkTrigger; label: string }[] = [
  { value: 'hit', label: msg('Ao acertar') },
  { value: 'patioOpen', label: msg('Ao abrir o Pátio') },
  { value: 'chestOpen', label: msg('Ao abrir um Baú') },
  { value: 'bossDone', label: msg('Ao afinar uma Entidade') },
  { value: 'songWin', label: msg('Ao vencer uma música') },
  { value: 'matchStart', label: msg('No início da partida') },
  { value: 'matchWin', label: msg('Ao vencer a partida') },
  { value: 'mineWin', label: msg('Ao vencer o Campo minado') },
  { value: 'chessWin', label: msg('Ao vencer no chickenchess') },
  { value: 'gameWin', label: msg('Ao vencer um jogo') },
]

export type FireworkConfig = {
  style: FireworkStyle
  palette: FireworkPalette
  shots: number // 1..60 rockets in the salvo
  duration: number // 0..60 s over which the salvo fires (0 = all at once)
  height: number // 120..900 px above origin where rockets burst
  scale: number // 0.5..2.0 burst size multiplier
  sound: boolean
}

export type FireworkLauncherParams = FireworkConfig & {
  trigger: FireworkTrigger
  delay: number // 0..15 s before the salvo begins
}

export const FIREWORK_LIMITS = {
  shots: { min: 1, max: 60, step: 1 },
  duration: { min: 0, max: 60, step: 0.2 },
  height: { min: 120, max: 900, step: 20 },
  scale: { min: 0.5, max: 2, step: 0.1 },
  delay: { min: 0, max: 15, step: 0.2 },
} as const

// The mortar tube box in the layout (world units; stands on its bottom)
export const FIREWORK_LAUNCHER_BOX = { w: 46, h: 64 } as const

export function defaultFireworkConfig(style: FireworkStyle = 'off', overrides?: Partial<FireworkConfig>): FireworkConfig {
  return {
    style,
    palette: 'festive',
    shots: 6,
    duration: 2.4,
    height: 360,
    scale: 1,
    sound: true,
    ...overrides,
  }
}

// Tailored defaults per game event
export const FIREWORK_PRESETS = {
  chestSimple: (): FireworkConfig => defaultFireworkConfig('off', { palette: 'event', shots: 3, duration: 1.2, height: 280, scale: 0.9 }),
  chestLegendary: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'event', shots: 6, duration: 2.2, height: 360, scale: 1.1 }),
  boss: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'event', shots: 10, duration: 3.6, height: 420, scale: 1.2 }),
  song: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'festive', shots: 8, duration: 2.8, height: 380, scale: 1.1 }),
  templeStage: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'festive', shots: 6, duration: 2.0, height: 360, scale: 1.1 }),
  templeVictory: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'gold', shots: 14, duration: 4.4, height: 440, scale: 1.3 }),
  match: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'event', shots: 12, duration: 4.0, height: 440, scale: 1.3 }),
  chess: (): FireworkConfig => defaultFireworkConfig('willow', { palette: 'gold', shots: 5, duration: 2.0, height: 340, scale: 1.0 }),
  mine: (): FireworkConfig => defaultFireworkConfig('auto', { palette: 'festive', shots: 10, duration: 3.4, height: 420, scale: 1.2 }),
  launcher: (): FireworkLauncherParams => ({ ...defaultFireworkConfig('auto', { shots: 5, duration: 2.0, height: 380, scale: 1.0 }), trigger: 'hit', delay: 0 }),
}

const STYLE_SET = new Set<string>(FIREWORK_STYLES.map(s => s.value))
const PALETTE_SET = new Set<string>(FIREWORK_PALETTES.map(p => p.value))
const TRIGGER_SET = new Set<string>(FIREWORK_TRIGGERS.map(t => t.value))
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const snap = (v: number, r: { min: number; max: number; step: number }) =>
  clamp(Math.round(Math.round(v / r.step) * r.step * 100) / 100, r.min, r.max)

export function normalizeFireworkConfig(raw: unknown, fallback: FireworkConfig): FireworkConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback }
  const r = raw as Record<string, unknown>
  return {
    style: typeof r.style === 'string' && STYLE_SET.has(r.style) ? (r.style as FireworkStyle) : fallback.style,
    palette: typeof r.palette === 'string' && PALETTE_SET.has(r.palette) ? (r.palette as FireworkPalette) : fallback.palette,
    shots: Math.round(snap(num(r.shots, fallback.shots), FIREWORK_LIMITS.shots)),
    duration: snap(num(r.duration, fallback.duration), FIREWORK_LIMITS.duration),
    height: Math.round(snap(num(r.height, fallback.height), FIREWORK_LIMITS.height)),
    scale: snap(num(r.scale, fallback.scale), FIREWORK_LIMITS.scale),
    sound: typeof r.sound === 'boolean' ? r.sound : fallback.sound,
  }
}

export function normalizeFireworkLauncher(raw: unknown): FireworkLauncherParams {
  const fb = FIREWORK_PRESETS.launcher()
  const base = normalizeFireworkConfig(raw, fb)
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    ...base,
    trigger: typeof r.trigger === 'string' && TRIGGER_SET.has(r.trigger) ? (r.trigger as FireworkTrigger) : fb.trigger,
    delay: snap(num(r.delay, fb.delay), FIREWORK_LIMITS.delay),
  }
}

// ---------- simulation ----------

export type FireworkQuality = 'high' | 'medium' | 'low' | 'lowest'

export type FireworkSoundEvent = {
  kind: 'launch' | 'burst' | 'crackle' | 'pop'
  x: number
  y: number
  power: number
  whistle?: boolean
  heavy?: boolean
}

export type FireworkRocket = {
  x: number; y: number
  vx: number; vy: number
  t: number; flight: number
  style: ActiveFireworkStyle
  color: string; color2: string; color3: string
  scale: number; sound: boolean
  wobblePhase: number; wobbleAmp: number; wobbleFreq: number
  heavyTail: boolean
  trail: number[] // flat [x0, y0, x1, y1, ...] oldest -> newest
}

export type FireworkStar = {
  x: number; y: number
  vx: number; vy: number
  drag: number; gravity: number
  life: number; maxLife: number
  color: string; colorEnd: string; tailColor: string; core: string
  size: number; depth: number // 0.65..1.2 from 3D projection
  twinkle: number // 0..1
  strobe: boolean
  strobeLate: boolean // only strobes during final 38% of life (peony strobe tips)
  crackle: boolean
  glitter: number // 0..1 rate of glowing charcoal/glitter trail sparks
  flare: boolean // subtle diffraction cross while bright
  splitAt: number // > 0: splits into 4 crossette stars when life <= splitAt
  splitColor: string
  phase: number
  trail: number[] // flat [x0, y0, ...]
  trailMax: number
}

export type FireworkSpark = {
  x: number; y: number
  vx: number; vy: number
  life: number; maxLife: number
  color: string; size: number
  twinkle: boolean
}

export type FireworkFlash = {
  x: number; y: number
  radius: number
  color: string
  t: number; life: number
  smokeLife: number
  skyGlow: boolean // large soft ambient sky glow on shell bursts (false on muzzle/sub-bursts)
}

type ScheduledShot = {
  wait: number
  x: number; y: number
  targetX: number; targetY: number
  style: ActiveFireworkStyle
  color: string; color2: string; color3: string
  scale: number; sound: boolean
  whistle: boolean
}

const QUALITY_BUDGET: Record<FireworkQuality, { density: number; trail: number; maxStars: number; maxSparks: number }> = {
  high: { density: 1, trail: 1, maxStars: 2600, maxSparks: 1400 },
  medium: { density: 0.72, trail: 0.78, maxStars: 1450, maxSparks: 780 },
  low: { density: 0.46, trail: 0.56, maxStars: 700, maxSparks: 360 },
  lowest: { density: 0.28, trail: 0.42, maxStars: 320, maxSparks: 160 },
}

// Higher gravity gives a dramatic rapid ascent that decelerates gracefully to a near-pause at the apex
const ROCKET_G = 420

function pickPaletteTriplet(palette: FireworkPalette, accent?: string | readonly string[], rand = Math.random): [string, string, string] {
  let pool: readonly string[]
  if (palette === 'event' && accent) {
    pool = typeof accent === 'string'
      ? [accent, '#ffe699', '#ffffff', '#ff9f43', accent]
      : accent.length ? accent : PALETTE_COLORS.festive
  } else {
    pool = PALETTE_COLORS[palette === 'event' ? 'festive' : palette]
  }
  const n = pool.length
  const i = Math.floor(rand() * n)
  const j = (i + 1 + Math.floor(rand() * Math.max(1, n - 1))) % n
  const k = (j + 1 + Math.floor(rand() * Math.max(1, n - 1))) % n
  return [pool[i], pool[j], pool[k]]
}

function pickStyle(style: FireworkStyle, index: number, isFinale: boolean, rand = Math.random): ActiveFireworkStyle {
  if (style !== 'auto' && style !== 'off') return style
  if (isFinale) {
    const r = rand()
    if (r < 0.34) return 'willow'
    if (r < 0.62) return 'chrysanthemum'
    if (r < 0.84) return 'crackle'
    return 'peony'
  }
  if (index === 0) return rand() < 0.55 ? 'chrysanthemum' : 'peony'
  const r = rand()
  if (r < 0.23) return 'chrysanthemum'
  if (r < 0.40) return 'peony'
  if (r < 0.56) return 'willow'
  if (r < 0.70) return 'ring'
  if (r < 0.82) return 'crackle'
  if (r < 0.91) return 'palm'
  return 'crossette'
}

export type LaunchOptions = {
  accent?: string | readonly string[]
  delay?: number
  spreadX?: number
  minY?: number // world ceiling clamp (defaults to -1e6)
}

export function createFireworkSystem(rand: () => number = Math.random) {
  const queue: ScheduledShot[] = []
  const rockets: FireworkRocket[] = []
  const stars: FireworkStar[] = []
  const sparks: FireworkSpark[] = []
  const flashes: FireworkFlash[] = []
  const sounds: FireworkSoundEvent[] = []
  let quality: FireworkQuality = 'high'

  const budget = () => QUALITY_BUDGET[quality]

  function pushTrail(trail: number[], x: number, y: number, maxPts: number) {
    trail.push(x, y)
    const maxLen = maxPts * 2
    if (trail.length > maxLen) trail.splice(0, trail.length - maxLen)
  }

  function addSpark(x: number, y: number, vx: number, vy: number, color: string, life: number, size = 2, twinkle = false) {
    if (sparks.length >= budget().maxSparks) return
    sparks.push({ x, y, vx, vy, life, maxLife: life, color, size, twinkle })
  }

  function addStar(s: Omit<FireworkStar, 'trail' | 'maxLife' | 'phase'> & { phase?: number }) {
    if (stars.length >= budget().maxStars) return
    stars.push({
      ...s,
      maxLife: s.life,
      phase: s.phase ?? rand() * Math.PI * 2,
      trail: [s.x, s.y],
    })
  }

  function launchShow(x: number, y: number, cfg: FireworkConfig, opts: LaunchOptions = {}) {
    if (cfg.style === 'off' || cfg.shots <= 0) return
    const n = Math.max(1, Math.min(FIREWORK_LIMITS.shots.max, Math.round(cfg.shots)))
    const dur = Math.max(0, Math.min(FIREWORK_LIMITS.duration.max, cfg.duration))
    const baseDelay = Math.max(0, opts.delay ?? 0)
    const spread = opts.spreadX ?? Math.max(110, Math.min(460, cfg.height * 0.65))
    const finaleCount = n >= 4 && dur >= 0.8 ? Math.min(8, Math.max(2, Math.floor(n * 0.22))) : 0
    const bodyCount = n - finaleCount

    // Choreograph the main body into organic solos, pairs and synchronized fan trios
    let i = 0
    while (i < bodyCount) {
      const remaining = bodyCount - i
      const groupSize = dur > 0 && remaining >= 3 && i > 0 && rand() < 0.28 ? 3
        : dur > 0 && remaining >= 2 && i > 0 && rand() < 0.32 ? 2
        : 1
      const progress = bodyCount <= 1 ? 0 : i / bodyCount
      const groupTime = dur <= 0
        ? baseDelay + i * 0.03
        : baseDelay + (i === 0 ? 0 : dur * 0.84 * progress + (rand() - 0.5) * Math.min(0.45, (dur / n) * 0.4))
      const sharedStyle = pickStyle(cfg.style, i, false, rand)
      const sharedTriplet = pickPaletteTriplet(cfg.palette, opts.accent, rand)

      for (let g = 0; g < groupSize; g++) {
        const idx = i + g
        const fanFrac = groupSize === 1
          ? (n === 1 ? (rand() - 0.5) * 0.25 : ((idx / Math.max(1, n - 1)) - 0.5) * 1.3 + (rand() - 0.5) * 0.5)
          : ((g / (groupSize - 1)) - 0.5) * (groupSize === 3 ? 1.5 : 1.0)
        const dx = fanFrac * spread + (rand() - 0.5) * 40
        const hFactor = groupSize === 3 && g === 1 ? 1.14 : 0.82 + rand() * 0.34
        const targetY = Math.max(opts.minY ?? -1e6, y - cfg.height * hFactor)
        const style = groupSize > 1 && cfg.style === 'auto' ? sharedStyle : pickStyle(cfg.style, idx, false, rand)
        const [c1, c2, c3] = style === 'willow' && cfg.palette === 'festive'
          ? ['#ffe49e', '#ffb347', '#fff8e0']
          : groupSize > 1 ? sharedTriplet : pickPaletteTriplet(cfg.palette, opts.accent, rand)
        queue.push({
          wait: Math.max(0, groupTime + g * 0.055),
          x: x + (groupSize > 1 ? fanFrac * 34 : (rand() - 0.5) * 32),
          y,
          targetX: x + dx,
          targetY,
          style,
          color: c1, color2: c2, color3: c3,
          scale: cfg.scale * (groupSize === 3 && g === 1 ? 1.1 : 0.92 + rand() * 0.2),
          sound: cfg.sound,
          whistle: rand() < 0.28 || style === 'palm',
        })
      }
      i += groupSize
    }

    // Grand Finale: accelerating crescendo across a wide arc
    for (let f = 0; f < finaleCount; f++) {
      const frac = finaleCount <= 1 ? 1 : f / (finaleCount - 1)
      const at = baseDelay + dur * (0.86 + 0.14 * Math.pow(frac, 0.85))
      const fan = (frac - 0.5) * 1.7 + (rand() - 0.5) * 0.35
      const style = pickStyle(cfg.style, bodyCount + f, true, rand)
      const [c1, c2, c3] = style === 'willow' && cfg.palette === 'festive'
        ? ['#ffeaad', '#ffa93b', '#ffffff']
        : pickPaletteTriplet(cfg.palette, opts.accent, rand)
      queue.push({
        wait: Math.max(0, at),
        x: x + fan * 40,
        y,
        targetX: x + fan * spread * 1.15,
        targetY: Math.max(opts.minY ?? -1e6, y - cfg.height * (0.98 + rand() * 0.28)),
        style,
        color: c1, color2: c2, color3: c3,
        scale: cfg.scale * (1.14 + 0.18 * frac),
        sound: cfg.sound,
        whistle: f === finaleCount - 1 || rand() < 0.35,
      })
    }
  }

  function spawnRocket(s: ScheduledShot) {
    const rise = Math.max(90, s.y - s.targetY)
    const flight = clamp(0.46 + Math.sqrt(rise) / 36, 0.46, 1.08)
    const vx = (s.targetX - s.x) / flight
    const vy = (s.targetY - s.y - 0.5 * ROCKET_G * flight * flight) / flight
    const isSpiral = s.whistle && rand() < 0.55
    rockets.push({
      x: s.x, y: s.y, vx, vy,
      t: 0, flight,
      style: s.style,
      color: s.color, color2: s.color2, color3: s.color3,
      scale: s.scale, sound: s.sound,
      wobblePhase: rand() * Math.PI * 2,
      wobbleAmp: isSpiral ? 34 + rand() * 20 : 9 + rand() * 14,
      wobbleFreq: isSpiral ? 28 + rand() * 10 : 14 + rand() * 8,
      heavyTail: s.style === 'palm' || s.style === 'willow' || s.scale >= 1.15,
      trail: [s.x, s.y],
    })
    // Mortar muzzle flash & upward cone of launch embers
    flashes.push({
      x: s.x, y: s.y - 4,
      radius: 34 * s.scale,
      color: '#ffcf70',
      t: 0, life: 0.12, smokeLife: 0.65,
      skyGlow: false,
    })
    const muzzleSparks = Math.max(4, Math.round(10 * budget().density))
    for (let k = 0; k < muzzleSparks; k++) {
      const a = -Math.PI / 2 + (rand() - 0.5) * 0.65
      const spv = 80 + rand() * 180
      addSpark(s.x, s.y - 4, Math.cos(a) * spv, Math.sin(a) * spv, rand() < 0.4 ? '#ffffff' : '#ffba52', 0.22 + rand() * 0.25, 1.9, true)
    }
    if (s.sound) sounds.push({ kind: 'launch', x: s.x, y: s.y, power: s.scale, whistle: s.whistle })
  }

  function burstRocket(r: FireworkRocket) {
    const b = budget()
    const sc = r.scale
    const tr = (n: number) => Math.max(3, Math.round(n * b.trail))
    const cnt = (n: number) => Math.max(8, Math.round(n * b.density))

    flashes.push({
      x: r.x, y: r.y,
      radius: (115 + 58 * sc) * (r.style === 'willow' ? 1.2 : 1),
      color: r.color,
      t: 0, life: 0.26,
      smokeLife: 2.2,
      skyGlow: true,
    })
    if (r.sound) {
      sounds.push({
        kind: 'burst', x: r.x, y: r.y, power: sc,
        heavy: r.style === 'willow' || r.style === 'chrysanthemum' || sc >= 1.15,
      })
    }

    // Immediate hot incandescent core dust at detonation point
    const dustN = cnt(18)
    for (let i = 0; i < dustN; i++) {
      const a = rand() * Math.PI * 2, spv = 25 + rand() * 90 * sc
      addSpark(r.x, r.y, Math.cos(a) * spv, Math.sin(a) * spv, i % 2 === 0 ? '#ffffff' : r.color, 0.25 + rand() * 0.35, 2.2, true)
    }

    if (r.style === 'ring') {
      // 3D Saturn shell: central bright planet sphere + tilted outer & crossed rings with real perspective
      const pitch = (rand() - 0.5) * 1.15
      const yaw = (rand() - 0.5) * 0.95
      const cy = Math.cos(yaw), sy = Math.sin(yaw)
      const emitRing = (n: number, speed: number, col: string, colEnd: string, size: number, life: number, tiltOffset = 0) => {
        const p2 = pitch + tiltOffset
        const cp2 = Math.cos(p2), sp2 = Math.sin(p2)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rand() * 0.03
          const rx = Math.cos(a), ry = Math.sin(a)
          const x1 = rx * cy
          const y1 = ry * cp2 - rx * sy * sp2
          const z1 = ry * sp2 + rx * sy * cp2
          const spv = speed * (0.95 + rand() * 0.1)
          const depth = 0.72 + 0.44 * (z1 + 1) * 0.5
          addStar({
            x: r.x, y: r.y,
            vx: x1 * spv, vy: y1 * spv,
            drag: 0.948, gravity: 112,
            life: life * (0.9 + rand() * 0.2),
            color: col, colorEnd: colEnd, tailColor: col, core: '#ffffff',
            size: size * (0.8 + 0.3 * depth),
            depth,
            twinkle: 0.42, strobe: false, strobeLate: true, crackle: false,
            glitter: 0.22, flare: i % 6 === 0,
            splitAt: 0, splitColor: col,
            trailMax: tr(11),
          })
        }
      }
      // Outer Saturn ring + tilted inner ring + glowing planet core
      emitRing(cnt(56), 320 * sc, r.color, r.color3, 3.1 * sc, 1.55, 0)
      emitRing(cnt(32), 205 * sc, r.color2, '#ffffff', 2.6 * sc, 1.32, 0.75)
      const coreN = cnt(26)
      for (let i = 0; i < coreN; i++) {
        const a = (i / coreN) * Math.PI * 2 + rand() * 0.2
        const spv = (60 + rand() * 68) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.938, gravity: 95,
          life: 1.0 + rand() * 0.3,
          color: r.color2, colorEnd: '#ffe6a3', tailColor: '#ffd166', core: '#ffffff',
          size: 2.5 * sc, depth: 1,
          twinkle: 0.55, strobe: false, strobeLate: false, crackle: false,
          glitter: 0.15, flare: false,
          splitAt: 0, splitColor: r.color2,
          trailMax: tr(6),
        })
      }
      return
    }

    if (r.style === 'palm') {
      // Sweeping golden palm fronds with heavy charcoal glitter tails + crackling tips + bright pistil
      const fronds = cnt(11)
      for (let i = 0; i < fronds; i++) {
        const a = (i / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.18
        const spv = (285 + rand() * 95) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv - 60 * sc,
          drag: 0.957, gravity: 185,
          life: 1.7 + rand() * 0.5,
          color: '#ffe08a', colorEnd: '#ff7b29', tailColor: '#ffb74d', core: '#ffffff',
          size: 4.3 * sc, depth: 1.05,
          twinkle: 0.25, strobe: false, strobeLate: false, crackle: true,
          glitter: 0.95, flare: true,
          splitAt: 0, splitColor: r.color,
          trailMax: tr(18),
        })
      }
      const coreN = cnt(36)
      for (let i = 0; i < coreN; i++) {
        const a = (i / coreN) * Math.PI * 2 + rand() * 0.15, spv = (85 + rand() * 115) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.94, gravity: 115,
          life: 1.0 + rand() * 0.35,
          color: r.color, colorEnd: r.color2, tailColor: r.color, core: '#ffffff',
          size: 2.6 * sc, depth: 0.95,
          twinkle: 0.55, strobe: false, strobeLate: true, crackle: false,
          glitter: 0.18, flare: false,
          splitAt: 0, splitColor: r.color,
          trailMax: tr(7),
        })
      }
      return
    }

    if (r.style === 'crossette') {
      // Thick fast shells that split mid-flight into 4-way geometric crosses with crisp secondary pops
      const n = cnt(20)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.12
        const spv = (280 + rand() * 75) * sc
        const life = 1.32 + rand() * 0.22
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.958, gravity: 115,
          life,
          color: r.color, colorEnd: r.color, tailColor: '#ffd485', core: '#ffffff',
          size: 3.9 * sc, depth: 1.05,
          twinkle: 0.15, strobe: false, strobeLate: false, crackle: false,
          glitter: 0.55, flare: true,
          splitAt: life * 0.54, splitColor: i % 2 === 0 ? r.color2 : r.color3,
          trailMax: tr(12),
        })
      }
      return
    }

    // Spherical 3D Hanabi shells: chrysanthemum, peony, willow (Kamuro), crackle (Brocade Crown)
    const isWillow = r.style === 'willow'
    const isPeony = r.style === 'peony'
    const isCrackle = r.style === 'crackle'
    const total = cnt(isWillow ? 84 : isPeony ? 105 : isCrackle ? 76 : 108)
    const golden = Math.PI * (3 - Math.sqrt(5))
    const baseSpeed = (isWillow ? 285 : isPeony ? 315 : isCrackle ? 305 : 345) * sc

    for (let i = 0; i < total; i++) {
      const y3 = 1 - (i / Math.max(1, total - 1)) * 2
      const rad3 = Math.sqrt(Math.max(0, 1 - y3 * y3))
      const theta = golden * i + rand() * 0.22
      const x3 = Math.cos(theta) * rad3
      const z3 = Math.sin(theta) * rad3
      const layerFactor = isPeony ? (i % 3 === 0 ? 0.62 : i % 3 === 1 ? 0.88 : 1.06) : 0.88 + rand() * 0.22
      const spv = baseSpeed * layerFactor
      const depth = 0.68 + 0.48 * (z3 + 1) * 0.5
      const col = isWillow ? '#ffe6a3' : isCrackle ? (i % 3 === 0 ? r.color : '#ffd47a') : (i % 4 === 0 ? r.color2 : r.color)
      const colEnd = isWillow ? '#e67e22' : isCrackle ? '#ffffff' : (i % 2 === 0 ? r.color3 : r.color2)
      const tailCol = isWillow ? '#ffba52' : isCrackle ? '#ffab40' : isPeony ? col : '#ffd27d'
      addStar({
        x: r.x, y: r.y,
        vx: x3 * spv, vy: y3 * spv,
        drag: isWillow ? 0.962 : isPeony ? 0.944 : isCrackle ? 0.955 : 0.953,
        gravity: isWillow ? 102 : isPeony ? 138 : 132,
        life: isWillow ? 2.4 + rand() * 0.85 : isCrackle ? 1.25 + rand() * 0.35 : isPeony ? 1.3 + rand() * 0.45 : 1.55 + rand() * 0.5,
        color: col,
        colorEnd: colEnd,
        tailColor: tailCol,
        core: isWillow ? '#fff8df' : '#ffffff',
        size: (isPeony ? 3.4 : isWillow ? 2.8 : 3.1) * sc * (0.78 + 0.28 * depth),
        depth,
        twinkle: isWillow ? 0.72 : isCrackle ? 0.5 : 0.42,
        strobe: false,
        strobeLate: isPeony && i % 2 === 0,
        crackle: isCrackle && i % 2 === 0,
        glitter: isWillow ? 0.68 : isCrackle ? 0.55 : isPeony ? 0.14 : 0.45,
        flare: !isPeony && i % 9 === 0,
        splitAt: 0,
        splitColor: col,
        trailMax: tr(isWillow ? 22 : isPeony ? 7 : isCrackle ? 14 : 16),
      })
    }

    // Inner pistil shell for Chrysanthemum & Willow (classic Japanese double-shell Hanabi)
    if (r.style === 'chrysanthemum' || isWillow) {
      const inner = cnt(isWillow ? 34 : 40)
      for (let i = 0; i < inner; i++) {
        const y3 = 1 - (i / Math.max(1, inner - 1)) * 2
        const rad3 = Math.sqrt(Math.max(0, 1 - y3 * y3))
        const theta = golden * i + rand() * 0.3
        const spv = (135 + rand() * 45) * sc
        const col = isWillow ? r.color : r.color2
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(theta) * rad3 * spv, vy: y3 * spv,
          drag: 0.942, gravity: 108,
          life: 1.05 + rand() * 0.35,
          color: col, colorEnd: '#ffffff', tailColor: col, core: '#ffffff',
          size: 2.5 * sc, depth: 0.95,
          twinkle: 0.6, strobe: false, strobeLate: true, crackle: false,
          glitter: 0.2, flare: false,
          splitAt: 0, splitColor: col,
          trailMax: tr(8),
        })
      }
    }
  }

  function step(dt: number): FireworkSoundEvent[] {
    sounds.length = 0
    if (dt <= 0) return sounds
    const stepDt = Math.min(dt, 0.05)
    const dragPow = stepDt * 60
    const dens = budget().density

    // 1. Scheduled salvo queue
    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i]
      q.wait -= stepDt
      if (q.wait <= 0) {
        queue.splice(i, 1)
        spawnRocket(q)
      }
    }

    // 2. Rising rockets with golden charcoal tails
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]
      r.t += stepDt
      const wobble = Math.cos(r.t * r.wobbleFreq + r.wobblePhase) * r.wobbleAmp
      r.x += (r.vx + wobble) * stepDt
      r.y += r.vy * stepDt
      r.vy += ROCKET_G * stepDt
      pushTrail(r.trail, r.x, r.y, Math.max(6, Math.round((r.heavyTail ? 16 : 12) * budget().trail)))
      const sparkRate = (r.heavyTail ? 95 : 62) * dens
      if (rand() < stepDt * sparkRate) {
        const count = r.heavyTail && rand() < 0.45 ? 2 : 1
        for (let k = 0; k < count; k++) {
          addSpark(
            r.x + (rand() - 0.5) * 5, r.y + 4,
            (rand() - 0.5) * 65 - r.vx * 0.14, 35 + rand() * 85,
            rand() < 0.25 ? '#ffffff' : rand() < 0.65 ? '#ffda85' : '#ff8c38',
            0.28 + rand() * 0.34, r.heavyTail ? 2.2 : 1.7, true,
          )
        }
      }
      if (r.t >= r.flight) {
        rockets.splice(i, 1)
        burstRocket(r)
      }
    }

    // 3. Burst stars
    let crackleSounds = 0
    let popSounds = 0
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i]
      s.life -= stepDt
      if (s.life <= 0) {
        if (s.crackle) {
          // Dragon-egg crackling micro-burst cloud
          const sub = Math.max(3, Math.round(6 * dens))
          for (let k = 0; k < sub; k++) {
            const a = rand() * Math.PI * 2, spv = 55 + rand() * 120
            addStar({
              x: s.x, y: s.y,
              vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
              drag: 0.89, gravity: 85,
              life: 0.24 + rand() * 0.22,
              color: '#fff4cc', colorEnd: '#ffb347', tailColor: '#ffe08a', core: '#ffffff',
              size: 2.3, depth: 1.05,
              twinkle: 0.95, strobe: true, strobeLate: false, crackle: false,
              glitter: 0, flare: k === 0,
              splitAt: 0, splitColor: '#ffffff',
              trailMax: 3,
            })
          }
          if (crackleSounds < 2) {
            crackleSounds++
            sounds.push({ kind: 'crackle', x: s.x, y: s.y, power: 0.85 })
          }
        }
        stars.splice(i, 1)
        continue
      }
      // Crossette split into 4 perpendicular sub-stars + mini flash + crisp pop
      if (s.splitAt > 0 && s.life <= s.splitAt) {
        s.splitAt = 0
        const baseA = Math.atan2(s.vy, s.vx)
        const subSp = Math.max(145, Math.hypot(s.vx, s.vy) * 0.92)
        flashes.push({ x: s.x, y: s.y, radius: 34, color: s.splitColor, t: 0, life: 0.14, smokeLife: 0.45, skyGlow: false })
        if (popSounds < 3) {
          popSounds++
          sounds.push({ kind: 'pop', x: s.x, y: s.y, power: 0.8 })
        }
        for (let k = 0; k < 4; k++) {
          const a = baseA + (k + 0.5) * (Math.PI / 2)
          addStar({
            x: s.x, y: s.y,
            vx: Math.cos(a) * subSp, vy: Math.sin(a) * subSp,
            drag: 0.945, gravity: 130,
            life: 0.78 + rand() * 0.28,
            color: s.splitColor, colorEnd: '#ffffff', tailColor: s.splitColor, core: '#ffffff',
            size: 2.6, depth: 1.0,
            twinkle: 0.55, strobe: false, strobeLate: true, crackle: false,
            glitter: 0.3, flare: false,
            splitAt: 0, splitColor: s.splitColor,
            trailMax: Math.max(4, Math.round(9 * budget().trail)),
          })
        }
        stars.splice(i, 1)
        continue
      }

      const d = Math.pow(s.drag, dragPow)
      s.vx *= d
      s.vy = s.vy * d + s.gravity * stepDt
      s.x += s.vx * stepDt
      s.y += s.vy * stepDt
      pushTrail(s.trail, s.x, s.y, s.trailMax)

      // Glitter & glowing charcoal embers shed along the star's path
      if (s.glitter > 0 && s.life > s.maxLife * 0.15 && rand() < stepDt * 24 * s.glitter * dens) {
        addSpark(
          s.x + (rand() - 0.5) * 4, s.y + (rand() - 0.5) * 4,
          s.vx * 0.08 + (rand() - 0.5) * 28, s.vy * 0.08 + 15 + rand() * 35,
          rand() < 0.35 ? '#fff6d6' : s.tailColor,
          0.32 + rand() * 0.36, 1.5 + rand() * 0.9, true,
        )
      }
    }

    // 4. Glitter / gunpowder sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= stepDt
      if (p.life <= 0) { sparks.splice(i, 1); continue }
      p.vx *= Math.pow(0.93, dragPow)
      p.vy += 125 * stepDt
      p.x += p.vx * stepDt
      p.y += p.vy * stepDt
    }

    // 5. Flashes & illuminated smoke clouds
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]
      f.t += stepDt
      if (f.t >= Math.max(f.life, f.smokeLife)) flashes.splice(i, 1)
    }

    return sounds
  }

  return {
    rockets,
    stars,
    sparks,
    flashes,
    get active() { return queue.length > 0 || rockets.length > 0 || stars.length > 0 || sparks.length > 0 || flashes.length > 0 },
    get queued() { return queue.length },
    setQuality(q: FireworkQuality) { quality = q },
    launchShow,
    step,
    clear() { queue.length = 0; rockets.length = 0; stars.length = 0; sparks.length = 0; flashes.length = 0; sounds.length = 0 },
  }
}

export type FireworkSystem = ReturnType<typeof createFireworkSystem>
