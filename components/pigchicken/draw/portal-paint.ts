// A portal's style (every one but the lightning, portal-bolts.ts) on a 2D canvas: from the WebGL shader, or, with none
// (modo Clássico, no WebGL), the same code run here on a coarser grid a few times a second and stretched.
import { portalTop, type PortalLook } from "@/lib/pigchicken/portal-look"
import { glPortal, portalsInGl } from "./gl/portals"
import { A, B, G, R, shade, shadeOf } from "./portal-shade"

/** How far out of its edge a style reaches, in radii. */
const REACH = 0.44
/** the coarser grid: how many points at most, and how long one picture stays */
const POINTS = 5000, STAYS_MS = 80

/** What a portal's canvas keeps between frames for the 2D drawing. */
export type PortalFilm = { canvas: HTMLCanvasElement; at: number; key: string } | null

/** (cx, cy): the middle of the ring; t: its seconds; power: 1 at rest, more as someone comes near. Gives back what to
    hand over at the next frame. */
export function paintPortal(ctx: CanvasRenderingContext2D, look: PortalLook, cx: number, cy: number, r: number, t: number, power: number, film: PortalFilm = null): PortalFilm {
  if (r < 1) return film
  const m = ctx.getTransform(), top = portalTop(look.shape), style = shadeOf(look.style), turn = look.hue / 180 * Math.PI, glow = look.glow / 100 * (0.75 + 0.25 * power)
  const x0 = Math.max(0, Math.floor((cx - r * (1 + REACH)) * m.a + m.e)), y0 = Math.max(0, Math.floor((cy - r * (top + REACH)) * m.d + m.f))
  const x1 = Math.min(ctx.canvas.width, Math.ceil((cx + r * (1 + REACH)) * m.a + m.e)), y1 = Math.min(ctx.canvas.height, Math.ceil((cy + r * (1 + REACH)) * m.d + m.f))
  const w = x1 - x0, h = y1 - y0
  if (w < 1 || h < 1) return film
  const across = (px: number) => ((px - m.e) / m.a - cx) / r, down = (py: number) => ((py - m.f) / m.d - cy) / r
  const l = across(x0), u = down(y0), dx = (across(x1) - l), dy = (down(y1) - u)
  if (portalsInGl()) { glPortal(ctx, { x: x0, y: y0, w, h }, [l, u, l + dx, u + dy], style, top, t, turn, glow); return null }
  const k = Math.min(1, Math.sqrt(POINTS / (w * h))), fw = Math.max(1, Math.round(w * k)), fh = Math.max(1, Math.round(h * k))
  const key = `${look.shape}${look.style}${look.hue}:${look.glow}`, now = performance.now()
  if (!film || film.key !== key || now - film.at >= STAYS_MS) {
    film ??= { canvas: document.createElement("canvas"), at: 0, key }
    film.at = now; film.key = key
    if (film.canvas.width !== fw || film.canvas.height !== fh) { film.canvas.width = fw; film.canvas.height = fh }
    const c = film.canvas.getContext("2d")!, img = c.createImageData(fw, fh), d = img.data
    for (let j = 0, i = 0; j < fh; j++) for (let n = 0; n < fw; n++, i += 4) {
      shade(style, l + dx * (n + 0.5) / fw, u + dy * (j + 0.5) / fh, top, t, turn, glow)
      if (A > 0.003) { d[i] = R / A * 255; d[i + 1] = G / A * 255; d[i + 2] = B / A * 255; d[i + 3] = A * 255 }
    }
    c.putImageData(img, 0, 0)
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = "high"
  ctx.drawImage(film.canvas, x0, y0, w, h)
  ctx.restore()
  return film
}
