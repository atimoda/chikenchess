// The Fábricas de mostarda of the Pátio at work: one line (lib/pigchicken/factory.ts) for each one of the layout, given
// the zone's music, the players and the zombies of this browser, with its sounds, its belts under everybody's feet and
// its Piks. While following the lobby's owner (its zombies are not this browser's) no line runs here.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { hordeBody } from "@/lib/chicken/humanoid-horde"
import { FACTORY_LIFT, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_WALKWAY, createFactory, defaultFactory, type Factory, type FactoryIO, type FactorySound, type FactoryZombie } from "@/lib/pigchicken/factory"
import { FIREWORK_PRESETS, type FireworkConfig } from "@/lib/pigchicken/fireworks"
import { DEGREE_COLORS } from "@/lib/pigchicken/music"
import { playDrum, playNote, type Drum } from "@/lib/pigchicken/synth"
import { playNoteStageSound } from "@/lib/pigchicken/temple-music"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import type { Combat, Target } from "@/lib/pigchicken/combat"
import type { SetZombieRules } from "./zombie-rules"

type Fireworks = { launchShow: (x: number, y: number, cfg: FireworkConfig, opts?: { accent?: string | readonly string[]; delay?: number; spreadX?: number }) => unknown }
export type LinePlayer = { id: string; x: number; y: number; scale: number; up: boolean }
// how much of it the view shows while the line runs: the three belts, Pig on the top one too
// (the first seconds of a line show all of it: Pig at one end, the press at the other)
const OPENING = 5, CRUSH = 60, FLAT = 1.1
const LINE_VIEW = 1900, LINE_HIGH = 1030, VIEW_EDGE = 60
const DRUMS = new Set<string>(["kick", "snare", "hat", "openHat"])
const AWAY_Y = -90000

function play(s: FactorySound, volume: number) {
  if (volume <= 0) return
  if (s.kind === "play") {
    const vel = s.note.vel * volume * (s.call ? 0.5 : 1)
    if (DRUMS.has(s.note.voice)) playDrum(s.note.voice as Drum, s.at, vel); else playNote(s.note.voice as "bass", s.note.midi, { at: s.at, dur: s.dur, vel })
  } else if (s.kind === "tooth") { playDrum("wood", 0, 0.7 * volume); playNote("bells", 76 + [0, 3, 7, 12][s.n - 1], { vel: 0.4 * volume, dur: 0.2 }) }
  else if (s.kind === "spit") playNoteStageSound({ kind: "dull" }, volume)
  else if (s.kind === "on") [0, 7, 12, 19].forEach((k, i) => playNote("chip", 64 + k, { at: i * 0.06, vel: 0.4 * volume, dur: 0.12 }))
  else if (s.kind === "off") [12, 6, 0].forEach((k, i) => playNote("bassoon", 40 + k, { at: i * 0.12, vel: 0.6 * volume, dur: 0.2 }))
  else if (s.kind === "fire") playNoteStageSound({ kind: "fire", midi: s.midi, voice: "chip", vel: 0.07 }, volume)
  else if (s.kind === "scream") { playNote("hum", 81, { vel: 0.7 * volume, dur: 0.5 }); playNote("hum", 82, { at: 0.05, vel: 0.6 * volume, dur: 0.6 }) }
  else if (s.kind === "lost") playNoteStageSound({ kind: "dull" }, volume)
  else if (s.kind === "start") playNote("bass", 28, { vel: 0.6 * volume, dur: 2 })
  else if (s.kind === "canned") { playDrum("crash", 0.2, 0.7 * volume); [64, 62, 59, 52].forEach((m, i) => playNote("bassoon", m - 12, { at: 0.5 + i * 0.3, vel: 0.5 * volume, dur: 0.4 })) }
  else if (s.kind === "shift") playDrum("crash", 0, 0.8 * volume)
  else if (s.kind === "crunch") { playDrum("snare", 0, 0.7 * volume); playDrum("wood", 0.05, 0.6 * volume); playNote("bassoon", 33, { at: 0.03, vel: 0.5 * volume, dur: 0.25 }) }
  // (Pig: a squeal that goes up and breaks)
  else if (s.kind === "help") [[74, 0, 0.12], [81, 0.11, 0.3], [79, 0.4, 0.14], [86, 0.53, 0.34]].forEach(([m, at, dur]) => playNote("oboe", m, { at, dur, vel: 0.42 * volume, vib: { depth: 60, rate: 13, delay: 0 } }))
  else if (s.kind === "slam") { playDrum("kick", 0, 0.5 * volume); playDrum("wood", 0.02, 0.35 * volume); playNote("bassoon", 28, { vel: 0.3 * volume, dur: 0.18 }) }
}

