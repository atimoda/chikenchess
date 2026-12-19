// The Piks on the canvas (lib/pigchicken/piks.ts; the art is in lib/pigchicken/piks-art.ts): the piles on the floor
// (thicker the more they are worth), the bills in the air, the first player's money bag hanging under her Gaiolas
// (it swings with the camera and shows the bills inside through its cloth), the little bag with the amount beside
// another local player's avatar, and the bills just picked flying to the bag. Every piece of art is an image built
// once (a pile by its layers, a flying bill by its bend, the bag by how many bills show).
import { BAG, PIK_BILL, pikBagSvg, pikBagTornSvg, pikBillFlyingSvg, pikPileSvg, pileRise } from "@/lib/pigchicken/piks-art"
import { BAG_SWAY, BAG_TORN_TIME, PIKS_FLASH, PIK_FLIGHT, bagBills, bagEnter, bagSwayStep, billPose, flightBills, pikFlightPoint, pileLayers, type BagSway, type BillFly, type PikFlight, type Purse } from "@/lib/pigchicken/piks"
import { BASKET, EGG, basketEggs, eggBasketSvg, goldEggSvg } from "@/lib/pigchicken/egg-art"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { type Ctx } from "./shared"

const K = 2 // pixels of an image per unit of its art
function svgImage(w: number, h: number, box: string, body: string) {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * K}" height="${h * K}" viewBox="${box}">${body}</svg>`)}`
  return img
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0

// ---------- the world: piles and flying bills (world px, inside the world's transform) ----------
const PAD = 2
const piles = new Map<number, HTMLImageElement>()
function pilePic(layers: number) {
  let img = piles.get(layers)
  if (!img) {
    const w = PIK_BILL.w + PAD * 2, h = PIK_BILL.h + pileRise(layers) + PAD * 2
    img = svgImage(w, h, `${-w / 2} ${-PIK_BILL.h / 2 - pileRise(layers) - PAD} ${w} ${h}`, pikPileSvg(layers))
    piles.set(layers, img)
  }
  return img
}
/** how tall the pile worth `value` stands over the floor (world px) */
export const pikPileHeight = (value: number) => PIK_BILL.h + pileRise(pileLayers(value))
/** the pile worth `value` lying with its foot at (x, floor) */
export function drawPikPile(ctx: Ctx, value: number, x: number, floor: number) {
  const layers = pileLayers(value), img = pilePic(layers)
  if (!ready(img)) return
  const w = PIK_BILL.w + PAD * 2, h = PIK_BILL.h + pileRise(layers) + PAD * 2
  ctx.drawImage(img, x - w / 2, floor - h + PAD, w, h)
}
// a bill in the air bends as it flutters: one image for each step of its bend
const BENDS = 8, FLY_H = PIK_BILL.h + 18
const flying: HTMLImageElement[] = []
function flyingPic(bend: number) {
  const i = Math.max(0, Math.min(BENDS, Math.round((bend + 1) / 2 * BENDS)))
  let img = flying[i]
  if (!img) { const w = PIK_BILL.w + PAD * 2; img = flying[i] = svgImage(w, FLY_H, `${-w / 2} ${-FLY_H / 2} ${w} ${FLY_H}`, pikBillFlyingSvg(i / BENDS * 2 - 1)) }
  return img
}
/** a bill in the air with its middle at (x, y) */
export function drawPikFlying(ctx: Ctx, fly: BillFly, x: number, y: number, scale = 1) {
  const pose = billPose(fly), img = flyingPic(pose.bend)
  if (!ready(img)) return
  const w = (PIK_BILL.w + PAD * 2) * scale, h = FLY_H * scale
  ctx.save(); ctx.translate(x, y); ctx.rotate(pose.angle)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  ctx.restore()
}

