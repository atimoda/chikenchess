// The NPCs of the layout (lib/pigchicken/npc.ts) in the Parquinho: each one a chicken with the real movement engine,
// driven by the bots' brain (mode 'follow', no items) round its spot. The Parquinho moves them with its camera, like
// the chicks (`engines`), and hands them the frame: the layout, the players and the world's solid boxes.
// In the Modo editor they stand still at their spot, so dragging one moves it at once; a change of spot puts it back
// there, a change of look makes it again. Each browser runs its own (online the others see theirs, not this one's).
//
// Its talk (lib/pigchicken/npc.ts): a local player near one with lines sees the Usar key over it; Usar opens a
// balloon on whoever says the line (the NPC, or the player for the player's lines), Usar or a click goes on, and with
// answers Cima/Agachar (or the mouse) pick one and Usar confirms. Pular or walking away closes it. Testar conversa
// (lib/pigchicken/npc-talk-store.ts) opens it with the first player wherever they are, the Modo editor included.
// With someone near and no talk, it says one of its loose phrases now and then in a balloon of its own.
// A challenger (routine 'chess') watches the Mesas de chickenchess near its spot: when a player of this screen gets
// ready at one, alone, it comes after a while and opens its talk. An answer that goes to 'play' puts the two on the
// table's stools and starts the match (plain chess, or ChickenChess for who hands it a Chave: npc.ts), with the NPC as the bot (lib/pigchicken/chess-table-store.ts), or, with someone
// else already waiting there or no table free, goes to the lines it has for that.
// One that stands at the box office of a Casa de ópera is seen only through its window.
import { addUseTag } from "@/lib/pigchicken/use-tags"
import { botStep, createBotBrain, type BotActions, type BotBody, type BotBrain } from "@/lib/chicken/bot-brain"
import { botParams } from "@/lib/chicken/bot-params"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { floorUnder, roofOver } from "@/lib/pigchicken/bot-sense"
import type { Box } from "@/lib/pigchicken/combat"
import { layoutFloorBelow, type LayoutElement } from "@/lib/pigchicken/layout"
import { NPC_NAME_NEAR, NPC_TALK_FAR, NPC_TALK_NEAR, normalizeNpc, npcBotParams, npcGiftAhead, npcLeader, npcTalkNext, npcTalkSaid, npcTalkStart, npcTalkWay, type NpcParams } from "@/lib/pigchicken/npc"
import { npcNames, takeNpcTalkRequest } from "@/lib/pigchicken/npc-talk-store"
import { chessStool, chessTop } from "@/lib/pigchicken/chess-table"
import { chessInMatch, chessNpcOffer, chessNpcs, chessTableNpc, chessTableStore, chessTableUse, chessWaiting } from "@/lib/pigchicken/chess-table-store"
import { chessHandPose } from "@/lib/pigchicken/held-pose"
import { operaBoothAt } from "@/lib/pigchicken/opera"
import type { FrameInput } from "@/lib/pigchicken/combat"
import type { ItemId } from "@/lib/pigchicken/items"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { stageHeight, stageTop, stageWidth } from "@/lib/stage-size"

export type NpcFrame = {
  elements: LayoutElement[]
  camX: number; camY: number; zoom: number; dt: number
  walls: { lo: number; hi: number; top?: number }
  boxes: Box[]
  // the local players (world feet), by their id
  players: (BotBody & { id: string; eng: ChickenEngine })[]
  // the stool where an NPC plays (world feet; null: it is in no match), from where it stands
  seat: (npc: string, from: { x: number; y: number }) => { x: number; y: number; face: number; keepJump: boolean; cards: boolean } | null
  editing: boolean
  // the first player's chicken (the one Testar conversa talks with)
  first: ChickenEngine | null
}

