import { cameraXRange } from './camera'
import { CAMERA_FEET_ANCHOR, cameraYRange } from './world'
import type { ViewRect } from './viewport'

export type CameraPoint = { x: number; y: number; zoom: number }
export type CameraBody = { x: number; y: number; scale: number; headTop?: number }
export type CameraStage = { width: number; height: number; header: number; edge: number; worldWidth: number; worldTop: number }

export type CameraPlayer = CameraBody & { id: string; environment: string; zoom: number }
export type CameraPane = { viewer: string; pane: ViewRect; camera: CameraPoint }
export type CameraGroup = { players: CameraPlayer[]; pane: ViewRect; bounds: GroupBounds }
type GroupBounds = { left: number; right: number; top: number; bottom: number }
type FrameSize = Pick<CameraStage, 'width' | 'height' | 'header'>

function bodyBounds(body: CameraBody): GroupBounds {
  return {
    left: body.x - 65 * body.scale, right: body.x + 65 * body.scale,
    top: body.y - (body.headTop ?? 220) * body.scale, bottom: body.y,
  }
}

function union(a: GroupBounds, b: GroupBounds): GroupBounds {
  return { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) }
}

export function groupBounds(players: readonly CameraBody[]) {
  return players.map(bodyBounds).reduce(union)
}

function fits(bounds: GroupBounds, stage: FrameSize, zoom: number, regrouping: boolean) {
  const margin = regrouping ? 64 : 24
  const h = Math.max(1, stage.height - stage.header)
  return (bounds.right - bounds.left) * zoom <= Math.max(stage.width * 0.7, stage.width - margin * 2)
    && (bounds.bottom - bounds.top) * zoom <= Math.max(h * 0.7, h - margin)
}

export function splitPanes(width: number, height: number, count = 2): ViewRect[] {
  const halfW = Math.floor(width / 2), halfH = Math.floor(height / 2)
  if (count === 1) return [{ x: 0, y: 0, w: width, h: height }]
  const left = { x: 0, y: 0, w: halfW, h: height }, right = { x: halfW, y: 0, w: width - halfW, h: height }
  const top = { x: 0, y: 0, w: width, h: halfH }, bottom = { x: 0, y: halfH, w: width, h: height - halfH }
  if (count === 2) return width >= height ? [left, right] : [top, bottom]
  const tl = { ...left, h: halfH }, tr = { ...right, h: halfH }
  const bl = { ...left, y: halfH, h: height - halfH }, br = { ...right, y: halfH, h: height - halfH }
  if (count === 3) return width >= height ? [left, tr, br] : [top, bl, br]
  return [tl, tr, bl, br]
}

type Partition = number[][]
// The lobby supports four local players. Try every partition in lobby order so a
// group can share a larger pane when that avoids opening an extra camera.
const partitions: Partition[][] = [[[]]]
for (let i = 0; i < 4; i++) {
  partitions.push(partitions[i].flatMap(groups => [
    ...groups.map((_, j) => groups.map((group, k) => j === k ? [...group, i] : group)),
    [...groups, [i]],
  ]).sort((a, b) => a.length - b.length))
}

