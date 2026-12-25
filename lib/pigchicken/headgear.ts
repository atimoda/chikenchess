// Hats, helmets and glasses knocked off a head (docs/mechanics/patio/headshot.md): what each one looks like whole and
// broken, and its flight: an arc, a random spin, the slide on the ground and the time it stays there. Local decoration:
// never a target, a collider or an item to pick up.
import { ACCESSORIES } from '../chicken/accessories'
import { hatMarks, lensMarks } from '../chicken/gear-wear'
import { gearHits, gearShield, normalizeHeadGear, type GearKind } from '../chicken/head-gear'
import { HUMAN_PARTS, hairCap } from '../chicken/humanoid'
import type { Box } from './combat'
import { floorUnder, UNDEAD_GRAVITY } from './undead'

/**
 * A piece of headwear: `hat:<id>` and `glasses:<id>` from the Vestiário, or `comb:<id>`, the cap that comes with a
 * person's hair. svg: as it leaves the head, with the last shots on it; box: its art's view; mid: the
 * point it spins around; foot: how far under it the ground is; low: both once it is broken and flat.
 */
export type GearArt = { kind: GearKind; svg: string; broken: string; box: [number, number, number, number]; mid: [number, number]; foot: number; low: { mid: [number, number]; foot: number } }
const HELMETS: ReadonlySet<string> = new Set(['helmet'])
/** The hair's caps are drawn with the head's radius as 1; a hat, about this many units to the same head. */
const HAT_UNITS = 24

// split down the middle along a jagged line, the two halves apart; a soft hat is flattened too
function halves(svg: string, [x, y, w, h]: [number, number, number, number], cut: number, base: number, k: number, soft: boolean) {
  const zig = [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1].map((u, i) => [cut + (i % 2 ? 3 : -3) * k, y + h * u] as const)
  const line = zig.map(p => p.join(' ')).join('L')
  const half = (side: -1 | 1, id: string) => `<clipPath id="${id}"><path d="M${line}L${side < 0 ? x : x + w} ${y + h}L${side < 0 ? x : x + w} ${y}Z"/></clipPath>` +
    `<g transform="translate(${side * 3.4 * k} 0) rotate(${side * 13} ${cut + side * 12 * k} ${base})"><g clip-path="url(#${id})">${svg}</g></g>`
  return `<g transform="translate(0 ${base}) scale(1.06 ${soft ? 0.58 : 0.86}) translate(0 ${-base})">${half(-1, 'l')}${half(1, 'r')}</g>`
}

const arts = new Map<string, GearArt | null>()
function make(id: string): GearArt | null {
  const [slot, name] = id.split(':')
  if (slot === 'hat') {
    const a = ACCESSORIES.hat.find(h => h.id === name)
    if (!a) return null
    const box: GearArt['box'] = [-46, -52, 92, 68], kind: GearKind = HELMETS.has(name) ? 'helmet' : 'hat'
    return { kind, svg: a.svg + hatMarks(kind === 'helmet' ? 3 : 1), broken: halves(a.svg + hatMarks(2), box, 0, 4, 1, kind === 'hat'), box, mid: [0, -12], foot: 15, low: kind === 'hat' ? { mid: [0, -5], foot: 10 } : { mid: [0, -8], foot: 12 } }
  }
  if (slot === 'glasses') {
    const a = ACCESSORIES.glasses.find(g => g.id === name)
    if (!a) return null
    const box: GearArt['box'] = [-50, -30, 100, 72]
    const cracked = (n: number) => `${a.svg}<g transform="translate(-13 0)">${lensMarks(n)}</g>`
    return { kind: 'glasses', svg: cracked(1), broken: halves(cracked(3), box, 1, 10, 1, false), box, mid: [0, 0], foot: 10, low: { mid: [0, 0], foot: 9 } }
  }
  if (slot === 'comb') {
    const hair = HUMAN_PARTS.find(p => p.slot === 'comb' && p.id === name)?.variant.human?.hair, svg = hair && hairCap(hair, 1)
    if (!svg) return null
    const box: GearArt['box'] = [-2.1, -2, 4.2, 2.8], k = 1 / HAT_UNITS
    return { kind: 'hat', svg, broken: halves(hairCap(hair, 2)!, box, 0, -0.35, k, true), box, mid: [0, -0.85], foot: 0.5, low: { mid: [0, -0.5], foot: 0.33 } }
  }
  return null
}
/** What a piece looks like (null: no such piece). */
export function gearArt(id: string): GearArt | null {
  let a = arts.get(id)
  if (a === undefined) { a = make(id); if (arts.size > 200) arts.clear(); arts.set(id, a) }
  return a
}