// ---------- the first player's bag, hanging under her Gaiolas ----------
const bags = new Map<number, HTMLImageElement>()
let tornBag: HTMLImageElement | null = null
function bagPic(bills: number) {
  let img = bags.get(bills)
  if (!img) { img = svgImage(BAG.w, BAG.h, `0 0 ${BAG.w} ${BAG.h}`, pikBagSvg(bills)); bags.set(bills, img) }
  return img
}
const tornPic = () => (tornBag ??= svgImage(BAG.w, BAG.h, `0 0 ${BAG.w} ${BAG.h}`, pikBagTornSvg()))

// sway: its pendulum; camV: the camera's speed last frame; shown: the amount it shows (it runs to the real one);
// len, x: where it hangs now (they ease when the Gaiolas over it come and go); belly: where the bills go in
// reveal: s its amount still shows (it shows a few seconds after it changes, and while the pointer is over the bag);
// vis: how much it shows now (it fades); box: where the bag is on the screen (for the pointer), null: not drawn
export type BagHud = { sway: BagSway; camV: number; shown: number; len: number | null; x: number | null; belly: { x: number; y: number } | null; last: HTMLImageElement | null; reveal: number; vis: number; box: HudBox | null }
export type HudBox = { x: number; y: number; w: number; h: number }
export const newBagHud = (): BagHud => ({ sway: { a: 0, v: 0 }, camV: 0, shown: 0, len: null, x: null, belly: null, last: null, reveal: 0, vis: 0, box: null })
/** how long a counter of the hanging Gaiolas, bag and cesto stays after what it counts changed, or after a press on it (s) */
export const COUNT_REVEAL = 3
/** one step of a counter that shows for a while: its time left and how much it shows (fading in and out) */
export function stepReveal(h: { reveal: number; vis: number }, dt: number, hold: boolean) {
  if (hold) h.reveal = Math.max(h.reveal, COUNT_REVEAL * 0.5)
  h.reveal = Math.max(0, h.reveal - dt)
  const want = h.reveal > 0 ? 1 : 0, rate = want ? 10 : 3
  h.vis += (want - h.vis) * Math.min(1, dt * rate)
  if (h.vis < 0.01 && !want) h.vis = 0
}
export const inHudBox = (b: HudBox | null, x: number, y: number) => !!b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
/** the camera moved at camVx px/s this frame: the bag lags behind its changes of speed */
export function stepBagHud(hud: BagHud, camVx: number, dt: number) {
  if (dt <= 0) return
  const accel = Math.max(-1600, Math.min(1600, (camVx - hud.camV) / dt))
  hud.camV = camVx
  bagSwayStep(hud.sway, accel, dt)
}
/** where the bills go into the bag on the screen; null: no bag drawn */
export const bagHudSpot = (hud: BagHud) => hud.belly
const amountText = (n: number) => n.toLocaleString("pt-BR")
/** how big the Gaiolas and the bag hang on this screen (px per unit of a Gaiola's art) */
const hudScale = () => Math.max(92, Math.min(168, stageHeight() * 0.2)) / 170

/** The bag hanging from `top` (the top of the play area, screen px) by its string, which goes on up to the top of the
 * screen. under: the bottom of the Gaiolas hanging there and the middle of the one in front (null: none, and the bag
 * hangs in their place). It is drawn before them, so its string passes behind. */
