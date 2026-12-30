// The Pátio's camera as it is right now (ParquinhoPlay moves it every frame): x is the world x at the screen's
// left edge, y the screen y of world y = 0. Layers drawn above the chicken (the foreground, the editor's handles)
// register their world element here and follow it, so they line up with the world underneath.
import { intersectsView, type ViewRect } from './viewport'
import { paneView, type CameraPane, type CameraPoint } from './split-camera'
import { stageHeight, stageTop, stageWidth, stageY } from "../stage-size"

const primary: CameraPoint = { x: 0, y: 0, zoom: 1 }
export const liveCamera = primary
let primaryPane: ViewRect | null = null
const secondaryCameras = new Map<string, CameraPoint>()
const secondaryPanes = new Map<CameraPoint, ViewRect>()

function secondaryCamera(viewer: string) {
  let camera = secondaryCameras.get(viewer)
  if (!camera) { camera = { x: 0, y: 0, zoom: 1 }; secondaryCameras.set(viewer, camera) }
  return camera
}

export function cameraFor(el: Element | null) {
  const viewer = el?.closest?.('[data-patio-secondary]')?.getAttribute('data-patio-secondary')
  return viewer ? secondaryCamera(viewer) : primary
}

export function cameraView(camera: CameraPoint) {
  const width = stageWidth(), height = stageHeight()
  return paneView((camera === primary ? primaryPane : secondaryPanes.get(camera)) ?? { x: 0, y: 0, w: width, h: height }, camera, width, height)
}
const followers = new Map<HTMLElement, CameraPoint>()
const parallaxLayers = new Map<HTMLElement | SVGElement, { depth: number; camera: CameraPoint }>()
const regions = new Set<{ el: HTMLElement | SVGElement; bounds: ViewRect; depth: number; pinned: boolean; camera: CameraPoint }>()
// The layers that move with the camera (the world, each parallax layer, the layers in front) carry the hint
// `will-change: transform`. Without it the browser draws a moved layer again from scratch
// whenever the fraction of a screen pixel it sits on changes, so a camera moving by fractions redrew the whole visible
// part of the world, of each parallax layer and of each layer in front at every step (Chromium, Redmi screen: ~6000
// raster tasks in 3 s of walking, ~900 with the hint). A phone could not keep up and the scenery and the numbers of
// the Grade de blocos blinked while walking.
// A hinted layer keeps the scale it was first drawn at, so while the zoom moves it is only stretched, and it is drawn
// again once, at the new sharpness, when the zoom stops (or has gone so far that the stretching would show): for that
// the hint goes away for a frame.
type Layer = HTMLElement | SVGElement
const held = new Map<Layer, { drawn: number; zoom: number }>()
const SETTLED = 140, STRETCH = 1.6
let settle: ReturnType<typeof setTimeout> | null = null, bare: Layer[] = []
export function holdLayer(el: Layer, zoom = liveCamera.zoom) {
  if (!zoom) { held.delete(el); if (el.style.willChange !== '') el.style.willChange = ''; return }
  const h = held.get(el)
  if (!h) { held.set(el, { drawn: zoom, zoom }); if (el.style.willChange !== 'transform') el.style.willChange = 'transform'; return }
  if (h.zoom === zoom) return
  h.zoom = zoom
  if (settle) clearTimeout(settle)
  // (too far: as soon as the other layers have moved too)
  const r = zoom / h.drawn
  settle = setTimeout(redraw, !bare.length && (r > STRETCH || r < 1 / STRETCH) ? 0 : SETTLED)
}
/** Lets the browser draw again, at the zoom of now, the layers that are being shown stretched. */
function redraw() {
  if (settle) clearTimeout(settle)
  settle = null
  if (bare.length || typeof requestAnimationFrame !== 'function') return
  held.forEach((h, el) => {
    if (el.isConnected === false) { held.delete(el); return }
    if (h.drawn === h.zoom) return
    h.drawn = h.zoom; el.style.willChange = ''; bare.push(el)
  })
  if (!bare.length) return
  // (a frame without the hint has to reach the screen)
  requestAnimationFrame(() => requestAnimationFrame(() => { for (const el of bare) if (held.has(el)) el.style.willChange = 'transform'; bare = []; if (!settle) redraw() }))
}
// the world's own transform (ParquinhoPlay) and that of the layers that follow it: always a 3D translate, so the
// compositor moves the follower's layer, already painted (a 2D one at zoom 1 repainted it every frame)
export function worldTransform(camX: number, camY: number, z: number) {
  const cx = stageWidth() / 2, cy = stageHeight() / 2
  const t = `translate3d(${cx * (1 - z) - camX * z}px,${cy * (1 - z) + camY * z}px,0)`
  return z === 1 ? t : `${t} scale(${z})`
}
// a point of the world (x, y in its own px; box: the world's element on the screen now) in the chickens' coordinates:
// the stage's, before the camera's zoom around its middle
export function worldPointOnStage(box: DOMRect, x: number, y: number) {
  const z = liveCamera.zoom, W = stageWidth(), H = stageHeight()
  return { x: (box.left + x * z - W / 2) / z + W / 2, y: (box.top - stageTop() + y * z - H / 2) / z + H / 2 }
}
const place = (camera: CameraPoint, el: HTMLElement) => {
  el.style.transformOrigin = '0 0'
  el.style.transform = worldTransform(camera.x, camera.y, camera.zoom)
  holdLayer(el, camera.zoom)
}
// The parent already carries the camera zoom and travel. Give back only the depth's portion of that travel.
const parallaxTransform = (depth: number, camera: CameraPoint) => `translate3d(${camera.x * depth}px,${-camera.y * depth}px,0)`

