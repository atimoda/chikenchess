export type DomeParams = {
  doors: 1 | 2
  frame: 'wood' | 'metal'
  cover: 'glass' | 'metal'
  thickness: number
  transparency: number
  transparency2: number
  windowPercent: number
  zoom: number
  lockZoom: boolean
  doorShape: 'round' | 'rounded'
  doorLeft: number
  doorRight: number
  color2?: string
  windows?: number[]
  heights?: number[]
}

export const DOME_DOOR_WIDTH = 13
export const DOME_DOOR_GAP = 15
export const DOME_DOOR_RANGE = { min: 15, max: 85 }
export const DOME_VERTEX_TRAVEL = 8

export const DOME_SIZE = { w: 1000, h: 580 }
export const DOME_LIMITS = {
  thickness: { min: 1, max: 20 },
  transparency: { min: 0, max: 100 },
  transparency2: { min: 0, max: 100 },
  windowPercent: { min: 0, max: 100 },
  zoom: { min: 100, max: 800 },
}

export function defaultDome(): DomeParams {
  return { doors: 1, frame: 'wood', cover: 'glass', thickness: 6, transparency: 42, transparency2: 88, windowPercent: 22, zoom: 150, lockZoom: false, doorShape: 'round', doorLeft: 23.5, doorRight: 76.5 }
}

export function normalizeDome(raw: unknown): DomeParams {
  const p = raw && typeof raw === 'object' ? raw as Partial<DomeParams> : {}
  const defaults = defaultDome()
  const value = (key: keyof typeof DOME_LIMITS) => {
    const n = p[key], { min, max } = DOME_LIMITS[key]
    return typeof n === 'number' && Number.isFinite(n) ? Math.round(Math.max(min, Math.min(max, n))) : defaults[key]
  }
  const position = (key: 'doorLeft' | 'doorRight') => {
    const n = p[key]
    return typeof n === 'number' && Number.isFinite(n)
      ? Math.max(DOME_DOOR_RANGE.min, Math.min(DOME_DOOR_RANGE.max, n))
      : defaults[key]
  }
  const doorLeft = Math.min(position('doorLeft'), p.doors === 2 ? DOME_DOOR_RANGE.max - DOME_DOOR_GAP : DOME_DOOR_RANGE.max)
  const windows = Array.isArray(p.windows) ? [...new Set(p.windows.filter(i => Number.isInteger(i) && i >= 0 && i < DOME_CELLS.length))].sort((a, b) => a - b) : undefined
  const heights = Array.isArray(p.heights) && validHeights(p.heights) ? [...p.heights] : undefined
  return {
    doors: p.doors === 2 ? 2 : 1,
    frame: p.frame === 'metal' ? 'metal' : 'wood',
    cover: p.cover === 'metal' ? 'metal' : 'glass',
    thickness: value('thickness'),
    transparency: value('transparency'),
    transparency2: value('transparency2'),
    windowPercent: value('windowPercent'),
    zoom: value('zoom'),
    lockZoom: p.lockZoom === true,
    doorShape: p.doorShape === 'rounded' ? 'rounded' : 'round',
    doorLeft,
    doorRight: p.doors === 2 ? Math.max(doorLeft + DOME_DOOR_GAP, position('doorRight')) : position('doorRight'),
    ...(typeof p.color2 === 'string' && /^#[a-f0-9]{6}$/i.test(p.color2) ? { color2: p.color2 } : {}),
    ...(windows ? { windows } : {}),
    ...(heights ? { heights } : {}),
  }
}

// The same openings arm Usar and cut the front in the SVG.
export const domeDoors = (dome: DomeParams) => (dome.doors === 2 ? [dome.doorLeft, dome.doorRight] : [dome.doorLeft])
  .map(x => ({ l: x - DOME_DOOR_WIDTH / 2, t: 59, r: x + DOME_DOOR_WIDTH / 2, b: 100 }))

export function domeDoorPath({ l, t, r, b }: ReturnType<typeof domeDoors>[number], shape: DomeParams['doorShape']) {
  if (shape === 'round') return `M${l} ${b} V${t + 12} A${(r - l) / 2} 12 0 0 1 ${r} ${t + 12} V${b}`
  return `M${l} ${b} V${t + 4} Q${l} ${t} ${l + 4} ${t} H${r - 4} Q${r} ${t} ${r} ${t + 4} V${b}`
}

type Point = readonly [number, number]
type Cell = readonly [Point, Point, Point]

// Staggered rings in side projection. Narrower cells at the edges give the shell its curvature.
const crown: Point[] = [[33, 11], [44, 4], [56, 4], [67, 11]]
const upper: Point[] = [[18, 27], [32, 29], [50, 23], [68, 29], [82, 27]]
const middle: Point[] = [[8, 48], [19, 54], [38, 48], [62, 48], [81, 54], [92, 48]]
const lower: Point[] = [[2, 73], [12, 77], [29, 73], [50, 78], [71, 73], [88, 77], [98, 73]]
const base: Point[] = [[0, 100], [8, 100], [20, 100], [39, 100], [61, 100], [80, 100], [92, 100], [100, 100]]
const rings = [crown, upper, middle, lower, base]
const outline = [...rings.slice(1).map(row => row[0]).reverse(), ...crown, ...rings.slice(1).map(row => row[row.length - 1])]
export const DOME_CELLS: Cell[] = [
  [crown[0], crown[1], crown[2]], [crown[0], crown[2], crown[3]],
  ...rings.slice(1).flatMap((row, ring) => rings[ring].flatMap((p, i, above): Cell[] => {
    const cells: Cell[] = [[p, row[i], row[i + 1]]]
    if (i + 1 < above.length) cells.push([p, row[i + 1], above[i + 1]])
    return cells
  })),
]

const vertices = rings.flat()
const editableVertices = vertices.length - base.length
const outlineIndices = outline.map(point => vertices.indexOf(point))
const boundaryVertices = new Set(outlineIndices)
const cellIndices = DOME_CELLS.map(cell => cell.map(point => vertices.indexOf(point)))
const area = ([a, b, c]: readonly Point[]) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
const cellAreas = DOME_CELLS.map(area)

function validHeights(heights: number[]) {
  if (heights.length !== editableVertices || vertices.slice(0, editableVertices).some((_, i) => {
    const y = heights[i]
    return !Number.isFinite(y) || y < Math.max(0, vertices[i][1] - DOME_VERTEX_TRAVEL) || y > vertices[i][1] + DOME_VERTEX_TRAVEL
  })) return false
  return [false, true].every(rear => {
    const { cells } = domeMesh({ heights }, rear)
    return cells.every((cell, i) => area(cell) * Math.sign(cellAreas[i]) >= Math.abs(cellAreas[i]) * 0.1)
  })
}

export function domeMesh({ heights }: Pick<DomeParams, 'heights'>, rear = false) {
  const points = vertices.map(([x, y], i): Point => [x, (!rear || boundaryVertices.has(i) ? heights?.[i] : undefined) ?? y])
  return {
    vertices: points,
    handles: points.slice(0, editableVertices),
    cells: cellIndices.map(indices => indices.map(i => points[i])),
    outline: outlineIndices.map(i => points[i]),
  }
}

export function domeVertexRange(i: number) {
  const y = vertices[i][1]
  return { min: Math.max(0, y - DOME_VERTEX_TRAVEL), max: y + DOME_VERTEX_TRAVEL }
}

export function moveDomeVertex(dome: DomeParams, i: number, y: number): DomeParams {
  const heights = dome.heights?.slice() ?? vertices.slice(0, editableVertices).map(point => point[1])
  const { min, max } = domeVertexRange(i)
  const start = heights[i], end = Math.max(min, Math.min(max, y)), dir = Math.sign(end - start)
  for (let at = end; (at - start) * dir > 0; at -= dir) {
    heights[i] = at
    if (validHeights(heights)) return { ...dome, heights }
  }
  return dome
}

export function domeWorldOutline(dome: DomeParams, { x, y, w, h }: { x: number; y: number; w: number; h: number }): [number, number][] {
  return outlineIndices.map(i => {
    const [px, py] = vertices[i]
    return [x + px * w / 100, y + (dome.heights?.[i] ?? py) * h / 100]
  })
}

// Stable shuffled order so the same saved element keeps its windows through editing and reloads.
export function domeWindows(id: string, percent: number) {
  let seed = 1
  for (const char of id) seed = Math.imul(seed, 31) + char.charCodeAt(0) | 0
  const order = DOME_CELLS.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    const j = (seed >>> 0) % (i + 1)
    const cell = order[i]
    order[i] = order[j]
    order[j] = cell
  }
  return new Set(order.slice(0, Math.round(order.length * percent / 100)))
}

