// Who watches a Jogo musical: one for each mistake it stands. They run in while the question is told, stay as long as
// it goes well, and a mistake makes one of them lose their temper and run off (never a fade-out). Only looks: who is
// there comes from the state, so every browser sees the same one go. The Roda da clave has couples of its own
// (dance-floor.ts), moved by the same steps.
import { HUMAN_SKEL, humanGait, humanGaitDistance, humanIdle, type HumanPose, type HumanSpec } from "@/lib/chicken/humanoid"
import type { LessonState } from "@/lib/pigchicken/lessons/types"
import { hopOf, noise, personOf, type Pen } from "./pen"
import type { View } from "./view"

// how fast they run (px/s) and how long the temper lasts (s)
const RUN_IN = 460, RUN_OFF = 560
export const TEMPER = 0.65
/** How many there are when no number of mistakes breaks the game: none of them ever leaves. */
const FOR_EVER = 5
// how long before her turn the first one and the last one get to their places (s)
const FIRST = 2.6, LAST = 0.5
export const RUN_STEPS = 8

type Mode = "away" | "in" | "set" | "mad" | "off"
export type Member = { x: number; row: number; home: number; side: 1 | -1; at: number; speed: number; mode: Mode; t: number; run: number; look: number }
export type Crowd = { n: number; last: number; warm: boolean; members: Member[]; order: number[] }
/** placed: where each one stays (and the side they come from). out: how far past the sides nobody sees them. inLine:
 *  the last of the row is the first to go; else, anyone. */
export type CrowdPlan = { w: number; out: number; placed(n: number): { home: number; row?: number; side?: 1 | -1 }[]; inLine?: boolean }
const crowds = new WeakMap<LessonState, Crowd>()

/** left: s until it is her turn (listening). */
export function stepCrowd(o: View, left: number, plan: CrowdPlan): Crowd {
  const { s, v } = o, n = (v.misses as number) || FOR_EVER, awayX = (c: Member) => c.side < 0 ? -plan.out : plan.w + plan.out
  let f = crowds.get(s)
  if (!f || f.n !== n) {
    const members = plan.placed(n).map(({ home, row = 0, side }, look): Member => ({ x: 0, row, home, side: side ?? (home < plan.w / 2 || (home === plan.w / 2 && look % 2) ? -1 : 1), at: 0, speed: 0, mode: "away", t: 0, run: 0, look }))
    const order = members.map((_, k) => k)
    if (!plan.inLine) order.sort((a, b) => noise(a * 7 + n) - noise(b * 7 + n))
    order.forEach((k, i) => { members[k].at = n > 1 ? FIRST + (LAST - FIRST) * i / (n - 1) : LAST + 0.5; members[k].x = awayX(members[k]) })
    crowds.set(s, f = { n, last: o.time, warm: false, members, order })
  }
  const dt = Math.max(0, Math.min(0.1, o.time - f.last)), gone = v.misses ? s.misses : 0
  f.last = o.time
  f.order.forEach((k, i) => {
    const c = f.members[k], home = c.home, away = awayX(c)
    if (o.edited) { c.x = home; c.mode = "set"; return }
    if (s.phase === "idle") { c.x = away; c.mode = "away"; return }
    // (the last one in is the first to go)
    const wanted = s.phase !== "broken" && s.phase !== "mend" && n - 1 - i >= gone
    c.t += dt
    if (c.mode === "away" && wanted) {
      // timed to be there when the count says so; who missed the count just runs
      const dist = Math.abs(home - away), wait = s.phase === "show" ? left - c.at : 0
      if (wait <= dist / RUN_IN) { c.mode = "in"; c.t = 0; c.speed = Math.max(RUN_IN, Math.min(1300, dist / Math.max(0.5, wait))) }
    } else if (c.mode === "in" || c.mode === "off") {
      const to = c.mode === "in" ? home : away, go = (c.mode === "in" ? c.speed : RUN_OFF * Math.min(1, 0.4 + c.t * 2)) * dt
      c.run += go
      if (c.mode === "in" && !wanted) { c.mode = "off"; c.t = 0 }
      else if (Math.abs(to - c.x) <= go) { c.x = to; c.mode = c.mode === "in" ? "set" : "away"; c.t = 0 }
      else c.x += Math.sign(to - c.x) * go
    } else if (c.mode === "set" && !wanted) { c.mode = "mad"; c.t = 0 }
    else if (c.mode === "mad" && c.t > TEMPER) { c.mode = "off"; c.t = 0 }
  })
  return f
}