type Npc = {
  eng: ChickenEngine; div: HTMLDivElement; name: HTMLDivElement; hint: HTMLDivElement; balloon: HTMLDivElement
  npc: NpcParams; look: string; spot: string
  home: { x: number; y: number }
  brain: BotBrain; actions: BotActions
  key: string // the Usar key shown over it this frame ('': none)
  by: string // ... and the local player it is for
  bark: { text: string; left: number } | null; barkIn: number
  seated: boolean // on a stool of a Mesa de chickenchess, in a match
  ready: Map<string, string> // the table each player was ready at, last frame
  visit: { local: string; table: string; wait: number; left: number } | null // whom it goes to invite, and in how long
  refused: Set<string> // who said no when it came: it does not come to them again, they call it
  drawn: string // what its balloon shows (rebuilt only when it changes)
}
// a talk: which local player, with which NPC, the line it is on and the answer marked; test: Testar conversa; visit: the
// NPC came to open it; play: the match she accepted (npc.ts); join: it sent her to whoever waits at the table, and she goes when it is over
type Talk = { local: string; npc: string; eng: ChickenEngine; line: string; sel: number; test: boolean; visit: boolean; join: boolean; play: "play" | "chess" }

const BALLOON = "position:absolute;left:0;top:0;max-width:240px;width:max-content;padding:7px 10px;border-radius:8px;background:rgba(12,16,14,.9);border:1px solid rgba(255,211,74,.7);color:#dfe8df;font:12px/1.35 ui-monospace,monospace;white-space:normal;text-shadow:none"
const PILL = "position:absolute;left:0;top:0;min-width:20px;padding:2px 6px;border-radius:6px;background:rgba(12,16,14,.78);border:1.5px solid rgba(255,211,74,.85);color:#ffd34a;font:bold 12px ui-monospace,monospace;text-align:center;pointer-events:none;opacity:0;transition:opacity .2s"
// s between loose phrases while someone is near, and how long one stays
const BARK_EVERY: [number, number] = [8, 16], BARK_FOR = 3
// how long a challenger tries to get to the player it invites (s), how far beside them it stops (px) and how near it is there
const VISIT_FOR = 15, VISIT_ASIDE = 85, VISIT_NEAR = 45
const between = ([a, b]: [number, number]) => a + Math.random() * (b - a)
// (the NPCs talked with in this page: their first talk is over)
const talked = new Set<string>()

// keys: a local player's Chaves (hand: she gives it one, which opens that table's ChickenChess; false: she had none),
// and what to do after an answer given with a click, outside the frame
export type NpcKeys = { has: (local: string) => boolean; hand: (local: string, table: string) => boolean; clicked: () => void }

// what it hands over: whether she has one (or one lies near x), and the item tossed from (x, y) to a side
export type NpcGifts = { has: (local: string, item: ItemId, x: number) => boolean; drop: (item: ItemId, x: number, y: number, side: 1 | -1) => void }

