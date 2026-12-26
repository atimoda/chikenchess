// Configuration of an Aliens horde button (Modo editor → Editar do botão Aliens):
// lets each button choose which alien types (pattern, mixed, catalogue or random every spawn),
// which geometric formation shape, which movement style (including random every spawn),
// plus speed, HP multiplier and count. Pattern, shape and movement default to 'random' so every
// Aliens button varies each spawn unless configured otherwise.
import { msg } from '../i18n'
import { ALIEN_COLORS, ALIEN_FRAMES, ALIEN_PIXEL, HORDE_ROW, type AlienPatternDef, type AlienRowDef } from './enemies'
import { ALIEN_PATTERNS } from './alien-patterns'
import { BUILTIN_VARIANTS, CATALOG_SPECIES } from './alien-catalog'
import { JELLY_COLORS, SPECIES, type Species } from './temple'

export type ConcreteAlienPattern =
  | 'row' | 'stage-0' | 'stage-1' | 'stage-2' | 'stage-3' | 'stage-4'
  | 'swarm' | 'tanks' | 'dragons' | 'all-species' | 'mixed' | 'catalog'
export type AlienHordePattern = 'follow' | 'random' | ConcreteAlienPattern

export type ConcreteAlienShape = 'grid' | 'v' | 'diamond' | 'circle' | 'scatter'
export type AlienHordeShape = ConcreteAlienShape | 'random'

export type ConcreteAlienMove = 'march' | 'wave' | 'swoop' | 'orbit' | 'chase' | 'bounce' | 'still'
export type AlienHordeMove = ConcreteAlienMove | 'random'

export type AlienHordeConfig = {
  pattern?: AlienHordePattern
  shape?: AlienHordeShape
  move?: AlienHordeMove
  height?: number // pixels above the generator button (default 750)
  speed?: number // multiplier: 0.5..2.5 (default 1)
  hp?: number // multiplier: 0.5..3 (default 1)
  count?: number // 0: pattern default, 1..24: fixed count (ignored when Modo switch sets its own count)
  notes?: number // notes the horde fires at the players per bar of four beats, 0..8 (default 2; 0: none, kept when saved)
}

export const ALIEN_HORDE_DEFAULTS: Required<AlienHordeConfig> = {
  pattern: 'random',
  shape: 'random',
  move: 'random',
  height: 750,
  speed: 1,
  hp: 1,
  count: 0,
  notes: 2,
}

export const ALIEN_HORDE_HEIGHT = { min: 100, max: 2000, step: 25 }
export const ALIEN_HORDE_SPEED = { min: 0.5, max: 2.5 }
export const ALIEN_HORDE_HP = { min: 0.5, max: 3 }
export const ALIEN_HORDE_COUNT_MAX = 24
export const ALIEN_HORDE_NOTES_MAX = 8
/** how far from a player an alien still fires: a horde called higher up reaches down to its own button */
export const ALIEN_HORDE_NOTE_RANGE = 1100
export const hordeNoteReach = (height: number) => Math.max(ALIEN_HORDE_NOTE_RANGE, height + 350)

export const ALIEN_HORDE_PATTERNS: { value: AlienHordePattern; label: string }[] = [
  { value: 'random', label: msg('Aleatório (a cada geração)') },
  { value: 'follow', label: msg('Do botão Padrão') },
  { value: 'mixed', label: msg('Misturado (aleatório)') },
  { value: 'catalog', label: msg('Catálogo (aleatório)') },
  { value: 'row', label: msg('Fileira') },
  { value: 'stage-0', label: msg('Despertar') },
  { value: 'stage-1', label: msg('Lanternas') },
  { value: 'stage-2', label: msg('Couraça') },
  { value: 'stage-3', label: msg('Gêmeos') },
  { value: 'stage-4', label: msg('Tambores') },
  { value: 'swarm', label: msg('Enxame (Minis)') },
  { value: 'tanks', label: msg('Muralha (Cascos)') },
  { value: 'dragons', label: msg('Dragões') },
  { value: 'all-species', label: msg('Todas as espécies') },
]

export const ALIEN_HORDE_SHAPES: { value: AlienHordeShape; label: string }[] = [
  { value: 'random', label: msg('Aleatório (a cada geração)') },
  { value: 'grid', label: msg('Grade') },
  { value: 'v', label: msg('Em V') },
  { value: 'diamond', label: msg('Losango') },
  { value: 'circle', label: msg('Círculo') },
  { value: 'scatter', label: msg('Espalhado') },
]

export const ALIEN_HORDE_MOVES: { value: AlienHordeMove; label: string }[] = [
  { value: 'random', label: msg('Aleatório (a cada geração)') },
  { value: 'march', label: msg('Marcha') },
  { value: 'wave', label: msg('Onda') },
  { value: 'swoop', label: msg('Mergulho') },
  { value: 'orbit', label: msg('Órbita') },
  { value: 'chase', label: msg('Perseguir') },
  { value: 'bounce', label: msg('Quicar') },
  { value: 'still', label: msg('Parado') },
]

