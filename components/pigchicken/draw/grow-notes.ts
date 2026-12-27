// The notes a Filhote gets back (lib/pigchicken/grow-notes.ts): each one a music note with a light around, hopping on
// the beat. A little canvas for each colour, laid by WebGL, or by the 2D canvas where there is none.
import type { GrowNote } from "@/lib/pigchicken/grow-notes"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { glLayer } from "./gl/layer"

const SIZE = 96, sprites = new Map<string, HTMLCanvasElement>()
function sprite(color: string) {
  let c = sprites.get(color)
  if (c) return c
  c = document.createElement("canvas"); c.width = c.height = SIZE * 2
  const g = c.getContext("2d")!
  g.scale(2, 2)
  const light = g.createRadialGradient(48, 48, 6, 48, 48, 46)
  light.addColorStop(0, `${color}cc`); light.addColorStop(0.45, `${color}44`); light.addColorStop(1, `${color}00`)
  g.fillStyle = light; g.fillRect(0, 0, SIZE, SIZE)
  // (twice: a white edge, then the note)
  g.lineCap = g.lineJoin = "round"
  for (const [paint, more] of [["#fffdf5", 7], [color, 0]] as const) {
    g.fillStyle = g.strokeStyle = paint; g.lineWidth = 5 + more
    g.beginPath(); g.moveTo(51, 58); g.lineTo(51, 28); g.quadraticCurveTo(54, 37, 65, 41); g.stroke()
    g.beginPath(); g.ellipse(42, 60, 11 + more / 2, 8.5 + more / 2, -0.4, 0, Math.PI * 2); g.fill()
  }
  sprites.set(color, c)
  return c
}

export function drawGrowNotes(ctx: CanvasRenderingContext2D, notes: readonly GrowNote[], camX: number, view: ViewRect, beat: number, t: number) {
  if (!notes.length) return
  const layer = glLayer(ctx)
  for (const n of notes) {
    if (n.x < view.x - SIZE || n.x > view.x + view.w + SIZE || n.y < view.y - SIZE || n.y > view.y + view.h + SIZE) continue
    const hop = Math.abs(Math.sin((beat + n.i * 0.5) * Math.PI)), size = SIZE * (0.94 + hop * 0.1) * Math.min(1, 0.4 + n.t * 2)
    const x = n.x - camX - size / 2, y = n.y - size / 2 - hop * 12 + Math.sin(t * 2 + n.i) * 3, img = sprite(n.color)
    if (layer) { const { at } = layer; layer.open().image(img, at.x + x * at.z, at.y + y * at.z, size * at.z, 0, 0, size * at.z) }
    else ctx.drawImage(img, x, y, size, size)
  }
  layer?.paint()
}