export function cameraGroups(players: readonly CameraPlayer[], stage: FrameSize, previous: ReadonlyMap<string, string>): CameraGroup[] {
  if (!players.length) return []
  const bounds = players.map(bodyBounds)
  const sizes = new Map<number, ViewRect[]>()
  let best: CameraGroup[] | undefined
  let bestMoves = Infinity, bestSpread = Infinity
  for (const partition of partitions[players.length] ?? []) {
    if (best && partition.length > best.length) break
    let panes = sizes.get(partition.length)
    if (!panes) { panes = splitPanes(stage.width, stage.height, partition.length); sizes.set(partition.length, panes) }
    const groups: CameraGroup[] = []
    let moves = 0, spread = 0
    for (const [slot, indices] of partition.entries()) {
      const pane = panes[slot], members = indices.map(i => players[i]), lead = members[0]
      if (members.some(p => p.environment !== lead.environment)) break
      const box = indices.map(i => bounds[i]).reduce(union)
      const regrouping = members.some(p => previous.has(p.id) && previous.get(p.id) !== previous.get(lead.id))
      const header = pane.y === 0 ? Math.min(stage.header, pane.h * 0.25) : 0
      if (members.length > 1 && !fits(box, { width: pane.w, height: pane.h, header }, lead.zoom, regrouping)) break
      groups.push({ players: members, pane, bounds: box })
      moves += members.filter(p => previous.has(p.id) && previous.get(p.id) !== lead.id).length
      if (members.length > 1) spread += Math.hypot(box.right - box.left, box.bottom - box.top)
    }
    if (groups.length === partition.length && (moves < bestMoves || (moves === bestMoves && spread < bestSpread))) {
      best = groups
      bestMoves = moves
      bestSpread = spread
    }
  }
  return best ?? []
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

// Each projection still uses the entire stage as its zoom origin. Only the rect used for framing and clipping changes.
export function paneCamera(group: CameraGroup, stage: CameraStage): CameraPoint {
  const { pane, bounds, players: [lead] } = group
  const zoom = lead.zoom
  const { width, height, header, edge, worldWidth, worldTop } = stage
  const midX = pane.x + pane.w / 2, midY = pane.y + pane.h / 2
  const shiftX = (midX - width / 2) / zoom + width / 2 - pane.w / 2
  const shiftY = (midY - height / 2) / zoom + height / 2 - pane.h / 2
  const ground = pane.h - Math.min(edge, pane.h * 0.22)
  const top = pane.y === 0 ? Math.min(header, pane.h * 0.25) : 0
  const zoomY = (y: number) => pane.h / 2 + (y - pane.h / 2) / zoom
  const yr = cameraYRange(zoomY(ground), worldTop, zoomY(top), zoomY(Math.min(edge, pane.h * 0.3)))
  const xr = cameraXRange(pane.w, worldWidth, zoom, edge)
  const localY = Math.max(top + (bounds.bottom - bounds.top) * zoom, top + (ground - top) * CAMERA_FEET_ANCHOR)
  const camera = {
    x: (bounds.left + bounds.right) / 2 - pane.w / 2 - shiftX,
    y: zoomY(Math.min(ground, localY)) - bounds.bottom + shiftY,
    zoom,
  }
  const framed = frameGroup(camera, bounds, stage, pane)
  return { x: clamp(framed.x, xr.lo - shiftX, xr.hi - shiftX), y: clamp(framed.y, yr.lo + shiftY, yr.hi + shiftY), zoom }
}

// Keep the existing follow target whenever everyone fits. Move only as far as needed.
export function frameGroup(camera: CameraPoint, bounds: GroupBounds, stage: FrameSize, pane: ViewRect = { x: 0, y: 0, w: stage.width, h: stage.height }): CameraPoint {
  const { width, height, header } = stage, { x, y, zoom } = camera
  const px = (v: number) => width / 2 + (v - width / 2) / zoom
  const py = (v: number) => height / 2 + (v - height / 2) / zoom
  const top = pane.y === 0 ? Math.min(header, pane.h * 0.25) : 0
  return { x: clamp(x, bounds.right - px(pane.x + pane.w), bounds.left - px(pane.x)), y: clamp(y, py(pane.y + top) - bounds.top, py(pane.y + pane.h) - bounds.bottom), zoom }
}

export function paneView(pane: ViewRect, camera: CameraPoint, width: number, height: number): ViewRect {
  const { zoom, x, y } = camera
  return { x: (pane.x - width / 2) / zoom + width / 2 + x, y: (pane.y - height / 2) / zoom + height / 2 - y, w: pane.w / zoom, h: pane.h / zoom }
}