function updateRegions(camera: CameraPoint) {
  const view = cameraView(camera)
  regions.forEach(region => {
    if (region.camera !== camera) return
    const { el, bounds, depth, pinned } = region
    const o = depthOffset(depth, pinned, camera)
    const visible = String(intersectsView({ ...bounds, x: bounds.x + o.x, y: bounds.y + o.y }, view, 192))
    if (el.getAttribute('data-patio-visible') !== visible) el.setAttribute('data-patio-visible', visible)
  })
}

// The zoom pivots on the stage's centre: when the stage changes size (window resize, the editor's dock opening or
// being dragged) with the camera standing still, the followers are placed again (or they drift from the world) and
// the visible regions are measured again. One listener while anything is registered.
const onResize = () => { followers.forEach(place); updateRegions(primary); secondaryPanes.forEach((_, camera) => updateRegions(camera)) }
const listening = () => followers.size + regions.size > 0
function register(add: () => void) {
  const was = listening(); add()
  if (!was && listening()) window.addEventListener('resize', onResize)
}
function unregister(remove: () => void) {
  remove()
  if (!listening()) window.removeEventListener('resize', onResize)
}

// Numeric world bounds: no getBoundingClientRect in the camera's visibility pass.
// depth/pinned: how it slides with the camera, as followDepth (a parallax layer of the backdrop slides like a pinned
// one: from the camera at 0)
export function watchCameraRegion(el: HTMLElement | SVGElement, bounds: ViewRect, depth = 0, pinned = false) {
  const camera = cameraFor(el), region = { el, bounds, depth, pinned, camera }
  register(() => regions.add(region)); updateRegions(camera)
  return () => unregister(() => regions.delete(region))
}

export function followCamera(el: HTMLElement) {
  const camera = cameraFor(el)
  register(() => followers.set(el, camera)); place(camera, el)
  return () => unregister(() => followers.delete(el))
}

export function followParallax(el: HTMLElement | SVGElement, depth: number) {
  const camera = cameraFor(el)
  parallaxLayers.set(el, { depth, camera })
  el.style.transformOrigin = '0 0'; el.style.transform = parallaxTransform(depth, camera); holdLayer(el, camera.zoom)
  return () => { parallaxLayers.delete(el) }
}

// Scenery in a parallax depth of its own (LayoutElement.depth), inside a layer that already follows the camera (the
// world, a FollowLayer, the editor's overlay): it slides d × camX right and d × camY up, so on the screen it moves
// (1 - d) as fast as the ground. Zoom is the parent's.
// Vertically they slide from the camera's resting height (the floor near the screen's bottom), so a far thing
// placed on the horizon stays there on any screen size and only rises when the camera climbs.
// Pinned to a layer of the scenery far behind (LayoutElement.backdrop), it slides vertically from the camera at 0
// like that layer, so it keeps its point of the layer on every screen.
const depthFollowers = new Map<HTMLElement | SVGElement, { depth: number; pinned: boolean; camera: CameraPoint }>()
let restY = 0
const placeDepth = ({ depth, pinned, camera }: { depth: number; pinned: boolean; camera: CameraPoint }, el: HTMLElement | SVGElement) => {
  const o = depthOffset(depth, pinned, camera)
  el.style.transform = depth ? `translate3d(${o.x.toFixed(2)}px,${o.y.toFixed(2)}px,0)` : ''
  holdLayer(el, depth ? camera.zoom : 0)
}
export const cameraRestY = () => restY
// the camera's y at rest (ParquinhoPlay sets it when the screen or the Pátio's height changes)
export function setCameraRestY(y: number) {
  if (y === restY) return
  restY = y
  depthFollowers.forEach(placeDepth)
  updateRegions(primary)
  secondaryPanes.forEach((_, camera) => updateRegions(camera))
  cameraListeners.forEach((camera, fn) => fn(camera.x, camera.y - restY))
}
export function followDepth(el: HTMLElement | SVGElement, depth: number, pinned = false) {
  const f = { depth, pinned, camera: cameraFor(el) }
  depthFollowers.set(el, f); placeDepth(f, el)
  return () => { depthFollowers.delete(el) }
}
/** How much of the camera's way a layer of its own slides (x, y); rest: up and down it does from the camera's height at
 * rest. Null: it goes with what holds it. */
