// Realistic fireworks simulation for the Pátio: rising rockets with sparks, 3D-projected bursts (Chrysanthemum,
// Peony, Willow, Palm, Double Ring, Crackle/Brocade, Crossette), exponential aerodynamic drag, trails, twinkle,
// flashes and smoke. Pure: no DOM, canvas or Web Audio; components/pigchicken/draw/fireworks.ts draws it and
// lib/pigchicken/sfx.ts synthesizes its sounds.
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

export const PALETTE_COLORS: Record<Exclude<FireworkPalette, 'event'>, readonly string[]> = {
  festive: ['#ffd166', '#ff4d6d', '#4cc9f0', '#5ad66f', '#c77dff', '#ff9f1c'],
  gold: ['#ffe699', '#ffd166', '#ffb703', '#f8f9fa', '#d8e2dc', '#ffe5b4'],
  neon: ['#ff2a85', '#00f5d4', '#b5ff1f', '#9b5de5', '#00bbf9', '#fee440'],
  sunset: ['#ff595e', '#ff924c', '#ffca3a', '#ff6b9d', '#ffd6a5', '#f72585'],
  ice: ['#a8dadc', '#48cae4', '#90e0ef', '#caf0f8', '#72efdd', '#ffffff'],
  rainbow: ['#ff4d6d', '#ff9f1c', '#ffd166', '#5ad66f', '#4cc9f0', '#7b61ff', '#f72585'],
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
]

export type FireworkConfig = {
  style: FireworkStyle
  palette: FireworkPalette
  shots: number // 1..20 rockets in the salvo
  duration: number // 0..10 s over which the salvo fires (0 = all at once)
  height: number // 120..900 px above origin where rockets burst
  scale: number // 0.5..2.0 burst size multiplier
  sound: boolean
}

export type FireworkLauncherParams = FireworkConfig & {
  trigger: FireworkTrigger
  delay: number // 0..15 s before the salvo begins
}

export const FIREWORK_LIMITS = {
  shots: { min: 1, max: 20, step: 1 },
  duration: { min: 0, max: 10, step: 0.2 },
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
  kind: 'launch' | 'burst' | 'crackle'
  x: number
  y: number
  power: number
}

export type FireworkRocket = {
  x: number; y: number
  vx: number; vy: number
  t: number; flight: number
  style: ActiveFireworkStyle
  color: string; color2: string
  scale: number; sound: boolean
  wobblePhase: number; wobbleAmp: number
  trail: number[] // flat [x0, y0, x1, y1, ...] oldest -> newest
}

export type FireworkStar = {
  x: number; y: number
  vx: number; vy: number
  drag: number; gravity: number
  life: number; maxLife: number
  color: string; core: string
  size: number; depth: number // 0.65..1.15 from 3D projection
  twinkle: number // 0..1
  strobe: boolean
  crackle: boolean
  palmTail: boolean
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
}

export type FireworkFlash = {
  x: number; y: number
  radius: number
  color: string
  t: number; life: number
  smokeLife: number
}

type ScheduledShot = {
  wait: number
  x: number; y: number
  targetX: number; targetY: number
  style: ActiveFireworkStyle
  color: string; color2: string
  scale: number; sound: boolean
}

const QUALITY_BUDGET: Record<FireworkQuality, { density: number; trail: number; maxStars: number; maxSparks: number }> = {
  high: { density: 1, trail: 1, maxStars: 1600, maxSparks: 600 },
  medium: { density: 0.72, trail: 0.75, maxStars: 950, maxSparks: 360 },
  low: { density: 0.45, trail: 0.55, maxStars: 480, maxSparks: 200 },
  lowest: { density: 0.28, trail: 0.4, maxStars: 240, maxSparks: 100 },
}

const ROCKET_G = 280

function pickPaletteColors(palette: FireworkPalette, accent?: string | readonly string[], rand = Math.random): [string, string] {
  let pool: readonly string[]
  if (palette === 'event' && accent) {
    pool = typeof accent === 'string' ? [accent, '#fff1c1', '#ffffff', accent] : accent.length ? accent : PALETTE_COLORS.festive
  } else {
    pool = PALETTE_COLORS[palette === 'event' ? 'festive' : palette]
  }
  const i = Math.floor(rand() * pool.length)
  const j = (i + 1 + Math.floor(rand() * Math.max(1, pool.length - 1))) % pool.length
  return [pool[i], pool[j]]
}

