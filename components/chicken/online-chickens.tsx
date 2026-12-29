"use client"

// The online Pátio on screen: sends this browser's chickens to the game server 20 times a second (in world units,
// so every screen agrees whatever its camera) and draws the other browsers' chickens, each with its look and a
// name tag in its browser's color (with the chicken's number when that browser has more than one). Where each one
// aims (the item in her hand and her eyes) and the surface she clings to travel as one byte each. The chicks that
// follow this browser's first chicken go up too (10 times a second while they move), and the other browsers' chicks
// are drawn here with the look they were hatched with; `netChicks` lists them for the Parquinho, whose Passaguá asks
// their browser for them (lib/chicken/net-chicks.ts).
import { useEffect, useRef, useSyncExternalStore } from "react"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import type { ChickenLook } from "@/lib/chicken/look-art"
import { PLAYER_COLORS } from "@/lib/chicken/lobby"
import { angleByte, byteAngle, stateByte, stateName } from "@/lib/chicken/net-protocol"
import { PORTAL_TRANSITION_MS } from "@/lib/chicken/portal"
import { getNetState, hideRemoteChick, netCan, remoteChicken, remoteChicks, sendNetChicks, sendOwnChickens, subscribeNet, type NetPlayer } from "@/lib/chicken/online-room"
import { CHICK_STYLES, chickArt, playerChickArt } from "@/lib/chicken/chick-art"
import { chickAt, chickNumber, chickStyleOf, exportChicks } from "@/lib/chicken/net-chicks"
import { netIdFor } from "@/lib/pigchicken/net-world"
import { TAKE_WAIT } from "@/lib/pigchicken/net-souls"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { mineStore } from "@/lib/pigchicken/mine-grid-store"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { ITEM_SVG } from "@/lib/pigchicken/art"
import { DEFAULT_ITEMS, VIOLIN_BOW_X, bowArm, type ItemId } from "@/lib/pigchicken/items"
import { netActStore, type NetAct } from "@/lib/pigchicken/net-acts"
import { readNetBaby } from "@/lib/chicken/net-baby"
import { readNetGroove } from "@/lib/pigchicken/groove"
import { readNetRoles } from "@/lib/chicken/roles"
import { babyArt } from "@/lib/chicken/baby"
import { chessHandPose, heldItemPose } from "@/lib/pigchicken/held-pose"
import { chessTableStore } from "@/lib/pigchicken/chess-table-store"
import type { Combat } from "@/lib/pigchicken/combat"
import type { Swing } from "@/lib/pigchicken/swing"
import { rigSwing } from "@/components/pigchicken/draw/effects"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { liveZoneEffectsAt } from "@/lib/pigchicken/zone-physics"

// The others' chickens and chicks stand on the world's ground wherever the Pátio's camera puts it on the screen, as
// the Parquinho does for this screen's own: their shadows look for the floor below them from it (with the camera
// fixed to the page's ground, the zoom-out or a camera gone up left their shadows floating above them)
const worldGround = () => stageHeight() - WORLD_GROUND_Y - liveCamera.y
// the Zona where another browser's chicken stands, as this one sees it: its x-ray look (and its gravity, though
// her moves come from her own browser)
const zoneFx = (engine: ChickenEngine) => { const s = engine.getMotionState(); engine.setZoneEffects(liveZoneEffectsAt(s.x + liveCamera.x, s.y - liveCamera.y - 60 * s.scale)) }

// the item in hand travels as one byte: its place in this list (0: empty hands)
const ITEM_KEYS = Object.keys(ITEM_SVG).sort()
const itemByte = (key: string | null) => (key ? ITEM_KEYS.indexOf(key) + 1 : 0)
const itemKey = (byte: number) => (byte > 0 ? ITEM_KEYS[byte - 1] ?? null : null)

const SEND_MS = 50
// the chicks: this often while they move, and this often anyway (whoever just joined learns of them)
const CHICKS_MS = 100, CHICKS_KEEP_MS = 1000
// the name tag sits this far above her feet (rig units, like the chat bubble)
const TAG_UP = 236
// another browser's violin: one stroke of the bow this long (ms)
const BOW_MS = 500
type NetHold = Extract<NetAct, { k: "hp" }>

