// Pig on the belt of the Fábrica de mostarda, wrapped little by little (draw/factory.ts): the Pig of the story
// (lib/cutscene/cast/pig.ts) on a tray, tied, with what each station has put on him, and the can he becomes. He is painted
// on a small canvas of his own some times a second, and the Brush shows it. Also the five stations over his belt: an arm
// comes down as he gets there, and what it holds stays on him; on the way back it takes it off again.
import { pig, pigHead, type PigPose } from "@/lib/cutscene/cast/pig"
import { CANNING, FACTORY_BELTS, FACTORY_LID, FACTORY_START, PIG_STAGES, pigStage, type Factory } from "@/lib/pigchicken/factory"
import { stamp, type Brush, type Film } from "./brush"
import { INK, across, bar, disc, down, line } from "./factory-machines"

type Ctx = CanvasRenderingContext2D
const SIZE = 0.74, PER = 1.6, FPS = 24, BOX = { l: -112, t: -196, r: 134, b: 12 }
const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k) }
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const pop = (k: number) => { const v = clamp(k) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v }
const oval = (g: Ctx, color: string, x: number, y: number, rx: number, ry: number, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill() }
const shape = (g: Ctx, color: string, d: string) => { g.fillStyle = color; g.fill(new Path2D(d)) }
const trace = (g: Ctx, color: string, w: number, d: string) => { g.strokeStyle = color; g.lineWidth = w; g.stroke(new Path2D(d)) }

// what goes on him, each round a 0, 0 of its own
const napkin = (g: Ctx) => {
  shape(g, "#d8d2c2", "M-31 -5 L33 -6 L7 57 Z"); shape(g, "#fffdf6", "M-33 -9 Q0 2 34 -9 Q26 20 5 54 Q-22 20 -33 -9 Z")
  trace(g, "#e2dccb", 2.4, "M-14 -1 Q-6 20 3 42 M14 -1 Q10 18 6 40"); trace(g, "#d9503f", 2.4, "M-25 3 Q-12 28 4 45 Q18 26 27 3")
}
const parsley = (g: Ctx) => {
  trace(g, "#3f7d35", 5, "M0 6 Q-2 -14 2 -30 M0 -8 L-15 -24 M0 -10 L16 -26")
  for (const [x, y, r] of [[-17, -29, 12], [18, -31, 12], [2, -43, 14], [-9, -36, 10], [11, -40, 10]]) { oval(g, "#3f8a3a", x, y, r, r); for (let k = 0; k < 5; k++) oval(g, "#5cae4c", x + Math.cos(k * 1.257) * r * 0.62, y + Math.sin(k * 1.257) * r * 0.62, r * 0.4, r * 0.4) }
}
const bow = (g: Ctx) => {
  shape(g, "#a32536", "M-3 4 L-17 41 L-7 36 L-1 43 L4 6 Z M3 4 L20 39 L10 36 L6 44 L-2 6 Z")
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); shape(g, "#d43a4b", "M2 0 C10 -25 36 -27 38 -8 C40 9 32 22 24 20 C14 18 6 9 2 0 Z"); shape(g, "#a32536", "M4 0 C12 -10 24 -11 28 -5 C28 3 20 8 4 0 Z"); g.restore() }
  g.fillStyle = "#ef6272"; bar(g, -9, -10, 18, 20, 7)
}
const sticker = (g: Ctx) => {
  oval(g, "#b98a26", 0, 0, 25, 25); oval(g, "#f6d469", 0, 0, 23.5, 23.5); oval(g, "#fff4d3", 0, 0, 19, 19)
  g.save(); g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.clip(); g.translate(-2, 1); g.scale(0.085, 0.085); g.translate(-300, -190); g.lineCap = g.lineJoin = "round"; pigHead(g, { x: 0, y: 0, smile: 0.9, look: [0.4, 0] }, 0); g.restore()
}
// the mustard goes on as a line that is squeezed out: over the snout's cheek, down the vest and round the belly
const SQUEEZE = "M-86 -104 L-66 -84 L-52 -104 L-34 -82 L-20 -104 M-94 -66 L-74 -46 L-58 -68 L-38 -46 L-20 -68 L0 -48"

