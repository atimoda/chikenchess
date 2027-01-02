// The Braços do violão in the Parquinho's frame (lib/pigchicken/fretboard.ts has the rules, fretboard-store.ts who
// decides): the notes played with the mouse, a finger or Usar, what it all sounds like, the frets she climbs, the view
// that shows the whole neck and what a win gives, out of the sound hole.
import type { ChickenEngine } from "@/lib/chicken/engine"
import type { Combat } from "@/lib/pigchicken/combat"
import {
  FRETBOARD_SIZE, HOLE, NECK, boardOf, buttonShown, canPlay, crackOpen, CRACKS, defaultFretboard, neckStands, noteAt, onButton, stringX, winChord,
} from "@/lib/pigchicken/fretboard"
import {
  fretboardGives, fretboardsSeen, playFretboard, pushFretboardButton, setFretboards, stepFretboards, takeFretboardNews, type FretboardSeen,
} from "@/lib/pigchicken/fretboard-store"
import { preloadStrings } from "@/lib/pigchicken/guitar-play"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { playNote } from "@/lib/pigchicken/synth"
import { announceWin, fireWinEvent, type WinSpot } from "@/lib/pigchicken/win-event"
import { fretboardHover, fretboardMarks } from "./draw/fretboard"

type Input = { grab?: boolean; grabHeld?: boolean; grabReleased?: boolean }
const WOOD = "#c08a55", GOLD = "#ffd24a", AWAY_Y = -90000
/** How near the sound hole she has to be for Usar to press the button. */
const BUTTON_REACH = 190
// how far from the neck's middle the view still opens to show all of it, and what it leaves over and beside it
const VIEW = { reach: 470, over: 90, side: 70 }

const bodyOf = (e: ChickenEngine) => { const st = e.getMotionState(); return { x: st.x + liveCamera.x, y: st.y - liveCamera.y, scale: st.scale, busy: !!st.held || st.state.startsWith("portal") } }

/** Where a win's fireworks leave from: the ground, on both sides of the neck. */
export const fretboardFireworks = (b: { x: number; y: number }) => ({ x: b.x + HOLE.x, ground: b.y + FRETBOARD_SIZE.h, spread: 420 })