const PATTERN_SET = new Set<string>(ALIEN_HORDE_PATTERNS.map(o => o.value))
const SHAPE_SET = new Set<string>(ALIEN_HORDE_SHAPES.map(o => o.value))
const MOVE_SET = new Set<string>(ALIEN_HORDE_MOVES.map(o => o.value))

const RANDOM_PATTERNS: ConcreteAlienPattern[] = [
  'row', 'stage-0', 'stage-1', 'stage-2', 'stage-3', 'stage-4',
  'swarm', 'tanks', 'dragons', 'all-species', 'mixed', 'catalog',
]
const RANDOM_SHAPES: ConcreteAlienShape[] = ['grid', 'v', 'diamond', 'circle', 'scatter']
const RANDOM_MOVES: ConcreteAlienMove[] = ['march', 'wave', 'swoop', 'orbit', 'chase', 'bounce', 'still']

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const round1 = (v: number) => Math.round(v * 10) / 10

/** Cleans a saved or network AlienHordeConfig; returns undefined when everything is at its default. */
export function cleanAlienHorde(v: unknown): AlienHordeConfig | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as Record<string, unknown>
  const out: AlienHordeConfig = {}
  if (typeof o.pattern === 'string' && PATTERN_SET.has(o.pattern) && o.pattern !== ALIEN_HORDE_DEFAULTS.pattern) {
    out.pattern = o.pattern as AlienHordePattern
  }
  if (typeof o.shape === 'string' && SHAPE_SET.has(o.shape) && o.shape !== ALIEN_HORDE_DEFAULTS.shape) {
    out.shape = o.shape as AlienHordeShape
  }
  if (typeof o.move === 'string' && MOVE_SET.has(o.move) && o.move !== ALIEN_HORDE_DEFAULTS.move) {
    out.move = o.move as AlienHordeMove
  }
  if (num(o.height)) {
    const ht = Math.max(ALIEN_HORDE_HEIGHT.min, Math.min(ALIEN_HORDE_HEIGHT.max, Math.round(o.height)))
    if (ht !== ALIEN_HORDE_DEFAULTS.height) out.height = ht
  }
  if (num(o.speed)) {
    const s = round1(Math.max(ALIEN_HORDE_SPEED.min, Math.min(ALIEN_HORDE_SPEED.max, o.speed)))
    if (s !== ALIEN_HORDE_DEFAULTS.speed) out.speed = s
  }
  if (num(o.hp)) {
    const h = round1(Math.max(ALIEN_HORDE_HP.min, Math.min(ALIEN_HORDE_HP.max, o.hp)))
    if (h !== ALIEN_HORDE_DEFAULTS.hp) out.hp = h
  }
  if (num(o.count)) {
    const c = Math.max(0, Math.min(ALIEN_HORDE_COUNT_MAX, Math.round(o.count)))
    if (c !== ALIEN_HORDE_DEFAULTS.count) out.count = c
  }
  if (num(o.notes)) {
    const n = Math.max(0, Math.min(ALIEN_HORDE_NOTES_MAX, Math.round(o.notes)))
    if (n !== ALIEN_HORDE_DEFAULTS.notes) out.notes = n
  }
  return Object.keys(out).length ? out : undefined
}

export function alienHordeRules(cfg?: AlienHordeConfig): Required<AlienHordeConfig> {
  const c = cleanAlienHorde(cfg)
  return { ...ALIEN_HORDE_DEFAULTS, ...c }
}

// ---------- extra fixed patterns ----------

function speciesRow(sp: Species, color?: string): AlienRowDef {
  const d = SPECIES[sp]
  return { species: sp, hp: d.hp, w: d.w, h: d.h, color: color ?? d.color }
}

const EXTRA_PATTERNS: Record<'swarm' | 'tanks' | 'dragons' | 'all-species', AlienPatternDef> = {
  swarm: {
    id: 'swarm', label: msg('Enxame (Minis)'), cols: 8, gap: 56,
    rows: [speciesRow('mini', '#f72585'), speciesRow('mini', '#4cc9f0'), speciesRow('mini', '#ffd166')],
  },
  tanks: {
    id: 'tanks', label: msg('Muralha (Cascos)'), cols: 5, gap: 96,
    rows: [speciesRow('drum'), speciesRow('shell')],
  },
  dragons: {
    id: 'dragons', label: msg('Dragões'), cols: 5, gap: 92,
    rows: [speciesRow('dragon'), speciesRow('lantern')],
  },
  'all-species': {
    id: 'all-species', label: msg('Todas as espécies'), cols: 6, gap: 84,
    rows: [speciesRow('dragon'), speciesRow('drum'), speciesRow('shell'), speciesRow('twin')],
  },
}