export function drawHangingBag(ctx: Ctx, hud: BagHud, purse: Readonly<Purse>, opts: { top: number; under: { x: number; bottom: number } | null; dt: number; hover?: boolean }) {
  const bag = purse.bag
  if (!bag) { hud.belly = null; hud.shown = 0; hud.len = null; hud.x = null; hud.last = null; hud.box = null; hud.reveal = 0; hud.vis = 0; return }
  const s = hudScale() * 0.62, w = BAG.w * s
  const pivotY = opts.top - 6
  const wantX = opts.under ? opts.under.x : 14 + w / 2, wantLen = opts.under ? Math.max(18 * s, opts.under.bottom + 4 - pivotY) : 22 * s
  const ease = Math.min(1, opts.dt * 7)
  hud.x = hud.x === null ? wantX : hud.x + (wantX - hud.x) * ease
  hud.len = hud.len === null ? wantLen : hud.len + (wantLen - hud.len) * ease
  // the amount runs to the real one (faster the further it is), and each change gives the bag a little push
  const torn = bag.torn >= 0
  if (!torn && hud.shown !== purse.piks) {
    const d = purse.piks - hud.shown, step = Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, opts.dt * 9)))
    hud.shown = Math.abs(step) >= Math.abs(d) ? purse.piks : hud.shown + step
    hud.sway.v += Math.sign(d) * BAG_SWAY.kick * Math.min(1, opts.dt * 20)
    hud.reveal = COUNT_REVEAL
  }
  stepReveal(hud, opts.dt, !!opts.hover)
  // it comes in from outside the top left corner, swinging
  const enter = bagEnter(bag.enterT), angle = hud.sway.a + enter.swing
  const ax = hud.x - (1 - enter.k) * (hud.x + w), ay = pivotY - (1 - enter.k) * BAG.h * s * 0.6
  const len = hud.len + 6
  // torn: it hangs empty for a moment, then falls away
  const fall = torn ? Math.max(0, bag.torn - BAG_TORN_TIME * 0.55) : 0, drop = fall * fall * 900, alpha = torn ? Math.max(0, 1 - fall / (BAG_TORN_TIME * 0.45)) : 1
  const hx = ax - Math.sin(angle) * len, hy = ay + Math.cos(angle) * len + drop
  ctx.save()
  ctx.globalAlpha = alpha
  if (!drop) {
    ctx.strokeStyle = "#1b1d22"; ctx.lineWidth = Math.max(1.2, 2 * s); ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(ax, Math.min(ay, -4)); ctx.lineTo(hx, hy); ctx.stroke()
  }
  // (while the image of a new amount loads, the one before it stays)
  const want = torn ? tornPic() : bagPic(bagBills(hud.shown)), img = ready(want) ? want : hud.last
  if (ready(want)) hud.last = want
  ctx.translate(hx, hy); ctx.rotate(angle * 1.05 + (drop ? fall * 0.6 : 0))
  if (img) {
    if (purse.flash > 0) { ctx.shadowColor = "#8fe07a"; ctx.shadowBlur = 26 * (purse.flash / PIKS_FLASH) }
    ctx.drawImage(img, -BAG.hang[0] * s, -BAG.hang[1] * s, BAG.w * s, BAG.h * s)
    ctx.shadowBlur = 0
  }
  ctx.restore()
  const ca = Math.cos(angle * 1.05), sa = Math.sin(angle * 1.05), bx = (BAG.belly[0] - BAG.hang[0]) * s, by = (BAG.belly[1] - BAG.hang[1]) * s
  hud.belly = torn ? null : { x: hx + bx * ca - by * sa, y: hy + bx * sa + by * ca }
  // (where it hangs, for the pointer: its body and the place of its amount under it)
  hud.box = torn ? null : { x: hx - BAG.hang[0] * s, y: hy, w: BAG.w * s, h: (BAG.h - BAG.hang[1]) * s + 18 * s }
  if (torn || hud.vis <= 0) return
  // the amount under it: only the white text, as under a Gaiola, for a while after it changed
  const fs = Math.round(13 * Math.max(0.8, Math.min(1.15, hudScale()))), ty = hy + (BAG.h - BAG.hang[1]) * s + 10 * s
  ctx.save()
  ctx.font = `bold ${fs}px ui-monospace, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"
  ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1
  ctx.globalAlpha = 0.88 * enter.k * hud.vis; ctx.fillStyle = purse.flash > 0 ? "#c9f7bd" : "#ffffff"
  ctx.fillText(amountText(hud.shown), hx - Math.sin(angle) * (BAG.h - BAG.hang[1]) * s, ty + 0.5)
  ctx.restore()
}

// ---------- the first player's cesto de ovos, hanging under her bag ----------
const baskets = new Map<number, HTMLImageElement>()
function basketPic(eggs: number) {
  let img = baskets.get(eggs)
  if (!img) { img = svgImage(BASKET.w, BASKET.h, `0 0 ${BASKET.w} ${BASKET.h}`, eggBasketSvg(eggs)); baskets.set(eggs, img) }
  return img
}
export type BasketHud = { sway: BagSway; camV: number; shown: number; len: number | null; x: number | null; mouth: { x: number; y: number } | null; last: HTMLImageElement | null; reveal: number; vis: number; box: HudBox | null }
export const newBasketHud = (): BasketHud => ({ sway: { a: 0, v: 0 }, camV: 0, shown: 0, len: null, x: null, mouth: null, last: null, reveal: 0, vis: 0, box: null })
export const stepBasketHud = (hud: BasketHud, camVx: number, dt: number) => stepBagHud(hud as unknown as BagHud, camVx * 0.85, dt)
/** where the eggs go into the cesto on the screen; null: no cesto drawn */
export const basketHudSpot = (hud: BasketHud) => hud.mouth
/** where the bag hangs now, for the cesto under it (its middle and its bottom, the amount included); null: no bag */
export const bagHudBottom = (hud: BagHud) => (hud.box ? { x: hud.box.x + hud.box.w / 2, bottom: hud.box.y + hud.box.h } : null)

/** The cesto hanging from `top` by its rope, which goes on up to the top of the screen. under: the bottom of what
 * hangs over it there (the bag, else the Gaiolas; null: nothing, and it hangs in their place). Drawn before them, so
 * its rope passes behind. */
export function drawHangingBasket(ctx: Ctx, hud: BasketHud, purse: Readonly<Purse>, opts: { top: number; under: { x: number; bottom: number } | null; dt: number; hover?: boolean }) {
  const basket = purse.basket
  if (!basket) { hud.mouth = null; hud.shown = 0; hud.len = null; hud.x = null; hud.last = null; hud.box = null; hud.reveal = 0; hud.vis = 0; return }
  const s = hudScale() * 0.6, w = BASKET.w * s
  const pivotY = opts.top - 6
  const wantX = opts.under ? opts.under.x : 14 + w / 2, wantLen = opts.under ? Math.max(18 * s, opts.under.bottom + 2 - pivotY) : 22 * s
  const ease = Math.min(1, opts.dt * 7)
  hud.x = hud.x === null ? wantX : hud.x + (wantX - hud.x) * ease
  hud.len = hud.len === null ? wantLen : hud.len + (wantLen - hud.len) * ease
  if (hud.shown !== purse.eggs) {
    const d = purse.eggs - hud.shown, step = Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, opts.dt * 9)))
    hud.shown = Math.abs(step) >= Math.abs(d) ? purse.eggs : hud.shown + step
    hud.sway.v += Math.sign(d) * BAG_SWAY.kick * Math.min(1, opts.dt * 20)
    hud.reveal = COUNT_REVEAL
  }
  stepReveal(hud, opts.dt, !!opts.hover)
  const enter = bagEnter(basket.enterT), angle = hud.sway.a + enter.swing
  const ax = hud.x - (1 - enter.k) * (hud.x + w), ay = pivotY - (1 - enter.k) * BASKET.h * s * 0.6
  const len = hud.len + 6, hx = ax - Math.sin(angle) * len, hy = ay + Math.cos(angle) * len
  ctx.save()
  ctx.strokeStyle = "#1b1d22"; ctx.lineWidth = Math.max(1.2, 2 * s); ctx.lineCap = "round"
  ctx.beginPath(); ctx.moveTo(ax, Math.min(ay, -4)); ctx.lineTo(hx, hy); ctx.stroke()
  const want = basketPic(basketEggs(hud.shown)), img = ready(want) ? want : hud.last
  if (ready(want)) hud.last = want
  ctx.translate(hx, hy); ctx.rotate(angle * 1.05)
  if (img) {
    if (purse.eggFlash > 0) { ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 26 * (purse.eggFlash / PIKS_FLASH) }
    ctx.drawImage(img, -BASKET.hang[0] * s, -BASKET.hang[1] * s, BASKET.w * s, BASKET.h * s)
    ctx.shadowBlur = 0
  }
  ctx.restore()
  const ca = Math.cos(angle * 1.05), sa = Math.sin(angle * 1.05), mx = (BASKET.mouth[0] - BASKET.hang[0]) * s, my = (BASKET.mouth[1] - BASKET.hang[1]) * s
  hud.mouth = { x: hx + mx * ca - my * sa, y: hy + mx * sa + my * ca }
  hud.box = { x: hx - BASKET.hang[0] * s, y: hy, w: BASKET.w * s, h: (BASKET.h - BASKET.hang[1]) * s + 18 * s }
  if (hud.vis <= 0) return
  const fs = Math.round(13 * Math.max(0.8, Math.min(1.15, hudScale()))), ty = hy + (BASKET.h - BASKET.hang[1]) * s + 10 * s
  ctx.save()
  ctx.font = `bold ${fs}px ui-monospace, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"
  ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1
  ctx.globalAlpha = 0.88 * enter.k * hud.vis; ctx.fillStyle = purse.eggFlash > 0 ? "#ffe9a3" : "#ffffff"
  ctx.fillText(amountText(hud.shown), hx - Math.sin(angle) * (BASKET.h - BASKET.hang[1]) * s, ty + 0.5)
  ctx.restore()
}

