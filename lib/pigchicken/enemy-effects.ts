// What a blow leaves behind: a robot's scrap, blood, feathers, a zombie's body. Local to each world: never targets,
// colliders or network entities.
import { normalizeEnemyVisuals } from '../chicken/enemy-visuals'
import type { Box, Target } from './combat'
import { ZOMBIE_TIMES } from './enemies'
import { BLOOD, howMuch, type Hurt, type HurtSkin } from './hurt-spray'
import { floorUnder, UNDEAD_GRAVITY, type UndeadState } from './undead'

export function robotDamage(hp: number, maxHp: number) {
  return hp >= maxHp ? 0 : hp * 3 > maxHp * 2 ? 1 : hp * 3 > maxHp ? 2 : 3
}

/** A feather in the air (`vane`: 0 a long one, 1 a curled one, 2 down), then lying where it fell. */
export type Feather = { x: number; y: number; vx: number; vy: number; size: number; vane: 0 | 1 | 2; color: string; angle: number; spin: number; roll: number; rock: number; sway: number; fall: number; age: number; stays: number; resting: boolean }
type Stain = { x: number; y: number; w: number; color: string; age: number }
type Particle = { x: number; y: number; vx: number; vy: number; size: number; color: string; age: number; resting: boolean }
type Remains = { body: Target; age: number }
type Field = (x: number, y: number) => number
const normal = () => 1
const metal = ['#545963', '#9298a3', '#c1c7cc', '#727887', '#343943']
const FEATHERS = 260, DROPS = 560, STAINS = 140
/** How long a feather and a stain stay on the floor, and how long they take to go (s). */
export const FEATHER_FADES = .7, STAIN_LASTS = 6, STAIN_FADES = 1.6

// Keep bursts independent of gameplay randomness, even when the effects are turned off.
function randomFor(t: Target) {
  let seed = ((t.net ?? t.id) + Math.round(t.hp * 31)) | 0
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296 }
}

export class EnemyEffects {
  settings = normalizeEnemyVisuals()
  pieces: Particle[] = []
  drops: Particle[] = []
  stains: Stain[] = []
  feathers: Feather[] = []
  bodies: Remains[] = []
  // (a sequence of its own: what flies never moves the game's own dice)
  private seed = 20251
  private rand = () => { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return (this.seed >>> 0) / 4294967296 }

  shatter(t: Target) {
    const u = t.data as UndeadState
    if (u.bird) return
    const rand = randomFor(t), cos = Math.cos(u.angle), sin = Math.sin(u.angle)
    const cy = t.y - (t.h * Math.abs(cos) + t.w * Math.abs(sin)) / 2
    const size = Math.max(2, Math.min(8, Math.round(t.w / 11)))
    // Start the fragments inside the rotated silhouette. Two red pixels come from the eyes.
    for (let i = 0; i < 36; i++) {
      const dx = i < 2 ? (i ? -1 : 1) * 0.15 : rand() * 0.86 - 0.43
      const dy = i < 2 ? -0.08 : (rand() - 0.5) * (0.9 - Math.abs(dx) * 0.6)
      const x = dx * t.w * cos - dy * t.h * sin, y = dy * t.h * cos + dx * t.w * sin
      this.pieces.push({
        x: t.x + x, y: Math.min(t.y, cy + y), vx: x * 5 + (rand() - 0.5) * 310, vy: -85 - rand() * 315,
        size: i < 2 ? size : size * (0.65 + rand() * 0.7), color: i < 2 ? '#db3940' : metal[Math.floor(rand() * metal.length)],
        age: 0, resting: false,
      })
    }
    if (this.pieces.length > 7200) this.pieces.splice(0, this.pieces.length - 7200)
  }

  /** What a blow takes off somebody, from (x, y) on the way it went. `size`: against a chicken's; `more`: times the
   * usual (a shot in the head). How much of it flies is the Boneco editor's (Vestiário → Boneco → Inimigos). */
  spill(skin: HurtSkin, hurt: Hurt, x: number, y: number, { size = 1, more = 1 } = {}) {
    const plumes = skin.spill === 'feathers', set = (plumes ? this.settings.feathers : this.settings.spray) / 100
    const n = howMuch(skin, hurt, more * set, this.rand()), { rand } = this, hard = 0.75 + Math.min(1, hurt.share) * 0.6
    const color = () => skin.colors[Math.floor(rand() ** 1.4 * skin.colors.length)]
    for (let i = 0; i < n; i++) {
      // most of it goes on with the blow, some straight up, a little back
      const side = hurt.dir ? (rand() < 0.86 ? hurt.dir : -hurt.dir * 0.5) : rand() < 0.5 ? -1 : 1
      if (!plumes) {
        const speed = (85 + rand() * 230) * hard
        this.drops.push({ x: x + (rand() - 0.5) * 8 * size, y: y + (rand() - 0.5) * 10 * size, vx: side * speed * (0.35 + rand() * 0.7), vy: -speed * (0.15 + rand()) + 30, size: (1.4 + rand() * 2.3) * Math.sqrt(size), color: color(), age: 0, resting: false })
        continue
      }
      const speed = (150 + rand() * 330) * hard * Math.sqrt(size), up = (0.12 + rand() * 1.2), r = rand(), vane = r < 0.5 ? 0 : r < 0.78 ? 1 : 2
      this.feathers.push({
        x: x + (rand() - 0.5) * 22 * size, y: y + (rand() - 0.5) * 30 * size, vx: side * speed * Math.cos(up), vy: -speed * Math.sin(up), vane,
        size: (vane === 2 ? 6 + rand() * 4 : 13 + rand() * 9) * size, color: color(), angle: rand() * 6.28, spin: (rand() - 0.5) * 26, roll: rand() * 6.28,
        rock: rand() * 6.28, sway: 3.2 + rand() * 2.2, fall: vane === 2 ? 34 + rand() * 18 : 62 + rand() * 40, age: 0, stays: 1.6 + rand() * 2.4, resting: false,
      })
    }
    if (this.drops.length > DROPS) this.drops.splice(0, this.drops.length - DROPS)
    if (this.feathers.length > FEATHERS) this.feathers.splice(0, this.feathers.length - FEATHERS)
  }

