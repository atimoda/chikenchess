// The street of Dortmund twice: as the game shows it (HTML and SVG that the browser moves with the camera), and as
// textures, painted once from that same HTML, for WebGL.
import { useEffect, useMemo, useRef } from "react"
import { ParallaxBackdrop } from "@/components/pigchicken/parallax"
import { WorldLayer } from "@/components/pigchicken/patio-layout"
import { patioClouds } from "@/lib/pigchicken/clouds"
import { depthVars } from "@/lib/pigchicken/depth-look"
import { holdLayer, moveLiveCamera, worldTransform } from "@/lib/pigchicken/live-camera"
import { DORTMUND_SCREENS, DORTMUND_SKY, dortmundLayout } from "@/lib/pigchicken/playground-dortmund"
import { skyLook } from "@/lib/pigchicken/sky"
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from "@/lib/pigchicken/world"
import { FLOOR, STREET_W, ZOOM } from "./scenes"
import type { GlStage } from "@/components/pigchicken/draw/gl/batch"

export const cameraY = (H: number) => H * FLOOR - WORLD_GROUND_Y
let world: HTMLElement | null = null
/** The camera of the HTML street, as components/pigchicken/parquinho.tsx moves it. */
// keep: as the game does it now, the layers already painted are stretched while the zoom moves (lib/pigchicken/live-camera.ts);
// else, as it did, they are painted again at every step of it
export function moveStreet(x: number, H: number, zoom: number, keep = false) {
  if (!world) return
  const y = cameraY(H)
  world.style.transformOrigin = "0 0"; world.style.transform = worldTransform(x, y, zoom); holdLayer(world, zoom)
  moveLiveCamera(x, y, zoom)
  if (!keep && zoom !== 1) for (const el of [world, ...world.querySelectorAll<HTMLElement>("[data-backdrop-layer], [style*='will-change']")]) el.style.willChange = ""
}

const WORLD_W = worldScenes(DORTMUND_SCREENS) * SCENE_W
// what the street's floor is made of under its stones (ParquinhoWorld's GROUND_FILL)
const GROUND = "linear-gradient(to bottom, #6b8f3a 0, #54752c 4px, #4a3522 7px, #3a2a1b 30px, #2a1e13 100%)"
export function Street() {
  const ref = useRef<HTMLDivElement>(null)
  const { elements, settings } = useMemo(() => { const l = dortmundLayout(); return { settings: l.settings!, elements: l.elements.filter(e => (e.kind === "house" || e.kind === "ground" || e.kind === "streetlamp") && e.x < STREET_W + 400) } }, [])
  const look = useMemo(() => skyLook(DORTMUND_SKY), []), clouds = useMemo(() => patioClouds(settings.clouds, DORTMUND_SKY.clouds), [settings])
  const lit = look.scenery === "none" ? undefined : { filter: look.scenery }
  const vars = { "--patio-sil": look.silhouette, "--patio-horizon": look.horizon, ...depthVars(look.depth) } as React.CSSProperties
  useEffect(() => { world = ref.current; moveStreet(0, window.innerHeight, 1); return () => { world = null } }, [])
  return <div ref={ref} data-street className="pointer-events-none absolute left-0 top-0" style={{ width: WORLD_W, height: WORLD_GROUND_Y, ...vars }}>
    <ParallaxBackdrop worldW={WORLD_W} worldTop={WORLD_GROUND_Y - 1500} look={look} mountains={settings.mountains} forest={settings.forest} skyline={settings.skyline} clouds={clouds} />
    <div data-ground className="absolute" style={{ left: -4000, width: WORLD_W + 8000, top: WORLD_GROUND_Y, height: 4000, background: GROUND, ...lit }} />
    <WorldLayer elements={elements} layer="back" editing={false} hour={DORTMUND_SKY.hour} lit={lit} />
    <WorldLayer elements={elements} layer="scene" editing={false} hour={DORTMUND_SKY.hour} lit={lit} />
  </div>
}

// ---------- as textures ----------
/** One image of the street: where it is on the screen with the camera at 0, and how much of the camera's way it stays behind. */
export type Slab = { tex: WebGLTexture; x: number; y: number; w: number; h: number; pw: number; ph: number; depth: number }
const box = (l: number, t: number, r: number, b: number) => ({ l, t, r, b })
type Box = ReturnType<typeof box>

function reach(node: Element): Box {
  const b = box(Infinity, Infinity, -Infinity, -Infinity)
  for (const el of [node, ...node.querySelectorAll("*")]) {
    if (el.closest("defs")) continue
    const r = el.getBoundingClientRect()
    if (!r.width && !r.height) continue
    b.l = Math.min(b.l, r.left); b.t = Math.min(b.t, r.top); b.r = Math.max(b.r, r.right); b.b = Math.max(b.b, r.bottom)
  }
  return b
}
const XHTML = "http://www.w3.org/1999/xhtml"
// a piece of the page as it stands, cut out: itself and the bare boxes around it (their place, filters and opacity)
async function paint(node: Element, root: Element, b: Box, scale: number, css: string) {
  let copy = node.cloneNode(true) as Element
  for (let up = node.parentElement; up; up = up.parentElement) {
    const shell = up.cloneNode(false) as Element
    shell.append(copy); copy = shell
    if (up === root) break
  }
  const w = Math.ceil(b.r - b.l), h = Math.ceil(b.b - b.t), frame = document.createElement("div")
  frame.setAttribute("xmlns", XHTML)
  frame.setAttribute("style", `position:absolute;left:${-b.l}px;top:${-b.t}px;width:${window.innerWidth}px;height:${window.innerHeight}px;line-height:1.5`)
  const style = document.createElement("style")
  style.textContent = css
  frame.append(style, copy)
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="${w}" height="${h}">${new XMLSerializer().serializeToString(frame)}</foreignObject></svg>`)}`
  await img.decode()
  return { img, w, h, scale }
}
// the few classes those pieces use
const CSS = `*{box-sizing:border-box;animation:none!important}.absolute{position:absolute}.inset-0{inset:0}.left-0{left:0}.top-0{top:0}.size-full,.h-full.w-full{width:100%;height:100%}.overflow-visible{overflow:visible}svg{display:block}[data-patio-visible]{visibility:visible!important}`

