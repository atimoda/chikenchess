// Text and Chalkboard ghosts use the real movement engine. Their items have a separate combat instance.
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { stickFor, type InputDeviceId } from "@/lib/chicken/input-devices"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { nearBoard } from "@/lib/pigchicken/chalkboard"
import type { Box, MusicOut } from "@/lib/pigchicken/combat"
import { GHOST_ACTIONS, createGhostPlayback, resolveGhost, type GhostCatalog, type GhostDefinition, type GhostHeld } from "@/lib/pigchicken/ghosts"
import type { GhostSession } from "@/lib/pigchicken/ghost-recorder"
import { setGhostRoom } from "@/lib/pigchicken/house-rooms-store"
import { elementRoom, houseRooms, roomShotWalls, type HouseRoom } from "@/lib/pigchicken/house-rooms"
import { isChalkElement, layoutFloorBelow, type LayoutElement } from "@/lib/pigchicken/layout"
import type { Zone } from "@/lib/pigchicken/music"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { stageHeight, stageTop, stageWidth, stageY } from "@/lib/stage-size"
import { createGhostItem } from "./ghost-item"

export const GHOST_OPACITY = 0.5
export const GHOST_FADE = 0.3

type Ghost = {
  eng: ChickenEngine; div: HTMLDivElement; definition: GhostDefinition; room: string | null
  item?: ReturnType<typeof createGhostItem>; actions: GhostHeld; aim?: number
}
type PlayingGhost = Ghost & { playback: ReturnType<typeof createGhostPlayback>; key: string; seen: number }

export type GhostFrame = {
  elements: LayoutElement[]
  catalog?: GhostCatalog
  session: GhostSession | null
  devices: InputDeviceId[] | null
  aimDeadzone: number
  players: { x: number; y: number; room?: string | null }[]
  camX: number; camY: number; zoom: number; dt: number
  walls: { lo: number; hi: number; top?: number }
  boxes: Box[]
  zone: (x: number, y: number) => Zone
  vignette: HTMLDivElement | null
}