export function createPatioNpcs(host: HTMLElement, talkHost: HTMLElement | null = null, keys: NpcKeys | null = null, gifts: NpcGifts | null = null) {
  const npcs = new Map<string, Npc>()
  const talks = new Map<string, Talk>()
  const pressed = new Map<string, { jump: boolean; up: boolean; crouch: boolean }>()
  let frame: NpcFrame
  let editing = false
  const drop = (id: string) => {
    const n = npcs.get(id)
    if (!n) return
    n.eng.destroy(); n.div.remove(); n.name.remove(); n.hint.remove(); n.balloon.remove()
    npcs.delete(id); npcNames.delete(id); chessNpcs.delete(id)
    for (const [local, t] of talks) if (t.npc === id) talks.delete(local)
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
    const hint = document.createElement("div")
    hint.style.cssText = PILL
    host.appendChild(hint)
    const balloon = document.createElement("div")
    balloon.dataset.patioNpcTalk = id
    balloon.dataset.chickenIgnore = "true"
    balloon.style.cssText = `${BALLOON};display:none`
    ;(talkHost ?? host).appendChild(balloon)
    const eng = createChickenEngine(div, {
      look: LOOK_ART.breedLook(npc.breed),
      groundHeight: stageHeight() - WORLD_GROUND_Y - frame.camY,
      fixedScale: true,
    })
    eng.setGame({ gameMode: true })
    eng.setDevices([])
    const n: Npc = { eng, div, name, hint, balloon, npc, look: npc.breed, spot: "", home: homeOf(el), brain: createBotBrain(Math.random), actions: {}, key: "", by: "", bark: null, barkIn: between(BARK_EVERY) / 2, seated: false, ready: new Map(), visit: null, refused: new Set(), drawn: "" }
    eng.setBot(() => n.actions)
    return n
  }
  // the line a talk comes to: past the ones that hand over what she already has; the item of this one jumps to her
  const worldX = (e: ChickenEngine) => e.getMotionState().x + frame.camX
  const said = (n: Npc, local: string, id: string | null) => npcTalkSaid(n.npc, id, item => !!gifts?.has(local, item, worldX(n.eng)))
  const hand = (n: Npc, t: Talk, line = t.line) => {
    const give = n.npc.lines.find(l => l.id === line)?.give, at = n.eng.getMotionState()
    if (give && gifts && !frame.editing) gifts.drop(give, worldX(n.eng), at.y - frame.camY - 70, t.eng.getMotionState().x < at.x ? -1 : 1)
  }
  // a talk opens on its start line (none: nothing to say), goes on after a line or an answer, or ends
  const open = (local: string, id: string, eng: ChickenEngine, test: boolean, visit = false) => {
    const n = npcs.get(id)
    const line = n && said(n, local, (visit && n.npc.chess.approach) || npcTalkStart(n.npc, talked.has(id)))
    if (!n || !line) return
    talked.add(id)
    for (const [k, t] of talks) if (t.npc === id || k === local) talks.delete(k)
    const t: Talk = { local, npc: id, eng, line, sel: 0, test, visit, join: false, play: "play" }
    talks.set(local, t); hand(n, t)
    n.bark = null; n.visit = null
  }
  const tablesOf = (n: Npc) => chessTableStore.boxes.filter(b => Math.hypot(b.x + b.w / 2 - n.home.x, b.y + b.h - n.home.y) <= n.npc.radius).map(b => b.id)
  // the invitation accepted (or the player sent to whoever waits): the match starts, or the talk goes on to the line
  // for the table as it is now
  const play = (t: Talk, n: Npc, what = t.play) => {
    t.play = what
    if (t.test) { talks.delete(t.local); return }
    t.visit = false
    n.refused.delete(t.local)
    const offer = chessNpcOffer(tablesOf(n), t.local), now = performance.now()
    const say = !offer ? n.npc.chess.full : offer.join !== null && !t.join ? n.npc.chess.other : ""
    if (say) { t.line = say; t.sel = 0; t.join = !!offer; return }
    talks.delete(t.local)
    if (!offer) return
    if (offer.join === null) {
      const { game } = n.npc.chess
      const chicken = what !== "chess" && (game === "chicken" || (game === "key" && (chessTableStore.isOpen(offer.id) || !!keys?.hand(t.local, offer.id))))
      chessTableNpc(offer.id, t.npc, t.local, chicken ? "chicken" : "chess", now)
    }
    else chessTableUse(offer.id, offer.join, t.local, now)
  }
  const advance = (t: Talk, choice = t.sel) => {
    const n = npcs.get(t.npc)
    const way = n && npcTalkWay(n.npc, t.line, choice)
    if (n && (way === "play" || way === "chess")) { play(t, n, way); return }
    const next = n && said(n, t.local, npcTalkNext(n.npc, t.line, choice, way === "key" && (!!keys?.has(t.local) || tablesOf(n).some(chessTableStore.isOpen))))
    if (n && !next && t.join) { play(t, n); return }
    if (!next) { if (n && t.visit) n.refused.add(t.local); talks.delete(t.local); return }
    t.line = next; t.sel = 0
    if (n) hand(n, t)
  }
  // where a balloon or a label stands: over the head of this chicken, on the screen
  const overHead = (eng: ChickenEngine) => {
    const xs = eng.getMotionState()
    const top = eng.rigPoint("mouth").y - 60 * xs.scale
    return { x: stageWidth() / 2 + (xs.x - stageWidth() / 2) * frame.zoom, y: stageTop() + stageHeight() / 2 + (top - stageHeight() / 2) * frame.zoom }
  }
  // a box of the world as a mask of its whole screen
  const through = (w: { l: number; r: number; t: number; b: number }) => {
    const x = (v: number) => (stageWidth() / 2 + (v - frame.camX - stageWidth() / 2) * frame.zoom).toFixed(1)
    const y = (v: number) => (stageTop() + stageHeight() / 2 + (v + frame.camY - stageHeight() / 2) * frame.zoom).toFixed(1)
    return `polygon(${x(w.l)}px ${y(w.t)}px, ${x(w.r)}px ${y(w.t)}px, ${x(w.r)}px ${y(w.b)}px, ${x(w.l)}px ${y(w.b)}px)`
  }
  const at = (el: HTMLElement, p: { x: number; y: number }) => { el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)` }
  // its balloon: the line of its talk (with the answers), or a loose phrase, or nothing
  const drawBalloon = (n: Npc, t: Talk | undefined) => {
    const line = t ? n.npc.lines.find(l => l.id === t.line) : undefined
    const sayer = line?.who === "player" ? t!.eng : n.eng
    const what = line ? `t:${line.id}:${t!.sel}:${line.text}:${line.choices.map(c => c.text).join("|")}:${n.npc.name}` : n.bark ? `b:${n.bark.text}` : ""
    const b = n.balloon
    if (what !== n.drawn) {
      n.drawn = what
      b.replaceChildren()
      b.style.display = what ? "block" : "none"
      b.style.pointerEvents = line ? "auto" : "none"
      b.style.cursor = line && !line.choices.length ? "pointer" : "default"
      if (line) {
        if (line.who === "npc" && n.npc.name) {
          const who = document.createElement("div")
          who.style.cssText = "color:#ffd34a;font-weight:700;margin-bottom:2px"
          who.textContent = n.npc.name
          b.appendChild(who)
        }
        const text = document.createElement("div")
        text.textContent = line.text
        b.appendChild(text)
        b.onclick = line.choices.length ? null : () => { const now = talks.get(t!.local); if (now) { advance(now); keys?.clicked() } }
        line.choices.forEach((c, i) => {
          const choice = document.createElement("button")
          choice.type = "button"
          choice.dataset.chickenIgnore = "true"
          choice.style.cssText = `display:block;width:100%;margin-top:4px;padding:3px 6px;border-radius:5px;text-align:left;font:inherit;cursor:pointer;color:${i === t!.sel ? "#101713" : "#dfe8df"};background:${i === t!.sel ? "#ffd34a" : "rgba(255,255,255,.08)"}`
          choice.textContent = c.text || "…"
          choice.addEventListener("click", e => { e.stopPropagation(); const now = talks.get(t!.local); if (now) { advance(now, i); keys?.clicked() } })
          b.appendChild(choice)
        })
      } else if (n.bark) {
        b.onclick = null
        b.textContent = n.bark.text
      }
    }
    if (what) at(b, overHead(line ? sayer : n.eng))
    return !!what && (!line || line.who === "npc")
  }
  // a challenger's part of the frame: who just got ready alone at a table near it, how long until it goes to them, and
  // where it stands to talk (null: its spot)
  const challenge = (id: string, n: Npc, me: BotBody, dt: number): BotBody | null => {
    const tables = tablesOf(n)
    for (const p of frame.players) {
      const at = chessWaiting(p.id) ?? "", was = n.ready.get(p.id) ?? ""
      n.ready.set(p.id, at)
      if (at && at !== was && !n.visit && !n.refused.has(p.id) && n.npc.lines.length && tables.includes(at)) n.visit = { local: p.id, table: at, wait: between(n.npc.chess.wait), left: VISIT_FOR }
    }
    const v = n.visit, who = v && frame.players.find(p => p.id === v.local)
    if (!v) return null
    if (!who || chessWaiting(v.local) !== v.table) { n.visit = null; return null }
    if ((v.wait -= dt) > 0 || talks.has(v.local) || [...talks.values()].some(t => t.npc === id)) return null
    if ((v.left -= dt) <= 0) { n.visit = null; return null }
    // beside them: on the outer side of the stool they are at (the table is on the other), else the side it comes from
    const box = chessTableStore.boxes.find(b => b.id === v.table)
    const stool = box && ([0, 1] as const).map(s => chessStool(box, s)).find(s => who.x >= s.l - 4 && who.x <= s.r + 4 && who.y >= s.top - 24 && who.y <= s.floor + 2)
    // (on the table's top: on it too, not past its ends)
    const top = box && chessTop(box), upon = top && who.x >= top.l && who.x <= top.r && Math.abs(who.y - top.top) < 24 ? top : null
    const side = upon ? (who.x < (upon.l + upon.r) / 2 ? VISIT_ASIDE : -VISIT_ASIDE) : me.x < who.x ? -VISIT_ASIDE : VISIT_ASIDE
    const to = stool ? { x: stool.cx - stool.face * VISIT_ASIDE, y: stool.floor } : { x: who.x + side, y: upon ? upon.top : who.y }
    if (me.grounded && Math.abs(me.x - to.x) < VISIT_NEAR && Math.abs(me.y - to.y) < VISIT_NEAR) { open(v.local, id, who.eng, false, true); return null }
    return { ...to, vx: 0, vy: 0, grounded: true }
  }
  return {
    /** A local player has a talk open: Usar is its, before a stool's. */
    talking: (local: string) => talks.has(local),
    engines: () => [...npcs.values()].map(n => n.eng),
    /** A local player's Usar near an NPC with something to say: opens, goes on or answers its talk (and is taken). */
    player(local: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string, busy = false) {
      if (!frame) return
      const take = () => { input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false }
      const a = eng.peekActions(), was = pressed.get(local) ?? { jump: false, up: false, crouch: false }
      pressed.set(local, { jump: !!a.jump, up: !!a.up, crouch: !!a.crouch })
      const xs = eng.getMotionState(), mx = xs.x + frame.camX, my = xs.y - frame.camY
      const t = talks.get(local)
      if (t) {
        const n = npcs.get(t.npc)
        const line = n?.npc.lines.find(l => l.id === t.line)
        const far = !n || Math.hypot(n.eng.getMotionState().x - xs.x, n.eng.getMotionState().y - xs.y) > NPC_TALK_FAR
        if (!n || !line || (a.jump && !was.jump) || (!t.test && (far || frame.editing))) {
          talks.delete(local)
          // (who leaves before the end still gets what was to be handed over, with its line)
          const left = n && !t.test && !frame.editing ? npcGiftAhead(n.npc, t.line, item => !!gifts?.has(local, item, worldX(n.eng))) : null
          if (n && left) { hand(n, t, left.id); n.bark = { text: left.text, left: BARK_FOR } }
          return
        }
        if (line.choices.length) {
          if (a.up && !was.up) t.sel = (t.sel + line.choices.length - 1) % line.choices.length
          if (a.crouch && !was.crouch) t.sel = (t.sel + 1) % line.choices.length
        }
        if (input.grab) { advance(t); take() }
        return
      }
      if (busy || frame.editing || xs.held) return
      let best: Npc | null = null, bd = NPC_TALK_NEAR
      for (const [id, n] of npcs) {
        if (!n.npc.lines.length || n.seated || [...talks.values()].some(x => x.npc === id)) continue
        const ns = n.eng.getMotionState(), d = Math.hypot(ns.x + frame.camX - mx, ns.y - frame.camY - my)
        if (d < bd) { best = n; bd = d }
      }
      if (!best) return
      best.key = key || "E"; best.by = local
      if (input.grab) {
        const id = [...npcs.entries()].find(([, n]) => n === best)![0]
        open(local, id, eng, false)
        take()
      }
    },
    frame(f: NpcFrame) {
      frame = f
      // the Modo editor just opened: each one back at its spot, where its box is
      const opened = f.editing && !editing
      editing = f.editing
      const asked = takeNpcTalkRequest()
      const live = new Set<string>(), operas = f.elements.filter(el => el.kind === "opera" && !el.hidden)
      for (const el of f.elements) {
        if (el.kind !== "npc" || el.depth) continue
        live.add(el.id)
        const npc = normalizeNpc(el.params.npc)
        let n = npcs.get(el.id)
        if (n && n.look !== npc.breed) { drop(el.id); n = undefined }
        if (!n) { n = create(el.id, el, npc); npcs.set(el.id, n) }
        n.npc = npc
        if (npc.routine === "chess") chessNpcs.set(el.id, { game: npc.chess.game, bot: npc.chess.bot, breed: npc.breed }); else chessNpcs.delete(el.id)
        if (npcNames.get(el.id) !== npc.name) npcNames.set(el.id, npc.name)
        const spot = `${el.x}:${el.y}:${el.w}:${el.h}:${npc.face}`
        if (n.spot !== spot || opened) { n.spot = spot; n.home = homeOf(el); n.visit = null; place(n) }
        const booth = operas.length ? operaBoothAt(operas, n.home.x, n.home.y) : null
        n.div.style.clipPath = booth ? through(booth) : ""
        n.eng.setBounds(f.walls)
        n.eng.setCameraZoom(f.zoom)
        const xs = n.eng.getMotionState()
        const me = { x: xs.x + f.camX, y: xs.y - f.camY, vx: xs.vx, vy: xs.vy, grounded: xs.grounded }
        // in a match it sits on its stool (with the hand of cards in ChickenChess); the table free again, it gets up and goes back
        const seat = f.seat(el.id, me)
        if (seat || n.seated) {
          n.eng.setGame({ seat: seat && { ...seat, x: seat.x - f.camX, y: seat.y + f.camY } })
          n.eng.setHeld(seat?.cards ? chessHandPose(seat.face) : null)
          n.seated = !!seat; n.visit = null
        }
        // (a match began for the one it talks with: the talk is over)
        for (const [local, t] of talks) if (t.npc === el.id && chessInMatch(local)) talks.delete(local)
        const goes = npc.routine === "chess" && !f.editing && !seat ? challenge(el.id, n, me, f.dt) : null
        const partner = npc.routine === "chess" ? [...talks.values()].find(t => t.npc === el.id) : undefined
        // (it turns to whom it talks with, and at its spot to the side it was put facing)
        const face = partner ? (partner.eng.getMotionState().x < xs.x ? -1 : 1) : npc.routine === "chess" && !goes && Math.abs(me.x - n.home.x) < 30 && Math.abs(me.vx) < 8 ? npc.face : xs.face
        if (f.editing || seat || xs.held || xs.state.startsWith("portal")) n.actions = {}
        else if (partner || face !== xs.face) n.actions = face !== xs.face ? { [face > 0 ? "right" : "left"]: true } : {}
        else {
          const P = npcBotParams(npc, botParams())
          const out = botStep(n.brain, {
            me, leader: goes ?? npcLeader(npc, n.home, f.players), ground: WORLD_GROUND_Y,
            items: [], foes: [], armed: false, empty: false, origin: me, range: 0, minHold: 0,
            roofOver: (x, from, to) => roofOver(f.boxes, x, from, to), floorUnder: (x, y) => floorUnder(f.boxes, x, y),
          }, "follow", npc.level, f.dt, Math.random, P)
          n.actions = out.actions
          if (out.lost) place(n)
        }
        if (asked === el.id && f.first) open("p1", el.id, f.first, true)
        const talk = [...talks.values()].find(x => x.npc === el.id)
        // (a loose phrase now and then, while someone is near and nobody talks with it)
        const near = f.players.some(p => Math.hypot(p.x - me.x, p.y - me.y) < NPC_NAME_NEAR)
        if (n.bark && (n.bark.left -= f.dt) <= 0) n.bark = null
        if (!talk && !n.seated && !f.editing && near && npc.barks.length && !n.bark && (n.barkIn -= f.dt) <= 0) {
          n.bark = { text: npc.barks[Math.floor(Math.random() * npc.barks.length)], left: BARK_FOR }
          n.barkIn = between(BARK_EVERY)
        }
        const said = drawBalloon(n, talk)
        // its name over its head, while a player is near (and always in the Modo editor); the Usar key over it
        const shown = !!npc.name && !said && !n.seated && (f.editing || near)
        if (n.name.textContent !== npc.name) n.name.textContent = npc.name
        n.name.style.opacity = shown ? "1" : "0"
        const head = shown || n.key ? overHead(n.eng) : null
        if (shown) at(n.name, head!)
        if (n.hint.textContent !== n.key && n.key) n.hint.textContent = n.key
        n.hint.style.opacity = n.key && !talk ? "1" : "0"
        if (n.key) {
          at(n.hint, { x: head!.x, y: head!.y - (shown ? 18 : 0) })
          // (a button too, with the name under it)
          const z = f.zoom, h = shown ? 40 : 22
          if (!talk) addUseTag(n.by, me.x, n.eng.rigPoint("mouth").y - 60 * xs.scale - f.camY - h / 2 / z, Math.max(20, n.key.length * 7.3 + 15) / z, h / z)
        }
        n.key = ""
      }
      for (const id of [...npcs.keys()]) if (!live.has(id)) drop(id)
    },
    dispose() {
      for (const id of [...npcs.keys()]) drop(id)
    },
  }
}
