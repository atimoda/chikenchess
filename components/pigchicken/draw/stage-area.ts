import { hexOutline } from "@/lib/pigchicken/mine-hex"
import type { Bounds, StageArea } from "@/lib/pigchicken/stage-area"

// One outline for the live world and the preview. Clip each higher-priority zone
// separately so even overlapping exclusions stay outside the playable area.
export function drawStageArea(ctx: CanvasRenderingContext2D, area: StageArea, color: string, preview = false, miniature = false) {
  const { bounds: b, holes } = area
  function shape({ left, top, right, bottom }: Bounds, hex?: boolean) {
    const p = new Path2D()
    if (!hex) p.rect(left, top, right - left, bottom - top)
    else {
      const points = hexOutline((bottom - top) / 2, (left + right) / 2, (top + bottom) / 2)
      for (const [x, y] of points) p.lineTo(x, y)
      p.closePath()
    }
    return p
  }
  ctx.save()
  const outer = shape(b, area.hex)
  ctx.clip(outer)
  const edges = new Path2D(outer)
  for (const z of holes) {
    const hole = shape({ left: z.x, top: z.y, right: z.x + z.w, bottom: z.y + z.h }, z.hex)
    edges.addPath(hole)
    hole.rect(b.left, b.top, b.right - b.left, b.bottom - b.top)
    ctx.clip(hole, "evenodd")
  }
  ctx.fillStyle = ctx.strokeStyle = color
  if (preview) { ctx.globalAlpha = 0.15; ctx.fill(outer) }
  ctx.globalAlpha = preview ? 1 : 0.8
  if (miniature) {
    // The miniature scales X and Y independently. Stroke in screen pixels on all four sides.
    const screen = new Path2D()
    screen.addPath(edges, ctx.getTransform())
    ctx.resetTransform()
    ctx.lineWidth = 5
    ctx.stroke(screen)
  } else {
    ctx.lineWidth = 7
    if (!preview) ctx.setLineDash([16, 10])
    ctx.stroke(edges)
  }
  ctx.restore()
}