const PIXEL_W = ALIEN_FRAMES[0][0].length * ALIEN_PIXEL
const PIXEL_H = ALIEN_FRAMES[0].length * ALIEN_PIXEL

export type ResolvedAlienSlot = {
  col: number; row: number
  ox: number; oy: number // offset from formation origin (top-left for grid, centred around 0 horizontally for shapes)
  species?: string
  hp: number; w: number; h: number; color: string
}

export type ResolvedAlienHorde = {
  patternId: string
  shape: ConcreteAlienShape
  move: ConcreteAlienMove
  height: number
  speed: number
  notes: number
  reach: number
  cols: number
  rows: number
  gap: number
  slots: ResolvedAlienSlot[]
}

const pick = <T>(arr: readonly T[], rand: () => number): T => arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))]

function randomMixedAlien(rand: () => number): AlienRowDef {
  // 1 in 8 chance of classic pixel alien, otherwise one of the temple species
  const pool: (Species | null)[] = [null, ...CATALOG_SPECIES]
  const sp = pick(pool, rand)
  if (!sp) return { hp: 30, w: PIXEL_W, h: PIXEL_H, color: pick(ALIEN_COLORS, rand) }
  const d = SPECIES[sp]
  const color = sp === 'jelly' ? pick(JELLY_COLORS, rand) : d.color
  return { species: sp, hp: d.hp, w: d.w, h: d.h, color }
}

function randomCatalogAlien(rand: () => number): AlienRowDef {
  const v = pick(BUILTIN_VARIANTS, rand)
  const base = SPECIES[v.species]
  return {
    species: v.species,
    hp: v.hp,
    w: Math.round(base.w * v.size),
    h: Math.round(base.h * v.size),
    color: v.color,
  }
}

function layoutSlots(
  defs: AlienRowDef[],
  cols: number,
  gap: number,
  shape: ConcreteAlienShape,
  rand: () => number,
): { slots: ResolvedAlienSlot[]; rows: number } {
  const total = defs.length
  if (total === 0) return { slots: [], rows: 0 }

  if (shape === 'grid') {
    const slots = defs.map((d, i) => {
      const r = Math.floor(i / cols), c = i % cols
      return { col: c, row: r, ox: c * gap, oy: r * gap, ...d }
    })
    return { slots, rows: Math.ceil(total / cols) }
  }

  if (shape === 'v') {
    const mid = (cols - 1) / 2
    const slots = defs.map((d, i) => {
      const r = Math.floor(i / cols), c = i % cols
      const dist = Math.abs(c - mid)
      // point of the V faces downward (centre column is lowest)
      const vDrop = (mid - dist) * (gap * 0.55)
      return { col: c, row: r, ox: c * gap, oy: r * gap + vDrop, ...d }
    })
    return { slots, rows: Math.ceil(total / cols) }
  }

  if (shape === 'diamond') {
    // build row widths: 1, 3, 5, ..., peak, ..., 3, 1
    const rowWidths: number[] = []
    let rem = total, w = 1
    while (rem > 0) {
      if (w >= rem) { rowWidths.push(rem); rem = 0; break }
      rowWidths.push(w)
      rem -= w
      // grow while enough remain for a symmetric tail
      const tailSum = (w * (w + 1)) / 2
      if (rem > tailSum && w < 7) w += 2
      else w = Math.max(1, w - 2)
    }
    const maxW = Math.max(...rowWidths)
    const center = ((maxW - 1) * gap) / 2
    const slots: ResolvedAlienSlot[] = []
    let idx = 0
    rowWidths.forEach((rw, r) => {
      const startX = center - ((rw - 1) * gap) / 2
      for (let c = 0; c < rw && idx < total; c++, idx++) {
        slots.push({ col: c, row: r, ox: startX + c * gap, oy: r * gap * 0.85, ...defs[idx] })
      }
    })
    return { slots, rows: rowWidths.length }
  }

  if (shape === 'circle') {
    const ringGap = Math.max(gap, 70)
    const innerMax = 12
    const slots: ResolvedAlienSlot[] = []
    if (total <= innerMax) {
      const radius = Math.max(ringGap * 0.9, (total * ringGap) / (Math.PI * 2))
      for (let i = 0; i < total; i++) {
        const a = (i / total) * Math.PI * 2 - Math.PI / 2
        slots.push({ col: i, row: 0, ox: radius + Math.cos(a) * radius, oy: radius + Math.sin(a) * radius, ...defs[i] })
      }
    } else {
      const outer = Math.ceil(total * 0.62), inner = total - outer
      const rOut = Math.max(ringGap * 1.5, (outer * ringGap) / (Math.PI * 2))
      const rIn = rOut * 0.52
      for (let i = 0; i < outer; i++) {
        const a = (i / outer) * Math.PI * 2 - Math.PI / 2
        slots.push({ col: i, row: 0, ox: rOut + Math.cos(a) * rOut, oy: rOut + Math.sin(a) * rOut, ...defs[i] })
      }
      for (let i = 0; i < inner; i++) {
        const a = (i / inner) * Math.PI * 2 - Math.PI / 2 + Math.PI / Math.max(1, inner)
        slots.push({ col: i, row: 1, ox: rOut + Math.cos(a) * rIn, oy: rOut + Math.sin(a) * rIn, ...defs[outer + i] })
      }
    }
    return { slots, rows: 2 }
  }

  // scatter: random positions across a sky box with soft spacing
  const spanX = Math.max(280, Math.min(760, cols * gap))
  const spanY = Math.max(140, Math.min(280, Math.ceil(total / Math.max(1, cols)) * gap))
  const placed: { x: number; y: number }[] = []
  const slots: ResolvedAlienSlot[] = defs.map((d, i) => {
    let bx = rand() * spanX, by = rand() * spanY, bestDist = -1
    for (let tries = 0; tries < 8; tries++) {
      const cx = rand() * spanX, cy = rand() * spanY
      let nearest = Infinity
      for (const p of placed) nearest = Math.min(nearest, Math.hypot(cx - p.x, cy - p.y))
      if (nearest > bestDist) { bestDist = nearest; bx = cx; by = cy }
      if (nearest >= gap * 0.85) break
    }
    placed.push({ x: bx, y: by })
    return { col: i % cols, row: Math.floor(i / cols), ox: bx, oy: by, ...d }
  })
  return { slots, rows: Math.ceil(total / Math.max(1, cols)) }
}