/** The scenery far behind (sky, mountains, city), shown by the page or not. */
export function showBackdrop(on: boolean) { const el = world?.children[0] as HTMLElement | undefined; if (el) el.style.display = on ? "" : "none" }
/** Paints the street's images, back to front. `density`: the canvas's px per screen px; far: only what is far behind. */
export async function streetSlabs(gl: GlStage, W: number, H: number, density: number, onlyFar: boolean, stop: () => boolean, said: (share: number) => void): Promise<Slab[]> {
  const root = document.querySelector("[data-street]")!, slabs: Slab[] = []
  root.setAttribute("data-painting", "") // (what is out of the screen is measured too)
  const shift = (el: Element) => el.getBoundingClientRect().left
  const backdrop = root.children[0], ground = root.querySelector("[data-ground]")!
  // the sky and its texture go together; then each layer behind the city; then the ground and each thing of the street
  const things = [...root.querySelectorAll("[data-patio-visible]")].filter(el => !backdrop.contains(el))
  const layers = [...backdrop.children].filter(el => el.tagName !== "STYLE")
  const sky = layers.filter(el => !el.hasAttribute("data-backdrop-layer")), far = layers.filter(el => el.hasAttribute("data-backdrop-layer"))
  const nodes = onlyFar ? [...sky, ...far] : [...sky, ...far, ground, ...things]
  // how much of the camera's way each keeps: the camera moves, and it says
  moveStreet(0, H, 1); const at0 = nodes.map(shift)
  moveStreet(1000, H, 1); const depth = nodes.map((el, i) => 1 - (at0[i] - shift(el)) / 1000)
  moveStreet(0, H, 1)
  const wide = W * (1 / ZOOM.min - 1) / 2 + 2, high = H * (1 / ZOOM.min - 1) / 2 + 2, travel = Math.max(0, STREET_W - W)
  for (const [i, node] of nodes.entries()) {
    if (stop()) break
    said(i / nodes.length)
    const seen = box(-wide, -high, W + wide + travel * (1 - depth[i]), H + high), r = things.includes(node) ? reach(node) : seen, pad = 6
    const b = things.includes(node) ? box(Math.max(seen.l, r.l - pad), Math.max(seen.t, r.t - pad), Math.min(seen.r, r.r + pad), Math.min(seen.b, r.b + pad)) : seen
    if (b.r <= b.l || b.b <= b.t) continue
    b.l = Math.floor(b.l); b.t = Math.floor(b.t)
    // (what is far behind is soft: one px each)
    const scale = things.includes(node) ? density : 1
    const { img, w, h } = await paint(node, root, b, scale, CSS)
    const step = Math.floor(Math.min(2048, gl.maxTexture) / scale)
    for (let x = 0; x < w; x += step) {
      const tw = Math.min(step, w - x), c = document.createElement("canvas")
      c.width = Math.ceil(tw * scale); c.height = Math.ceil(h * scale)
      const ctx = c.getContext("2d", { willReadFrequently: true })!
      ctx.setTransform(scale, 0, 0, scale, -x * scale, 0); ctx.drawImage(img, 0, 0, w, h)
      const cut = trim(ctx, c.width, c.height)
      if (!cut) continue
      const t = document.createElement("canvas")
      t.width = c.width; t.height = cut.b - cut.t
      t.getContext("2d")!.drawImage(c, 0, -cut.t)
      slabs.push({ tex: gl.createTexture(t), x: b.l + x, y: b.t + cut.t / scale, w: t.width / scale, h: t.height / scale, pw: t.width, ph: t.height, depth: depth[i] })
    }
  }
  root.removeAttribute("data-painting")
  return slabs
}
// the empty rows above and below what is drawn (null: nothing is)
function trim(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const px = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer), full = (y: number) => { for (let i = y * w, e = i + w; i < e; i++) if (px[i] >>> 24) return true; return false }
  let t = 0, b = h
  while (t < h && !full(t)) t++
  while (b > t && !full(b - 1)) b--
  return t < b ? { t, b } : null
}

export function glStreet(gl: GlStage, slabs: Slab[], W: number, H: number, cam: { x: number; zoom: number }) {
  const z = cam.zoom, cx = W / 2, cy = H / 2
  for (const s of slabs) {
    const x = cx + (s.x - cam.x * (1 - s.depth) - cx) * z, w = s.w * z
    if (x > W || x + w < 0) continue
    gl.texture(s.tex, x, cy + (s.y - cy) * z, w, s.h * z)
  }
}