// ---------- another local player's Piks: a little bag with the amount, beside her avatar ----------
const silPath = (() => { let p: Path2D | null = null; return () => (p ??= new Path2D(BAG.sil[2])) })()
const counterFont = (h: number) => `bold ${Math.round(h * 0.5)}px ui-monospace, monospace`
/** how wide the counter of `piks` is, `h` px tall (0 with no bag) */
export function pikCounterWidth(ctx: Ctx, purse: Readonly<Purse>, h: number) {
  if (!purse.bag || purse.bag.torn >= 0) return 0
  ctx.save(); ctx.font = counterFont(h)
  const w = ctx.measureText(amountText(purse.piks)).width
  ctx.restore()
  return BAG.sil[0] * h / BAG.sil[1] + 3 + w
}
/** the counter with its right end at (right, y): the amount and the little bag; returns the middle of the bag */
export function drawPikCounter(ctx: Ctx, purse: Readonly<Purse>, right: number, y: number, h: number) {
  if (!purse.bag || purse.bag.torn >= 0) return null
  const k = h / BAG.sil[1], bw = BAG.sil[0] * k, x = right - bw
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
  if (purse.flash > 0) { ctx.shadowColor = "#8fe07a"; ctx.shadowBlur = 16 * (purse.flash / PIKS_FLASH) }
  ctx.fillStyle = "#e9dcc0"; ctx.fill(silPath())
  ctx.shadowBlur = 0
  ctx.lineWidth = 1.6 / k; ctx.lineJoin = "round"; ctx.strokeStyle = "#7d6b49"; ctx.stroke(silPath())
  ctx.fillStyle = "#1c1a17"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", 10, 15.5)
  ctx.restore()
  ctx.save()
  ctx.font = counterFont(h); ctx.textAlign = "right"; ctx.textBaseline = "middle"
  ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1
  ctx.fillStyle = purse.flash > 0 ? "#c9f7bd" : "#ffffff"; ctx.fillText(amountText(purse.piks), x - 3, y + h * 0.56)
  ctx.restore()
  return { x: x + bw / 2, y: y + h * 0.6 }
}