/** onFreed: a line was turned round with the eight machines in time (clean: nobody here fired a weapon in it). */
export function createFactoryPlay(combat: Combat, fireworks: Fireworks, setRules: SetZombieRules, engines: () => [string, ChickenEngine][], onFreed: (clean: boolean) => void) {
  const factories = new Map<string, Factory>()
  const zombieOf = (t: Target): FactoryZombie => ({ id: t.id, x: t.x, y: t.y, face: t.face, body: hordeBody(t.data, t.id) })
  const alive = () => combat.targets.filter(t => t.kind === "zombie" && !t.mirror && t.deadT <= 0 && t.state !== "dead" && t.state !== "converted")
  const quiet = { clear: (src: string) => combat.clearNoteShots(src), remove: (id: number, puff: boolean) => combat.dropTarget(id, puff) }
  const shotsAt = new Map<string, number>(), shots = new Map<string, number>()
  const pending: FactorySound[] = []
  const say = { sound: (s: FactorySound) => { pending.push(s) } }
  let players: readonly LinePlayer[] = []
  const owner = (t: Target) => { for (const o of factories.values()) if (o.mine(t.id)) return o; return null }
  const levers = new Map<number, number>()
  const rules = {
    mine: (t: Target) => !!owner(t),
    prey(t: Target) {
      const p = owner(t)?.prey(t, players.filter(q => q.up)) ?? null
      if (p && p !== "stay") levers.set(t.id, p.machine); else levers.delete(t.id)
      return p
    },
    bite(t: Target) {
      const i = levers.get(t.id)
      if (i === undefined) return false
      owner(t)?.bite(t.id, i, say)
      return true
    },
    cured: (t: Target) => owner(t)?.cured(zombieOf(t)) ?? false,
    beside: () => null,
  }
  // the lift's and the walkway's colliders, moved like the Tratores'
  const nodes = new Map<string, HTMLElement>(), said = new Map<HTMLElement, string>()
  const place = (id: string, part: string, box: string) => {
    const key = `${id}:${part}`
    let el = nodes.get(key)
    if (!el?.isConnected) { el = document.querySelector<HTMLElement>(`[data-factory="${CSS.escape(id)}"][data-factory-part="${part}"]`) ?? undefined; if (el) nodes.set(key, el); else return }
    if (said.get(el) !== box) { el.dataset.chickenWorldBox = box; said.set(el, box) }
  }
  return {
    factories,
    shots: (id: string) => shots.get(id) ?? 0,
    set(elements: readonly LayoutElement[]) {
      const here = elements.filter(el => el.kind === "factory" && !el.hidden)
      for (const [id, o] of factories) if (!here.some(el => el.id === id)) { o.stop(quiet); factories.delete(id) }
      for (const el of here) {
        const params = el.params.factory ?? defaultFactory(), o = factories.get(el.id)
        if (o) { o.place(el.x, el.y + el.h); o.setParams(params) } else factories.set(el.id, createFactory(el.id, el.x, el.y + el.h, params))
      }
      setRules("factory", factories.size ? rules : null)
      combat.setNoteCatcher(factories.size ? (ax, ay, bx, by, who) => { for (const o of factories.values()) { const at = o.note(ax, ay, bx, by, say, who); if (at) return at } return null } : null)
    },
    step(dt: number, list: readonly LinePlayer[], volume: number) {
      if (!factories.size || combat.netFollower) return
      players = list
      const bodies = new Map(engines()), music = combat.music
      for (const o of factories.values()) {
        const zombies = alive(), byId = new Map(zombies.map(t => [t.id, t])), s = o.state
        const io: FactoryIO = {
          time: music.time, beat: music.beat, spb: music.secondsPerBeat(), zombies: zombies.map(zombieOf),
          players: list.map(p => ({ ...p, plays: combat.playing(p.id) })),
          spawn: (x, y, body, face) => combat.spawnZombieBody(x, y, body, face),
          move: (id, x, y) => { const t = byId.get(id); if (t) { t.x = x; t.y = y } },
          flatten: (id, secs) => { const t = byId.get(id); if (t) { t.stun = Math.max(t.stun ?? 0, secs); t.flat = true } },
          ...quiet,
          carry: (id, dx) => bodies.get(id)?.carry(dx),
          lift: (id, vy) => { const e = bodies.get(id); if (e && e.getMotionState().vy > -200) e.impulse(0, vy) },
          crush: id => { const e = bodies.get(id); if (e) { e.flatten(FLAT); e.hurt(CRUSH) } },
          fire: n => { combat.fireNoteShot(n) },
          sound: e => {
            pending.push(e)
            if (e.kind === "start") shotsAt.set(o.id, combat.gunShots)
            else if (e.kind === "shift") {
              shots.set(o.id, combat.gunShots - (shotsAt.get(o.id) ?? combat.gunShots))
              fireworks.launchShow(s.x + FACTORY_SIZE.w / 2, s.y - FACTORY_SIZE.h, FIREWORK_PRESETS.templeStage(), { accent: DEGREE_COLORS, delay: 0.6, spreadX: 900 })
            } else if (e.kind === "done" && s.run > 0) {
              combat.payPiks(s.x + FACTORY_SIZE.w / 2, s.y - 300, o.params.piks)
              onFreed(!shots.get(o.id))
            }
          },
        }
        for (const t of zombies) if (t.flat && !((t.stun ?? 0) > 0)) t.flat = false
        o.step(dt, io)
        const lift = Math.round((s.y - s.lift) * 10) / 10
        place(o.id, "lift", `${s.x + FACTORY_LIFT.l},${lift},${FACTORY_LIFT.r - FACTORY_LIFT.l},24`)
        const open = s.machines[FACTORY_MACHINES.findIndex(m => m.id === "clock")].on
        place(o.id, "walkway", `${s.x + FACTORY_WALKWAY.l},${open ? s.y - FACTORY_WALKWAY.high : AWAY_Y},${FACTORY_WALKWAY.r - FACTORY_WALKWAY.l},24`)
      }
      pending.splice(0).forEach(s => play(s, volume))
    },
    /** The view while she is inside: wider, and all of it when the line turns round. */
    camera(px: number, py: number, viewW: number, viewH: number) {
      for (const { state: s } of factories.values()) {
        const l = s.x - VIEW_EDGE, r = s.x + FACTORY_SIZE.w + VIEW_EDGE
        if (s.phase === "idle" || px < s.x || px > s.x + FACTORY_SIZE.w || py > s.y + 40 || py < s.y - FACTORY_SIZE.h) continue
        const whole = Math.min(viewW / (r - l), viewH / (FACTORY_SIZE.h + 20))
        const zoomMult = Math.min(1, s.phase === "line" && s.t > OPENING ? Math.max(whole, Math.min(viewW / LINE_VIEW, viewH / LINE_HIGH)) : whole)
        const half = Math.min((r - l) / 2, viewW / zoomMult / 2)
        return { zoomMult, focusX: Math.max(l + half, Math.min(r - half, px)), lookDown: 0, smooth: 0.9 }
      }
      return null
    },
    stop() { for (const o of factories.values()) o.stop(quiet); factories.clear(); setRules("factory", null); combat.setNoteCatcher(null) },
  }
}