  /** A zombie's blood, out of where it was hit. */
  bleed(t: Target, hurt: Hurt, x = t.x, y = t.y - t.h * 0.63, more = 1) {
    // Some hits (e.g. explosions) originate outside the figure.
    x = Math.max(t.x - t.w * 0.35, Math.min(t.x + t.w * 0.35, x))
    y = Math.max(t.y - t.h * 0.9, Math.min(t.y - t.h * 0.15, y))
    this.spill(BLOOD, hurt.dir ? hurt : { ...hurt, dir: -t.face }, x, y, { more })
  }

  rest(t: Target) {
    if (!this.settings.bodySeconds) return
    this.bodies.push({ body: { ...t, animT: ZOMBIE_TIMES.dead, flash: 0, stun: 0, shock: undefined, blast: undefined }, age: 0 })
    if (this.bodies.length > 200) this.bodies.shift()
  }

  step(dt: number, boxes: Box[], groundY: number, gravity: Field = normal, time: Field = normal) {
    if (!this.bodies.length && !this.pieces.length && !this.drops.length && !this.feathers.length && !this.stains.length) return
    const env = { boxes, groundY }
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i]
      b.age += dt
      if (b.age >= this.settings.bodySeconds) this.bodies.splice(i, 1)
    }
    for (const list of [this.pieces, this.drops]) {
      const scrap = list === this.pieces
      let kept = 0
      for (const p of list) {
        const elapsed = p.resting ? dt : dt * time(p.x, p.y)
        p.age += elapsed
        if (!p.resting) {
          const prev = p.y
          const acceleration = UNDEAD_GRAVITY * gravity(p.x, p.y) * elapsed
          p.vy += acceleration
          p.x += p.vx * elapsed
          p.y += p.vy * elapsed
          if (p.vy >= 0) {
            const floor = floorUnder(env, p.x, prev)
            if (p.y >= floor) {
              // a drop that lands leaves its mark, for as long as there are pools
              if (!scrap) { if (this.settings.pool && p.size > 2) this.stains.push({ x: p.x, y: floor, w: p.size * (1.5 + Math.min(2, Math.abs(p.vx) / 160)), color: p.color, age: 0 }); continue }
              p.y = floor
              // A bounce shorter than a frame must settle even in high-gravity zones.
              if (p.vy > Math.max(120, acceleration * 2)) { p.vy *= -0.3; p.vx *= 0.52 }
              else { p.resting = true; p.vx = p.vy = p.age = 0 }
            }
          }
        }
        if (p.resting ? p.age >= this.settings.debrisSeconds : p.age > (scrap ? 30 : 0.85)) continue
        list[kept++] = p
      }
      list.length = kept
    }
    for (const m of this.stains) m.age += dt
    while (this.stains.length > STAINS || (this.stains.length && this.stains[0].age > STAIN_LASTS)) this.stains.shift()
    this.drift(dt, env, gravity, time)
  }

  // a feather leaves fast and tumbling; the air stops it at once, and it comes down rocking from side to side
  private drift(dt: number, env: { boxes: Box[]; groundY: number }, gravity: Field, time: Field) {
    let kept = 0
    for (const f of this.feathers) {
      const slow = dt * time(f.x, f.y)
      f.age += f.resting ? dt : slow
      if (!f.resting) {
        const air = Math.exp(-slow * 4.6), calm = Math.min(1, f.age / 0.7), prev = f.y, pull = f.fall * gravity(f.x, f.y)
        f.vx *= air; f.vy = f.vy * air + pull * (1 - air); f.spin *= air
        f.rock += f.sway * slow
        const swing = Math.cos(f.rock)
        f.x += (f.vx + swing * f.fall * 0.9 * calm) * slow
        f.y += (f.vy - Math.abs(swing) * pull * 0.45 * calm) * slow
        // (lying on the air: the quill a little lower on the side it swings to)
        f.angle += f.spin * slow + (Math.sin(f.rock) * 0.75 - Math.sin(f.angle) * Math.cos(f.angle)) * calm * Math.min(1, slow * 4)
        f.roll += (Math.abs(f.spin) * 0.8 + 1.6) * slow
        if (f.vy > 0) { const floor = floorUnder(env, f.x, prev); if (f.y >= floor) { f.y = floor; f.resting = true; f.age = 0 } }
      }
      if (f.resting ? f.age > f.stays + FEATHER_FADES : f.age > 14) continue
      this.feathers[kept++] = f
    }
    this.feathers.length = kept
  }
}