const warmed = new WeakSet<LessonState>()
/** Once for each game: pictures that will be needed in a moment, asked for before they are (drawn at alpha 0). */
export function warm(o: View, ask: () => void) { if (o.s.phase !== "idle" && !warmed.has(o.s)) { warmed.add(o.s); ask() } }
export const rest = (): HumanPose => humanIdle({ skel: "adult", zombiePose: false }, 0)
/** Arms thrown up, and down with the fists shut. */
export const temper = (up: boolean): HumanPose => ({ ...rest(), lean: up ? -7 : 9, head: up ? -6 : 8, armF: up ? { a: 128, b: 40 } : { a: 14, b: 62 }, armB: up ? { a: -128, b: -40 } : { a: -30, b: 58 }, footF: { x: 12, y: up ? 0 : 10, pitch: up ? 0 : -14 } })
export const running = (k: number): HumanPose => humanGait("run", k / RUN_STEPS, { skel: "adult", zombiePose: false })
/** px a person of this height goes in one turn of the legs. */
export const runCycle = (tall: number) => humanGaitDistance("run", HUMAN_SKEL.adult) * tall / 235
const cheering = (up: boolean): HumanPose => ({ ...rest(), head: -4, armF: { a: up ? 150 : 118, b: 14 }, armB: { a: up ? -150 : -118, b: -14 }, footF: { x: 8, y: up ? 6 : 0, pitch: 0 } })
const nodding = (side: number): HumanPose => ({ ...rest(), lean: 2 * side, head: 5 * side, hipDx: 3 * side })

const SKINS = ["#a96b43", "#f0c39c", "#7a4a2f", "#c98a5e", "#8f5a38"]
/** People of a city, by what they wear. */
export const folk = (tops: readonly string[], legs: readonly string[], o: { skins?: readonly string[]; hair?: Partial<HumanSpec["hair"]>; kids?: boolean; band?: string } = {}): HumanSpec[] => tops.map((top, k) => personOf(
  o.kids ? k % 2 ? "humano-menina" : "humano-menino" : k % 2 ? "humano-mulher" : "humano-homem",
  { skin: (o.skins ?? SKINS)[k % (o.skins ?? SKINS).length], top, band: o.band ?? "#f4e4c3", legs: legs[k % legs.length], shoes: "#2b1a14", ...(o.hair ? { hair: o.hair } : {}) }))

/** who: their pictures' name and the people themselves. beat: which way they nod now. set: another pose for who is in
 *  their place, and px they are off the floor. */
export function drawCrowd(p: Pen, o: View, c: { id: string; people: readonly HumanSpec[]; tall: number; foot: number; left: number; beat: number; plan: CrowdPlan; facing?: 1 | -1; set?: (m: Member) => { pose: [string, () => HumanPose]; lift: number } }) {
  const f = stepCrowd(o, c.left, c.plan), many = c.people.length, won = o.s.phase === "won" || o.s.phase === "clear"
  const who = (m: Member, foot: number, flip: boolean, pose: [string, () => HumanPose], mood: "angry" | "happy" | undefined, alpha = 1, x = m.x) =>
    p.person(`${c.id}${m.look % many}`, c.people[m.look % many], x, foot, { tall: c.tall - (m.look * 7 % 11), flip, alpha, pose, ...(mood ? { face: { mood } } : {}) })
  // every picture they will need, asked for before they are there
  if (!f.warm) {
    f.warm = true
    for (const m of f.members.slice(0, many)) {
      for (let k = 0; k < RUN_STEPS; k++) for (const mood of [undefined, "angry"] as const) who(m, 0, false, [`r${k}`, () => running(k)], mood, 0)
      for (const up of [true, false]) { who(m, 0, false, [`t${up}`, () => temper(up)], "angry", 0); who(m, 0, false, [`c${up}`, () => cheering(up)], "happy", 0) }
    }
  }
  const cycle = runCycle(c.tall)
  for (const m of [...f.members].sort((a, b) => b.row - a.row)) {
    if (m.mode === "away") continue
    const foot = c.foot - m.row * 16, flip = c.facing ? c.facing < 0 : m.home > c.plan.w / 2
    p.oval(m.x, foot, 26, 6, "#1d1412", 0.22)
    if (m.mode === "set") {
      const own = won ? null : c.set?.(m), b = m.look % 2 ? -c.beat : c.beat
      if (own) who(m, foot - own.lift, flip, own.pose, undefined)
      else if (won) who(m, foot - (b > 0 ? 9 : 0), flip, [`c${b > 0}`, () => cheering(b > 0)], "happy")
      else who(m, foot, flip, [`n${b}`, () => nodding(b)], undefined)
    } else if (m.mode === "mad") { const up = m.t < TEMPER * 0.55; who(m, foot - hopOf(m.t, 16, 0.24), flip, [`t${up}`, () => temper(up)], "angry") }
    else who(m, foot, (m.mode === "in" ? -m.side : m.side) < 0, [`r${Math.floor((m.run / cycle % 1) * RUN_STEPS)}`, () => running(Math.floor((m.run / cycle % 1) * RUN_STEPS))], m.mode === "off" ? "angry" : undefined)
  }
}
/** A row of `n` between two places; more than fit side by side go behind, in a second row. */
export const inRow = (l: number, r: number, apart = 74) => (n: number) => {
  const fit = Math.max(1, Math.floor((r - l) / apart) + 1), rows = Math.ceil(n / fit)
  return Array.from({ length: n }, (_, k) => { const row = Math.floor(k / fit), here = Math.min(fit, n - row * fit), gap = Math.min(150, here > 1 ? (r - l) / (here - 1) : 0); return { row, home: (l + r) / 2 + (k % fit - (here - 1) / 2) * gap + (rows > 1 && row % 2 ? apart * 0.4 : 0) } })
}