export function createTrainingGhosts(host: HTMLElement, out: MusicOut) {
  const ghosts = new Map<string, PlayingGhost>()
  let session: { request: GhostSession; ghost: Ghost; playback?: ReturnType<typeof createGhostPlayback> } | undefined
  let frame: GhostFrame
  const destroy = (g: Ghost) => {
    g.item?.stop()
    g.eng.destroy()
    g.div.remove()
  }
  const drop = (id: string) => {
    const g = ghosts.get(id)
    if (g) destroy(g)
    ghosts.delete(id)
  }
  const stopSession = () => {
    if (!session) return
    destroy(session.ghost)
    session.request.engine = undefined
    session = undefined
    setGhostRoom(null)
  }
  const create = (definition: GhostDefinition, el: LayoutElement, room: HouseRoom | null, request?: GhostSession): Ghost => {
    const div = document.createElement("div")
    div.dataset.trainingGhost = el.id
    if (room) div.dataset.patioGhostRoom = room.id
    div.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:${request ? 1 : 0};filter:grayscale(1) brightness(2.5)`
    host.appendChild(div)
    const eng = createChickenEngine(div, {
      look: LOOK_ART.breedLook(definition.breed),
      groundHeight: stageHeight() - WORLD_GROUND_Y - frame.camY,
      fixedScale: true, ghost: true,
      onInput: request?.mode === "record" ? (dt, pressed) => {
        const actions: GhostHeld = {}
        for (const action of GHOST_ACTIONS) {
          const move = action !== "fire" && action !== "melee" && action !== "throw" && action !== "reload"
          if ((move || definition.item) && (pressed(action) || request.pointerButtons[action] || request.pointerTaps[action])) actions[action] = true
        }
        request.pointerTaps = {}
        const { shoulder } = eng.getState()
        const stick = definition.item && stickFor(frame.devices, 1, frame.aimDeadzone)
        const p = request.pointer
        const aim = stick ? Math.round(Math.atan2(stick.y, stick.x) * 180 / Math.PI) : definition.item && p
          ? Math.round(Math.atan2((stageY(p.y) - stageHeight() / 2) / frame.zoom + stageHeight() / 2 - shoulder.y,
             (p.x - stageWidth() / 2) / frame.zoom + stageWidth() / 2 - shoulder.x) * 180 / Math.PI)
          : undefined
        g.actions = actions
        g.aim = aim
        if (request.recorder?.sample(dt, actions, aim)) request.finish(true)
      } : undefined,
    })
    eng.setGame({ gameMode: true })
    eng.setDevices(request?.mode === "record" ? frame.devices : [])
    eng.setRoom(room?.id ?? null)
    const g: Ghost = { eng, div, definition, room: room?.id ?? null, actions: {} }
    place(g, el, room)
    return g
  }
  const place = (g: Ghost, el: LayoutElement, room: HouseRoom | null) => {
    const b = el.params.chalkboard!
    const x = el.x + el.w / 2 + b.ghostX
    const startY = el.y + el.h + b.ghostY
    const floor = room ? (room.floors.find(y => y >= startY - 4) ?? room.room.b) : layoutFloorBelow(frame.elements, x, startY)
    g.eng.placeAt(x - frame.camX, floor + frame.camY - 1, g.definition.face)
    g.actions = {}
    g.aim = undefined
    g.item?.stop()
    g.item = g.definition.item ? createGhostItem(g.eng, g.definition.item, out, room ? { id: room.id, ...roomShotWalls(room) } : null) : undefined
  }
  const drive = (g: Ghost, room: HouseRoom | null) => {
    g.eng.setBounds(room && !room.outline ? { lo: room.room.l - frame.camX, hi: room.room.r - frame.camX, top: room.room.t + frame.camY } : frame.walls)
    g.eng.setCameraZoom(frame.zoom)
    g.item?.step(frame, g.actions, g.aim)
  }
  const play = (g: Ghost) => {
    const playback = createGhostPlayback(g.definition)
    g.eng.setBot(dt => {
      g.actions = playback.advance(dt, !g.definition.waitForGround || g.eng.getMotionState().grounded)
      g.aim = playback.aim
      return g.actions
    })
    return playback
  }
  const cycle = (g: Ghost, playback: ReturnType<typeof createGhostPlayback>, el: LayoutElement, room: HouseRoom | null) => {
    // Leave time to see even a very quick tap before resetting the actor.
    const minimum = GHOST_FADE * 2
    if (playback.done && playback.elapsed >= minimum) {
      place(g, el, room)
      playback.reset()
    }
    const remaining = Math.max(playback.remaining, minimum - playback.elapsed)
    return Math.max(0, Math.min(1, playback.elapsed / GHOST_FADE, remaining / GHOST_FADE))
  }
  const actors = () => [...ghosts.values(), ...(session ? [session.ghost] : [])]
  return {
    engines: () => actors().map(g => g.eng),
    armed: () => actors().filter(g => g.item),
    frame(f: GhostFrame) {
      frame = f
      const rooms = houseRooms(f.elements)
      const roomById = new Map(rooms.map(r => [r.id, r]))
      const request = f.session
      if (session?.request !== request) stopSession()
      if (request) {
        const el = f.elements.find(e => e.id === request.sourceId && isChalkElement(e.kind) && !!e.params.chalkboard && !e.depth)
        if (!el) request.finish(false)
        else {
          const room = roomById.get(elementRoom(rooms, el) ?? "") ?? null
          if (!session) {
            const ghost = create(request.definition, el, room, request)
            session = { request, ghost, playback: request.mode === "test" ? play(ghost) : undefined }
            request.engine = ghost.eng
            setGhostRoom(room?.id ?? null)
            for (const id of ghosts.keys()) drop(id)
          }
          const g = session.ghost
          if (session.playback) g.div.style.opacity = String(GHOST_OPACITY * cycle(g, session.playback, el, room))
          else g.eng.setDevices(f.devices)
          drive(g, room)
          if (f.vignette) {
            const { x, y } = g.eng.getState().shoulder
            f.vignette.style.setProperty("--ghost-x", `${stageWidth() / 2 + (x - stageWidth() / 2) * f.zoom}px`)
            f.vignette.style.setProperty("--ghost-y", `${stageTop() + stageHeight() / 2 + (y - stageHeight() / 2) * f.zoom}px`)
          }
        }
        return
      }
      const live = new Set<string>()
      for (const el of f.elements) {
        const b = isChalkElement(el.kind) ? el.params.chalkboard : undefined
        if (!b?.demo || el.depth) continue
        const definition = resolveGhost(f.catalog, b.demo)
        if (!definition) continue
        live.add(el.id)
        const roomId = elementRoom(rooms, el)
        const room = roomId ? roomById.get(roomId) ?? null : null
        const near = f.players.some(p => (p.room ?? null) === roomId && nearBoard(el, b, p.x, p.y))
        let g = ghosts.get(el.id)
        const key = `${b.demo}:${el.x}:${el.y}:${el.w}:${el.h}:${b.ghostX}:${b.ghostY}:${roomId ?? ""}`
        if (g && (g.key !== key || g.definition !== definition)) { drop(el.id); g = undefined }
        if (!g) {
          if (!near) continue
          const actor = create(definition, el, room)
          // Keep the state that the engine and the renderer read on the same object.
          g = Object.assign(actor, { playback: play(actor), key, seen: 0 })
          ghosts.set(el.id, g)
        }
        g.seen = Math.max(0, Math.min(1, g.seen + (near ? 1 : -1) * f.dt / GHOST_FADE))
        if (!near && g.seen <= 0) { drop(el.id); continue }
        const opacity = GHOST_OPACITY * g.seen * cycle(g, g.playback, el, room)
        drive(g, room)
        g.div.style.opacity = opacity.toFixed(3)
      }
      for (const id of ghosts.keys()) if (!live.has(id)) drop(id)
    },
    dispose() {
      stopSession()
      for (const id of ghosts.keys()) drop(id)
    },
  }
}
