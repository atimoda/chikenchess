// The Casas de ópera of the Pátio at work: one concert (lib/pigchicken/opera.ts) for each one of the layout, given the
// clock, the players and the zombies of this browser, with its sounds, its fireworks and its Piks. While following the
// lobby's owner (its zombies are not this browser's) no concert runs here.
import { hordeBody } from "@/lib/chicken/humanoid-horde"
import { createOpera, defaultOpera, OPERA_HALL, OPERA_PODIUM, OPERA_SIZE, OPERA_STAGE, operaCeiling, type Opera, type OperaSound, type OperaZombie } from "@/lib/pigchicken/opera"
import { FIREWORK_PRESETS, type FireworkConfig } from "@/lib/pigchicken/fireworks"
import { DEGREE_COLORS } from "@/lib/pigchicken/music"
import { playDrum, playNote } from "@/lib/pigchicken/synth"
import { playNoteStageSound } from "@/lib/pigchicken/temple-music"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import type { Combat, Target } from "@/lib/pigchicken/combat"
import type { NoteShotEvent } from "@/lib/pigchicken/note-shots"
import type { SetZombieRules } from "./zombie-rules"

type Fireworks = { launchShow: (x: number, y: number, cfg: FireworkConfig, opts?: { accent?: string | readonly string[]; delay?: number; spreadX?: number }) => unknown }
// how much of the building the view shows in a concert, and past the hall's wall and the stage's
const CONCERT_VIEW = 2000, VIEW_EDGE = 60
export type OperaPlayer = { id: string; x: number; y: number; scale: number; up: boolean }

function play(s: OperaSound, volume: number) {
  if (volume <= 0) return
  if (s.kind === "play") {
    if (s.voice === "kick" || s.voice === "snare" || s.voice === "crash") playDrum(s.voice, s.at, s.vel * volume)
    else playNote(s.voice, s.midi, { at: s.at, dur: s.dur, vel: s.vel * volume })
  } else if (s.kind === "fire") playNoteStageSound({ kind: "fire", midi: s.midi, voice: s.voice, vel: 0.07 }, volume)
  else if (s.kind === "sit") playNote("pizz", 67 + [0, 4, 7, 12][s.n % 4], { vel: 0.35 * volume, dur: 0.2 })
  else if (s.kind === "row") [0, 4, 7, 12, 16].forEach((k, i) => playNote(["violin", "oboe", "horn", "bells"][s.row] as "violin", 67 + k, { at: i * 0.09, vel: 0.5 * volume, dur: 0.5 }))
  else if (s.kind === "scream") { playNote("hum", 81, { vel: 0.7 * volume, dur: 0.5 }); playNote("hum", 82, { at: 0.05, vel: 0.6 * volume, dur: 0.6 }) }
  else if (s.kind === "lost") playNoteStageSound({ kind: "dull" }, volume)
  else if (s.kind === "dark") playNote("bass", 31, { vel: 0.5 * volume, dur: 3 })
  else if (s.kind === "fled") [67, 63, 60, 55].forEach((m, i) => playNote("bassoon", m - 12, { at: i * 0.28, vel: 0.5 * volume, dur: 0.4 }))
}

