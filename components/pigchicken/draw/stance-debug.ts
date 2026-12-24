// Ajustes → Debug: what each local player's stance is changing on the instrument they hold, small and see-through in
// the middle of the top of the screen (lib/pigchicken/stance-labels.ts). One line per player, in their colour when
// there is more than one; nothing for who holds no instrument.
import { stageWidth } from "@/lib/stage-size"

export type StanceLine = { stance: string; modifiers: string[]; tint: string }
const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace"
const SIZE = 11, LINE = 15

export function drawStanceDebug(ctx: CanvasRenderingContext2D, lines: readonly StanceLine[], top: number) {
  if (!lines.length) return
  const W = stageWidth(), max = W - 24
  ctx.save()
  ctx.font = `${SIZE}px ${FONT}`
  ctx.textAlign = "center"; ctx.textBaseline = "top"
  ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 3
  let y = top
  for (const l of lines) {
    ctx.fillStyle = l.tint
    // (a long list goes on to the next line, between two of its parts)
    let row = l.stance
    const rows: string[] = []
    for (const m of l.modifiers) {
      const next = `${row} · ${m}`
      if (ctx.measureText(next).width > max) { rows.push(row); row = m } else row = next
    }
    rows.push(row)
    ctx.globalAlpha = l.modifiers.length ? 0.7 : 0.35
    for (const r of rows) { ctx.fillText(r, W / 2, y); y += LINE }
  }
  ctx.restore()
}
