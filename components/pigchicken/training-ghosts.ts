// Text and Chalkboard ghosts use the real movement engine. Their items have a separate combat instance.
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { stickFor, type InputDeviceId } from "@/lib/chicken/input-devices"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { nearBoard } from "@/lib/pigchicken/chalkboard"
import type { Box, MusicOut } from "@/lib/pigchicken/combat"
import { GHOST_ACTIONS, createGhostPlayback, resolveGhost, type GhostCatalog, type GhostDefinition, type GhostHeld } from "@/lib/pigchicken/ghosts"
import type { GhostRecording } from "@/lib/pigchicken/ghost-recorder"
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
  recording: GhostRecording | null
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
  let recording: { request: GhostRecording; ghost: Ghost } | undefined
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
  const stopRecording = () => {
    if (!recording) return
    destroy(recording.ghost)
    recording.request.engine = undefined
    recording = undefined
    setGhostRoom(null)
  }
  const create = (definition: GhostDefinition, el: LayoutElement, room: HouseRoom | null, request?: GhostRecording): Ghost => {
    const div = document.createElement("div")
    div.dataset.trainingGhost = el.id
    if (room) div.dataset.patioGhostRoom = room.id
    div.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:${request ? 1 : 0};filter:grayscale(1) brightness(2.5)`
    host.appendChild(div)
    const eng = createChickenEngine(div, {
      look: LOOK_ART.breedLook(definition.breed),
      groundHeight: stageHeight() - WORLD_GROUND_Y - frame.camY,
      fixedScale: true, ghost: true,
      onInput: request && ((dt, pressed) => {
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
        if (request.recorder.sample(dt, actions, aim)) request.finish(true)
      }),
    })
    eng.setGame({ gameMode: true })
    eng.setDevices(request ? frame.devices : [])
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
  return {
    engines: () => [...ghosts.values(), ...(recording ? [recording.ghost] : [])].map(g => g.eng),
    armed: () => [...ghosts.values(), ...(recording ? [recording.ghost] : [])].filter(g => g.item),
    frame(f: GhostFrame) {
      frame = f
      const rooms = houseRooms(f.elements)
      const roomById = new Map(rooms.map(r => [r.id, r]))
      const request = f.recording
      if (recording?.request !== request) stopRecording()
      if (request) {
        const el = f.elements.find(e => e.id === request.sourceId && isChalkElement(e.kind) && !!e.params.chalkboard && !e.depth)
        if (!el) request.finish(false)
        else {
          const room = roomById.get(elementRoom(rooms, el) ?? "") ?? null
          if (!recording) {
            recording = { request, ghost: create(request.definition, el, room, request) }
            request.engine = recording.ghost.eng
            setGhostRoom(room?.id ?? null)
            for (const id of ghosts.keys()) drop(id)
          }
          const g = recording.ghost
          g.eng.setDevices(f.devices)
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
          const playback = createGhostPlayback(definition)
          const ghost = { ...create(definition, el, room), playback, key, seen: 0 }
          const eng = ghost.eng
          eng.setBot(dt => {
            ghost.actions = playback.advance(dt, definition.waitForGround && eng.getMotionState().grounded, definition.platformUp && eng.onFloatingFloor())
            ghost.aim = playback.aim
            return ghost.actions
          })
          ghosts.set(el.id, ghost)
          g = ghost
        }
        g.seen = Math.max(0, Math.min(1, g.seen + (near ? 1 : -1) * f.dt / GHOST_FADE))
        if (!near && g.seen <= 0) { drop(el.id); continue }
        const minimumCycle = GHOST_FADE * 2
        if (g.playback.done && g.playback.elapsed >= minimumCycle) {
          place(g, el, room)
          g.playback.reset()
        }
        drive(g, room)
        const remaining = Math.max(g.playback.remaining, minimumCycle - g.playback.elapsed)
        const round = Math.min(1, g.playback.elapsed / GHOST_FADE, remaining / GHOST_FADE)
        g.div.style.opacity = String(Math.max(0, GHOST_OPACITY * g.seen * round).toFixed(3))
      }
      for (const id of ghosts.keys()) if (!live.has(id)) drop(id)
    },
    dispose() {
      stopRecording()
      for (const id of ghosts.keys()) drop(id)
    },
  }
}
