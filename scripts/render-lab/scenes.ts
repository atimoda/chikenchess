// The lab's situations: what happens in them is worked out once, the same way for both technologies, from a fixed seed.
// Drawing never changes it.
import { BLOOD, type HurtSkin } from "@/lib/pigchicken/hurt-spray"
import type { Combat, Target } from "@/lib/pigchicken/combat"
import { ALIEN_COLORS, ALIEN_FRAMES, ALIEN_PIXEL, ZOMBIE_TIMES } from "@/lib/pigchicken/enemies"
import { EnemyEffects } from "@/lib/pigchicken/enemy-effects"
import { RAIN_PLANES } from "@/lib/pigchicken/weather"
import { MUSIC_BAR } from "@/lib/pigchicken/note-force"
import { hordeSize, rollHordeBody, type HordeBody } from "@/lib/chicken/humanoid-horde"
import { lookTargets } from "@/components/pigchicken/draw/creatures"
import type { Drop } from "@/components/pigchicken/draw/weather"

export type SceneId = "horde" | "blood" | "notes" | "aliens" | "rain" | "street" | "zoom" | "all" | "dolls"
/** load: what the slider counts (none: always the same scene); top: where the search for the limit stops;
    tuned: today's technology has something to gain here (stage.ts). */
export type SceneDef = { id: SceneId; name: string; note: string; load?: { unit: string; start: number; min: number; max: number; top: number }; street?: boolean; tuned?: boolean }
export const SCENES: SceneDef[] = [
  { id: "horde", tuned: true, name: "Horda de zumbis", note: "Andando, mordendo, apanhando e caindo.", load: { unit: "zumbis", start: 40, min: 5, max: 600, top: 6000 } },
  { id: "blood", tuned: true, name: "Sangue e penas", note: "Cada briga solta sangue, penas, manchas e poças.", load: { unit: "brigas", start: 6, min: 1, max: 60, top: 400 } },
  { id: "notes", tuned: true, name: "Notas na horda", note: "Clarão na cor da nota, brilho do choque, barra de harmonia e gente correndo.", load: { unit: "zumbis", start: 20, min: 5, max: 300, top: 3000 } },
  { id: "dolls", name: "Bonecos", note: "Chi, Pig, Ken, Zelador, gente e pintinhos andando e pulando, alguns com item na mão.", load: { unit: "bonecos", start: 12, min: 1, max: 60, top: 400 } },
  { id: "aliens", name: "Aliens", note: "Já usam imagens prontas no jogo.", load: { unit: "aliens", start: 60, min: 10, max: 2000, top: 20000 } },
  { id: "rain", name: "Chuva forte", note: "Cinco planos de chuva em volta do cenário.", load: { unit: "% de chuva", start: 100, min: 50, max: 2000, top: 20000 } },
  { id: "street", name: "Rua de Dortmund", note: "A câmera anda pela rua, com o zoom em 100%.", street: true },
  { id: "zoom", tuned: true, name: "Rua com zoom", note: "A câmera anda, aproxima e afasta.", street: true },
  { id: "all", tuned: true, name: "Tudo junto", note: "Rua, horda, sangue e chuva ao mesmo tempo.", street: true, load: { unit: "zumbis", start: 40, min: 5, max: 600, top: 6000 } },
]
export const sceneDef = (id: SceneId) => SCENES.find(s => s.id === id)!

/** How far the camera goes along the street, and the zoom's reach. */
export const STREET_W = 3000, ZOOM = { min: 0.75, max: 1.25 }
/** The floor's height on the screen (share of it). */
export const FLOOR = 0.8

const NOTES = ["#ff6b81", "#ffd166", "#7bd88f", "#4cc9f0", "#c77dff"]
// a fighter's own clock: `next` s to its next blow
type Fighter = { t: Target; next: number; blows: number; speed: number; fx: EnemyEffects; flash: number }
// different people in the hordes: as many as the images the game keeps at once hold with room to spare
const PEOPLE = 24
const PLUMES: HurtSkin = { spill: "feathers", colors: ["#f7b21b", "#fde68a", "#e8892b"] }

export class Sim {
  fighters: Fighter[] = []
  effects: EnemyEffects[] = []
  aliens: Target[] = []
  /** who the zombies became */
  people: Combat["critters"] = []
  drops: Drop[][] = RAIN_PLANES.map(() => [])
  rain = 0
  time = 0
  cam = { x: 0, zoom: 1 }
  private seed = 77
  private crowd: HordeBody[]

