// The Jogos musicais in the Parquinho's frame (lib/pigchicken/lessons/ has the rules, lesson-store.ts who decides): what
// is pressed with the mouse, a finger or Usar, what is held, what it all sounds like and in time, the view that shows
// the whole game, and what a win gives.
import type { ChickenEngine } from "@/lib/chicken/engine"
import type { KitId } from "@/lib/pigchicken/beat-kits"
import { KITS } from "@/lib/pigchicken/beat-kits"
import type { Combat } from "@/lib/pigchicken/combat"
import { preloadStrings } from "@/lib/pigchicken/guitar-play"
import { playKitHit, preloadKit } from "@/lib/pigchicken/kit-player"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import {
  heldIn, holdSpot, lessonGives, lessonsSeen, letGo, moveHeld, nearLesson, pressSpot, pushLessonButton, setLessons, stepLessons, takeLessonNews, type LessonSeen,
} from "@/lib/pigchicken/lesson-store"
import { defaultLesson } from "@/lib/pigchicken/lessons/index"
import { buttonShown, ctxOf, onButton, playingOf, takesPress } from "@/lib/pigchicken/lessons/core"
import { STICK } from "@/lib/pigchicken/lessons/clave"
import type { Drone, LessonGame, LessonValues, Sound, Spot } from "@/lib/pigchicken/lessons/types"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { playDrum, playNote, type Held, type VoiceId } from "@/lib/pigchicken/synth"
import { playVocal, preloadVocals } from "@/lib/pigchicken/vocal-play"
import { preloadWind } from "@/lib/pigchicken/wind-play"
import { announceWin, fireWinEvent, type WinSpot } from "@/lib/pigchicken/win-event"
import { lessonHover, lessonMarks } from "./draw/lessons"

type Input = { grab?: boolean; grabHeld?: boolean; grabReleased?: boolean; melee?: boolean }
const GOLD = "#ffd24a", DUST = "#c9a877"
// s ahead the cues of a tune are handed to the audio clock
const AHEAD = 0.14
/** How far from a target she may stand for Usar to press it. */
const REACH = 95, REACH_ONE = 330
const VIEW = { reach: 330, over: 120, side: 60 }

const bodyOf = (e: ChickenEngine) => { const st = e.getMotionState(); return { x: st.x + liveCamera.x, y: st.y - liveCamera.y, busy: !!st.held || st.state.startsWith("portal") } }
function sing(s: Sound, at: number) {
  if ("v" in s) playNote(s.v, s.m, { at, dur: s.d ?? 0.5, vel: s.g ?? 0.7 })
  else if ("vox" in s) playVocal(s.vox, s.m, at, s.g ?? 0.7)
  else if ("kit" in s) playKitHit(KITS[s.kit], s.row, at, s.g ?? 0.8)
  else playDrum(s.drum, at, s.g ?? 0.8, true)
}
const soundsOf = (s: Sound | readonly Sound[] | undefined): readonly Sound[] => s === undefined ? [] : Array.isArray(s) ? s : [s as Sound]
/** The Baquetas knocked together away from a game: the same sticks as the Roda da clave's. */
export const playStickTap = () => sing(STICK, 0)
/** The recordings a game plays with. */
function preload(g: LessonGame, v: LessonValues) {
  const state = { phase: "play", t: 0, seed: 1, round: 0, misses: 0, people: 2, at: [0, 0, 0, 0, 0], missT: 99, missI: -1, hintT: 99, rang: new Map(), hold: null, marks: new Map(), early: null, quiet: 0, away: 0 } as const
  const c = ctxOf(g, v, { ...state, at: [...state.at] }), kits = new Set<KitId>(), voices = new Set<VoiceId>()
  let sung = false
  const all = [...g.demo(c), ...(g.loop?.(c, 0).cues ?? []), ...g.finale(c), ...g.reward(c)].flatMap(q => soundsOf(q.s)).concat(g.spots(c).flatMap(o => g.sound(c, o.i, 0)))
  for (const s of all) { if ("kit" in s) kits.add(s.kit); else if ("v" in s) voices.add(s.v); else if ("vox" in s) sung = true }
  if (typeof v.voice === "string") voices.add(v.voice as VoiceId)
  kits.forEach(k => preloadKit(KITS[k])); voices.forEach(k => { preloadStrings(k); preloadWind(k) })
  if (sung) preloadVocals()
}

