// The windows of a house of the style "Rua alemã": their frames of wood with a transom, their curtains, who and what is
// seen behind the lit ones, the sills one stands on and the shutters. Every shape of all the windows of a house goes in
// the same few paths.
import { mix } from "@/lib/pigchicken/sky"
import type { HouseParams } from "@/lib/pigchicken/houses"
import { box, dot, many, n1, oval, poly, rnd } from "../art-kit"
import { inset, opening, rectOf, tuft, type Front, type Ink, type Pane } from "./town-parts"

const each = (panes: Pane[], one: (o: Pane) => string) => panes.map(one).join(" ")
const mid = (o: Pane) => (o.l + o.r) / 2, wide = (o: Pane) => o.r - o.l, tall = (o: Pane) => o.b - o.t

/** What is behind the glass, dark against the light: its foot on the sill. */
function shadowOf(o: Pane, seed: number) {
  const w = wide(o), x = o.l + w * (0.34 + rnd(seed + o.i, 6) * 0.32), y = o.b - 3, k = Math.min(1.15, w / 46), kind = Math.floor(rnd(seed + o.i, 5) * 9), s = (v: number) => n1(v * k)
  if (kind === 0) return `${oval(x, y - 10 * k, 8 * k, 10 * k)} ${dot(x + 1 * k, y - 23 * k, 6 * k)} M${n1(x - 4 * k)} ${n1(y - 26 * k)} l${s(1)} ${s(-7)} l${s(4)} ${s(4)} Z M${n1(x + 6 * k)} ${n1(y - 26 * k)} l${s(-1)} ${s(-7)} l${s(-4)} ${s(4)} Z M${n1(x - 7 * k)} ${n1(y)} q${s(-13)} ${s(-1)} ${s(-10)} ${s(-15)} l${s(3)} ${s(1)} q${s(-2)} ${s(9)} ${s(8)} ${s(9)} Z`
  if (kind === 1) return `${poly([[x - 7 * k, y - 11 * k], [x + 7 * k, y - 11 * k], [x + 5 * k, y], [x - 5 * k, y]])} ${tuft(x, y - 10 * k, 19 * k, seed + o.i, 8)}`
  if (kind === 2) return `${box(x - 1 * k, y - 26 * k, x + 1 * k, y)} ${poly([[x - 6 * k, y - 40 * k], [x + 6 * k, y - 40 * k], [x + 12 * k, y - 25 * k], [x - 12 * k, y - 25 * k]])} ${box(x - 7 * k, y - 3 * k, x + 7 * k, y)}`
  // somebody at the window
  if (kind === 3) return `${dot(x, y - 38 * k, 8.5 * k)} M${n1(x - 17 * k)} ${n1(y)} q${s(-1)} ${s(-26)} ${s(17)} ${s(-28)} q${s(18)} ${s(2)} ${s(17)} ${s(28)} Z`
  // one of the others: the head to a side, the arms before it
  if (kind === 4) return `${oval(x - 3 * k, y - 40 * k, 8 * k, 9.5 * k)} M${n1(x - 9 * k)} ${n1(y - 47 * k)} l${s(3)} ${s(-6)} l${s(3)} ${s(4)} l${s(3)} ${s(-5)} l${s(3)} ${s(6)} Z M${n1(x - 15 * k)} ${n1(y)} q${s(-2)} ${s(-28)} ${s(12)} ${s(-31)} q${s(9)} ${s(0)} ${s(12)} ${s(6)} l${s(17)} ${s(-7)} l${s(3)} ${s(3)} l${s(-1)} ${s(4)} l${s(-16)} ${s(8)} q${s(3)} ${s(9)} ${s(3)} ${s(17)} Z`
  return ""
}

