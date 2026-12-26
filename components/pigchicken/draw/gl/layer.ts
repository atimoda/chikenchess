// Where WebGL meets the Pátio's canvas. What is drawn in WebGL goes to a canvas that is on no page, and each batch of
// it is laid on the 2D canvas at its turn, so everything keeps its place in the order: what was drawn before stays
// under it, what comes after goes over it, and the 2D canvas's clip (split screen, scope) and alpha apply to it.
// With no WebGL (or one done by the processor, or lost for good) `glLayer` gives null and the 2D drawing does it all.
import { wantedDrawing, webglLost } from "@/lib/drawing-mode"
import { GlStage } from "./batch"

/** Where the canvas's 0,0 of the moment is (px of the canvas), and how many px one unit takes. */
export type Place = { x: number; y: number; z: number }
type Box = { l: number; t: number; r: number; b: number }

let mode: "auto" | "always" | "never" = "auto", stage: GlStage | null = null, tried = false, losses = 0
/** always: even a WebGL done by the processor; never: the 2D drawing (scripts/render-lab). */
export function useGl(to: typeof mode) { mode = to; if (!stage) tried = false }

/** WebGL on this canvas, with nothing behind it; null: this browser has none worth using, or it was not wanted. */
export function openStage(canvas: HTMLCanvasElement): GlStage | null {
  if (mode === "never") return null
  try { return new GlStage(canvas, { clear: true, real: mode !== "always" }) } catch { return null }
}

function open(): GlStage | null {
  if (tried) return stage
  tried = true
  if (typeof document === "undefined") return null
  const canvas = document.createElement("canvas")
  stage = openStage(canvas)
  if (stage) {
    // the browser took it back (memory, a video driver restarting): 2D meanwhile, and a new one when it allows
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); stage = null; losses++; webglLost("layer", true) })
    canvas.addEventListener("webglcontextrestored", () => { if (losses < 3) { tried = false; webglLost("layer", false) } })
  }
  return stage
}

export class GlLayer {
  at: Place = { x: 0, y: 0, z: 1 }
  private on = false
  constructor(readonly gl: GlStage, private ctx: CanvasRenderingContext2D) {}
  /** Before drawing on `gl`: a batch starts if none is open. */
  open(): GlStage {
    if (!this.on) {
      const { gl, ctx: { canvas } } = this
      // (it only grows: canvases of several sizes take turns)
      gl.begin(Math.max(gl.canvas.width, canvas.width), Math.max(gl.canvas.height, canvas.height), 1, null)
      this.on = true
    }
    return this.gl
  }
  /** Before something of the 2D canvas that fills this box (in its own units): what is waiting under it goes first. */
  under(x: number, y: number, w: number, h: number) {
    if (!this.on) return
    const { at, gl: { box } } = this, l = at.x + x * at.z, t = at.y + y * at.z
    if (l < box.r && l + w * at.z > box.l && t < box.b && t + h * at.z > box.t) this.paint()
  }
  /** Lays what is waiting on the 2D canvas. */
  paint() {
    if (!this.on) return
    this.on = false
    const { gl, ctx } = this, b = clip(gl.box, ctx.canvas)
    if (!b) { gl.drop(); return }
    gl.end()
    const w = b.r - b.l, h = b.b - b.t
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(gl.canvas, b.l, b.t, w, h, b.l, b.t, w, h)
    ctx.restore()
  }
}
function clip(b: Box, { width, height }: HTMLCanvasElement): Box | null {
  const l = Math.max(0, Math.floor(b.l)), t = Math.max(0, Math.floor(b.t)), r = Math.min(width, Math.ceil(b.r)), d = Math.min(height, Math.ceil(b.b))
  return r > l && d > t ? { l, t, r, b: d } : null
}

/** The layer over this canvas as it is transformed now; null: draw in 2D. Whoever asks for it paints it. */
export function glLayer(ctx: CanvasRenderingContext2D): GlLayer | null {
  const gl = mode === "never" || mode === "auto" && wantedDrawing() === "classic" ? null : open()
  if (!gl || gl.gl.isContextLost()) return null
  const m = ctx.getTransform()
  if (m.b || m.c || Math.abs(m.a - m.d) > 1e-6 || m.a <= 0) return null
  const layer = new GlLayer(gl, ctx)
  layer.at = { x: m.e, y: m.f, z: m.a }
  return layer
}
