import { FEATHER_FADES, STAIN_FADES, STAIN_LASTS, type EnemyEffects } from "@/lib/pigchicken/enemy-effects"
import type { Ctx } from "./shared"

// A 12 × 10 stencil on the robot's own scratch canvas. Draw cuts into the silhouette,
// then knock entire cells out of the edges. The same scars persist as it turns.
export function damageRobot(art: HTMLCanvasElement, w: number, h: number, level: number) {
  const c = art.getContext("2d")!
  c.save()
  c.translate(art.width / 2, art.height / 2)
  c.scale(w / 12, h / 10)
  c.translate(-6, -5)
  c.globalCompositeOperation = "source-atop"
  const split = (x: number, y: number, offsets: number[]) => {
    offsets.forEach((dx, i) => {
      c.fillStyle = "#2a2632"; c.fillRect(x + dx, y + i, 1.25, 1.05)
      c.fillStyle = "#d7dbe2"; c.fillRect(x + dx + 1, y + i, 0.28, 1)
    })
  }
  split(3, 0, [1, 0, 1, 0, 0])
  if (level >= 2) split(7, 4, [2, 1, 0, 1, 0, 0])
  if (level >= 3) {
    split(4, 4, [1, 0, 0, -1, 0])
    c.fillStyle = "#312e39"; c.fillRect(6, 3, 3, 2)
    c.fillStyle = "#f08043"; c.fillRect(7, 4, 1.5, 0.5)
  }
  c.globalCompositeOperation = "destination-out"
  c.fillRect(2, 0, 2, 2)
  if (level >= 2) { c.fillRect(9, 5, 3, 5); c.fillRect(8, 6, 1, 2); c.fillRect(0, 4, 2, 1) }
  if (level >= 3) { c.fillRect(0, 6, 4, 4); c.fillRect(7, 0, 5, 2); c.fillRect(5, 5, 2, 2) }
  c.restore()
}

type Visible = (x: number, y: number, w: number, h: number) => boolean
export function drawPieces(ctx: Ctx, fx: EnemyEffects, camX: number, visible: Visible) {
  for (const p of fx.pieces) {
    if (!visible(p.x, p.y, 16, 16)) continue
    const s = Math.round(p.size), x = Math.round(p.x - camX - s / 2), y = Math.round(p.y) - s
    ctx.fillStyle = p.color; ctx.fillRect(x, y, s, s)
    ctx.fillStyle = "rgba(0,0,0,.38)"; ctx.fillRect(x, y + s - 1, s, 1)
  }
}

export function drawSpray(ctx: Ctx, fx: EnemyEffects, camX: number, visible: Visible) {
  ctx.save()
  ctx.lineCap = "round"
  for (const d of fx.drops) {
    if (!visible(d.x, d.y + 12, 32, 32)) continue
    const x = d.x - camX, tail = Math.min(0.033, d.age, 0.012 + 0.021 * Math.max(0, 1 - d.age * 4))
    ctx.lineWidth = d.size; ctx.strokeStyle = d.color
    ctx.beginPath(); ctx.moveTo(x, d.y); ctx.lineTo(x - d.vx * tail, d.y - d.vy * tail); ctx.stroke()
  }
  ctx.restore()
}

/** Where the drops fell: under whoever lies or walks there. */
export function drawStains(ctx: Ctx, fx: EnemyEffects, camX: number, visible: Visible) {
  ctx.save()
  const alpha = ctx.globalAlpha
  for (const m of fx.stains) {
    if (!visible(m.x, m.y + 8, 24, 16)) continue
    ctx.globalAlpha = alpha * 0.85 * Math.min(1, (STAIN_LASTS - m.age) / STAIN_FADES)
    ctx.fillStyle = m.color; ctx.beginPath(); ctx.ellipse(m.x - camX, m.y + 1, m.w / 2, Math.max(0.8, m.w * 0.15), 0, 0, 2 * Math.PI); ctx.fill()
  }
  ctx.restore()
}

/** The feathers: in the air each turns on its quill, so it is seen now wide, now edge on; on the floor it lies flat. */
export function drawFeathers(ctx: Ctx, fx: EnemyEffects, camX: number, visible: Visible) {
  if (!fx.feathers.length) return
  ctx.save()
  ctx.lineCap = "round"
  const alpha = ctx.globalAlpha
  for (const f of fx.feathers) {
    if (!visible(f.x, f.y + 24, 48, 48)) continue
    const flat = f.resting ? Math.min(1, f.age / 0.18) : 0, lies = Math.round(f.angle / Math.PI) * Math.PI
    ctx.save()
    ctx.globalAlpha = alpha * (f.resting ? Math.max(0, Math.min(1, (f.stays + FEATHER_FADES - f.age) / FEATHER_FADES)) : 1)
    ctx.translate(f.x - camX, f.y - 1.5 * flat); ctx.rotate(f.angle + (lies - f.angle) * flat)
    ctx.scale(f.size, f.size * (0.3 + 0.7 * Math.abs(Math.cos(f.roll))) * (1 - 0.35 * flat))
    if (f.vane === 2) {
      // down: a tuft with no quill to speak of
      ctx.strokeStyle = f.color; ctx.lineWidth = 0.17; ctx.beginPath()
      for (const [x, y] of [[0.42, -0.34], [0.52, -0.04], [0.4, 0.3], [0.1, -0.46], [0.14, 0.42]]) { ctx.moveTo(-0.4, 0); ctx.quadraticCurveTo(x * 0.3 - 0.1, y * 0.2, x, y) }
      ctx.stroke()
    } else {
      // (a curled one bends to one side; both leave the quill bare at its root)
      const bend = f.vane ? 0.22 : 0.05
      ctx.fillStyle = f.color; ctx.beginPath(); ctx.moveTo(-0.34, 0.01)
      ctx.bezierCurveTo(-0.22, -0.27, 0.2, -0.3 + bend, 0.5, bend); ctx.bezierCurveTo(0.24, 0.17 + bend, -0.16, 0.24, -0.34, 0.01); ctx.fill()
      ctx.fillStyle = "rgba(60,30,0,.17)"; ctx.beginPath(); ctx.moveTo(-0.34, 0.01)
      ctx.quadraticCurveTo(0.1, -0.02, 0.5, bend); ctx.bezierCurveTo(0.24, 0.17 + bend, -0.16, 0.24, -0.34, 0.01); ctx.fill()
      ctx.strokeStyle = "rgba(255,255,255,.72)"; ctx.lineWidth = 0.055
      ctx.beginPath(); ctx.moveTo(-0.52, 0.03); ctx.quadraticCurveTo(0.08, -0.02, 0.4, bend * 0.9); ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}

export function drawPool(ctx: Ctx, x: number, y: number, scale: number, age: number, amount: number) {
  if (!amount || !age) return
  const spread = 1 - Math.exp(-age * 1.35)
  const s = scale * Math.sqrt(amount / 100) * spread
  ctx.save()
  ctx.translate(x, y); ctx.scale(s, s)
  const puddle = (x: number, y: number, w: number, h: number) => {
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 2 * Math.PI); ctx.fill()
  }
  ctx.fillStyle = "#66132a"
  puddle(0, 0, 49, 7); puddle(-21, 3, 23, 6); puddle(27, 2, 29, 4)
  ctx.fillStyle = "#a5172c"
  puddle(-2, 0, 45, 5); puddle(-19, 4, 21, 4); puddle(29, 2, 24, 2.5)
  ctx.fillStyle = "#d94346"
  puddle(-18, 6, 11, 0.8); puddle(25, 3, 5, 0.65)
  ctx.restore()
}
