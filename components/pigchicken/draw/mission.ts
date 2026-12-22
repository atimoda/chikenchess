// The mission of what a horde button keeps locked (lib/pigchicken/button-chain.ts): an arc of segments over it, one for
// each part, filling up from left to right, with the count inside. A part just done jumps and shines.
import type { NeedBy } from "@/lib/pigchicken/button-chain"
import type { Mission } from "@/lib/pigchicken/combat"
import { t as tr } from "@/lib/i18n"
import type { Ctx } from "./shared"

const R = 34, FROM = Math.PI * 1.02, SWEEP = Math.PI * 0.96
// more parts than this and the arc is one piece
const SEGMENTS_MAX = 24
const missionName = (by: NeedBy) => by === "win" ? tr("VENÇA") : by === "rebate" ? tr("REBATA") : tr("ANULE")

/** whether there is a count to show: not before the other button is pressed, nor when that is the whole mission */
export const missionShown = (m: Mission | undefined, by: NeedBy | undefined): m is Mission => !!m?.on && by !== "press"

/** over (x, y), the middle of the arc's base */
export function drawMission(ctx: Ctx, m: Mission, by: NeedBy, x: number, y: number) {
  const n = m.total <= SEGMENTS_MAX ? m.total : 1, gap = n > 1 ? 0.07 : 0, one = SWEEP / n
  const full = m.shown / m.total * n
  ctx.save()
  ctx.lineCap = "butt"
  for (let i = 0; i < n; i++) {
    const a = FROM + one * i + gap / 2, len = one - gap, part = Math.max(0, Math.min(1, full - i))
    const last = m.pop > 0 && (n === 1 || i === m.done - 1)
    ctx.strokeStyle = "rgba(10,14,22,0.6)"; ctx.lineWidth = 9
    ctx.beginPath(); ctx.arc(x, y, R, a, a + len); ctx.stroke()
    if (part <= 0) continue
    if (last) { ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 16 * m.pop }
    ctx.strokeStyle = last && m.pop > 0.6 ? "#ffffff" : "#ffd166"; ctx.lineWidth = 6 + (last ? 6 * m.pop : 0)
    ctx.beginPath(); ctx.arc(x, y, R, a, a + len * part); ctx.stroke()
    ctx.shadowBlur = 0
  }
  ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(10,14,22,0.75)"
  const write = (text: string, size: number, ty: number, color: string) => {
    ctx.font = `bold ${size}px ui-monospace, monospace`
    ctx.lineWidth = 4; ctx.strokeText(text, x, ty); ctx.fillStyle = color; ctx.fillText(text, x, ty)
  }
  write(`${m.done}/${m.total}`, 14 + 9 * m.pop, y - 10, m.pop > 0 ? "#ffd166" : "#ffffff")
  write(missionName(by), 11, y - R - 12, "#ffffff")
  ctx.restore()
}