/** k: its size (px per unit of its art); a: its angle (rad); age: s since it broke on the ground. */
export type GearPiece = { id: string; x: number; y: number; vx: number; vy: number; a: number; spin: number; k: number; face: number; broken: boolean; sliding: boolean; age: number }
/** A piece as it leaves the head: where, its size and side, and the way the shot was going (-1 or 1). */
export type GearOff = { id: string; x: number; y: number; k: number; face: number; dir: number }

const MAX_PIECES = 60
// what is left of the sideways speed when it hits the ground, and how it stops there (px/s²)
const LAND_KEEP = 0.62, SLIDE = 420
type Field = (x: number, y: number) => number
const normal = () => 1

export class Headgear {
  settings = normalizeHeadGear()
  pieces: GearPiece[] = []

  kind(id: string) { return gearArt(id)?.kind ?? 'hat' }
  hits(id: string) { const a = gearArt(id); return a ? gearHits(this.settings, a.kind) : 0 }
  shield(id: string) { const a = gearArt(id); return a ? gearShield(this.settings, a.kind) : 0 }

  /** It flies off the head: up and away in an arc, against the shot (or along with it), spinning its own way each time. */
  fly(o: GearOff, rand: () => number = Math.random) {
    if (!gearArt(o.id)) return
    const away = (Math.sign(o.dir) || 1) * (this.settings.flyWith ? 1 : -1)
    this.pieces.push({
      id: o.id, x: o.x, y: o.y, k: o.k, face: o.face < 0 ? -1 : 1, vx: away * (150 + rand() * 170), vy: -(330 + rand() * 190),
      a: 0, spin: (rand() < 0.5 ? -1 : 1) * (6 + rand() * 13), broken: false, sliding: false, age: 0,
    })
    if (this.pieces.length > MAX_PIECES) this.pieces.shift()
  }

  /** landed: called as each one smashes on the ground. */
  step(dt: number, boxes: Box[], groundY: number, gravity: Field = normal, time: Field = normal, landed?: (p: GearPiece) => void) {
    if (!this.pieces.length) return
    const env = { boxes, groundY }
    this.pieces = this.pieces.filter(p => {
      const art = gearArt(p.id)!, foot = (p.broken ? art.low : art).foot * p.k, d = dt * time(p.x, p.y)
      if (p.broken) p.age += dt
      if (p.broken && p.age >= this.settings.groundSeconds) return false
      if (p.sliding) {
        p.vx = Math.sign(p.vx) * Math.max(0, Math.abs(p.vx) - SLIDE * d)
        p.x += p.vx * d
        // it lies down on its nearest side while it drags
        const flat = Math.round(p.a / Math.PI) * Math.PI
        p.a += (flat - p.a) * Math.min(1, d * 14)
        // off the edge of a platform, or the platform gone: it falls again
        if (floorUnder(env, p.x, p.y + foot) > p.y + foot + 2) p.sliding = false
        return true
      }
      const prev = p.y + foot
      p.vy += UNDEAD_GRAVITY * gravity(p.x, p.y) * d
      p.x += p.vx * d; p.y += p.vy * d; p.a += p.spin * d
      if (p.vy < 0) return p.y < groundY + 4000
      const floor = floorUnder(env, p.x, prev)
      if (p.y + foot < floor) return true
      p.y = floor - art.low.foot * p.k; p.vy = 0; p.vx *= LAND_KEEP; p.spin *= 0.4; p.sliding = true
      if (!p.broken) { p.broken = true; landed?.(p) }
      return true
    })
  }
}