/** onFull: a concert ended with the hall full (clean: nobody here fired a weapon in it). */
export function createOperaPlay(combat: Combat, fireworks: Fireworks, setRules: SetZombieRules, onFull: (clean: boolean) => void) {
  const operas = new Map<string, Opera>()
  const zombieOf = (t: Target): OperaZombie => ({ id: t.id, x: t.x, y: t.y, face: t.face, body: hordeBody(t.data, t.id) })
  const alive = () => combat.targets.filter(t => t.kind === "zombie" && !t.mirror && t.deadT <= 0 && t.state !== "dead" && t.state !== "converted")
  const clear = (src: string) => combat.clearNoteShots(src)
  const quiet = { clear, remove: (id: number, puff: boolean) => combat.dropTarget(id, puff) }
  // the weapons' shots when each concert began
  const shotsAt = new Map<string, number>(), cleanAt = new Map<string, boolean>()
  const pending: OperaSound[] = []
  let playersX: number[] = []
  const owner = (t: Target) => { for (const o of operas.values()) if (o.mine(t.id)) return o; return null }
  const prey = new Map<number, number>()
  const rules = {
    mine: (t: Target) => !!owner(t),
    prey(t: Target) {
      const p = owner(t)?.prey(t.id, t.x, playersX) ?? null
      if (p && p !== "stay") prey.set(t.id, p.guest); else prey.delete(t.id)
      return p
    },
    bite(t: Target) {
      const g = prey.get(t.id), o = g === undefined ? null : owner(t)
      if (!o || g === undefined) return false
      o.bite(t.id, g, { sound: s => pending.push(s) })
      return true
    },
    cured: (t: Target) => owner(t)?.cured(zombieOf(t)) ?? false,
    beside: (t: Target) => owner(t)?.beside(zombieOf(t), alive().map(zombieOf)) ?? null,
  }
  return {
    operas,
    /** The Casas de ópera of the layout. */
    set(elements: readonly LayoutElement[]) {
      const here = elements.filter(el => el.kind === "opera" && !el.hidden)
      for (const [id, o] of operas) if (!here.some(el => el.id === id)) { o.stop(quiet); operas.delete(id) }
      for (const el of here) {
        const params = el.params.opera ?? defaultOpera(), o = operas.get(el.id)
        if (o) { o.place(el.x, el.y + el.h); o.setParams(params) } else operas.set(el.id, createOpera(el.id, el.x, el.y + el.h, params))
      }
      setRules("opera", operas.size ? rules : null)
    },
    /** One frame; true while a concert plays (the zones' own music gives way). */
    step(dt: number, players: readonly OperaPlayer[], events: readonly NoteShotEvent[], volume: number) {
      if (!operas.size || combat.netFollower) return false
      playersX = players.map(p => p.x)
      for (const o of operas.values()) {
        const list = alive(), byId = new Map(list.map(t => [t.id, t]))
        o.step(dt, {
          time: combat.music.time, zombies: list.map(zombieOf), events,
          players: players.map(p => ({ x: p.x, y: p.y, scale: p.scale, up: p.up, baton: combat.holding(p.id) === "baton" })),
          spawn: (x, y, body, face) => combat.spawnZombieBody(x, y, body, face),
          move: (id, x, y) => { const t = byId.get(id); if (t) { t.x = x; t.y = y } },
          ...quiet,
          fire: n => { combat.fireNoteShot(n) },
          sound: s => {
            pending.push(s)
            const { x, y, run } = o.state, stage = x + (OPERA_STAGE.l + OPERA_STAGE.r) / 2
            if (s.kind === "dark") shotsAt.set(o.id, combat.gunShots)
            if (s.kind === "finale") {
              cleanAt.set(o.id, combat.gunShots === shotsAt.get(o.id))
              fireworks.launchShow(stage, y - OPERA_STAGE.h, FIREWORK_PRESETS.templeStage(), { accent: DEGREE_COLORS, delay: 1, spreadX: 260 })
              fireworks.launchShow(x + OPERA_SIZE.w / 2, y - OPERA_SIZE.h + 160, FIREWORK_PRESETS.templeVictory(), { accent: DEGREE_COLORS, delay: 2.4, spreadX: 900 })
            } else if (s.kind === "done" && run > 0) {
              combat.payPiks(x + OPERA_PODIUM, y - OPERA_STAGE.h - 120, o.params.piks)
              onFull(cleanAt.get(o.id) ?? false)
            }
          },
        })
      }
      pending.splice(0).forEach(s => play(s, volume))
      return [...operas.values()].some(o => o.state.phase !== "empty" && o.state.phase !== "done")
    },
    /** The view while she is inside with a concert on: wider, over the hall and the stage, and all of it for the score. */
    camera(px: number, py: number, viewW: number, viewH: number) {
      for (const { state: s } of operas.values()) {
        const l = s.x + OPERA_HALL.l - VIEW_EDGE, r = s.x + OPERA_STAGE.r + VIEW_EDGE
        if (s.phase === "empty" || s.phase === "fled" || px < l || px > r || py > s.y + 40 || py < s.y - operaCeiling(px - s.x)) continue
        const whole = Math.min(viewW / (r - l), viewH / (OPERA_SIZE.h - 60))
        const zoomMult = Math.min(1, s.phase === "finale" || s.phase === "done" ? whole : Math.max(whole, viewW / CONCERT_VIEW))
        const half = Math.min((r - l) / 2, viewW / zoomMult / 2)
        return { zoomMult, focusX: Math.max(l + half, Math.min(r - half, px)), lookDown: 0, smooth: 0.9 }
      }
      return null
    },
    stop() { for (const o of operas.values()) o.stop(quiet); operas.clear(); setRules("opera", null) },
  }
}