/** How far each thing is on him: 0 off, 1 on. line: where he is, from the start to the lid. */
const LONG = FACTORY_LID - FACTORY_START
export const wornAt = (k: number, at: number) => clamp((at - k / PIG_STAGES) * LONG / 34)

type Mood = { fear: number; joy: number; at: number }
type Kept = { film: Film; mood: Mood; shown: number }
const kept = new WeakMap<Factory, Kept>()
function filmOf(o: Factory): Kept {
  let k = kept.get(o)
  if (!k) {
    const canvas = document.createElement("canvas"); canvas.width = Math.ceil((BOX.r - BOX.l) * PER); canvas.height = Math.ceil((BOX.b - BOX.t) * PER)
    kept.set(o, k = { film: { l: BOX.l, t: BOX.t, per: PER, canvas, again: true }, mood: { fear: 0, joy: 0, at: 0 }, shown: -1 })
  }
  return k
}

function paintPig(g: Ctx, o: Factory, t: number, { fear, joy }: Mood) {
  const s = o.state, free = s.phase === "shift" || s.phase === "done", canned = s.phase === "canned", worn = (k: number) => (canned ? 1 : wornAt(k, s.pig)), beat = s.beat * Math.PI
  // the tray, and its shine
  g.fillStyle = "#5d666d"; bar(g, -92, -6, 184, 9, 4); g.fillStyle = down(g, -13, -2, ["#f6f9fa", "#c9d2d7", "#8b969d"]); bar(g, -98, -13, 196, 9, 4.5)
  const act = (q: number): PigPose => {
    const shake = fear * Math.sin(q * 34) * (0.8 + s.pig), nod = joy * Math.sin(s.beat * Math.PI + (q - t) * 6)
    return {
      x: 24 + (free ? nod * 3 : 0), y: -11, s: SIZE, lean: shake * 0.7 + (free ? nod * 3 : 0), squat: free ? Math.abs(Math.sin(beat / 2)) * 0.12 : canned && s.t < CANNING.down ? 0.32 * clamp(s.t / CANNING.down) : fear * 0.06,
      head: shake * 1.3 + nod * 4 - fear * 3, neck: [0, fear * 3], tail: Math.sin(q * (8 + fear * 8)) * (free ? 14 : 7), belly: Math.sin(q * 3) * 0.6,
      ears: fear * 0.85 - joy * 0.1, brow: -fear, lift: fear * 0.9 + joy * 0.4, look: canned && s.t < CANNING.down ? [0.2, -0.95] : [lerp(lerp(0.45, 0.95, fear), 0.3, joy), fear * -0.35 + 0.1 * (1 - fear)],
      lid: canned || (joy > 0.5 && !free) ? 0 : Math.sin(q * 1.7) > 0.985 ? 1 : 0, low: joy * 0.42, smile: joy * 0.95 - fear * 0.9 + (1 - joy - fear) * -0.1, open: Math.max(joy * 0.55, fear * (0.42 + 0.4 * clamp(1 - s.cry / 1.6))), tremble: fear * Math.sin(q * 41),
      // (tied, he keeps his hands together in front of him)
      near: free ? [8, -26 + nod * 12] : [-24, 6], far: free ? [-6, -26 - nod * 12] : [18, 8],
    }
  }
  const part = (k: number, x: number, y: number, draw: (g: Ctx) => void, turn = 0) => { const u = worn(k); if (u <= 0) return; g.save(); g.translate(x, y); g.rotate(turn); const q = pop(u); g.scale(q, q); draw(g); g.restore() }
  pig(g, t, act, undefined, {
    body: g => {
      const u = worn(2)
      if (u > 0) for (const [w, c, dy] of [[13, "#b9820f", 2], [10, "#f0b51f", 0], [3, "#ffdf7a", -2]] as const) { g.save(); g.translate(0, dy); g.setLineDash([330 * u, 999]); trace(g, c, w, SQUEEZE); g.restore() }
      // the ropes, until he is free
      if (!free) for (const [y, bend] of [[-90, 9], [-54, 12]]) for (const [w, c] of [[9, "#6e4a24"], [6, "#b98a4e"]] as const) trace(g, c, w, `M-101 ${y + 4} Q-34 ${y + bend * 2} 35 ${y}`)
      part(1, -4, -114, g => { g.scale(1.12, 1.12); napkin(g) }, 0.05)
    },
    front: g => {
      part(5, -76, -64, sticker, -0.14); part(4, -32, -36, bow, -0.04)
      if (!free) for (const [w, c] of [[8, "#6e4a24"], [5, "#b98a4e"]] as const) trace(g, c, w, "M-28 -74 Q-10 -64 8 -76")
    },
    head: () => { part(3, 214, 92, g => { g.scale(2.6, 2.6); parsley(g) }, -0.5) },
  })
}
function paintCan(g: Ctx, o: Factory, t: number) {
  const u = o.state.t - CANNING.up, R = 56, shut = (u % 1.1) < 0.14 || (u > 0.3 && u < 0.4)
  g.translate(0, -56)
  // (his tail, out of the back)
  g.strokeStyle = "#f4917f"; g.lineWidth = 7; g.beginPath(); g.arc(-66, -4, 10, 0.4, 5.2); g.stroke()
  g.fillStyle = "#4d565e"; disc(g, 0, 0, R + 1.5); g.fillStyle = across(g, -R, R, ["#f8fafb", "#c3ccd2", "#7c878e"]); disc(g, 0, 0, R - 1); g.strokeStyle = "#7c878e"; g.lineWidth = 2.5; for (const r of [51, 47]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke() }
  g.fillStyle = "#e0a81e"; disc(g, 0, 0, 44); g.fillStyle = "#fff4d3"; disc(g, 0, 0, 40)
  g.save(); g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.clip(); g.translate(-4, 4); g.scale(0.2, 0.2); g.translate(-300, -198); g.lineCap = g.lineJoin = "round"
  pigHead(g, { x: 0, y: 0, ears: 0.6, brow: -0.9, lift: 0.4, smile: -0.5, open: u < 0.9 ? 0.3 : 0, look: [Math.sin(t * 5) * 0.8, 0], lid: shut ? 1 : 0, tremble: Math.sin(t * 30) * 0.5 }, 0); g.restore()
}

