import { cameraXRange } from './camera'
import { CAMERA_FEET_ANCHOR, cameraYRange } from './world'
import type { ViewRect } from './viewport'

export type CameraPoint = { x: number; y: number; zoom: number }
export type CameraBody = { x: number; y: number; scale: number; headTop?: number }
type CameraStage = { width: number; height: number; header: number; edge: number; worldWidth: number; worldTop: number }

// Follow feet and leave some room around both silhouettes. A smaller return window avoids repeated switching at an edge.
export function groupBounds(a: CameraBody, b: CameraBody) {
  return {
    left: Math.min(a.x - 65 * a.scale, b.x - 65 * b.scale),
    right: Math.max(a.x + 65 * a.scale, b.x + 65 * b.scale),
    top: Math.min(a.y - (a.headTop ?? 220) * a.scale, b.y - (b.headTop ?? 220) * b.scale),
    bottom: Math.max(a.y, b.y),
  }
}

type GroupBounds = ReturnType<typeof groupBounds>
export function needsSplit(bounds: GroupBounds, stage: Pick<CameraStage, 'width' | 'height' | 'header'>, zoom: number, split: boolean, differentViews = false) {
  const margin = split ? 64 : 24
  const w = Math.max(stage.width * 0.7, stage.width - margin * 2)
  const h = Math.max((stage.height - stage.header) * 0.7, stage.height - stage.header - margin)
  return differentViews || (bounds.right - bounds.left) * zoom > w || (bounds.bottom - bounds.top) * zoom > h
}

export function splitPanes(width: number, height: number): [ViewRect, ViewRect] {
  if (width >= height) {
    const w = Math.floor(width / 2)
    return [{ x: 0, y: 0, w, h: height }, { x: w, y: 0, w: width - w, h: height }]
  }
  const h = Math.floor(height / 2)
  return [{ x: 0, y: 0, w: width, h }, { x: 0, y: h, w: width, h: height - h }]
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

// Each projection still uses the entire stage as its zoom origin. Only the rect used for framing and clipping changes.
export function paneCamera(body: CameraBody, pane: ViewRect, stage: CameraStage, zoom: number): CameraPoint {
  const { width, height, header, edge, worldWidth, worldTop } = stage
  const midX = pane.x + pane.w / 2, midY = pane.y + pane.h / 2
  const shiftX = (midX - width / 2) / zoom + width / 2 - pane.w / 2
  const shiftY = (midY - height / 2) / zoom + height / 2 - pane.h / 2
  const ground = pane.h - Math.min(edge, pane.h * 0.22)
  const top = pane.y === 0 ? Math.min(header, pane.h * 0.25) : 0
  const zoomY = (y: number) => pane.h / 2 + (y - pane.h / 2) / zoom
  const yr = cameraYRange(zoomY(ground), worldTop, zoomY(top), zoomY(Math.min(edge, pane.h * 0.3)))
  const xr = cameraXRange(pane.w, worldWidth, zoom, edge)
  const localY = Math.max(top + (body.headTop ?? 220) * body.scale * zoom, top + (ground - top) * CAMERA_FEET_ANCHOR)
  return {
    x: clamp(body.x - pane.w / 2, xr.lo, xr.hi) - shiftX,
    y: (yr.fits ? yr.lo : clamp(zoomY(Math.min(ground, localY)) - body.y, yr.lo, yr.hi)) + shiftY,
    zoom,
  }
}

// Keep the existing follow target whenever both bodies already fit. Move the shared camera only as far as needed.
export function frameGroup(camera: CameraPoint, bounds: GroupBounds, stage: Pick<CameraStage, 'width' | 'height' | 'header'>): CameraPoint {
  const { width, height, header } = stage, { x, y, zoom } = camera
  const halfW = width / (2 * zoom), halfH = height / (2 * zoom)
  const left = width / 2 - halfW, right = width / 2 + halfW
  const top = height / 2 - halfH + header / zoom, bottom = height / 2 + halfH
  return { x: clamp(x, bounds.right - right, bounds.left - left), y: clamp(y, top - bounds.top, bottom - bounds.bottom), zoom }
}

export function paneView(pane: ViewRect, camera: CameraPoint, width: number, height: number): ViewRect {
  const { zoom, x, y } = camera
  return { x: (pane.x - width / 2) / zoom + width / 2 + x, y: (pane.y - height / 2) / zoom + height / 2 - y, w: pane.w / zoom, h: pane.h / zoom }
}
