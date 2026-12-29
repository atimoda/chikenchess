// The portal of lightning ("Raios"): strands of electricity running round its edge, in 2D. `lite` (phones, or when the
// full one drops frames): canvas shadowBlur is the costly part, so the halo is drawn once into a sprite and the strands
// get a wide faint stroke instead of a blurred one.
export type Strand = { pts: { a: number; r: number }[]; w: number; alpha: number }
export type Bolts = { strands: Strand[]; top: number; hue: number }

/** Room round a portal for its glow, arcs and sparks. */
export const PORTAL_PAD = 34

/** A point of a portal from its angle and distance: over its middle an egg is `top` times as tall. */
export const onPortal = (cx: number, cy: number, a: number, r: number, top: number) => {
  const y = Math.sin(a) * r
  return { x: cx + Math.cos(a) * r, y: cy + (y < 0 ? y * top : y) }
}
/** A colour of the lightning, its hue turned. */
export const boltColour = (turn: number, h: number, s: number, l: number, a: number) => `hsla(${(h + turn) % 360}, ${s}%, ${l}%, ${a})`

function outline(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, top: number) {
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI)
  ctx.ellipse(cx, cy, r, r * top, 0, Math.PI, Math.PI * 2)
  ctx.closePath()
}
// dark core with a faint glow towards the rim
function core(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, top: number, hue: number, mid: number) {
  ctx.save()
  outline(ctx, cx, cy, r * 1.05, top)
  ctx.translate(cx, cy - r * (top - 1) / 2); ctx.scale(1, (1 + top) / 2)
  const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.05)
  g.addColorStop(0, boltColour(hue, 235, 85, 13, 0.55)); g.addColorStop(0.75, boltColour(hue, 228, 79, 37, mid)); g.addColorStop(1, boltColour(hue, 220, 100, 58, 0))
  ctx.fillStyle = g; ctx.fill()
  ctx.restore()
}
function strandPath(ctx: CanvasRenderingContext2D, st: Strand, cx: number, cy: number, rot: number, top: number) {
  ctx.beginPath()
  st.pts.forEach((p, i) => { const q = onPortal(cx, cy, p.a + rot, p.r, top); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y) })
  ctx.closePath()
}

export function makeStrands(n: number, r: number, amp: number, points = 64): Strand[] {
  return Array.from({ length: n }, (_, k) => {
    const count = points + Math.floor(Math.random() * (points * 3 / 8))
    // the first strand runs on the ring, the others drift around it like loose wisps
    const off = k === 0 ? 0 : (Math.random() - 0.5) * amp * 2.2
    let jitter = 0
    const pts = Array.from({ length: count }, (_, i) => {
      jitter = jitter * 0.55 + (Math.random() - 0.5) * amp
      return { a: (i / count) * Math.PI * 2, r: r + off + jitter }
    })
    return { pts, w: k === 0 ? 2.4 : 0.8 + Math.random() * 1.4, alpha: k === 0 ? 1 : 0.35 + Math.random() * 0.5 }
  })
}

export type Halo = { canvas: HTMLCanvasElement; w: number; h: number; r: number; top: number }
export function makeHalo(r: number, top: number, hue: number, dpr: number): Halo | null {
  const w = Math.ceil((r + PORTAL_PAD) * 2), h = Math.ceil(w + r * (top - 1))
  const c = document.createElement("canvas")
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)
  const g = c.getContext("2d")
  if (!g) return null
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  const cx = w / 2, cy = PORTAL_PAD + r * top
  core(g, cx, cy, r, top, hue, 0.32)
  g.globalCompositeOperation = "lighter"
  g.shadowColor = boltColour(hue, 220, 100, 56, 1); g.shadowBlur = 26
  g.strokeStyle = boltColour(hue, 218, 100, 58, 0.22); g.lineWidth = 12
  outline(g, cx, cy, r, top); g.stroke()
  return { canvas: c, w, h, r, top }
}

export function drawBoltsLite(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, { strands, top, hue }: Bolts, rot: number, power: number, halo: Halo | null) {
  if (halo) {
    const k = r / halo.r
    ctx.globalAlpha = Math.min(1, 0.7 + 0.3 * power)
    ctx.drawImage(halo.canvas, cx - halo.w * k / 2, cy - (PORTAL_PAD + halo.r * halo.top) * k, halo.w * k, halo.h * k)
    ctx.globalAlpha = 1
  }
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  for (const st of strands) {
    strandPath(ctx, st, cx, cy, rot, top)
    const a = st.alpha * Math.min(1, power)
    ctx.strokeStyle = boltColour(hue, 209, 100, 61, 0.25 * a); ctx.lineWidth = st.w * 4; ctx.stroke()
    ctx.strokeStyle = boltColour(hue, 203, 100, 72, a); ctx.lineWidth = st.w * (0.8 + 0.4 * power); ctx.stroke()
  }
  ctx.restore()
}

export function drawBolts(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, { strands, top, hue }: Bolts, rot: number, power: number) {
  core(ctx, cx, cy, r, top, hue, 0.25 + 0.15 * power)
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  // wide soft halo
  ctx.shadowColor = boltColour(hue, 220, 100, 56, 1); ctx.shadowBlur = 26 * power
  ctx.strokeStyle = boltColour(hue, 218, 100, 58, Math.min(1, 0.22 * power)); ctx.lineWidth = 12
  outline(ctx, cx, cy, r, top); ctx.stroke()
  // lightning strands
  for (const st of strands) {
    strandPath(ctx, st, cx, cy, rot, top)
    const a = st.alpha * Math.min(1, power)
    ctx.shadowColor = boltColour(hue, 209, 100, 61, 1); ctx.shadowBlur = 14 * power
    ctx.strokeStyle = boltColour(hue, 203, 100, 72, a); ctx.lineWidth = st.w * (0.8 + 0.4 * power); ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = boltColour(hue, 195, 100, 96, 0.7 * a); ctx.lineWidth = Math.max(0.6, st.w * 0.35); ctx.stroke()
  }
  ctx.restore()
}
