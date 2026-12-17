// A flat-top regular hexagon, described by the distance from its centre to any side.
export const HEX_X = Math.sqrt(3) / 2
export const HEX_EDGES = [
  { face: 'top', dc: 0, dr: 1, nx: 0, ny: -1 },
  { face: 'tr', dc: 1, dr: 0, nx: HEX_X, ny: -0.5 },
  { face: 'br', dc: 1, dr: -1, nx: HEX_X, ny: 0.5 },
  { face: 'bottom', dc: 0, dr: -1, nx: 0, ny: 1 },
  { face: 'bl', dc: -1, dr: 0, nx: -HEX_X, ny: 0.5 },
  { face: 'tl', dc: -1, dr: 1, nx: -HEX_X, ny: -0.5 },
] as const

export function hexOutline(a: number, x: number, y: number): [number, number][] {
  const s = a / HEX_X
  return [[x - s / 2, y - a], [x + s / 2, y - a], [x + s, y], [x + s / 2, y + a], [x - s / 2, y + a], [x - s, y]]
}

export const hexContains = (x: number, y: number, a: number) =>
  Math.abs(y) <= a + 1e-8 && Math.abs(x) * HEX_X + Math.abs(y) / 2 <= a + 1e-8

export function hexNearestPoint(x: number, y: number, a: number, cx: number, cy: number) {
  if (hexContains(x - cx, y - cy, a)) return { x, y }
  const points = hexOutline(a, cx, cy)
  let best = { x: cx, y: cy }, d = Infinity
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length], dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    const px = ax + t * dx, py = ay + t * dy, dist = Math.hypot(x - px, y - py)
    if (dist < d) { best = { x: px, y: py }; d = dist }
  })
  return best
}

// The available horizontal span at an elevation, after insetting all six walls.
export const hexHalfWidth = (a: number, y: number) => Math.max(0, (a - Math.abs(y) / 2) / HEX_X)