function pickStyle(style: FireworkStyle, index: number, rand = Math.random): ActiveFireworkStyle {
  if (style !== 'auto' && style !== 'off') return style
  // weighted variety so the show always looks rich and festive
  if (index === 0) return rand() < 0.5 ? 'chrysanthemum' : 'peony'
  const r = rand()
  if (r < 0.24) return 'chrysanthemum'
  if (r < 0.42) return 'peony'
  if (r < 0.58) return 'willow'
  if (r < 0.71) return 'ring'
  if (r < 0.83) return 'crackle'
  if (r < 0.92) return 'palm'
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

  function addSpark(x: number, y: number, vx: number, vy: number, color: string, life: number, size = 2) {
    if (sparks.length >= budget().maxSparks) return
    sparks.push({ x, y, vx, vy, life, maxLife: life, color, size })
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
    const n = Math.max(1, Math.min(20, Math.round(cfg.shots)))
    const dur = Math.max(0, cfg.duration)
    const baseDelay = Math.max(0, opts.delay ?? 0)
    const spread = opts.spreadX ?? Math.max(80, Math.min(340, cfg.height * 0.55))
    const finaleCount = n >= 4 && dur >= 0.6 ? Math.min(3, Math.floor(n / 3)) : 0
    const regularCount = n - finaleCount

    for (let i = 0; i < n; i++) {
      let at = baseDelay
      const isFinale = i >= regularCount
      if (dur > 0 && n > 1) {
        if (isFinale) {
          const fi = i - regularCount
          at += dur * (0.88 + (fi / Math.max(1, finaleCount)) * 0.12)
        } else if (regularCount > 1) {
          const frac = i / regularCount
          at += dur * 0.82 * frac + (i === 0 ? 0 : (rand() - 0.5) * (dur / n) * 0.35)
        }
      }
      const dx = (n === 1 ? (rand() - 0.5) * 40 : ((i / Math.max(1, n - 1)) - 0.5) * spread * 1.4 + (rand() - 0.5) * spread * 0.5)
      const h = cfg.height * (0.82 + rand() * 0.34) * (isFinale ? 1.12 : 1)
      const targetY = Math.max(opts.minY ?? -1e6, y - h)
      const style = pickStyle(cfg.style, i, rand)
      const [color, color2] = style === 'willow' && cfg.palette === 'festive'
        ? ['#ffe29a', '#fff5d6']
        : pickPaletteColors(cfg.palette, opts.accent, rand)
      queue.push({
        wait: Math.max(0, at),
        x: x + (rand() - 0.5) * 26,
        y,
        targetX: x + dx,
        targetY,
        style,
        color,
        color2,
        scale: cfg.scale * (isFinale ? 1.18 : 0.92 + rand() * 0.18),
        sound: cfg.sound,
      })
    }
  }

  function spawnRocket(s: ScheduledShot) {
    const rise = Math.max(80, s.y - s.targetY)
    const flight = clamp(0.42 + rise / 820, 0.42, 0.96)
    const vx = (s.targetX - s.x) / flight
    // y(t) = y0 + vy*t + 0.5*g*t^2  =>  vy = (targetY - y0 - 0.5*g*T^2)/T
    const vy = (s.targetY - s.y - 0.5 * ROCKET_G * flight * flight) / flight
    rockets.push({
      x: s.x, y: s.y, vx, vy,
      t: 0, flight,
      style: s.style,
      color: s.color, color2: s.color2,
      scale: s.scale, sound: s.sound,
      wobblePhase: rand() * Math.PI * 2,
      wobbleAmp: 12 + rand() * 18,
      trail: [s.x, s.y],
    })
    if (s.sound) sounds.push({ kind: 'launch', x: s.x, y: s.y, power: s.scale })
  }

  function burstRocket(r: FireworkRocket) {
    const b = budget()
    const sc = r.scale
    const tr = (n: number) => Math.max(2, Math.round(n * b.trail))
    const cnt = (n: number) => Math.max(6, Math.round(n * b.density))

    flashes.push({
      x: r.x, y: r.y,
      radius: (90 + 45 * sc) * (r.style === 'willow' ? 1.15 : 1),
      color: r.color,
      t: 0, life: 0.22,
      smokeLife: 1.5,
    })
    if (r.sound) sounds.push({ kind: 'burst', x: r.x, y: r.y, power: sc })

    if (r.style === 'ring') {
      // 3D-tilted double ring: outer ring in primary color, inner ring in secondary color
      const pitch = (rand() - 0.5) * 1.15
      const yaw = (rand() - 0.5) * 0.9
      const cp = Math.cos(pitch), sp = Math.sin(pitch)
      const cy = Math.cos(yaw), sy = Math.sin(yaw)
      const emitRing = (n: number, speed: number, col: string, size: number, life: number) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rand() * 0.04
          const rx = Math.cos(a), ry = Math.sin(a)
          // rotate ring in 3D and project to 2D
          const x1 = rx * cy
          const y1 = ry * cp - rx * sy * sp
          const z1 = ry * sp + rx * sy * cp
          const spv = speed * (0.94 + rand() * 0.12)
          addStar({
            x: r.x, y: r.y,
            vx: x1 * spv, vy: y1 * spv,
            drag: 0.948, gravity: 120,
            life: life * (0.9 + rand() * 0.2),
            color: col, core: '#ffffff',
            size: size * (0.85 + 0.25 * (z1 + 1) * 0.5),
            depth: 0.78 + 0.32 * (z1 + 1) * 0.5,
            twinkle: 0.35, strobe: false, crackle: false, palmTail: false,
            splitAt: 0, splitColor: col,
            trailMax: tr(8),
          })
        }
      }
      emitRing(cnt(42), 290 * sc, r.color, 3.0 * sc, 1.35)
      emitRing(cnt(24), 165 * sc, r.color2, 2.5 * sc, 1.15)
      return
    }

    if (r.style === 'palm') {
      // Thick sweeping palm fronds + contrasting pistil core
      const fronds = cnt(12)
      for (let i = 0; i < fronds; i++) {
        const a = (i / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.22
        const spv = (260 + rand() * 80) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv - 45 * sc,
          drag: 0.955, gravity: 190,
          life: 1.55 + rand() * 0.45,
          color: r.color, core: '#fff9e6',
          size: 4.0 * sc, depth: 1,
          twinkle: 0.2, strobe: false, crackle: false, palmTail: true,
          splitAt: 0, splitColor: r.color,
          trailMax: tr(13),
        })
      }
      const coreN = cnt(22)
      for (let i = 0; i < coreN; i++) {
        const a = rand() * Math.PI * 2, spv = (60 + rand() * 95) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.935, gravity: 110,
          life: 0.85 + rand() * 0.35,
          color: r.color2, core: '#ffffff',
          size: 2.3 * sc, depth: 0.9,
          twinkle: 0.5, strobe: false, crackle: false, palmTail: false,
          splitAt: 0, splitColor: r.color2,
          trailMax: tr(5),
        })
      }
      return
    }

    if (r.style === 'crossette') {
      // Heavy stars that split mid-flight into 4 perpendicular sub-stars
      const n = cnt(18)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.14
        const spv = (250 + rand() * 65) * sc
        const life = 1.25 + rand() * 0.25
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.956, gravity: 120,
          life,
          color: r.color, core: '#ffffff',
          size: 3.6 * sc, depth: 1,
          twinkle: 0.15, strobe: false, crackle: false, palmTail: false,
          splitAt: life * 0.52, splitColor: r.color2,
          trailMax: tr(9),
        })
      }
      return
    }

    // Spherical 3D bursts: chrysanthemum, peony, willow, crackle
    const isWillow = r.style === 'willow'
    const isPeony = r.style === 'peony'
    const isCrackle = r.style === 'crackle'
    const total = cnt(isWillow ? 64 : isPeony ? 76 : isCrackle ? 58 : 82)
    const golden = Math.PI * (3 - Math.sqrt(5))
    const baseSpeed = (isWillow ? 255 : isPeony ? 285 : isCrackle ? 275 : 315) * sc

    for (let i = 0; i < total; i++) {
      // Fibonacci sphere with slight organic jitter
      const y3 = 1 - (i / Math.max(1, total - 1)) * 2
      const rad3 = Math.sqrt(Math.max(0, 1 - y3 * y3))
      const theta = golden * i + rand() * 0.25
      const x3 = Math.cos(theta) * rad3
      const z3 = Math.sin(theta) * rad3
      const speedJitter = isPeony ? 0.78 + rand() * 0.34 : 0.86 + rand() * 0.24
      const spv = baseSpeed * speedJitter
      const depth = 0.72 + 0.4 * (z3 + 1) * 0.5
      const col = !isWillow && i % 5 === 0 ? r.color2 : r.color
      addStar({
        x: r.x, y: r.y,
        vx: x3 * spv, vy: y3 * spv,
        drag: isWillow ? 0.958 : isPeony ? 0.942 : 0.950,
        gravity: isWillow ? 115 : isPeony ? 145 : 138,
        life: isWillow ? 2.0 + rand() * 0.65 : isCrackle ? 1.15 + rand() * 0.3 : 1.25 + rand() * 0.45,
        color: col,
        core: isWillow ? '#fff6d6' : '#ffffff',
        size: (isPeony ? 3.2 : isWillow ? 2.6 : 2.9) * sc * (0.8 + 0.25 * depth),
        depth,
        twinkle: isWillow ? 0.65 : isCrackle ? 0.4 : 0.35,
        strobe: false,
        crackle: isCrackle && i % 2 === 0,
        palmTail: false,
        splitAt: 0,
        splitColor: col,
        trailMax: tr(isWillow ? 14 : isPeony ? 4 : isCrackle ? 8 : 11),
      })
    }

    // Inner pistil ring for Chrysanthemum to add depth
    if (r.style === 'chrysanthemum') {
      const inner = cnt(24)
      for (let i = 0; i < inner; i++) {
        const a = (i / inner) * Math.PI * 2 + rand() * 0.1
        const spv = (115 + rand() * 55) * sc
        addStar({
          x: r.x, y: r.y,
          vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
          drag: 0.94, gravity: 115,
          life: 0.9 + rand() * 0.3,
          color: r.color2, core: '#ffffff',
          size: 2.3 * sc, depth: 0.95,
          twinkle: 0.5, strobe: false, crackle: false, palmTail: false,
          splitAt: 0, splitColor: r.color2,
          trailMax: tr(6),
        })
      }
    }
  }

  function step(dt: number): FireworkSoundEvent[] {
    sounds.length = 0
    if (dt <= 0) return sounds
    const stepDt = Math.min(dt, 0.05)
    const dragPow = stepDt * 60

    // 1. Scheduled salvo queue
    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i]
      q.wait -= stepDt
      if (q.wait <= 0) {
        queue.splice(i, 1)
        spawnRocket(q)
      }
    }

    // 2. Rising rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]
      r.t += stepDt
      const wobble = Math.cos(r.t * 22 + r.wobblePhase) * r.wobbleAmp
      r.x += (r.vx + wobble) * stepDt
      r.y += r.vy * stepDt
      r.vy += ROCKET_G * stepDt
      pushTrail(r.trail, r.x, r.y, Math.max(4, Math.round(10 * budget().trail)))
      // Gunpowder tail sparks
      if (rand() < stepDt * 48 * budget().density) {
        addSpark(
          r.x + (rand() - 0.5) * 4, r.y + 4,
          (rand() - 0.5) * 55 - r.vx * 0.15, 40 + rand() * 75,
          rand() < 0.35 ? '#ffffff' : '#ffcf70',
          0.22 + rand() * 0.24, 1.8,
        )
      }
      if (r.t >= r.flight) {
        rockets.splice(i, 1)
        burstRocket(r)
      }
    }

    // 3. Burst stars
    let crackleSoundEmitted = false
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i]
      s.life -= stepDt
      if (s.life <= 0) {
        if (s.crackle) {
          const sub = Math.max(2, Math.round(4 * budget().density))
          for (let k = 0; k < sub; k++) {
            const a = rand() * Math.PI * 2, spv = 45 + rand() * 95
            addStar({
              x: s.x, y: s.y,
              vx: Math.cos(a) * spv, vy: Math.sin(a) * spv,
              drag: 0.90, gravity: 90,
              life: 0.22 + rand() * 0.18,
              color: '#fff4cc', core: '#ffffff',
              size: 2.1, depth: 1,
              twinkle: 0.9, strobe: true, crackle: false, palmTail: false,
              splitAt: 0, splitColor: '#ffffff',
              trailMax: 2,
            })
          }
          if (!crackleSoundEmitted) {
            crackleSoundEmitted = true
            sounds.push({ kind: 'crackle', x: s.x, y: s.y, power: 0.7 })
          }
        }
        stars.splice(i, 1)
        continue
      }
      // Crossette split into 4 perpendicular sub-stars
      if (s.splitAt > 0 && s.life <= s.splitAt) {
        s.splitAt = 0
        const baseA = Math.atan2(s.vy, s.vx)
        const subSp = Math.max(120, Math.hypot(s.vx, s.vy) * 0.85)
        flashes.push({ x: s.x, y: s.y, radius: 26, color: s.splitColor, t: 0, life: 0.11, smokeLife: 0.35 })
        for (let k = 0; k < 4; k++) {
          const a = baseA + (k + 0.5) * (Math.PI / 2)
          addStar({
            x: s.x, y: s.y,
            vx: Math.cos(a) * subSp, vy: Math.sin(a) * subSp,
            drag: 0.942, gravity: 135,
            life: 0.65 + rand() * 0.25,
            color: s.splitColor, core: '#ffffff',
            size: 2.4, depth: 1,
            twinkle: 0.45, strobe: false, crackle: false, palmTail: false,
            splitAt: 0, splitColor: s.splitColor,
            trailMax: Math.max(3, Math.round(7 * budget().trail)),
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

      if (s.palmTail && rand() < stepDt * 30 * budget().density) {
        addSpark(
          s.x + (rand() - 0.5) * 4, s.y + (rand() - 0.5) * 4,
          (rand() - 0.5) * 35, 20 + rand() * 40,
          s.color, 0.3 + rand() * 0.25, 1.8,
        )
      }
    }

    // 4. Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= stepDt
      if (p.life <= 0) { sparks.splice(i, 1); continue }
      p.vx *= Math.pow(0.95, dragPow)
      p.vy += 170 * stepDt
      p.x += p.vx * stepDt
      p.y += p.vy * stepDt
    }

    // 5. Flashes & smoke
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