export function bindFretboardPlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; editing: () => boolean; width: () => number }) {
  const ledges = new Map<string, HTMLElement>()
  const at = (b: FretboardSeen, x: number, y: number) => ({ x: b.x + x, y: b.y + y })
  /** the prize goes to the guitar's right, clear of the neck (to its left by the Pátio's end) */
  const spotOf = (b: FretboardSeen): WinSpot => ({ ...fretboardFireworks(b), top: b.y + HOLE.y - HOLE.r, side: b.x + HOLE.x > o.width() - 560 ? -1 : 1 })
  /** what happened, heard and seen */
  const flush = () => {
    for (const { at: b, event: e } of takeFretboardNews()) {
      const mid = at(b, HOLE.x, HOLE.y)
      if (e.kind === "note") playNote("guitar", boardOf(b.params).notes[e.i].midi, { dur: 1.8, vel: e.vel })
      else if (e.kind === "miss") {
        combat.hear("crack")
        // (the splinters jump off the crack that has just opened)
        const c = CRACKS.reduce((best, _, k) => { const v = crackOpen(k, b.state.misses, b.params.misses) - crackOpen(k, b.state.misses - 1, b.params.misses); return v > best.v ? { k, v } : best }, { k: 4, v: 0 }).k
        const p = at(b, NECK.mid, CRACKS[c][4][1]); combat.burst(p.x, p.y, 16, WOOD, 260, 4)
      } else if (e.kind === "break") {
        combat.hear("neckBreak")
        for (const line of CRACKS) { const p = at(b, NECK.mid, line[4][1]); combat.burst(p.x, p.y, 9, WOOD, 360, 4) }
      } else if (e.kind === "mend") combat.hear("reload")
      else if (e.kind === "clear") {
        combat.burst(mid.x, mid.y - HOLE.r, 14, "#ffd24a", 230, 3)
        fireWinEvent(combat, b.params.clear, spotOf(b), fretboardGives(), GOLD)
      } else if (e.kind === "win") winChord(b.params).forEach((midi, i) => playNote("guitar", midi, { at: 0.12 + i * 0.09, dur: 2.4 - i * 0.12, vel: 0.75 }))
      else if (e.kind === "prize") { fireWinEvent(combat, b.params.win, spotOf(b), fretboardGives(), GOLD); announceWin(GOLD) }
    }
  }
  const spot = (x: number, y: number): { b: FretboardSeen; note: number } | "neck" | null => {
    if (o.editing()) return null
    for (const b of fretboardsSeen()) {
      const px = x - b.x, py = y - b.y
      if (onButton(b.state, px, py)) return { b, note: -1 }
      const note = canPlay(b.state) ? noteAt(b.params, px, py) : -1
      if (note >= 0) return { b, note }
      if (canPlay(b.state) && px > NECK.l - 10 && px < NECK.r + 10 && py > NECK.nut - 50 && py < NECK.end) return "neck"
    }
    return null
  }
  const use = ({ b, note }: { b: FretboardSeen; note: number }) => { if (note < 0) { pushFretboardButton(b.id); combat.hear("button") } else playFretboard(b.id, note); flush() }
  return {
    /** the layout shown changed */
    set(shown: readonly LayoutElement[]) {
      const here = shown.filter(el => el.kind === "fretboard" && !el.hidden)
      setFretboards(here.map(el => ({ id: el.id, x: el.x, y: el.y, params: el.params.fretboard ?? defaultFretboard() })))
      if (here.length) preloadStrings("guitar")
    },
    /** A press at a point of the world: whether it was the guitar's (between two notes it does nothing, but it neither
     *  fires nor walks). */
    press(x: number, y: number): boolean {
      const s = spot(x, y)
      if (s && s !== "neck") use(s)
      return !!s
    },
    /** Whether a note or the button is at a point of the world: it goes before the label of Usar drawn there. */
    over(x: number, y: number): boolean { const s = spot(x, y); return !!s && s !== "neck" },
    /** The mouse is over a point of the world (null: over something else): whether a note or the button is there. */
    hover(p: { x: number; y: number } | null): boolean {
      const s = p ? spot(p.x, p.y) : null, on = !!s && s !== "neck"
      fretboardHover.id = on ? s.b.id : ""; fretboardHover.note = on ? s.note : -1
      return on
    },
    /** once a frame, before the players */
    step(dt: number) {
      fretboardMarks.clear()
      if (!fretboardsSeen().length) return
      stepFretboards(dt, [...o.engines().map(([, e]) => bodyOf(e)), ...combat.netBodies.filter(b => !b.room)], o.editing())
      flush()
      // no fret to stand on while the neck is in pieces
      for (const b of fretboardsSeen()) {
        let el = ledges.get(b.id)
        if (!el?.isConnected) { el = document.querySelector<HTMLElement>(`[data-fretboard="${CSS.escape(b.id)}"]`) ?? undefined; if (!el) continue; ledges.set(b.id, el) }
        const box = `${b.x + NECK.l},${neckStands(b.state) ? b.y + NECK.nut : AWAY_Y},${NECK.r - NECK.l},${NECK.end - NECK.nut}`
        if (el.dataset.chickenWorldBox !== box) el.dataset.chickenWorldBox = box
      }
    },
    /** A player of this browser, before the combat's step: on the neck, Usar plays the note she is at; under it, it
     *  presses the button. key: what her Usar is called. */
    player(eng: ChickenEngine, input: Input, key: string, by: string) {
      if (!fretboardsSeen().length || o.editing() || combat.seated || combat.hover || combat.hoverOwned || combat.chestNear || combat.seatNear) return
      const me = bodyOf(eng)
      if (me.busy) return
      for (const b of fretboardsSeen()) {
        const x = me.x - b.x, y = me.y - b.y
        // (the note at her chest)
        const note = canPlay(b.state) && x > NECK.l - 30 && x < NECK.r + 30 ? noteAt(b.params, Math.max(stringX(0), Math.min(stringX(5), x)), y - 62 * me.scale, 46) : -1
        if (note < 0 && !(buttonShown(b.state) && Math.abs(x - HOLE.x) < BUTTON_REACH && y > NECK.end - 40 && y < FRETBOARD_SIZE.h + 60)) continue
        const list = fretboardMarks.get(b.id) ?? []
        list.push({ note, key, by }); fretboardMarks.set(b.id, list)
        if (input.grab) use({ b, note })
        input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false
        return
      }
    },
    /** The view near a guitar that somebody plays: all of the neck, and her. */
    camera(px: number, py: number, viewW: number, viewH: number) {
      if (o.editing()) return null
      for (const b of fretboardsSeen()) {
        const mid = b.x + NECK.mid, floor = b.y + FRETBOARD_SIZE.h
        if (b.state.phase === "idle" || Math.abs(px - mid) > VIEW.reach || py > floor + 60 || py < b.y - 300) continue
        const zoomMult = Math.min(1, viewH / (FRETBOARD_SIZE.h + VIEW.over), viewW / (NECK.r - NECK.l + VIEW.side * 2)), half = viewW / zoomMult / 2 - 70
        return { zoomMult, focusX: half > 0 ? Math.max(px - half, Math.min(px + half, mid)) : px, lookDown: 0, smooth: 0.7 }
      }
      return null
    },
    stop() { setFretboards([]); fretboardMarks.clear(); fretboardHover.id = ""; ledges.clear() },
  }
}