  constructor(readonly scene: SceneId, readonly W: number, readonly H: number, load: number) {
    this.crowd = Array.from({ length: PEOPLE }, () => rollHordeBody(this.rand))
    this.setLoad(load)
  }
  private rand = () => { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return (this.seed >>> 0) / 4294967296 }

  /** World px seen from side to side (the scenes with no street stand still at x = 0). */
  get width() { return this.scene === "all" ? Math.max(this.W, STREET_W) : this.W }
  // on the street the horde goes with the camera, so the count is what is on the screen
  private place(i: number) {
    const rows = this.scene === "all" ? 1 : Math.max(1, Math.floor(this.H * 0.6 / 110))
    return { x: this.rand() * this.W, y: -(i % rows) * 110 }
  }

  setLoad(n: number) {
    n = Math.round(n)
    const zombies = this.scene === "horde" || this.scene === "notes" || this.scene === "all" ? n : this.scene === "blood" ? n * 2 : 0
    while (this.fighters.length > zombies) this.fighters.pop()
    const boxes = this.scene === "blood" ? n : 1
    while (this.effects.length < boxes) {
      const fx = new EnemyEffects()
      // the horde alone: only the figures
      if (this.scene === "horde" || this.scene === "notes") fx.settings = { ...fx.settings, spray: 0, feathers: 0, pool: 0, bodySeconds: 0 }
      else fx.settings = { ...fx.settings, bodySeconds: 6 }
      this.effects.push(fx)
    }
    this.effects.length = boxes
    while (this.fighters.length < zombies) {
      const i = this.fighters.length, body = this.crowd[i % PEOPLE], speed = 45 + this.rand() * 40, face = this.rand() < 0.5 ? -1 : 1
      const t: Target = { id: i + 1, kind: "zombie", ...this.place(i), ...hordeSize(body.child), home: 0, hp: 60, maxHp: 60, face, state: "walk", animT: this.rand() * 3, flash: 0, wobble: 0, vx: 0, deadT: 0, data: { kind: "zombie", speed, bit: false, ...body } }
      this.fighters.push({ t, next: this.rand() * 2.5, blows: 0, speed, fx: this.effects[this.scene === "blood" ? i >> 1 : 0], flash: 0 })
    }
    const people = this.scene === "notes" ? Math.round(n / 5) : 0
    while (this.people.length > people) this.people.pop()
    while (this.people.length < people) this.people.push({ kind: "person", x: this.rand() * this.W, y: 0, vx: 150, vy: 0, face: 1, t: this.rand() * 3, color: "#fff", groundY: 0, look: this.people.length % 2 ? this.crowd[this.people.length % PEOPLE] : this.crowd[(this.people.length + 9) % PEOPLE] } as unknown as Combat["critters"][number])
    const aliens = this.scene === "aliens" ? n : 0, w = ALIEN_FRAMES[0][0].length * ALIEN_PIXEL, h = ALIEN_FRAMES[0].length * ALIEN_PIXEL
    while (this.aliens.length > aliens) this.aliens.pop()
    while (this.aliens.length < aliens) {
      const i = this.aliens.length
      this.aliens.push({ id: i + 1, kind: "alien", x: this.rand() * this.W, y: -this.rand() * this.H * 0.7, w, h, home: this.rand() * 6, hp: 30, maxHp: 30, face: 1, state: "", animT: this.rand() * 3, flash: 0, wobble: 0, vx: 0, deadT: 0, data: { kind: "alien", color: ALIEN_COLORS[i % ALIEN_COLORS.length] } })
    }
    this.rain = this.scene === "rain" ? n / 100 : this.scene === "all" ? 1 : 0
    // (as components/pigchicken/weather-layers.tsx counts them in a heavy rain)
    this.drops.forEach((list, plane) => {
      const want = Math.round(260 * (this.W * this.H) / (1600 * 900) * this.rain * 1.7 * (plane === RAIN_PLANES.length - 1 ? 0.55 : 1))
      while (list.length < want) list.push({ x: this.rand() * this.W, y: this.rand() * this.H, z: this.rand(), s: this.rand() })
      list.length = want
    })
  }