/** Pig where he is on his belt, (x, y) under his feet. */
export function drawPig(q: Brush, o: Factory, x: number, y: number, t: number) {
  const s = o.state, k = filmOf(o), now = Math.floor(t * FPS), canned = s.phase === "canned" ? s.t : -1, isCan = canned >= CANNING.up, free = s.phase === "shift" || s.phase === "done"
  k.film.again = now !== k.shown
  if (k.film.again) {
    k.shown = now
    const { mood } = k, dt = Math.min(0.2, Math.max(0, t - mood.at)), to = 1 - Math.exp(-dt * 6), scared = canned >= 0 || (s.phase === "line" && s.way > 0), glad = free || (s.phase === "line" && s.way < 0)
    mood.at = t; mood.fear += ((scared ? 0.55 + s.pig * 0.45 : 0) - mood.fear) * to; mood.joy += ((glad ? 1 : 0) - mood.joy) * to
    const g = k.film.canvas.getContext("2d")!
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.film.canvas.width, k.film.canvas.height); g.setTransform(PER, 0, 0, PER, -BOX.l * PER, -BOX.t * PER); g.lineCap = g.lineJoin = "round"
    g.save(); if (isCan) paintCan(g, o, t); else paintPig(g, o, t, mood); g.restore()
  }
  if (isCan) {
    // the can: it jumps from under the press, blinks, and rolls back
    const u = canned - CANNING.up, hop = u < 0.5 ? Math.sin(u / 0.5 * Math.PI) : 0, turn = canned > CANNING.roll ? -((1 - s.pig) * LONG + (s.pig ? 0 : s.tucked * 270)) / 56 : Math.sin(u * 9) * 0.12 * Math.exp(-u * 2)
    q.at(x, y - 56 - hop * 34, () => q.at(0, 0, () => q.at(0, 56, () => q.film(k.film)), turn), 0, 1 - hop * 0.14, 1 + hop * 0.16)
    return
  }
  // under the press: he looks up at it, ducks, and goes as flat as it leaves him, with all he had on splashing out
  if (canned >= CANNING.down) {
    const u = canned - CANNING.down, fade = Math.max(0, 1 - u / 0.8)
    for (let n = 0; n < 18; n++) { const a = -Math.PI * (0.03 + 0.94 * n / 17), d = u * (330 + (n * 71) % 260), side = Math.cos(a); q.disc(x + Math.sign(side) * 60 + side * d, y - 18 + Math.sin(a) * d * 0.7 + u * u * 620, 6 + (n % 3) * 4, ["#e8ae1f", "#e8ae1f", "#4e9a4a", "#f7f3e8", "#f4917f"][n % 5], fade) }
  }
  const flat = canned < 0 ? 0 : canned < CANNING.down ? 0 : clamp((canned - CANNING.down) / 0.09)
  q.at(x, y, () => q.film(k.film), 0, 1 + flat * 0.35, 1 - flat * 0.78)
}

