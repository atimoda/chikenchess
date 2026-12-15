// PigChicKen camera over a world wider than the screen. Follow keeps her centred (with a dead band),
// scenes stays put and slides a whole screen when she crosses into the next one, fixed never moves.

import { msg } from '../i18n'
import { LIMIT_BORDER } from '../chicken/limits'
export type CameraMode = 'follow' | 'scenes' | 'fixed'
export const CAMERA_MODES: { value: CameraMode; label: string }[] = [
  { value: 'follow', label: msg("Seguir") },
  { value: 'scenes', label: msg("Por cenas") },
  { value: 'fixed', label: msg("Fixa") },
]

// lead: px the follow camera looks ahead of her (toward the side she faces; negative = to the left)
// edgePad: screen px of the black frame visible past the left/right inner walls (same setting as Espaço abaixo do chão)
export type CameraOpts = { mode: CameraMode; worldX: number; viewW: number; worldW: number; dt: number; deadband: number; lag: number; lead?: number; zoom?: number; edgePad?: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// zoomed out past the world's width, the world stands in the middle of the screen.
// With edgePad (screen px), the inner left/right walls (LIMIT_BORDER inside 0 and worldW) stop edgePad px from the
// screen's edges so the visible black side strips match the bottom margin at any zoom.
export function cameraXRange(viewW: number, worldW: number, zoom = 1, edgePad?: number) {
  let lo: number, hi: number
  if (edgePad === undefined) {
    lo = viewW / (2 * zoom) - viewW / 2
    hi = worldW - viewW / 2 - viewW / (2 * zoom)
  } else {
    const pad = Math.max(0, Math.min(edgePad, viewW * 0.35))
    const halfSpan = (viewW / 2 - pad) / zoom
    lo = halfSpan - viewW / 2 + LIMIT_BORDER
    hi = worldW - LIMIT_BORDER - viewW / 2 - halfSpan
  }
  if (hi < lo) { const mid = worldW / 2 - viewW / 2; return { lo: mid, hi: mid } }
  return { lo, hi }
}

// the zoom at which the whole world fits: its width (with the frame) across the screen and its height (ceiling to
// floor) between the header and the ground's place at the foot of the screen
export function wholeWorldZoom(viewW: number, worldW: number, viewH: number, worldH: number) {
  return Math.min(viewW / Math.max(1, worldW), viewH / Math.max(1, worldH))
}

// the zoom the camera may use: a Pátio's range (min 0 = the whole Pátio), never farther out than the whole world
export function zoomLimits(range: { min: number; max: number }, whole: number) {
  const lo = Math.max(range.min, whole)
  return { lo, hi: Math.max(lo, range.max) }
}

// next camera x (left edge of the view, in world pixels)
export function cameraStep(camX: number, o: CameraOpts) {
  const zoom = o.zoom ?? 1
  const { lo: minX, hi: maxX } = cameraXRange(o.viewW, o.worldW, zoom, o.edgePad)
  if (o.mode === 'fixed') return clamp(camX, minX, maxX)
  let target: number
  if (o.mode === 'scenes') {
    const scene = clamp(Math.floor(o.worldX / o.viewW), 0, Math.max(0, Math.ceil(o.worldW / o.viewW) - 1))
    target = clamp(scene * o.viewW, minX, maxX)
    // a quick slide to the next screen
    const k = Math.min(1, 9 * o.dt)
    const next = camX + (target - camX) * k
    return Math.abs(target - next) < 0.5 ? target : next
  }
  // the dead band sits around the point she looks at, `lead` px ahead of her
  const centre = camX + o.viewW / 2, off = o.worldX + (o.lead ?? 0) - centre
  target = Math.abs(off) <= o.deadband ? camX : camX + off - Math.sign(off) * o.deadband
  target = clamp(target, minX, maxX)
  let next = camX + (target - camX) * Math.min(1, o.lag * o.dt)
  if (zoom > 1) {
    const safeHalf = Math.max(0, o.viewW / (2 * zoom) - 70)
    const centre = o.worldX - o.viewW / 2
    next = clamp(next, centre - safeHalf, centre + safeHalf)
  }
  return clamp(next, minX, maxX)
}

// the look-ahead: slides toward `dist` px on the side she faces (face -1 / 1) at `speed` (1/s), so turning
// around pans the view to the other side instead of jumping
export function leadStep(lead: number, face: number, dist: number, speed: number, dt: number) {
  const target = (face < 0 ? -1 : 1) * dist
  const next = lead + (target - lead) * Math.min(1, speed * dt)
  return Math.abs(target - next) < 0.05 ? target : next
}

// walls in screen pixels: the world's edges, or the screen's in fixed mode
export function cameraBounds(camX: number, o: { mode: CameraMode; viewW: number; worldW: number }) {
  return o.mode === 'fixed' ? { lo: 0, hi: o.viewW } : { lo: -camX, hi: o.worldW - camX }
}
