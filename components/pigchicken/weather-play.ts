// The weather in the Parquinho's frame: hands the wind and the hurricane to the shots, the enemies and every boneco,
// lets the lightning fall, makes the acid, the hail, the notes and the eggs of the rain do what they do, bends the
// trees and plays its sound. The weather itself is lib/pigchicken/weather.ts (what) and weather-live.ts (now).
import type { ChickenEngine } from "@/lib/chicken/engine"
import type { Box, Combat } from "@/lib/pigchicken/combat"
import { mixGain } from "@/lib/pigchicken/mixer"
import { DEGREE_COLORS, scaleNotes } from "@/lib/pigchicken/music"
import { gustSceneryWind } from "@/lib/pigchicken/scenery-wind"
import { playNote } from "@/lib/pigchicken/synth"
import type { UndeadState } from "@/lib/pigchicken/undead"
import { EGG_BEAT, EGG_SPEED, EGG_TOP, GUST_SPEED, createSpinner, eggsOf, sheltered, strikeOf, strikeTarget, type EggDrop } from "@/lib/pigchicken/weather"
import { playThunder, playWeather, stopWeatherSound } from "@/lib/pigchicken/weather-audio"
import { weatherNow, windAt } from "@/lib/pigchicken/weather-live"

// id: the local player it is (null: a chick, an NPC…); room: the house it is in
export type WeatherBody = { eng: ChickenEngine; id: string | null; room: string | null }
export type WeatherFrame = {
  bodies: WeatherBody[]; camX: number; camY: number; boxes: Box[]; groundY: number; worldW: number
  view: { l: number; r: number }; follower: boolean
}
export type FallingEgg = EggDrop & { y: number }
export type EggSplat = { x: number; y: number; t: number; seed: number }
const SPLAT_LIFE = 9, SLIP = 0.1, ZAP = 1.4
// how much a boneco standing in the wind is dragged, on the ground and in the air (a share of the wind's speed)
const DRAG_GROUND = 0.3, DRAG_AIR = 0.5

// the bolts that hit nobody fall behind the mountains (drawn by the farthest rain plane): x: a share of the screen
export const farBolts: { x: number; at: number; seed: number }[] = []
// the last lightning's light on everything: when (ms) and how strong
export const flash = { at: -1e9, power: 0 }

