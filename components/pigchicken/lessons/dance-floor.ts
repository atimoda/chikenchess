// The couples of A roda da clave: as many as the mistakes the game stands. They run in while the count says that her
// turn comes, take each other when they get to their places and dance; a mistake makes one of them lose their temper and
// run off the floor. Only looks: who is on the floor comes from the state, so every browser sees the same couples go.
import { type HumanPose } from "@/lib/chicken/humanoid"
import { RUN_STEPS, TEMPER, rest, runCycle, running, stepCrowd, temper, type CrowdPlan } from "./crowd"
import { hopOf, personOf, type Pen } from "./pen"
import type { View } from "./view"

const W = 1100, FLOOR = 630

const SKINS = ["#a96b43", "#f0c39c", "#7a4a2f", "#c98a5e", "#8f5a38"]
const DRESS = ["#d8433b", "#f0a02c", "#2f8f83", "#7a4fa3", "#e0709a"], SHIRT = ["#f3e6c8", "#ffffff", "#f7d58c", "#cfe3ea", "#e9d3b4"]
const MEN = SHIRT.map((top, k) => personOf("humano-homem", { skin: SKINS[k], top, band: "#c9b48c", legs: "#3b3140", shoes: "#ffffff" }))
const WOMEN = DRESS.map((top, k) => personOf("humano-mulher", { skin: SKINS[(k + 2) % 5], top, band: "#fff1cf", legs: SKINS[(k + 2) % 5], shoes: top }))
const TALL = { m: 142, f: 132 }

/** Where each couple dances: one row, or more behind it when there are many. */
const PLAN: CrowdPlan = { w: W, out: 900, placed: n => {
  const rows = n <= 6 ? 1 : Math.ceil(n / 7), out: { home: number; row: number }[] = []
  for (let row = 0; row < rows; row++) {
    const here = Math.floor(n / rows) + (row < n % rows ? 1 : 0), gap = Math.min(230, 940 / Math.max(1, here - 1)), shift = row % 2 ? Math.min(gap, 150) * 0.42 : 0
    for (let i = 0; i < here; i++) out.push({ row, home: W / 2 + (i - (here - 1) / 2) * gap * (rows > 1 ? 0.92 : 1) + shift })
  }
  return out
} }

/** In each other's arms: one hand up, held, and the other round the back. */
const sway = (side: number): HumanPose => ({ ...rest(), lean: 5 * side, head: -4 * side, hipDx: 5 * side, armF: { a: 66, b: 24 }, armB: { a: 48, b: 40 }, footF: { x: 6 + 6 * side, y: side > 0 ? 6 : 0, pitch: 0 }, footB: { x: -10 + 4 * side, y: side < 0 ? 6 : 0, pitch: 0 } })
/** left: s until it is her turn (listening). beat: which way they sway now; lift: px they hop with a stroke. */
export function drawCouples(p: Pen, o: View, left: number, beat: number, lift: number) {
  const f = stepCrowd(o, left, PLAN)
  const who = (kind: "m" | "f", look: number, x: number, foot: number, flip: boolean, pose: [string, () => HumanPose], cross: boolean, alpha = 1) => {
    const i = kind === "m" ? look % 5 : (look * 2 + Math.floor(look / 5)) % 5
    p.person(`clave-${kind}${i}`, (kind === "m" ? MEN : WOMEN)[i], x, foot, { tall: TALL[kind], flip, alpha, pose, ...(cross ? { face: { mood: "angry" } } : {}) })
  }
  // every picture they will need, asked for before they are on the floor
  if (!f.warm) {
    f.warm = true
    for (let look = 0; look < Math.min(5, f.n); look++) for (const kind of ["m", "f"] as const) for (const cross of [false, true]) {
      for (let k = 0; k < RUN_STEPS; k++) who(kind, look, 0, 0, false, [`r${k}`, () => running(k)], cross, 0)
      for (const b of [-1, 1]) if (cross) who(kind, look, 0, 0, false, [`t${b}`, () => temper(b > 0)], true, 0); else who(kind, look, 0, 0, false, [`s${b}`, () => sway(b)], false, 0)
    }
  }
  const cycle = runCycle(TALL.m)
  for (const c of [...f.members].sort((a, b) => b.row - a.row)) {
    if (c.mode === "away") continue
    const foot = FLOOR - c.row * 20
    if (c.mode === "set") {
      const b = c.look % 2 ? -beat : beat
      p.oval(c.x, foot, 62, 8, "#3a1626", 0.28)
      who("m", c.look, c.x - 24, foot - lift, false, [`s${b}`, () => sway(b)], false)
      who("f", c.look, c.x + 24, foot - lift, true, [`s${-b}`, () => sway(-b)], false)
      continue
    }
    if (c.mode === "mad") {
      // they let go of each other, throw their arms up and stamp
      const up = c.t < TEMPER * 0.55, apart = 24 + 16 * Math.min(1, c.t / 0.18), hop = hopOf(c.t, 14, 0.24), b = up ? 1 : -1
      p.oval(c.x, foot, 70, 8, "#3a1626", 0.28)
      who("m", c.look, c.x - apart, foot - hop, false, [`t${b}`, () => temper(up)], true)
      who("f", c.look, c.x + apart, foot - hop, true, [`t${b}`, () => temper(up)], true)
      continue
    }
    const dir = c.mode === "in" ? -c.side : c.side, gap = 40, near = c.mode === "in" ? Math.min(1, Math.abs(c.x - c.home) / 90) : Math.min(1, c.t / 0.2), apart = c.mode === "in" ? 24 + (gap - 24) * near : 40
    ;(["m", "f"] as const).forEach((kind, i) => {
      const x = c.x + (i ? apart : -apart), k = Math.floor(((c.run / cycle + i * 0.4) % 1) * RUN_STEPS)
      p.oval(x, foot, 30, 6, "#3a1626", 0.24)
      who(kind, c.look, x, foot, dir < 0, [`r${k}`, () => running(k)], c.mode === "off")
    })
  }
}
