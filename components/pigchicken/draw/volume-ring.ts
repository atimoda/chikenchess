// The loudness of the instrument she holds, around its reticle: a see-through disc that grows with it, from the
// aim's distance ("Volume pela distância", inside a faint ring at the item's maximum when it changes anything) and
// from the dynamic of what her body is doing (lib/pigchicken/stance-dynamics.ts), whose mark (ppp … fff) sits under
// the disc when the instrument's table has more than one of them (by default every stance is as loud: no mark). Nothing shows without an instrument in the hand, on the Estrela (which shows its own dynamic and has no
// volume by distance) or when neither changes the loudness.
// On an instrument whose voice is the Synth (lib/pigchicken/hand-synth.ts) her stance shapes the sound: the disc is
// how open its filter is.
import type { Combat } from "@/lib/pigchicken/combat"
import { dynamicsVary } from "@/lib/pigchicken/stance-dynamics"

const R0 = 6, R1 = 46 // px of the disc at volume 0 and 1 (Forte, the aim at the item's loudest)

export function drawVolumeRing(ctx: CanvasRenderingContext2D, combat: Combat, rx: number, ry: number, tint: string) {
  if (!combat.held) return
  const d = combat.def()
  if (!d.instrument || combat.scale.id === "star" || combat.scale.id === "clave") return
  const open = combat.synthOpen, far = open === null && Math.abs(d.volMax - d.volMin) >= 1e-6
  const dyn = dynamicsVary(d.stances) ? combat.dynamic : null
  if (!far && !dyn && open === null) return
  const r = R0 + (R1 - R0) * (open ?? combat.aimVolume)
  ctx.save()
  ctx.fillStyle = tint; ctx.strokeStyle = tint
  ctx.globalAlpha = 0.14
  ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 0.35; ctx.lineWidth = 1
  ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.stroke()
  if (far) {
    const rMax = R0 + (R1 - R0) * Math.max(d.volMin, d.volMax)
    ctx.globalAlpha = 0.12; ctx.setLineDash([3, 4])
    ctx.beginPath(); ctx.arc(rx, ry, rMax, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])
  }
  if (dyn) {
    ctx.globalAlpha = 0.6
    ctx.font = "italic 700 13px Georgia, 'Times New Roman', serif"
    ctx.textAlign = "center"; ctx.textBaseline = "top"
    ctx.fillText(dyn, rx, ry + r + 4)
  }
  ctx.restore()
}
