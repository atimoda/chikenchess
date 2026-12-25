// Drawings of the cutscenes turned into images once, at the size they are shown, so that a frame only places them.
// The chickens and beasts are photographed from the game's own engine, in the pose asked for.
import { createChickenEngine } from '@/lib/chicken/engine'
import { LOOK_ART } from '@/lib/chicken/look-art'
import { ITEM_SVG } from '@/lib/pigchicken/art'
import { DEFAULT_ITEMS, itemRig } from '@/lib/pigchicken/items'
import type { Ctx } from './timeline'

export type Box = readonly [x: number, y: number, w: number, h: number]
export type Sprite = { image: HTMLCanvasElement; box: Box }
export type Placing = { flip?: boolean; r?: number; alpha?: number; sx?: number; sy?: number }

/** The markup's part inside `box` (its own units) as an image with `k` pixels per unit. `defs`: gradients and filters it uses. */
export async function sprite(markup: string, box: Box, k: number, defs = ''): Promise<Sprite> {
  const [x, y, w, h] = box, width = Math.max(1, Math.ceil(w * k)), height = Math.max(1, Math.ceil(h * k))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="${x} ${y} ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${markup}</svg>`
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    await new Promise<void>((done, fail) => { image.onload = () => done(); image.onerror = () => fail(new Error('cutscene drawing')); image.src = url })
    // a canvas, not the image: an SVG image would be drawn again at every turn and size
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
    return { image: canvas, box }
  } finally { URL.revokeObjectURL(url) }
}

/** A copy covered by a color (the night over it, or a whole silhouette at strength 1). */
export function tinted(from: Sprite, color: string, strength: number): Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = from.image.width; canvas.height = from.image.height
  const g = canvas.getContext('2d')!
  g.drawImage(from.image, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  g.globalAlpha = strength; g.fillStyle = color; g.fillRect(0, 0, canvas.width, canvas.height)
  return { image: canvas, box: from.box }
}

/** Places a drawing by its own origin (a character's feet) at x, y, `s` times its size. */
export function put(g: Ctx, art: Sprite, x: number, y: number, s = 1, { flip, r = 0, alpha = 1, sx = 1, sy = 1 }: Placing = {}) {
  if (alpha <= 0) return
  g.save()
  g.globalAlpha *= alpha
  g.translate(x, y)
  if (r) g.rotate(r * Math.PI / 180)
  g.scale((flip ? -s : s) * sx, s * sy)
  g.drawImage(art.image, art.box[0], art.box[1], art.box[2], art.box[3])
  g.restore()
}

const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
/** The engine's drawing of a character in a state, `count` times, `every` ms apart (a walk's steps). */
export async function characterPoses(breed: string, state: string, { vx = 0, held, count = 1, every = 60 }: { vx?: number; held?: 'pistol'; count?: number; every?: number } = {}): Promise<string[]> {
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;opacity:0;pointer-events:none'
  document.body.append(host)
  const engine = createChickenEngine(host, { groundHeight: 0, fixedScale: true, rigPreview: true, ghost: true, look: LOOK_ART.breedLook(breed) })
  try {
    engine.setGame({ gameMode: true })
    engine.setRemote(() => ({ x: 0, y: 0, vx, vy: 0, face: 1, state }))
    if (held) engine.setHeld({ svg: ITEM_SVG[held] ?? '', itemKey: held, angle: 0, kick: 0, rig: itemRig(DEFAULT_ITEMS[held]) ?? undefined })
    await wait(360)
    const poses: string[] = []
    for (let i = 0; i < count; i++) {
      if (i) await wait(every)
      const svg = host.querySelector('svg')!.cloneNode(true) as SVGSVGElement
      svg.querySelector('defs')?.remove()
      poses.push(new XMLSerializer().serializeToString(svg).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''))
    }
    return poses
  } finally { engine.destroy(); host.remove() }
}