/** Resolves a horde button's configuration into concrete aliens, positions and movement for one spawn. */
export function resolveAlienHorde(
  cfg: AlienHordeConfig | undefined,
  fallbackPattern: AlienPatternDef = HORDE_ROW,
  countOverride?: number,
  rand: () => number = Math.random,
): ResolvedAlienHorde {
  const rules = alienHordeRules(cfg)
  const chosenPattern: ConcreteAlienPattern | 'follow' =
    rules.pattern === 'random' ? pick(RANDOM_PATTERNS, rand) : rules.pattern
  const shape: ConcreteAlienShape =
    rules.shape === 'random' ? pick(RANDOM_SHAPES, rand) : rules.shape
  const move: ConcreteAlienMove =
    rules.move === 'random' ? pick(RANDOM_MOVES, rand) : rules.move

  let cols: number
  let gap: number
  let defs: AlienRowDef[]
  let patternId: string

  if (chosenPattern === 'mixed' || chosenPattern === 'catalog') {
    patternId = chosenPattern
    cols = 6
    gap = 80
    const baseTotal = 18
    const targetCount = countOverride !== undefined
      ? Math.max(0, Math.min(ALIEN_HORDE_COUNT_MAX, Math.round(countOverride)))
      : (rules.count > 0 ? rules.count : baseTotal)
    defs = Array.from({ length: targetCount }, () =>
      chosenPattern === 'catalog' ? randomCatalogAlien(rand) : randomMixedAlien(rand),
    )
  } else {
    let pat: AlienPatternDef
    if (chosenPattern === 'follow') {
      pat = fallbackPattern
    } else if (chosenPattern === 'swarm' || chosenPattern === 'tanks' || chosenPattern === 'dragons' || chosenPattern === 'all-species') {
      pat = EXTRA_PATTERNS[chosenPattern]
    } else {
      pat = ALIEN_PATTERNS.find(p => p.id === chosenPattern) ?? HORDE_ROW
    }
    patternId = pat.id
    cols = pat.cols
    gap = pat.gap
    const fullCount = pat.cols * pat.rows.length
    const wanted = countOverride !== undefined
      ? Math.max(0, Math.min(fullCount, Math.round(countOverride)))
      : (rules.count > 0 ? Math.min(ALIEN_HORDE_COUNT_MAX, rules.count) : fullCount)
    defs = []
    for (let i = 0; i < wanted; i++) {
      const r = Math.floor(i / pat.cols) % pat.rows.length
      defs.push(pat.rows[r])
    }
  }

  // apply HP multiplier
  const scaledDefs = rules.hp === 1
    ? defs
    : defs.map(d => ({ ...d, hp: Math.max(5, Math.round(d.hp * rules.hp)) }))

  const { slots, rows } = layoutSlots(scaledDefs, cols, gap, shape, rand)
  return { patternId, shape, move, height: rules.height, speed: rules.speed, notes: rules.notes, reach: hordeNoteReach(rules.height), cols, rows, gap, slots }
}