// another local player's ovos de ouro: a little cesto with how many, beside her Piks
const basketSil = (() => { let p: Path2D | null = null; return () => (p ??= new Path2D(BASKET.sil[2])) })()
export function eggCounterWidth(ctx: Ctx, purse: Readonly<Purse>, h: number) {
  if (!purse.basket) return 0
  ctx.save(); ctx.font = counterFont(h)
  const w = ctx.measureText(amountText(purse.eggs)).width
  ctx.restore()
  return BASKET.sil[0] * h / BASKET.sil[1] + 3 + w
}
/** the counter with its right end at (right, y): the amount and the little cesto; returns the middle of the cesto */
export function drawEggCounter(ctx: Ctx, purse: Readonly<Purse>, right: number, y: number, h: number) {
  if (!purse.basket) return null
  const k = h / BASKET.sil[1], bw = BASKET.sil[0] * k, x = right - bw
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
  if (purse.eggFlash > 0) { ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 16 * (purse.eggFlash / PIKS_FLASH) }
  ctx.fillStyle = "#e8b83a"; ctx.fill(basketSil())
  ctx.shadowBlur = 0
  ctx.lineWidth = 1.6 / k; ctx.lineJoin = "round"; ctx.strokeStyle = "#7c5a17"; ctx.stroke(basketSil())
  ctx.restore()
  ctx.save()
  ctx.font = counterFont(h); ctx.textAlign = "right"; ctx.textBaseline = "middle"
  ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1
  ctx.fillStyle = purse.eggFlash > 0 ? "#ffe9a3" : "#ffffff"; ctx.fillText(amountText(purse.eggs), x - 3, y + h * 0.56)
  ctx.restore()
  return { x: x + bw / 2, y: y + h * 0.6 }
}