const sideways = new Map<HTMLElement, number>()
/** A layer that keeps to the screen from side to side only (the sky's rings). */
export function followSideways(el: HTMLElement, depth: number) {
  sideways.set(el, depth)
  const stop = onCameraMove(x => { el.style.transform = `translate3d(${(x * depth).toFixed(2)}px,0,0)`; holdLayer(el, cameraFor(el).zoom) }, el)
  return () => { stop(); sideways.delete(el) }
}
export function slideOf(el: HTMLElement | SVGElement): { x: number; y: number; rest: boolean } | null {
  const f = depthFollowers.get(el), p = parallaxLayers.get(el), side = sideways.get(el as HTMLElement)
  if (side !== undefined) return { x: side, y: 0, rest: false }
  return f ? { x: f.depth, y: f.depth, rest: !f.pinned } : p ? { x: p.depth, y: p.depth, rest: false } : null
}
// a world x of something at `depth` under the current camera, and back (for placing and dragging it)
export const depthOffset = (depth: number, pinned = false, camera = primary) => ({ x: camera.x * depth, y: -(camera.y - (pinned ? 0 : restY)) * depth })

// called with the camera after each move, its y from the resting height (the wires between poles of different
// depths are redrawn with it)
const cameraListeners = new Map<(x: number, y: number) => void, CameraPoint>()
export function onCameraMove(fn: (x: number, y: number) => void, el: Element | null = null) {
  const camera = cameraFor(el)
  cameraListeners.set(fn, camera); fn(camera.x, camera.y - restY)
  return () => { cameraListeners.delete(fn) }
}

function moveCamera(camera: CameraPoint, x: number, y: number, zoom: number, resize = false) {
  if (!resize && x === camera.x && y === camera.y && zoom === camera.zoom) return
  camera.x = x; camera.y = y; camera.zoom = zoom
  depthFollowers.forEach((f, el) => { if (f.camera === camera) placeDepth(f, el) })
  cameraListeners.forEach((view, fn) => { if (view === camera) fn(x, y - restY) })
  followers.forEach((view, el) => { if (view === camera) place(view, el) })
  parallaxLayers.forEach((f, el) => {
    if (f.camera !== camera) return
    el.style.transform = parallaxTransform(f.depth, camera); holdLayer(el, zoom)
  })
  updateRegions(camera)
}

export function moveLiveCamera(x: number, y: number, zoom = liveCamera.zoom) {
  moveCamera(primary, x, y, zoom)
}

const samePane = (a: ViewRect | null | undefined, b: ViewRect | null) =>
  a === b || (a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h)

export function moveSplitCameras(first: ViewRect | null, views: readonly CameraPane[]) {
  const primaryChanged = !samePane(primaryPane, first)
  primaryPane = first
  if (primaryChanged) updateRegions(primary)
  for (const [viewer, camera] of secondaryCameras) {
    if (views.some(view => view.viewer === viewer)) continue
    secondaryPanes.delete(camera)
    secondaryCameras.delete(viewer)
  }
  for (const { viewer, pane, camera: next } of views) {
    const camera = secondaryCamera(viewer), old = secondaryPanes.get(camera)
    secondaryPanes.set(camera, pane)
    moveCamera(camera, next.x, next.y, next.zoom, !samePane(old, pane))
  }
}

export function primaryScreenRect() {
  return primaryPane ?? { x: 0, y: 0, w: stageWidth(), h: stageHeight() }
}

export function visibleToSecondary(bounds: ViewRect) {
  for (const camera of secondaryPanes.keys()) {
    if (intersectsView(bounds, cameraView(camera), 0)) return true
  }
  return false
}

// a point on the window (a pointer's clientX/clientY) in world units
export const screenToWorld = (sx: number, clientY: number) => {
  const cx = stageWidth() / 2, cy = stageHeight() / 2, z = liveCamera.zoom, sy = stageY(clientY)
  const x = (sx - cx) / z + cx, y = (sy - cy) / z + cy
  return { x: x + liveCamera.x, y: y - liveCamera.y }
}

/** A point on the window in world units, by the camera of the split screen's pane it is in (zoom: that camera's). */
export function paneToWorld(sx: number, clientY: number) {
  const sy = stageY(clientY)
  for (const [camera, p] of secondaryPanes) {
    if (sx < p.x || sx >= p.x + p.w || sy < p.y || sy >= p.y + p.h) continue
    const v = cameraView(camera)
    return { x: v.x + (sx - p.x) / camera.zoom, y: v.y + (sy - p.y) / camera.zoom, zoom: camera.zoom }
  }
  return { ...screenToWorld(sx, clientY), zoom: liveCamera.zoom }
}

// a world point on the stage (not the window: the stage starts stageTop() below it)
export const worldToScreen = (wx: number, wy: number) => {
  const cx = stageWidth() / 2, cy = stageHeight() / 2, z = liveCamera.zoom
  return { x: (wx - liveCamera.x - cx) * z + cx, y: (wy + liveCamera.y - cy) * z + cy }
}
