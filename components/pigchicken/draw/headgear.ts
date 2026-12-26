// The hats, helmets and glasses knocked off a head (lib/pigchicken/headgear.ts), on the Pátio's canvas: each one's art
// is painted once, whole and broken, and stamped as it flies, drags and lies there.
import { gearArt, type Headgear } from "@/lib/pigchicken/headgear"
import { type Ctx } from "./shared"

// the side (px) the longest side of an art is painted at
const PAINT = 200
// s it takes to fade away at the end
const FADE = 0.6
const images = new Map<string, HTMLImageElement>()

function image(id: string, broken: boolean) {
  const key = `${id}|${broken ? 1 : 0}`
  let img = images.get(key)
  if (!img) {
    const art = gearArt(id)
    if (!art) return null
    const [x, y, w, h] = art.box, s = PAINT / Math.max(w, h)
    img = new Image()
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w * s)}" height="${Math.ceil(h * s)}" viewBox="${x} ${y} ${w} ${h}">${broken ? art.broken : art.svg}</svg>`)
    if (images.size > 120) images.clear()
    images.set(key, img)
  }
  return img.complete && img.naturalWidth > 0 ? img : null
}

export function drawHeadgear(ctx: Ctx, gear: Headgear, camX: number, visible: (x: number, y: number, w: number, h: number) => boolean) {
  for (const p of gear.pieces) {
    const art = gearArt(p.id)
    if (!art || !visible(p.x, p.y + 60, 160, 160)) continue
    // (the broken one is asked for while it still flies, so it is ready when it lands)
    const whole = image(p.id, false), wreck = image(p.id, true), img = p.broken ? wreck ?? whole : whole
    if (!img) continue
    ctx.save()
    if (p.broken) ctx.globalAlpha *= Math.max(0, Math.min(1, (gear.settings.groundSeconds - p.age) / FADE))
    ctx.translate(p.x - camX, p.y); ctx.rotate(p.a); ctx.scale(p.k * p.face, p.k)
    const mid = p.broken ? art.low.mid : art.mid
    ctx.drawImage(img, art.box[0] - mid[0], art.box[1] - mid[1], art.box[2], art.box[3])
    ctx.restore()
  }
}