// one golden egg in the air (the ones flying to a cesto)
let eggImg: HTMLImageElement | null = null
const eggPic = () => (eggImg ??= svgImage(EGG.w + 2, EGG.h + 2, `${-EGG.w / 2 - 1} ${-EGG.h / 2 - 1} ${EGG.w + 2} ${EGG.h + 2}`, goldEggSvg()))
function drawEggFlying(ctx: Ctx, x: number, y: number, angle: number, scale: number) {
  const img = eggPic()
  if (!ready(img)) return
  const w = (EGG.w + 2) * 1.3 * scale, h = (EGG.h + 2) * 1.3 * scale
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  ctx.restore()
}

// ---------- the Piks just picked, flying from where they were (the world) to the bag (the screen) ----------
type Cam = { x: number; y: number; zoom: number }
const onScreen = (x: number, y: number, cam: Cam) => { const cx = stageWidth() / 2, cy = stageHeight() / 2; return { x: cx + (x - cam.x - cx) * cam.zoom, y: cy + (y + cam.y - cy) * cam.zoom } }
/** target: where the bag of each one's owner is on the screen. Drawn in screen px, over the bag. */
export function drawPikFlights(ctx: Ctx, flights: readonly PikFlight[], target: (f: PikFlight) => { x: number; y: number }, cam: Cam) {
  for (const f of flights) {
    const from = onScreen(f.x, f.y, cam), to = target(f), n = flightBills(f.value), lag = 0.07
    for (let i = 0; i < n; i++) {
      const k = (f.t / PIK_FLIGHT - i * lag) / (1 - (n - 1) * lag)
      if (k <= 0 || k >= 1) continue
      // each one leaves a little to its own side
      const side = Math.sin(f.seed + i * 2.4) * 26 * Math.sin(Math.PI * k)
      const p = pikFlightPoint(from, to, k)
      if (f.egg) { drawEggFlying(ctx, p.x + side, p.y, Math.sin(f.seed + i + k * 6) * 0.5, p.scale * (cam.zoom + (1 - cam.zoom) * k)); continue }
      drawPikFlying(ctx, { vx: 0, t: f.t * 3 + i, seed: f.seed + i * 1.7 }, p.x + side, p.y, p.scale * (cam.zoom + (1 - cam.zoom) * k))
    }
  }
}