/** Where a win's fireworks leave from: the ground, on both sides of the game. */
export const lessonFireworks = (el: { x: number; y: number; w: number; h: number }) => ({ x: el.x + el.w / 2, ground: el.y + el.h, spread: el.w / 2 })

export function bindLessonPlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; editing: () => boolean; width: () => number }) {
  // what of each tune has been handed to the audio clock, and the notes that go on
  const handed = new Map<string, { key: string; next: number }>(), going = new Map<string, { v: VoiceId; h: Held | null }[]>()
  let grip: { id: string; spot: Spot; by: string } | null = null
  // a swell is held until it is let go or the turn is over; the others, until the store says so
  const gripped = (g: { id: string; spot: Spot }) => g.spot.hold === "swell" ? lessonsSeen().some(b => b.id === g.id && b.state.phase === "play") : !!heldIn(g.id)
  const loaded = new Set<string>(), heard = new WeakSet<object>()
  const spotOf = (b: LessonSeen): WinSpot => {
    const { size, hub } = b.game
    return { ...lessonFireworks({ x: b.x, y: b.y, ...size }), x: b.x + hub.x, top: b.y + hub.y, side: b.x + hub.x > o.width() - 700 ? -1 : 1 }
  }
  const flush = () => {
    for (const { at: b, event: e } of takeLessonNews()) {
      const c = ctxOf(b.game, b.params.v, b.state), spot = spotOf(b)
      if (e.kind === "press") for (const s of e.s) sing(s, s.after ?? 0)
      else if (e.kind === "miss") {
        combat.hear("crack")
        const at = b.game.spots(c).find(q => q.i === b.state.missI) ?? { x: b.game.hub.x, y: b.game.size.h - 60 }
        combat.burst(b.x + at.x, b.y + at.y, 14, DUST, 240, 4)
      } else if (e.kind === "break") { combat.hear("neckBreak"); for (let k = 0; k < 7; k++) combat.burst(b.x + b.game.size.w * (k + 0.5) / 7, b.y + b.game.size.h * 0.7, 9, DUST, 340, 4) }
      else if (e.kind === "mend") combat.hear("reload")
      else if (e.kind === "clear") { combat.burst(spot.x, spot.top, 14, GOLD, 240, 3); fireWinEvent(combat, b.params.clear, spot, lessonGives(), GOLD) }
      else if (e.kind === "prize") { fireWinEvent(combat, b.params.win, spot, lessonGives(), GOLD); announceWin(GOLD) }
    }
  }
  /** The tune that plays now, a little ahead: each cue at its own time on the audio clock. */
  const tune = (b: LessonSeen) => {
    const now = playingOf(b.game, b.params.v, b.state)
    if (!now) { handed.delete(b.id); return }
    let had = handed.get(b.id)
    // (who arrives in the middle does not hear at once all that has gone by)
    if (had?.key !== now.key) handed.set(b.id, had = { key: now.key, next: now.t < 0.4 ? -1 : now.t })
    const till = now.t + AHEAD
    for (const q of now.cues) if (q.s && q.at > had.next && q.at <= till) for (const s of soundsOf(q.s)) sing(s, Math.max(0, q.at - now.t))
    had.next = Math.max(had.next, till)
  }
  const drone = (b: LessonSeen, list: readonly Drone[]) => {
    const on = going.get(b.id) ?? []
    list.forEach((d, i) => {
      if (on[i]?.v !== d.v || !on[i].h) { on[i]?.h?.stop(0.1); on[i] = { v: d.v, h: playNote(d.v, d.m, { sustain: true, vel: d.g, dur: 60, fade: 0.12 }) } }
      on[i].h?.setPitch(d.m, 0.03)
    })
    on.splice(list.length).forEach(x => x.h?.stop(0.18))
    going.set(b.id, on)
  }
  const spotAt = (x: number, y: number): { b: LessonSeen; spot: Spot | null } | null => {
    if (o.editing()) return null
    for (const b of lessonsSeen()) {
      const px = x - b.x, py = y - b.y
      if (onButton(b.game, b.state, px, py)) return { b, spot: null }
      if (!takesPress(b.game, b.params.v, b.state)) continue
      const spot = b.game.spots(ctxOf(b.game, b.params.v, b.state)).find(q => q.round ? ((px - q.x) / (q.w / 2)) ** 2 + ((py - q.y) / (q.h / 2)) ** 2 <= 1 : Math.abs(px - q.x) <= q.w / 2 && Math.abs(py - q.y) <= q.h / 2)
      if (spot) return { b, spot }
    }
    return null
  }
  /** the Baquetas in her hands: a game made for them is played from anywhere by it, with Atirar */
  const holdsSticks = (id: string) => { combat.use(id); const h = combat.held, has = !!h && combat.item(h.item).taps; combat.use("p1"); return has }
  const bySticks = (s: { b: LessonSeen; spot: Spot | null }) => !!s.spot && s.b.game.sticks === s.spot.i && holdsSticks("p1")
  combat.onStickTap(who => {
    const eng = o.engines().find(([id]) => id === who)?.[1], me = eng && !o.editing() ? bodyOf(eng) : null
    const b = me && lessonsSeen().find(q => q.game.sticks !== undefined && nearLesson(q, me) && takesPress(q.game, q.params.v, q.state))
    if (!b) return false
    pressSpot(b.id, b.game.sticks!)
    flush()
    return true
  })
  const along = (b: LessonSeen, spot: Spot, x: number) => (x - b.x - spot.l!) / (spot.r! - spot.l!)
  const use = (b: LessonSeen, spot: Spot | null, x: number, by: string) => {
    if (!spot) { pushLessonButton(b.id); combat.hear("button") }
    else if (spot.hold === "swell") { if (b.state.phase === "play") { grip = { id: b.id, spot, by }; pressSpot(b.id, spot.i) } }
    else if (spot.hold && b.state.phase === "play") { grip = { id: b.id, spot, by }; holdSpot(b.id, spot, spot.hold === "slide" ? Math.max(0, Math.min(1, along(b, spot, x))) : 0) }
    else if (!spot.hold) pressSpot(b.id, spot.i)
    else if (b.state.phase === "won" && spot.hold === "charge") pressSpot(b.id, spot.i, 0.6)
    flush()
  }
  const release = (by: string) => { if (grip?.by !== by) return; const { id, spot } = grip; grip = null; if (spot.hold === "swell") pressSpot(id, spot.i + 1); else letGo(id); flush() }
  /** the instruments played near a game that listens to them */
  const listen = () => {
    if (!lessonsSeen().some(b => b.game.hear)) return
    for (const shot of combat.bullets) {
      if (!shot.note || shot.remote || heard.has(shot)) continue
      heard.add(shot)
      for (const b of lessonsSeen()) {
        if (!b.game.hear || b.state.phase !== "play" || !nearLesson(b, shot)) continue
        const i = b.game.hear(ctxOf(b.game, b.params.v, b.state), shot.note.voice as VoiceId, shot.note.midi)
        if (i >= 0) pressSpot(b.id, i)
      }
    }
  }
  return {
    /** the layout shown changed */
    set(shown: readonly LayoutElement[]) {
      const here = shown.filter(el => el.kind === "lesson" && !el.hidden)
      setLessons(here.map(el => ({ id: el.id, x: el.x, y: el.y, params: el.params.lesson ?? defaultLesson() })))
      for (const b of lessonsSeen()) { const key = `${b.game.id}:${JSON.stringify(b.params.v)}`; if (!loaded.has(key)) { loaded.add(key); preload(b.game, b.params.v) } }
    },
    /** A press at a point of the world: whether it was a game's. */
    press(x: number, y: number, pointer: number, mouse = false): boolean {
      const s = spotAt(x, y)
      if (s && mouse && bySticks(s)) return false // (the click is Atirar's: the Baquetas knock, and the game hears them)
      if (s) use(s.b, s.spot, x, `pointer${pointer}`)
      return !!s
    },
    /** Whether a target or the button is at a point of the world: it goes before the label of Usar drawn there. */
    over: (x: number, y: number): boolean => !!spotAt(x, y),
    /** A pointer that holds something moves, or lets go. */
    drag(x: number, pointer: number) { const b = grip?.by === `pointer${pointer}` ? lessonsSeen().find(q => q.id === grip!.id) : undefined; if (b && grip!.spot.hold === "slide") moveHeld(b.id, along(b, grip!.spot, x)) },
    release(pointer: number) { release(`pointer${pointer}`) },
    /** The mouse is over a point of the world (null: over something else): whether something can be pressed there. */
    hover(p: { x: number; y: number } | null): boolean {
      const s = p ? spotAt(p.x, p.y) : null
      if (s && bySticks(s)) { lessonHover.id = ""; return false }
      lessonHover.id = s ? s.b.id : ""; lessonHover.spot = s?.spot ? s.spot.i : -1
      return !!s
    },
    /** once a frame, before the players */
    step(dt: number) {
      lessonMarks.clear()
      if (!lessonsSeen().length) return
      stepLessons(dt, [...o.engines().map(([, e]) => bodyOf(e)), ...combat.netBodies.filter(b => !b.room)], o.editing())
      if (grip && !gripped(grip)) grip = null
      listen()
      flush()
      for (const b of lessonsSeen()) { tune(b); if (b.game.drones) drone(b, b.game.drones(ctxOf(b.game, b.params.v, b.state))) }
    },
    /** A player of this browser, before the combat's step: Usar presses the target she stands by; where a game has two
     *  at once, Usar is the left one's and Golpe the right one's. key, key2: what they are called. */
    player(id: string, eng: ChickenEngine, input: Input, key: string, key2: string) {
      if (!lessonsSeen().length || o.editing()) return
      const by = `player${id}`
      if (grip?.by === by) {
        const b = lessonsSeen().find(q => q.id === grip!.id)
        if (b && grip.spot.hold === "slide") moveHeld(b.id, along(b, grip.spot, bodyOf(eng).x))
        if (!input.grabHeld) release(by)
        input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false
        return
      }
      if (combat.seated || combat.hover || combat.hoverOwned || combat.chestNear || combat.seatNear) return
      const me = bodyOf(eng)
      if (me.busy) return
      for (const b of lessonsSeen()) {
        const x = me.x - b.x, y = me.y - b.y, { size, hub } = b.game
        if (x < -REACH || x > size.w + REACH || y < size.h - 260 || y > size.h + 70) continue
        const button = buttonShown(b.state) && Math.abs(x - hub.x) < REACH_ONE
        if (!button && !takesPress(b.game, b.params.v, b.state)) continue
        const spots = b.game.spots(ctxOf(b.game, b.params.v, b.state)), far = spots.length > 2 ? REACH : REACH_ONE, two = spots.length === 2
        const from = (q: Spot) => q.hold === "slide" ? Math.max(0, q.l! - 40 - x, x - q.r! - 40) : q.w > REACH * 2 && q.from === undefined ? Math.max(0, Math.abs(x - q.x) - q.w / 2) : Math.abs(x - (q.from ?? q.x))
        const spot = button ? null : two && Math.abs(x - size.w / 2) < size.w / 2 + REACH ? spots[0] : spots.reduce<Spot | null>((best, q) => from(q) <= far && (!best || from(q) < from(best)) ? q : best, null)
        if (!button && !spot) continue
        const list = lessonMarks.get(b.id) ?? []
        // (with the Baquetas nothing has to be aimed at)
        if (!spot || b.game.sticks !== spot.i || !holdsSticks(id)) list.push({ spot: spot ? spot.i : -1, key, by: id, ...(two && spot ? { key2 } : {}) }); lessonMarks.set(b.id, list)
        if (input.grab) use(b, spot, me.x, by)
        if (two && spot && input.melee) { use(b, spots[1], me.x, by); input.melee = false }
        input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false
        return
      }
    },
    /** The view near a game that somebody plays: all of it, and her. */
    camera(px: number, py: number, viewW: number, viewH: number) {
      if (o.editing()) return null
      for (const b of lessonsSeen()) {
        const { w, h } = b.game.size, mid = b.x + w / 2, floor = b.y + h
        if (b.state.phase === "idle" || Math.abs(px - mid) > w / 2 + VIEW.reach - 200 || py > floor + 60 || py < b.y - 300) continue
        const zoomMult = Math.min(1, viewH / (h + VIEW.over + (b.game.above ?? 0)), viewW / (w + VIEW.side * 2)), half = viewW / zoomMult / 2 - 70
        return { zoomMult, focusX: half > 0 ? Math.max(px - half, Math.min(px + half, mid)) : px, lookDown: 0, smooth: 0.7 }
      }
      return null
    },
    stop() { combat.onStickTap(null); going.forEach(on => on.forEach(x => x.h?.stop(0.05))); going.clear(); handed.clear(); setLessons([]); lessonMarks.clear(); lessonHover.id = ""; grip = null },
  }
}