  step(dt: number) {
    const { rand } = this, t = this.time += dt, travel = Math.max(0, STREET_W - this.W), was = this.cam.x
    if (sceneDef(this.scene).street) {
      this.cam.x = travel * (0.5 - 0.5 * Math.cos(t * Math.min(1, 520 / Math.max(1, travel)) * 1.2))
      this.cam.zoom = this.scene === "zoom" ? 1 + (Math.sin(t * 1.4) > 0 ? ZOOM.max - 1 : 1 - ZOOM.min) * Math.sin(t * 1.4) : 1
    }
    const left = this.cam.x, right = left + this.W, pan = this.cam.x - was
    for (const f of this.fighters) {
      const g = f.t
      g.animT += dt; g.flash = Math.max(0, g.flash - dt); if (g.stun) g.stun = Math.max(0, g.stun - dt); f.next -= dt
      if (g.state === "walk") {
        g.x += g.face * f.speed * dt
        if (g.x > right + 30) g.x = left - 30; else if (g.x < left - 30) g.x = right + 30
      } else if (g.state === "dead") {
        if (g.animT >= ZOMBIE_TIMES.dead) {
          f.fx.rest(g)
          const p = this.place(g.id - 1)
          Object.assign(g, { x: left + p.x, y: p.y, state: "walk", animT: 0, hp: g.maxHp }); f.blows = 0
        }
        continue
      } else if (g.animT > (g.state === "hurt" ? ZOMBIE_TIMES.hurt : ZOMBIE_TIMES.attack)) { g.state = "walk"; g.animT = 0 }
      if (f.next > 0) continue
      const wild = this.scene === "blood"
      f.next = wild ? 0.25 + rand() * 0.4 : 1.2 + rand() * 2.6
      if (rand() < 0.3 && !wild) { g.state = "attack"; g.animT = 0; continue }
      const dir = rand() < 0.5 ? -1 : 1, down = ++f.blows >= (wild ? 7 : 4), share = down ? 0.3 : 0.25
      if (this.scene === "notes") { g.tint = NOTES[Math.floor(rand() * NOTES.length)]; g.stun = rand() < 0.5 ? 1.2 : 0; g.harmony = ((g.harmony ?? 0) + MUSIC_BAR * 0.2) % MUSIC_BAR }
      g.flash = 0.12; g.hp = Math.max(1, g.hp - g.maxHp * (wild ? 0.13 : 0.22)); g.state = down ? "dead" : "hurt"; g.animT = 0
      f.fx.spill(BLOOD, { share, dir, down }, g.x, g.y - g.h * 0.63)
      if (rand() < 0.6) f.fx.spill(PLUMES, { share: 0.2, dir: -dir, down: false }, g.x + dir * 40, g.y - 55)
    }
    for (const p of this.people) { p.t += dt; p.x += p.vx * dt; if (p.x > right + 40) p.x = left - 40 }
    for (const fx of this.effects) fx.step(dt, [], 0)
    for (const a of this.aliens) {
      a.animT += dt; a.flash = Math.max(0, a.flash - dt); a.x += Math.sin(t * 1.3 + a.home) * 60 * dt; a.y += Math.cos(t * 1.7 + a.home) * 30 * dt
      if (rand() < dt * 0.4) a.flash = 0.12
    }
    lookTargets.length = 1; lookTargets[0] = { x: this.W / 2 + Math.sin(t) * this.W * 0.4, y: -40 }
    // the rain falls in screen px
    this.drops.forEach((list, plane) => {
      const { vx, vy } = rainSpeed(plane), pad = 60, W = this.W + pad * 2, slide = pan * (1 - RAIN_PLANES[plane])
      for (const o of list) {
        const k = 0.8 + 0.4 * o.z
        o.x += vx * k * dt - slide; o.y += vy * k * dt
        if (o.y > this.H + pad) { o.y -= this.H + pad * 2; o.x = rand() * this.W }
        o.x = ((o.x + pad) % W + W) % W - pad
      }
    })
  }
}
export function rainSpeed(plane: number) {
  const size = plane / (RAIN_PLANES.length - 1), fall = 1050 * (0.35 + 0.65 * size) * 1.2
  return { size, vx: fall * Math.sin(0.2), vy: fall * Math.cos(0.2) }
}
