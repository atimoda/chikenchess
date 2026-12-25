"use client"

// The chicks (pintinhos) that follow the player's chicken (the "mother"): bots of the 'chick' species, each with its
// own engine (every movement mechanic, chick tuning) driven by the follow brain (lib/chicken/chick-follow.ts)
// instead of input. Mounted by ChickenLayer, so they exist wherever she does: on the globe (the first screen) and in
// every Pátio. CHICK_START chicks in random realistic styles fall from the sky one after another right after her
// (CHICK_DROP_DELAY, then CHICK_DROP_GAP apart); a new spawnKey (another Pátio) brings a new random flock, and null
// waits (the Pátio still loading). A Pátio that opened with a cutscene may already have its flock (the chicks born at the
// end of it, lib/cutscene/curtain.ts): those come instead, on the ground where the story left them. In the Pátio, the Parquinho moves them with its camera and catches them with the
// Passaguá (through `engines`, like the local players'); one let out of a Gaiola comes back to the flock as the chick
// it was (lib/chicken/chick-release.ts). Online, each chick's look is kept beside its engine, so the other browsers
// draw the same one (lib/chicken/net-chicks.ts).
import { useEffect, useRef } from "react"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { createFollowBrain, followStep, type FollowActions, type FollowBrain } from "@/lib/chicken/chick-follow"
import { CHICK_STYLES, chickArt, randomChickStyle } from "@/lib/chicken/chick-art"
import { setChickStyle } from "@/lib/chicken/net-chicks"
import { onChickRelease } from "@/lib/chicken/chick-release"
import { curtain } from "@/lib/cutscene/curtain"
import { requestGameFrame, cancelGameFrame } from "@/lib/game-frame"

export const CHICK_START = 4
export const CHICK_DROP_DELAY = 700, CHICK_DROP_GAP = 260

export function ChickFlock({ lead, groundHeight, engines, count = CHICK_START, fixedScale = false, spawnKey }: {
  lead: ChickenEngine | null
  groundHeight: number
  engines: React.RefObject<Map<string, ChickenEngine>>
  count?: number
  fixedScale?: boolean
  spawnKey?: string | null
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const groundRef = useRef(groundHeight)
  groundRef.current = groundHeight
  useEffect(() => {
    const host = hostRef.current, map = engines.current
    if (!host || !lead || spawnKey === null || count <= 0) return
    const brains = new Map<string, { brain: FollowBrain; actions: FollowActions }>()
    const timers: number[] = []
    const tag = `${spawnKey ?? "globe"}-${Date.now()}`
    // a chick of this style joins the flock; place puts it where it starts
    const hatch = (id: string, style: (typeof CHICK_STYLES)[number], place: (eng: ChickenEngine) => void) => {
      const eng = createChickenEngine(host, { groundHeight: groundRef.current, fixedScale, species: "chick", art: chickArt(style) })
      setChickStyle(eng, CHICK_STYLES.indexOf(style))
      eng.setGame({ gameMode: true })
      eng.setDevices([])
      const entry = { brain: createFollowBrain(), actions: {} as FollowActions }
      eng.setBot(() => entry.actions)
      place(eng)
      map.set(id, eng); brains.set(id, entry)
    }
    const brood = curtain.brood(spawnKey)
    let waiting = 0
    const gather = () => {
      if (!spawnKey || !curtain.stands(spawnKey)) { waiting = requestGameFrame(gather); return }
      const { x, y } = lead.getMotionState()
      brood?.forEach((c, i) => hatch(`chick-${tag}-${i}`, CHICK_STYLES.find(s => s.id === c.style) ?? CHICK_STYLES[0], eng => eng.placeAt(x + c.x, y, c.flip ? -1 : 1)))
      curtain.take()
    }
    if (brood) gather()
    else for (let i = 0; i < count; i++) {
      timers.push(window.setTimeout(() => {
        // just behind her, alternating sides, a little scattered
        hatch(`chick-${tag}-${i}`, randomChickStyle("realista"), eng => eng.dropAt(lead.getMotionState().x + (i % 2 ? -1 : 1) * (50 + 24 * Math.floor(i / 2) + Math.random() * 20)))
      }, CHICK_DROP_DELAY + i * CHICK_DROP_GAP))
    }
    // a chick let out of a Gaiola (lib/chicken/chick-release.ts): the same chick again, falling from where its cage is
    let released = 0
    const offRelease = onChickRelease(r => hatch(`chick-${tag}-r${released++}`, CHICK_STYLES[r.style] ?? CHICK_STYLES[0], eng => eng.placeAt(r.x, r.y)))
    let last = performance.now(), raf = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
      const ls = lead.getMotionState()
      brains.forEach((entry, id) => {
        const eng = map.get(id)
        if (!eng) { brains.delete(id); return } // caught
        const me = eng.getMotionState()
        if (me.held || me.state.startsWith("portal")) { entry.actions = {}; return }
        const r = followStep(entry.brain, me, ls, dt)
        entry.actions = r.actions
        if (r.lost) eng.dropAt(ls.x + (Math.random() * 2 - 1) * 80)
      })
      raf = requestGameFrame(tick)
    }
    raf = requestGameFrame(tick)
    return () => {
      offRelease()
      timers.forEach(t => window.clearTimeout(t))
      cancelGameFrame(waiting)
      cancelGameFrame(raf)
      brains.forEach((_, id) => { map.get(id)?.destroy(); map.delete(id) })
    }
  }, [lead, engines, count, fixedScale, spawnKey])
  useEffect(() => { engines.current.forEach(eng => eng.setGroundHeight(groundHeight)) }, [engines, groundHeight])
  return <div ref={hostRef} data-patio-actors className="pointer-events-none fixed inset-0 z-[199]" />
}