export function Windows({ f, ink, house, panes }: { f: Front; ink: Ink; house: HouseParams; panes: Pane[] }) {
  if (!panes.length) return null
  const { texture, seed } = f, lit = panes.filter(o => o.lit), dark = panes.filter(o => !o.lit), glass = (o: Pane) => inset(o, 3.5, 3.5, 2.5)
  const bar = (o: Pane) => o.t + tall(o) * (o.arch ? 0.4 : 0.3), modern = texture === "smooth"
  const low = lit.filter(o => rnd(seed + o.i, 4) < 0.36), blind = panes.filter(o => modern && rnd(seed + o.i, 7) < 0.4), flowers = panes.filter(o => o.i < 40 && rnd(seed + o.i, 8) < 0.26 && !(f.balcony && o.b > f.balcony.y - 8))
  const doors = f.balcony ? panes.filter(o => o.b > f.balcony!.y - 8 && o.i < 40) : [], silled = panes.filter(o => !doors.includes(o))
  const shuttered = house.shutters && !modern ? panes.filter(o => o.i < 40 && !doors.includes(o)) : [], leaf = Math.min(15, wide(panes[0]) * 0.34)
  const brick = texture === "brick", stone = texture === "stone"
  return <>
    {/* what frames them on the wall */}
    <path d={each(panes, o => brick
      ? poly([[o.l - 7, o.t - 12], [o.r + 7, o.t - 12], [o.r + 3, o.t + 2], [o.l - 3, o.t + 2]])
      : modern ? rectOf({ l: o.l - 3, t: o.t - 3, r: o.r + 3, b: o.b + 1 })
      : opening({ l: o.l - 6, t: o.t - 6, r: o.r + 6, b: o.b + 1 }, o.arch))} fill={brick ? ink.trimShade : ink.trim} />
    {brick && <path d={each(panes, o => many(5, i => `M${n1(o.l - 4 + i * (wide(o) + 8) / 4)} ${n1(o.t - 12)} V${n1(o.t + 1)}`))} stroke={ink.wallDark} strokeOpacity=".4" strokeWidth="1" />}
    {stone && <>
      <path d={each(panes, o => o.i % 2 ? `M${n1(o.l - 9)} ${n1(o.t - 8)} Q${n1(mid(o))} ${n1(o.t - 26)} ${n1(o.r + 9)} ${n1(o.t - 8)} Z` : poly([[o.l - 9, o.t - 8], [mid(o), o.t - 21], [o.r + 9, o.t - 8]]))} fill={ink.trim} />
      <path d={each(panes, o => o.i % 2 ? `M${n1(o.l - 2)} ${n1(o.t - 9.5)} Q${n1(mid(o))} ${n1(o.t - 20)} ${n1(o.r + 2)} ${n1(o.t - 9.5)} Z` : poly([[o.l - 1, o.t - 9.5], [mid(o), o.t - 17.5], [o.r + 1, o.t - 9.5]]))} fill={ink.trimDark} opacity=".6" />
      <path d={each(panes, o => box(o.l - 10, o.t - 9, o.r + 10, o.t - 5))} fill={ink.trimLight} />
    </>}
    <path d={each(panes, o => opening(o, o.arch))} fill="#1a1523" />
    {/* the glass */}
    <path d={each(dark, o => opening(glass(o), o.arch))} fill="#28304f" /><path d={each(dark, o => { const g = glass(o), k = (g.r - g.l) * 0.36; return poly([[g.l + k, g.t], [g.l + k * 1.9, g.t], [g.l + k * 0.8, g.b], [g.l, g.b], [g.l, g.t + (g.b - g.t) * 0.62]]) })} fill="#6f7fb4" opacity=".26" />
    <path d={each(dark, o => { const g = glass(o); return box(g.l, g.t + (g.b - g.t) * 0.7, g.r, g.b) })} fill="#0f1122" opacity=".32" />
    <path d={each(lit, o => opening(glass(o), o.arch))} fill="#ffc874" /><path d={each(low, o => opening(glass(o), o.arch))} fill="#e79c50" />
    {[0.47, 0.36, 0.25].map(k => <path key={k} d={each(lit, o => { const g = glass(o); return oval(mid(o), g.t + (g.b - g.t) * 0.46, (g.r - g.l) * k, (g.b - g.t) * k) })} fill="#fff0c2" opacity=".2" />)}
    <path d={each(lit, o => shadowOf(o, seed))} fill="#4a2a35" opacity=".88" />
    {/* the curtains: two at the sides, and lace over the lower half of some */}
    <path d={each(panes.filter(o => rnd(seed + o.i, 3) < 0.8), o => { const g = glass(o), k = (g.r - g.l) * 0.27, y = g.t + (g.b - g.t) * 0.72; return `M${n1(g.l)} ${n1(g.t)} h${n1(k * 1.3)} Q${n1(g.l + k * 1.1)} ${n1(y - 14)} ${n1(g.l + k * 0.42)} ${n1(y)} L${n1(g.l + k * 0.62)} ${n1(g.b)} H${n1(g.l)} Z M${n1(g.r)} ${n1(g.t)} h${n1(-k * 1.3)} Q${n1(g.r - k * 1.1)} ${n1(y - 14)} ${n1(g.r - k * 0.42)} ${n1(y)} L${n1(g.r - k * 0.62)} ${n1(g.b)} H${n1(g.r)} Z` })} fill="#fff3da" opacity={lit.length ? 0.55 : 0.2} />
    <path d={each(lit.filter(o => rnd(seed + o.i, 5) > 0.62), o => { const g = glass(o), y = g.t + (g.b - g.t) * 0.56, n = 5, k = (g.r - g.l) / n; return `M${n1(g.l)} ${n1(y)} H${n1(g.r)} V${n1(g.b - 6)} ${many(n, () => `q${n1(-k / 2)} 6 ${n1(-k)} 0`)} Z` })} fill="#fff4dc" opacity=".42" />
    {/* a roller shutter let down halfway */}
    {blind.length > 0 && <><path d={each(blind, o => { const g = glass(o), y = g.t + (g.b - g.t) * (0.25 + rnd(seed + o.i, 11) * 0.5); return box(g.l, g.t, g.r, y) })} fill={ink.trimShade} /><path d={each(blind, o => { const g = glass(o), y = (g.b - g.t) * (0.25 + rnd(seed + o.i, 11) * 0.5); return many(Math.floor(y / 5), i => `M${n1(g.l)} ${n1(g.t + 4 + i * 5)} H${n1(g.r)}`) })} stroke={ink.wallDark} strokeOpacity=".45" strokeWidth="1.2" /></>}
    {/* the frame */}
    <path d={each(panes, o => modern ? `M${n1(o.l + wide(o) * 0.36)} ${n1(o.t + 2)} V${n1(o.b - 2)}` : `M${n1(mid(o))} ${n1(o.arch ? o.t + 3 : o.t + 2)} V${n1(o.b - 2)} M${n1(o.l + 2)} ${n1(bar(o))} H${n1(o.r - 2)}`)} stroke="#efe6d4" strokeWidth="3" />
    <path d={each(panes, o => opening(inset(o, 2.2, 2.2, 1.6), o.arch))} fill="none" stroke="#efe6d4" strokeWidth="3" /><path d={each(panes, o => `M${n1(o.l + 0.7)} ${n1(o.b)} V${n1(o.t + (o.arch ? wide(o) / 2 : 1))}`)} stroke="#120e1b" strokeOpacity=".55" strokeWidth="1.8" />
    {/* the shutters */}
    {shuttered.length > 0 && <>
      <path d={each(shuttered, o => box(o.l - leaf - 5, o.t - 3, o.l - 5, o.b) + box(o.r + 5, o.t - 3, o.r + leaf + 5, o.b))} fill={ink.door} />
      <path d={each(shuttered, o => many(Math.floor(tall(o) / 5.5) - 1, i => { const y = n1(o.t + 5 + i * 5.5); return `M${n1(o.l - leaf - 2.5)} ${y} h${n1(leaf - 5)} M${n1(o.r + 7.5)} ${y} h${n1(leaf - 5)}` }))} stroke={ink.doorDark} strokeWidth="1.7" />
      <path d={each(shuttered, o => `M${n1(o.l - leaf - 4.3)} ${n1(o.b)} V${n1(o.t - 2.2)} h${n1(leaf - 1.4)} M${n1(o.r + 5.7)} ${n1(o.b)} V${n1(o.t - 2.2)} h${n1(leaf - 1.4)}`)} fill="none" stroke={ink.doorLight} strokeWidth="1.5" />
    </>}
    {/* the sills, and the flowers on some */}
    <path d={each(silled, o => box(o.l - 6, o.b + 5, o.r + 6, o.b + 11))} fill="#130f1c" opacity=".3" /><path d={each(silled, o => box(o.l - 9, o.b, o.r + 9, o.b + 5.5))} fill={ink.trimDark} /><path d={each(silled, o => box(o.l - 9, o.b - 0.6, o.r + 9, o.b + 2.6))} fill={ink.trimLight} />
    {flowers.length > 0 && <>
      <path d={each(flowers, o => many(4, i => tuft(o.l + 7 + i * (wide(o) - 14) / 3, o.b - 9, 11, seed + o.i * 4 + i, 6)))} fill="#4c7a58" />
      <path d={each(flowers, o => many(6, i => dot(o.l + 5 + i * (wide(o) - 10) / 5, o.b - 14 - rnd(o.i, i) * 5, 2.4)))} fill={mix(ink.door, "#ff8f7a", 0.7)} />
      <path d={each(flowers, o => box(o.l - 1, o.b - 10, o.r + 1, o.b))} fill={mix(ink.door, "#7a4a34", 0.4)} /><path d={each(flowers, o => box(o.l - 1, o.b - 10, o.r + 1, o.b - 8))} fill={mix(ink.door, "#e2b088", 0.5)} />
    </>}
  </>
}
