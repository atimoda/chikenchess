// The Tratores in the Parquinho (lib/pigchicken/tractor.ts has the rules, tractor-store.ts who moves them): the
// players in each trailer, the events that start a drive by itself, Usar at the cab (get in, get out), the driver's
// left and right, the seat she is held on while she drives, the players of a match put in the trailer when it begins,
// and the colliders (the trailer, the hood, the roof) moved to where each tractor is now.
import type { ChickenEngine } from "@/lib/chicken/engine"
import type { FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { atTractorCab, cabExit, canDrive, driverSeat, inTrailer, tractorColliders, trailerSpots } from "@/lib/pigchicken/tractor"
import { drivenBy, getInTractor, getOutOfTractor, setTractorWalls, steerTractor, stepTractors, takeTractorGather, tractorsSeen } from "@/lib/pigchicken/tractor-store"

// what Usar does at each tractor a player of this screen stands at (or drives) now, with that player's key
export const tractorHints = new Map<string, { leave: boolean; key: string; by: string }>()

const bodyOf = (e: ChickenEngine) => {
  const st = e.getMotionState()
  return { x: st.x + liveCamera.x, y: st.y - liveCamera.y }
}

export function bindTractorPlay(o: {
  engines: () => [string, ChickenEngine][]
  /** the other browsers' chickens (world feet): they ride in the trailers too */
  others: () => readonly { x: number; y: number }[]
  present?: (pid: number) => boolean
  editing: () => boolean
  /** the Pátio's match now (null: none in this Pátio) */
  match: () => { phase: string; round: number } | null
  /** whether a player of this screen plays the match that began (she goes into the trailer) */
  inMatch: (local: string) => boolean
}) {
  // Pular a frame ago, for each player (she gets out on the press)
  const jumped = new Map<string, boolean>()
  // the colliders' nodes of each tractor and the box each one was given last
  const nodes = new Map<string, { trailer: HTMLElement | null; floors: HTMLElement | null }>()
  const said = new Map<HTMLElement, string>()
  const place = (el: HTMLElement | null, box: string) => { if (el && said.get(el) !== box) { el.dataset.chickenWorldBox = box; said.set(el, box) } }
  return {
    /** once a frame, before the players: the tractors move, and the players of a match that began go into a trailer */
    step(dt: number, walls: { l: number; r: number }) {
      tractorHints.clear()
      setTractorWalls(walls.l, walls.r)
      const engines = o.engines(), editing = o.editing()
      const bodies = [...engines.map(([, e]) => bodyOf(e)), ...o.others()]
      stepTractors(dt, { match: o.match(), riders: t => bodies.filter(b => inTrailer(t.box, t.box.params.flip, t.off, b)).length, present: o.present, editing })
      const g = takeTractorGather()
      if (g && !editing) {
        const list = engines.filter(([id]) => !drivenBy(id) && o.inMatch(id))
        const spots = trailerSpots(g, g.params.flip, 0, list.length)
        list.forEach(([, e], i) => e.placeAt(spots[i].x - liveCamera.x, spots[i].y + liveCamera.y, g.params.flip ? -1 : 1))
      }
      // the colliders go where each tractor is (patio-layout.tsx draws them at its place)
      for (const t of tractorsSeen()) {
        let n = nodes.get(t.box.id)
        if (!n || !n.trailer?.isConnected || !n.floors?.isConnected) {
          const q = (part: string) => document.querySelector<HTMLElement>(`[data-tractor="${CSS.escape(t.box.id)}"][data-tractor-part="${part}"]`)
          n = { trailer: q("trailer"), floors: q("floors") }
          nodes.set(t.box.id, n)
        }
        const c = tractorColliders(t.box.params.flip), x = Math.round((t.box.x + t.off) * 10) / 10
        place(n.trailer, `${x + c.trailer.x},${t.box.y + c.trailer.y},${c.trailer.w},${c.trailer.h}`)
        place(n.floors, `${x},${t.box.y},${t.box.w},${t.box.h}`)
      }
    },
    /** a player of this screen: at the wheel, left and right drive and Usar or Pular gets her out (onto the cab's
     * roof); by the cab of a tractor she may drive, Usar gets her in (it is the tractor's, not Pegar's) */
    player(local: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      const take = () => { input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false }
      const a = eng.peekActions(), was = jumped.get(local) ?? false
      jumped.set(local, a.jump)
      const t = drivenBy(local)
      if (t) {
        steerTractor(local, (a.right ? 1 : 0) - (a.left ? 1 : 0))
        tractorHints.set(t.box.id, { leave: true, key, by: local })
        if (input.grab || (a.jump && !was)) {
          const out = cabExit(t.box, t.box.params.flip, t.off)
          getOutOfTractor(local)
          eng.setGame({ seat: null })
          eng.placeAt(out.x - liveCamera.x, out.y + liveCamera.y)
        }
        take()
        return
      }
      if (o.editing()) return
      const b = bodyOf(eng)
      for (const s of tractorsSeen()) {
        if (!canDrive(s, s.box.params) || !atTractorCab(s.box, s.box.params.flip, s.off, b)) continue
        if (!tractorHints.has(s.box.id)) tractorHints.set(s.box.id, { leave: false, key, by: local })
        if (input.grab) getInTractor(s.box.id, local)
        take()
        return
      }
    },
    /** where a player of this screen sits while she drives (world feet; null: she does not) */
    seat(local: string): { x: number; y: number; face: number; keepJump: boolean } | null {
      const t = drivenBy(local)
      if (!t) return null
      const s = driverSeat(t.box, t.box.params.flip, t.off)
      return { x: s.x, y: s.y, face: s.face, keepJump: true }
    },
  }
}
