// Visual remains are local to each world. They are never targets, colliders or network entities.
import { normalizeEnemyVisuals } from '../chicken/enemy-visuals'
import type { Box, Target } from './combat'
import { ZOMBIE_TIMES } from './enemies'
import { floorUnder, UNDEAD_GRAVITY, type UndeadState } from './undead'

export function robotDamage(hp: number, maxHp: number) {
  return hp >= maxHp ? 0 : hp * 3 > maxHp * 2 ? 1 : hp * 3 > maxHp ? 2 : 3
}

type Particle = { x: number; y: number; vx: number; vy: number; size: number; color: string; age: number; resting: boolean }
type Remains = { body: Target; age: number }
type Field = (x: number, y: number) => number
const normal = () => 1
const metal = ['#545963', '#9298a3', '#c1c7cc', '#727887', '#343943']
const blood = ['#811329', '#ba1932', '#e43943', '#9f0f22']

// Keep bursts independent of gameplay randomness, even when the effects are turned off.
function randomFor(t: Target) {
  let seed = ((t.net ?? t.id) + Math.round(t.hp * 31)) | 0
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296 }
}

export class EnemyEffects {
  settings = normalizeEnemyVisuals()
  pieces: Particle[] = []
  drops: Particle[] = []
  bodies: Remains[] = []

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

  bleed(t: Target, x = t.x, y = t.y - t.h * 0.63, push = 0) {
    if (!this.settings.spray) return
    const rand = randomFor(t), dir = Math.sign(push) || -t.face
    const count = Math.ceil(this.settings.spray * 14 / 100)
    // Some hits (e.g. explosions) originate outside the figure.
    x = Math.max(t.x - t.w * 0.35, Math.min(t.x + t.w * 0.35, x))
    y = Math.max(t.y - t.h * 0.9, Math.min(t.y - t.h * 0.15, y))
    for (let i = 0; i < count; i++) {
      const speed = (85 + rand() * 230) * (0.7 + this.settings.spray * 0.003)
      this.drops.push({
        x, y, vx: dir * speed * (0.35 + rand() * 0.7), vy: -speed * (0.15 + rand()) + 30,
        size: 1.4 + rand() * 2.3, color: blood[i % blood.length], age: 0, resting: false,
      })
    }
    if (this.drops.length > 560) this.drops.splice(0, this.drops.length - 560)
  }

  rest(t: Target) {
    if (!this.settings.bodySeconds) return
    this.bodies.push({ body: { ...t, animT: ZOMBIE_TIMES.dead, flash: 0, stun: 0, shock: undefined, blast: undefined }, age: 0 })
    if (this.bodies.length > 200) this.bodies.shift()
  }

  step(dt: number, boxes: Box[], groundY: number, gravity: Field = normal, time: Field = normal) {
    if (!this.bodies.length && !this.pieces.length && !this.drops.length) return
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
              if (!scrap) continue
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
  }
}