export function createWeatherPlay(combat: Combat) {
  const spinner = createSpinner(), zapped = new WeakMap<ChickenEngine, number>()
  const eggs: FallingEgg[] = [], splats: EggSplat[] = []
  let struck = 0, eggSlot = 0, sting = 0, bend = 0, sixteenth = -1, on = false
  return {
    eggs, splats,
    /** Someone a lightning just hit shows its bones for a moment. */
    zapped: (eng: ChickenEngine) => (zapped.get(eng) ?? 0) > performance.now(),
    step(dt: number, f: WeatherFrame) {
      const w = weatherNow(), p = w.p, ms = performance.now()
      const places = f.bodies.map(b => { const s = b.eng.getMotionState(); return { ...b, s, x: s.x + f.camX, y: s.y - f.camY } })
      for (let i = splats.length - 1; i >= 0; i--) if ((splats[i].t += dt) > SPLAT_LIFE) splats.splice(i, 1)
      const active = !!w.rain || !!w.gusts.length || !!w.breeze || !!w.spin
      const me = places[0], here = me ? windAt(w, me.x, me.y - 80) : { x: 0, y: 0 }
      playWeather(w, Math.hypot(here.x, here.y), !!me?.room, dt)
      if (!active && !splats.length && !eggs.length) {
        if (on) { on = false; combat.setAir(null); f.bodies.forEach(b => b.eng.setWeather({ x: 0, lift: null, slip: 1 })) }
        return
      }
      on = true
      const windy = !!w.gusts.length || !!w.breeze || !!w.spin
      combat.setAir(windy ? {
        wind: (x, y) => windAt(w, x, y), pull: (key, x, y, d) => spinner.step(key, x, y, w.spin, d),
        push: { notes: p.pushNotes / 100, aliens: p.pushAliens / 100, shots: p.pushShots / 100, bodies: p.pushBodies / 100 },
      } : null)

      // ---------- the bonecos ----------
      const push = p.pushBodies / 100
      for (const b of places) {
        const slip = b.s.grounded && splats.some(e => Math.abs(e.x - b.x) < 48 && Math.abs(e.y - b.y) < 16) ? SLIP : 1
        if (b.room || b.s.held || !windy || push <= 0) { b.eng.setWeather({ x: 0, lift: null, slip }); continue }
        const mid = b.y - 80 * b.s.scale, pull = spinner.step(b.eng, b.x, mid, w.spin, dt)
        if (pull?.flung) { b.eng.setWeather({ x: 0, lift: null, slip }); b.eng.impulse(pull.vx * Math.min(1.5, push), pull.vy, true); continue }
        if (pull) { const k = Math.min(1, push); b.eng.setWeather({ x: pull.vx * k, lift: pull.vy * k, slip }); continue }
        const v = windAt(w, b.x, mid), low = b.s.state === "brood" || b.s.state === "crouch" ? 0.45 : 1
        b.eng.setWeather({ x: v.x * (b.s.grounded ? DRAG_GROUND * low : DRAG_AIR) * push, lift: null, slip })
      }

      // ---------- the lightning ----------
      const enemies = combat.targets.filter(t => t.kind !== "button" && t.deadT <= 0 && t.state !== "converted" && !(t.kind === "undead" && (t.data as UndeadState).bird))
      const slot = Math.floor(w.now)
      if (struck < slot - 1) struck = slot - 1
      const strike = strikeOf(p, w.seed, slot, f.worldW)
      if (strike && slot > struck && w.now >= strike.at) {
        struck = slot
        if (w.storm > 0.3) {
          const open = (x: number, y: number) => !sheltered(f.boxes, x, y)
          const list = strike.hit ? [
            ...places.filter(b => !b.room && b.id !== null).map(b => ({ x: b.x, y: b.y - 90 * b.s.scale, body: b, foe: null as (typeof enemies)[number] | null })),
            ...combat.netBodies.map(b => ({ x: b.x, y: b.y - 90, body: null, foe: null })),
            ...enemies.map(t => ({ x: t.x, y: t.y - t.h * 0.8, body: null, foe: t })),
          ].filter(o => open(o.x, o.y)) : []
          const hit = strikeTarget(strike, list)
          if (hit) {
            combat.skyStrike(hit.x, hit.y, hit.foe, p.boltDamage)
            if (hit.body) { hit.body.eng.impulse(0, -260, true, p.boltDamage); zapped.set(hit.body.eng, ms + ZAP * 1000) }
            const far = Math.min(1, Math.max(0, Math.abs(hit.x - (f.view.l + f.view.r) / 2) / 2600 - 0.35))
            flash.at = ms; flash.power = 1 - far * 0.7
            playThunder(far, mixGain("effects") * p.volume / 100)
          } else {
            farBolts.push({ x: strike.seed / 1000, at: ms, seed: strike.seed })
            if (farBolts.length > 4) farBolts.shift()
            flash.at = ms; flash.power = 0.4
            playThunder(0.45 + strike.seed % 50 / 90, mixGain("effects") * p.volume / 100)
          }
        }
      }

      // ---------- what each kind of rain does ----------
      const rain = w.rain, near = rain ? rain.planes[3] : 0
      if (rain && near > 0.3) {
        const heavy = 1 + 0.6 * rain.heavy
        const outside = (x: number, y: number) => !sheltered(f.boxes, x, y)
        if (rain.kind === "hail") {
          const n = combat.breakNotes(0.7 * near * heavy * dt, outside)
          if (n) playNote("bells", 96, { dur: 0.05, vel: 0.12 })
        }
        // acid burns a little every second; a hailstone hits now and then
        if ((rain.kind === "acid" || rain.kind === "hail") && p.rainDamage > 0 && (sting += dt) >= 1) {
          sting = 0
          const lands = () => rain.kind === "acid" || Math.random() < 0.5
          for (const b of places) if (!b.room && b.id !== null && lands() && outside(b.x, b.y - 150 * b.s.scale)) {
            b.eng.hurt(p.rainDamage * heavy)
            combat.burst(b.x, b.y - 170 * b.s.scale, 5, rain.kind === "acid" ? "#b6ff4a" : "#eaf6ff", 120, 2)
          }
          for (const t of enemies) if (t.kind !== "dummy" && lands() && outside(t.x, t.y - t.h)) combat.rainHit(t, p.rainDamage * heavy)
        }
        // the notes' drops play on the sixteenths, in the zone's scale, and add a little harmony to an enemy under them
        if (rain.kind === "notes") {
          const at = Math.floor((combat.music.beat + combat.music.beatPhase) * 4)
          if (at !== sixteenth && Math.random() < 0.45 * near * heavy) {
            const zone = combat.music.zone, pool = scaleNotes(zone.root, zone.scale, 72, 96)
            const midi = pool[Math.floor(Math.random() * pool.length)]
            if (midi !== undefined) {
              playNote("bells", midi, { dur: 0.35, vel: 0.1 + Math.random() * 0.1 })
              const under = enemies.filter(t => t.kind !== "dummy" && t.x > f.view.l && t.x < f.view.r && outside(t.x, t.y - t.h)), t = under[Math.floor(Math.random() * under.length)]
              if (t) combat.rainNote(t, { midi, color: DEGREE_COLORS[combat.music.degreeOf(midi) % DEGREE_COLORS.length], sym: "♪", wave: 0, phase: 0, voice: "bells" })
            }
          }
          sixteenth = at
        }
      }
      // the eggs: whole while they fall, broken on the first thing under them (slippery for a while)
      const beat = Math.floor(w.now / EGG_BEAT)
      if (rain?.kind === "eggs" && near > 0.3) {
        for (let s = Math.max(eggSlot + 1, beat - 1); s <= beat; s++) for (const e of eggsOf(w.seed, s, f.worldW, p.amount / 100 * near * (1 + rain.heavy))) eggs.push({ ...e, y: EGG_TOP })
      }
      eggSlot = beat
      for (let i = eggs.length - 1; i >= 0; i--) {
        const e = eggs[i], was = e.y
        if (w.now < e.at) continue
        e.y = EGG_TOP + (w.now - e.at) * EGG_SPEED
        let floor = f.groundY
        for (const b of f.boxes) if (b.solid !== false && e.x >= b.l && e.x <= b.r && b.t >= was - 1 && b.t < floor) floor = b.t
        if (e.y < floor) continue
        eggs.splice(i, 1)
        if (e.gold) { if (!f.follower) combat.dropGoldEgg(e.x, floor - 6) }
        else {
          splats.push({ x: e.x, y: floor, t: 0, seed: e.seed })
          if (e.x > f.view.l && e.x < f.view.r) combat.burst(e.x, floor - 4, 6, "#ffcf3f", 130, 2)
        }
      }

      // ---------- the trees bend ----------
      if ((bend -= dt) <= 0 && windy) {
        bend = 0.3
        for (const g of w.gusts) if (g.level > 0.15) gustSceneryWind({ strength: g.vx / GUST_SPEED * 7 * g.level, durationMs: 420, fromX: g.x - g.rx, toX: g.x + g.rx })
        if (w.breeze) gustSceneryWind({ strength: w.breeze / GUST_SPEED * 8, durationMs: 420 })
        if (w.spin) {
          const s = w.spin
          gustSceneryWind({ strength: 6 * s.level, durationMs: 420, fromX: s.x - s.r * 2.5, toX: s.x })
          gustSceneryWind({ strength: -6 * s.level, durationMs: 420, fromX: s.x, toX: s.x + s.r * 2.5 })
        }
      }
    },
    stop() { combat.setAir(null); farBolts.length = 0; flash.power = 0; stopWeatherSound() },
  }
}
export type WeatherPlay = ReturnType<typeof createWeatherPlay>