export type DomeRect = { id: string; x: number; y: number; w: number; h: number }

/** Closed domes currently showing their front shell (`DomeFronts`) on a screen or split-view pane. */
export function closedDomeRects(
  elements: readonly { id: string; kind: string; x: number; y: number; w: number; h: number; hidden?: boolean }[],
  editing: boolean,
  isOpen: (id: string) => boolean,
): DomeRect[] {
  const out: DomeRect[] = []
  for (const el of elements) {
    if (el.kind === 'dome' && (!el.hidden || editing) && !isOpen(el.id)) {
      out.push({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h })
    }
  }
  return out
}

export function pointOverlapsDomes(x: number, y: number, domes: readonly DomeRect[], pad = 0): boolean {
  for (const d of domes) {
    if (x >= d.x - pad && x <= d.x + d.w + pad && y >= d.y - pad && y <= d.y + d.h + pad) return true
  }
  return false
}

export function boxOverlapsDomes(x1: number, y1: number, x2: number, y2: number, domes: readonly DomeRect[], pad = 0): boolean {
  const l = Math.min(x1, x2) - pad, r = Math.max(x1, x2) + pad
  const t = Math.min(y1, y2) - pad, b = Math.max(y1, y2) + pad
  for (const d of domes) {
    if (r >= d.x && l <= d.x + d.w && b >= d.y && t <= d.y + d.h) return true
  }
  return false
}
