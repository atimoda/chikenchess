// The NPCs of the layout (lib/pigchicken/npc.ts) in the Parquinho: each one a chicken with the real movement engine,
// driven by the bots' brain (mode 'follow', no items) round its spot. The Parquinho moves them with its camera, like
// the chicks (`engines`), and hands them the frame: the layout, the players and the world's solid boxes.
// In the Modo editor they stand still at their spot, so dragging one moves it at once; a change of spot puts it back
// there, a change of look makes it again. Each browser runs its own (online the others see theirs, not this one's).
import { botStep, createBotBrain, type BotActions, type BotBody, type BotBrain } from "@/lib/chicken/bot-brain"
import { botParams } from "@/lib/chicken/bot-params"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { floorUnder, roofOver } from "@/lib/pigchicken/bot-sense"
import type { Box } from "@/lib/pigchicken/combat"
import { layoutFloorBelow, type LayoutElement } from "@/lib/pigchicken/layout"
import { NPC_NAME_NEAR, normalizeNpc, npcBotParams, npcLeader, type NpcParams } from "@/lib/pigchicken/npc"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { stageHeight, stageTop, stageWidth } from "@/lib/stage-size"

export type NpcFrame = {
  elements: LayoutElement[]
  camX: number; camY: number; zoom: number; dt: number
  walls: { lo: number; hi: number; top?: number }
  boxes: Box[]
  // the local players (world feet)
  players: BotBody[]
  editing: boolean
}

type Npc = {
  eng: ChickenEngine; div: HTMLDivElement; name: HTMLDivElement
  npc: NpcParams; look: string; spot: string
  home: { x: number; y: number }
  brain: BotBrain; actions: BotActions
}

export function createPatioNpcs(host: HTMLElement) {
  const npcs = new Map<string, Npc>()
  let frame: NpcFrame
  let editing = false
  const drop = (id: string) => {
    const n = npcs.get(id)
    if (!n) return
    n.eng.destroy(); n.div.remove(); n.name.remove()
    npcs.delete(id)
  }
  // its home: the bottom middle of its box, on the floor under it
  const homeOf = (el: LayoutElement) => {
    const x = el.x + el.w / 2
    return { x, y: layoutFloorBelow(frame.elements, x, el.y + el.h - 8) }
  }
  const place = (n: Npc) => {
    n.eng.placeAt(n.home.x - frame.camX, n.home.y + frame.camY - 1, n.npc.face)
    n.actions = {}
    n.brain = createBotBrain(Math.random, npcBotParams(n.npc, botParams()).follow)
  }
  const create = (id: string, el: LayoutElement, npc: NpcParams): Npc => {
    const div = document.createElement("div")
    div.dataset.patioNpc = id
    div.style.cssText = "position:absolute;inset:0;pointer-events:none"
    host.appendChild(div)
    const name = document.createElement("div")
    name.dataset.patioNpcName = id
    name.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font:600 12px ui-monospace,monospace;color:#fff;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .25s"
    host.appendChild(name)
    const eng = createChickenEngine(div, {
      look: LOOK_ART.breedLook(npc.breed),
      groundHeight: stageHeight() - WORLD_GROUND_Y - frame.camY,
      fixedScale: true,
    })
    eng.setGame({ gameMode: true })
    eng.setDevices([])
    const n: Npc = { eng, div, name, npc, look: npc.breed, spot: "", home: homeOf(el), brain: createBotBrain(Math.random), actions: {} }
    eng.setBot(() => n.actions)
    return n
  }
  return {
    engines: () => [...npcs.values()].map(n => n.eng),
    frame(f: NpcFrame) {
      frame = f
      // the Modo editor just opened: each one back at its spot, where its box is
      const opened = f.editing && !editing
      editing = f.editing
      const live = new Set<string>()
      for (const el of f.elements) {
        if (el.kind !== "npc" || el.depth) continue
        live.add(el.id)
        const npc = normalizeNpc(el.params.npc)
        let n = npcs.get(el.id)
        if (n && n.look !== npc.breed) { drop(el.id); n = undefined }
        if (!n) { n = create(el.id, el, npc); npcs.set(el.id, n) }
        n.npc = npc
        const spot = `${el.x}:${el.y}:${el.w}:${el.h}:${npc.face}`
        if (n.spot !== spot || opened) { n.spot = spot; n.home = homeOf(el); place(n) }
        n.eng.setBounds(f.walls)
        n.eng.setCameraZoom(f.zoom)
        const xs = n.eng.getMotionState()
        const me = { x: xs.x + f.camX, y: xs.y - f.camY, vx: xs.vx, vy: xs.vy, grounded: xs.grounded }
        if (f.editing || xs.held || xs.state.startsWith("portal")) n.actions = {}
        else {
          const P = npcBotParams(npc, botParams())
          const out = botStep(n.brain, {
            me, leader: npcLeader(npc, n.home, f.players), ground: WORLD_GROUND_Y,
            items: [], foes: [], armed: false, empty: false, origin: me, range: 0, minHold: 0,
            roofOver: (x, from, to) => roofOver(f.boxes, x, from, to), floorUnder: (x, y) => floorUnder(f.boxes, x, y),
          }, "follow", npc.level, f.dt, Math.random, P)
          n.actions = out.actions
          if (out.lost) place(n)
        }
        // its name over its head, while a player is near (and always in the Modo editor)
        const shown = !!npc.name && (f.editing || f.players.some(p => Math.hypot(p.x - me.x, p.y - me.y) < NPC_NAME_NEAR))
        if (n.name.textContent !== npc.name) n.name.textContent = npc.name
        n.name.style.opacity = shown ? "1" : "0"
        if (shown) {
          const top = n.eng.rigPoint("mouth").y - 60 * xs.scale
          const sx = stageWidth() / 2 + (xs.x - stageWidth() / 2) * f.zoom
          const sy = stageTop() + stageHeight() / 2 + (top - stageHeight() / 2) * f.zoom
          n.name.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`
        }
      }
      for (const id of [...npcs.keys()]) if (!live.has(id)) drop(id)
    },
    dispose() {
      for (const id of [...npcs.keys()]) drop(id)
    },
  }
}