// the stations: a box on the ceiling, an arm that comes down out of it, and what it holds
const CEILING = 1094, GRIP = [866, 868, 922, 806, 830] // how high over the floor each one leaves what it holds
const HEAD = stamp(-34, -4, 34, 46, g => {
  g.fillStyle = INK; bar(g, -31, -3, 62, 44, 7); g.fillStyle = across(g, -28, 28, ["#a9b4b8", "#75818a", "#4d565e"]); bar(g, -28, -3, 56, 41, 5); g.fillStyle = INK; bar(g, -15, 27, 30, 14, 3); g.fillStyle = "#39424a"; g.fillRect(-28, 14, 56, 3)
})
const CLAW = stamp(-22, -26, 22, 12, g => { line(g, 11, INK, -13, 6, -13, -8, 13, -8, 13, 6); line(g, 6, "#a9b4b8", -13, 6, -13, -8, 13, -8, 13, 6); g.fillStyle = INK; bar(g, -8, -26, 16, 20, 4); g.fillStyle = "#87939a"; bar(g, -5, -24, 10, 16, 3) })
const SPOUT = stamp(-22, -26, 22, 18, g => { shape(g, INK, "M-19 -26 H19 V-8 L7 16 H-7 L-19 -8 Z"); shape(g, "#e8ae1f", "M-15 -23 H15 V-9 L4 12 H-4 L-15 -9 Z"); shape(g, "#ffe9a8", "M-11 -21 H-6 V-9 L-2 4 L-11 -9 Z") })
const small = (draw: (g: Ctx) => void, by = SIZE) => stamp(-46, -62, 46, 62, g => { g.scale(by, by); draw(g) })
const HELD = [small(napkin), null, small(g => { g.translate(0, 34); g.scale(1.15, 1.15); parsley(g) }), small(bow), small(sticker)]
export function drawStations(q: Brush, o: Factory, X: (x: number) => number, y: number) {
  const s = o.state, busy = s.phase === "line", at = FACTORY_START + s.pig * LONG
  for (let k = 1; k <= HELD.length; k++) {
    const x = X(FACTORY_START + k * LONG / PIG_STAGES), top = y - CEILING, near = busy && s.tucked < 0.5 ? smooth(1.25 - Math.abs(at - (FACTORY_START + k * LONG / PIG_STAGES) - 8) / 120) : 0, held = HELD[k - 1], on = pigStage(s.pig) >= k && s.phase !== "idle"
    const tip = lerp(CEILING - 52, GRIP[k - 1], near), ty = y - tip
    if (near > 0.01) { q.line(15, INK, x, top + 30, x, ty - 20); q.line(10, "#87939a", x, top + 30, x, ty - 20); q.line(7, "#c3ccd2", x, top + 30, x, lerp(top + 30, ty - 20, 0.55)) }
    if (held) { q.put(CLAW, x, ty); if (!on && s.phase !== "canned") q.at(x, ty + 10, () => q.put(held), 0, near * 0.45 + 0.55) } else {
      q.put(SPOUT, x, ty)
      const u = wornAt(k, s.pig); if (busy && u > 0 && u < 1) q.line(8, "#f0b51f", x, ty + 12, x, y - FACTORY_BELTS[2].high - 84)
    }
    q.put(HEAD, x, top)
  }
}