export const netColor = (index: number) => PLAYER_COLORS[index % PLAYER_COLORS.length]
export const useNet = () => useSyncExternalStore(subscribeNet, getNetState, getNetState)

// aim: the angle she is drawn pointing at, eased toward the latest one (the packets come 20 times a second)
// portal: the portal animation she is in on this screen (as her browser says), and the camera it was last drawn with
// housed: out of sight, inside a house that is closed on this screen, or outside while this screen looks into a house
// bowing: her violin plays (its bow goes back and forth across the strings); hold: how she holds her item (net-acts
// "hp"); swing: her blow now
type Remote = { engine: ChickenEngine; wrap: HTMLDivElement; tag: HTMLDivElement; pid: number; slot: number; seen: boolean; housed: boolean; item: number; aim: number | null; at: number; portal: "portal" | "portalArrival" | null; camX: number; camY: number; color: string; dress: string; look: ChickenLook | null; baby: { skin: string | null; bar: number } | null; bowing: boolean; hold: NetHold | null; tap: number | null; swing: Swing | null; snapAt?: number }
// another browser's chick drawn here (id: its id in the lobby; hidden: asked of its browser, out of sight meanwhile)
export type NetPlayerMirror = Pick<Remote, "pid" | "slot" | "engine" | "seen" | "portal">
export type NetChickMirror = { engine: ChickenEngine; wrap: HTMLDivElement; pid: number; id: number; hidden: boolean; hide: () => void }
// the shortest turn from a to b
const turnTo = (a: number, b: number) => ((b - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI

// own: this browser's chickens in order (Player 1 first); onSpeakers: the first chicken of each other browser,
// for the chat bubbles (by chat player id); chicks: this browser's chicks; netChicks: where the other browsers'
// chicks are kept (by pid and number)
export function OnlineChickens({ own, groundHeight, onSpeakers, chicks, netChicks, netPlayers }: { own: () => ChickenEngine[]; groundHeight: number; onSpeakers: (engines: Record<string, ChickenEngine>) => void; chicks?: React.RefObject<Map<string, ChickenEngine>>; netChicks?: React.RefObject<Map<string, NetChickMirror>>; netPlayers?: React.RefObject<ReadonlyMap<string, NetPlayerMirror>> }) {
  const net = useNet()
  const hostRef = useRef<HTMLDivElement>(null)
  const remotes = useRef(new Map<string, Remote>())
  const ownRef = useRef(own)
  ownRef.current = own
  const speakersRef = useRef(onSpeakers)
  speakersRef.current = onSpeakers
  const ownMirrors = useRef(new Map<string, NetChickMirror>())
  const mirrors = netChicks ?? ownMirrors
  const groundRef = useRef(groundHeight)
  groundRef.current = groundHeight
  const online = net.status === "online"

  // ---------- this browser's chickens, up ----------
  useEffect(() => {
    if (!online) return
    const timer = window.setInterval(() => {
      const list = ownRef.current().slice(0, 4).map((eng, slot) => {
        const s = eng.getMotionState()
        const rotated = s.state === "cling" || (s.state === "seat" && Math.abs(s.angle) > 0.01)
        // going into a portal, she is sent where the portal is (her feet, were she standing in its centre): the others
        // draw her being sucked into it
        const into = s.state === "portal" ? eng.getPortalTransit() : null
        return {
          slot, x: (into ? into.x : s.x) + liveCamera.x, y: (into ? into.y + 80 * s.scale : s.y) - liveCamera.y, vx: s.vx, vy: s.vy, face: s.face, state: stateByte(s.networkAnimation ?? s.state), item: itemByte(eng.getHeldItem()),
          aim: angleByte(eng.getAim()), rot: rotated ? angleByte(s.angle) : 0,
        }
      })
      sendOwnChickens(list)
    }, SEND_MS)
    return () => window.clearInterval(timer)
  }, [online])

  // ---------- this browser's chicks, up ----------
  useEffect(() => {
    if (!online || !chicks) return
    let told = "", toldAt = 0
    const timer = window.setInterval(() => {
      if (!netCan("chicks")) return
      const list = exportChicks([...chicks.current.values()].map(eng => {
        const s = eng.getMotionState()
        return { n: chickNumber(eng), x: s.x + liveCamera.x, y: s.y - liveCamera.y, vx: s.vx, vy: s.vy, face: s.face, state: stateByte(s.networkAnimation ?? s.state), style: chickStyleOf(eng) }
      }))
      // standing still: now and then is enough; none left: one empty list, then quiet
      const key = JSON.stringify(list), now = performance.now()
      if (key === told && (!list.length || now - toldAt < CHICKS_KEEP_MS)) return
      told = key; toldAt = now
      sendNetChicks(list)
    }, CHICKS_MS)
    return () => window.clearInterval(timer)
  }, [online, chicks])

  // ---------- the others' chickens, down ----------
  const others: NetPlayer[] = online && net.info ? net.info.players.filter(p => p.pid !== net.myPid) : []
  const key = others.map(p => `${p.pid}:${p.chickens}:${p.color}:${p.name}:${JSON.stringify(p.looks)}`).join("|")
  useEffect(() => {
    const host = hostRef.current, map = remotes.current
    if (!host) return
    const wanted = new Map<string, { p: NetPlayer; slot: number }>()
    others.forEach(p => { for (let slot = 0; slot < p.chickens; slot++) wanted.set(`${p.pid}:${slot}`, { p, slot }) })
    map.forEach((r, k) => { if (!wanted.has(k)) { r.engine.destroy(); r.wrap.remove(); r.tag.remove(); map.delete(k) } })
    wanted.forEach(({ p, slot }, k) => {
      let r = map.get(k)
      if (!r) {
        const wrap = document.createElement("div")
        wrap.dataset.patioPid = String(p.pid)
        wrap.dataset.patioSlot = String(slot)
        wrap.style.visibility = "hidden"
        host.appendChild(wrap)
        const engine = createChickenEngine(wrap, { groundHeight, fixedScale: true })
        engine.setGame({ gameMode: true })
        const tag = document.createElement("div")
        tag.dataset.patioNetTag = ""
        tag.dataset.patioPid = String(p.pid)
        tag.dataset.patioSlot = String(slot)
        tag.className = "pointer-events-none fixed left-0 top-0 z-[203] whitespace-nowrap rounded-full border-2 bg-black/60 px-2 py-0.5 font-mono text-[11px] font-bold text-white"
        host.appendChild(tag)
        const entry: Remote = { engine, wrap, tag, pid: p.pid, slot, seen: false, housed: false, item: 0, aim: null, at: performance.now(), portal: null, camX: 0, camY: 0, color: netColor(p.color), dress: "", look: null, baby: null, bowing: false, hold: null, tap: null, swing: null }
        engine.setRemote(() => {
          const c = remoteChicken(entry.pid, entry.slot)
          if (!c) return null
          if (!entry.seen) {
            entry.seen = true
            wrap.dataset.patioReady = tag.dataset.patioReady = ""
            wrap.style.visibility = tag.style.visibility = "visible"
          }
          // where she aims: the item in her hand turns with it (without one, the way she faces) and so do her eyes
          const now = performance.now(), dt = Math.min(0.1, (now - entry.at) / 1000)
          entry.at = now
          const target = byteAngle(c.aim)
          entry.aim = target === null ? null : entry.aim === null ? target : entry.aim + turnTo(entry.aim, target) * (1 - Math.exp(-dt * 20))
          const angle = entry.aim ?? (c.face < 0 ? Math.PI : 0)
          // the item in her wing, held as on her browser (heldItemPose, from what it says: her blow, a charge, eating...)
          const key = itemKey(c.item), id = key && key in DEFAULT_ITEMS ? key as ItemId : null, hp = entry.hold
          entry.item = c.item
          const ph = (now / BOW_MS) % 2
          const def = id ? DEFAULT_ITEMS[id] : null
          const seen = {
            held: id ? { item: id, ammo: hp?.am === 0 ? 0 : 1, durability: 1, flying: !!hp?.fl, back: !!hp?.bk } : null,
            consumption: hp?.ei ? { item: hp.ei, left: 1 - (hp.ec ?? 0), total: 1 } : null,
            item: (i: ItemId) => DEFAULT_ITEMS[i], species: engine.speciesNow(), swing: entry.swing,
            throwCharge: hp?.tc ?? 0, throwAngle: hp?.ta ?? angle, fireCharge: hp?.fc ?? 0, aimAngle: angle, kick: 0,
            heavyCharge: hp?.hc ?? 0, heavyCharging: hp?.hc !== undefined, hookSpinning: hp?.hc !== undefined && !!def?.grapple, parryPose: hp?.pr ?? null, stickTap: entry.tap,
            reloading: hp?.rl ?? 0, inHand: () => hp?.ih ?? 1,
          }
          // her violin while it plays: the bow goes back and forth, a stroke every BOW_MS
          const bow = entry.bowing && def && bowArm(def) ? { x: VIOLIN_BOW_X, stroke: ph < 1 ? ph : 2 - ph } : null
          // in a portal: the same animation as on her browser, into (or out of) the portal's centre on this screen
          const state = stateName(c.state)
          // (sitting on her stool of a Mesa de chickenchess she holds the hand of power cards instead, as on her browser)
          engine.setHeld(state === "seat" && chessTableStore.holdsCards(entry.pid, c.x, c.y) ? chessHandPose(c.face) : heldItemPose(seen as unknown as Combat, now, bow, c.face))
          engine.setGame({ lookAngle: entry.aim })
          if (state === "portal" || state === "portalArrival") {
            const centre = { x: c.x - liveCamera.x, y: c.y + liveCamera.y - 80 * engine.getMotionState().scale, durationMs: PORTAL_TRANSITION_MS }
            if (entry.portal !== state) {
              entry.portal = state
              if (state === "portal") { engine.setPortalEntry(null); engine.setPortalEntry(centre) } else engine.arriveAtPortal(centre)
            } else {
              // this screen's camera moved meanwhile: she and the portal move with the world
              const dx = entry.camX - liveCamera.x, dy = liveCamera.y - entry.camY
              if (dx || dy) engine.shift(dx, dy)
              if (state === "portal") engine.setPortalEntry(centre)
            }
            entry.camX = liveCamera.x; entry.camY = liveCamera.y
            return null
          }
          if (entry.portal) { if (entry.portal === "portal") engine.setPortalEntry(null); entry.portal = null }
          return { x: c.x - liveCamera.x, y: c.y + liveCamera.y, vx: c.vx, vy: c.vy, face: c.face, state: stateName(c.state), cling: byteAngle(c.rot) }
        })
        tag.style.visibility = "hidden"
        r = entry
        map.set(k, r)
      }
      // (a Filhote over there: her look says so, with her skin and music bar)
      // (the abilities she chose at the portal: her size, health and movement)
      const netRoles = readNetRoles(p.looks[slot] ?? null)
      r.engine.setRoles(netRoles.roles)
      const music = readNetGroove(netRoles.look)
      r.engine.setGroove(music.groove?.bar ?? null, music.groove?.chorus)
      const seen = readNetBaby(music.look)
      r.engine.setLook((seen.look as ChickenLook | null) ?? null)
      r.look = (seen.look as ChickenLook | null) ?? null; r.baby = seen.baby
      r.tag.textContent = p.chickens > 1 ? `${p.name} ${slot + 1}` : p.name
      r.tag.style.borderColor = netColor(p.color)
      // her look was set again: a Filhote is dressed again at the next frame
      r.color = netColor(p.color); r.dress = "?"
    })
    const speakers: Record<string, ChickenEngine> = {}
    map.forEach(r => { if (r.slot === 0) speakers[`net:${r.pid}`] = r.engine })
    speakersRef.current(speakers)
  }, [key, groundHeight])

  // the name tags follow their chickens, and the others' chicks come and go with what their browsers say
  useEffect(() => {
    let raf = 0
    const frame = () => {
      raf = requestGameFrame(frame)
      const host = hostRef.current, store = remoteChicks(), map = mirrors.current, now = performance.now()
      map.forEach((m, key) => { if (!store.has(key)) { m.engine.destroy(); m.wrap.remove(); map.delete(key) } })
      if (host) store.forEach((c, key) => {
        let m = map.get(key)
        if (!m) {
          const wrap = document.createElement("div")
          host.appendChild(wrap)
          const engine = createChickenEngine(wrap, { groundHeight: groundRef.current, fixedScale: true, species: "chick", art: chickArt(CHICK_STYLES[c.style] ?? CHICK_STYLES[0]) })
          engine.setGame({ gameMode: true })
          engine.setRemote(() => {
            const at = remoteChicks().get(key)
            if (!at) return null
            const p = chickAt(at, performance.now())
            return { x: p.x - liveCamera.x, y: p.y + liveCamera.y, vx: at.vx, vy: at.vy, face: at.face, state: stateName(at.state) }
          })
          const entry: NetChickMirror = { engine, wrap, pid: c.pid, id: netIdFor(c.pid, c.n), hidden: false, hide: () => { entry.hidden = true; wrap.style.visibility = "hidden"; hideRemoteChick(key, TAKE_WAIT) } }
          m = entry
          map.set(key, m)
        }
        const hidden = c.hidden > now
        if (hidden !== m.hidden) { m.hidden = hidden; m.wrap.style.visibility = hidden ? "hidden" : "visible" }
        m.engine.setCameraZoom(liveCamera.zoom)
        m.engine.setGroundHeight(worldGround())
        zoneFx(m.engine)
      })
      remotes.current.forEach(r => {
        if (!r.seen) return
        // what she does with her body over there: the Bicada, the Golpe (whose air the Parquinho draws from her
        // shoulder) and the violin's bow
        const act = netActStore.pose(r.pid, r.slot, now)
        r.engine.setPeck(act.peck)
        r.engine.setSwing(rigSwing(act.swing))
        // what is left of her hat and glasses, and the headshots she takes
        const head = netActStore.head(r.pid, r.slot)
        r.engine.setHeadWear(head.wear)
        if (head.snap && head.snap.at !== r.snapAt) { r.snapAt = head.snap.at; r.engine.snapHead(head.snap.dir) }
        netActStore.setOrigin(r.pid, r.slot, act.swing && !r.housed ? r.engine.getState().shoulder : null)
        r.bowing = act.bowing; r.hold = act.hold; r.tap = act.tap; r.swing = act.swing
        // a Filhote of the Grade de blocos (the lobby's owner says who): a chick in her browser's colour
        // a Filhote of the Grade de blocos (the lobby's owner says who): a chick in her browser's colour; a Filhote of
        // her own (her life ran out): the Filhote of her class in her skin, with her music bar
        const small = mineStore.netChick(r.pid, r.slot)
        const dress = small ? "mine" : r.baby ? `baby:${r.baby.skin ?? ""}` : ""
        if (dress !== r.dress) {
          r.dress = dress
          if (small) { r.engine.setSpecies("chick"); r.engine.setArt(playerChickArt(r.color)) }
          else if (r.baby && r.look) { r.engine.setSpecies("chick"); r.engine.setArt(babyArt(r.look, r.baby.skin)) }
          else { r.engine.setSpecies(undefined); r.engine.setArt(null) }
        }
        r.engine.setMeter(r.baby && !small ? r.baby.bar : null)
        // inside a house no one of this screen is in: the façade hides her and her name. Outside while the first
        // player of this screen is inside a house: out of sight too (houseRoomsStore.netHidden)
        const housed = houseRoomsStore.netHidden(r.pid, r.slot)
        if (housed !== r.housed) { r.housed = housed; r.wrap.style.visibility = r.tag.style.visibility = housed ? "hidden" : "visible" }
        r.engine.setCameraZoom(liveCamera.zoom)
        r.engine.setGroundHeight(worldGround())
        zoneFx(r.engine)
        const s = r.engine.getMotionState()
        const z = liveCamera.zoom, cx = stageWidth() / 2, cy = stageHeight() / 2
        const x = cx + (s.x - cx) * z - r.tag.offsetWidth * z / 2
        const y = cy + (s.y - TAG_UP * s.scale - cy) * z
        // sucked into a portal, her name goes with her
        r.tag.style.opacity = r.portal === "portal" ? "0" : ""
        r.tag.style.transformOrigin = "0 0"
        r.tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${z})`
      })
    }
    frame()
    return () => cancelGameFrame(raf)
  }, [mirrors])

  // all of them go when the page closes or online stops
  useEffect(() => {
    const map = remotes.current, small = mirrors.current
    if (netPlayers) netPlayers.current = map
    return () => {
      map.forEach(r => { r.engine.destroy(); r.wrap.remove(); r.tag.remove() }); map.clear(); speakersRef.current({})
      small.forEach(m => { m.engine.destroy(); m.wrap.remove() }); small.clear()
    }
  }, [mirrors, netPlayers])

  return <div ref={hostRef} data-patio-actors className="pointer-events-none fixed inset-0 z-[199]" />
}
