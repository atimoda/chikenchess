"use client"

// Portal on the globe's ground: an egg of blue lightning standing in the right corner of the ground strip, half
// transparent, rising behind the footer buttons ("the ring" below, whatever its shape and style:
// lib/pigchicken/portal-look.ts, drawn by components/pigchicken/draw/portal-*.ts). While the player chicken is touching it
// (walked, jumped, flew or was dropped into it), an "Enter playground?" button floats above the ring;
// clicking or tapping it makes the portal flare, play a soft sound and the game goes to the Pátio (/patio).
// The destination portal spawns her with an inverse shrink/fade and waits for a full exit before re-arming.
// The Pátio has its own portal, standing
// near the start of its world, that leads back to the globe (the same ring, placed in world units: `world`).
// Use must be pressed after the chicken enters the ring, even if the binding is shared with Run.
// With `closeAfterSpawn` (the Pátio's rings) the ring only stays open while someone comes out of it or is sucked
// into it (or `holdOpen`, the Modo editor): then it swells, collapses into a spark and stays shut.
import { requestGameFrame, cancelGameFrame } from "@/lib/game-frame"
import { primaryScreenRect, visibleToSecondary, liveCamera } from "@/lib/pigchicken/live-camera"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { CHICKEN_GROUND_H } from "./chicken-layer"
import { graphicsQuality } from "@/lib/quality"
import { defaultEntryMode, loadEntryMode, saveEntryMode, type LobbyMode } from "@/lib/chicken/lobby"
import { sampleUrl } from "@/lib/music/sample-format"
import { mixGain } from "@/lib/pigchicken/mixer"
import { portalHue, portalLook, portalRise, portalTop, PORTAL_LOOK, type PortalLook } from "@/lib/pigchicken/portal-look"
import { boltColour, drawBolts, drawBoltsLite, makeHalo, makeStrands, onPortal, PORTAL_PAD, type Halo } from "@/components/pigchicken/draw/portal-bolts"
import { paintPortal, type PortalFilm } from "@/components/pigchicken/draw/portal-paint"
import { portalReach, markPortalArrival, takePortalArrival, portalGate, touchesPortal, overlapsPortal, PORTAL_TRANSITION_MS, PORTAL_CLOSE_MS, createPortalShut, stepPortalShut, portalOpenness, type PortalShut } from "@/lib/chicken/portal"
import { stageHeight, stageTop, stageWidth, stageY } from "@/lib/stage-size"
import { msg, useT } from "@/lib/i18n"
import { CharacterSelect } from "./character-select"

// room around it for the glow, arcs and sparks
const padOf = (d: number) => Math.max(PORTAL_PAD, Math.ceil(d * 0.22))
// the lightning is half transparent at its usual strength
const opacityOf = (look: PortalLook) => (look.style === "bolt" ? Math.min(1, 0.5 * look.glow / 100) : 1)
const ENTER_MS = PORTAL_TRANSITION_MS // from the touch to the navigation

type Spark = { a: number; r: number; vr: number; va: number; life: number; max: number; size: number }
type Arc = { pts: { x: number; y: number }[]; life: number }

// ---------- sound ----------
export const PORTAL_SOUNDS = {
  enter: "/samples/chicken-portal-v1/portal-enter.ogg",
  arrive: "/samples/chicken-portal-v1/portal-arrive.ogg",
} as const

type PortalSoundKind = keyof typeof PORTAL_SOUNDS

const PORTAL_GAIN = 0.85

let ac: AudioContext | null = null
const rawBytes = new Map<PortalSoundKind, Promise<ArrayBuffer | null>>()
const decodedBufs = new Map<PortalSoundKind, Promise<AudioBuffer | null>>()

function audio() {
  if (typeof window === "undefined") return null
  if (!ac) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ac = new Ctor()
  }
  if (ac.state === "suspended") void ac.resume()
  return ac
}

function fetchPortalBytes(kind: PortalSoundKind) {
  let got = rawBytes.get(kind)
  if (!got) {
    got = fetch(sampleUrl(PORTAL_SOUNDS[kind]))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .catch(() => { rawBytes.delete(kind); return null })
    rawBytes.set(kind, got)
  }
  return got
}

function preloadPortalSounds() {
  if (typeof window === "undefined") return
  void fetchPortalBytes("enter")
  void fetchPortalBytes("arrive")
}

function loadPortalBuffer(a: AudioContext, kind: PortalSoundKind) {
  let got = decodedBufs.get(kind)
  if (!got) {
    got = fetchPortalBytes(kind)
      .then(data => (data ? a.decodeAudioData(data.slice(0)) : null))
      .catch(() => { decodedBufs.delete(kind); return null })
    decodedBufs.set(kind, got)
  }
  return got
}

// Plays the recorded portal entry ("enter") or exit ("arrive") sound on the effects mixer channel.
export function playPortalSound(kind: PortalSoundKind) {
  const a = audio()
  if (!a) return
  const level = PORTAL_GAIN * mixGain("effects")
  if (level <= 0) return
  void loadPortalBuffer(a, kind).then(buf => {
    if (!buf) return
    const vol = PORTAL_GAIN * mixGain("effects")
    if (vol <= 0) return
    const src = a.createBufferSource()
    src.buffer = buf
    const out = a.createGain()
    out.gain.value = vol
    src.connect(out)
    out.connect(a.destination)
    src.onended = () => { out.disconnect() }
    src.start()
  })
}

// ---------- drawing ----------
function makeArc(cx: number, cy: number, r: number, top: number): Arc {
  const a = Math.random() * Math.PI * 2
  const out = Math.random() < 0.6 ? 1 : -1
  const len = 10 + Math.random() * 22
  const pts = [onPortal(cx, cy, a, r, top)]
  const steps = 4
  for (let i = 1; i <= steps; i++) pts.push(onPortal(cx, cy, a + (Math.random() - 0.5) * 0.25, r + out * (len * i) / steps, top))
  return { pts, life: 1 }
}

// the portal's size and its distance from the right edge for a window this wide
function portalLayout(vw: number) {
  // at the end of the ground, rising behind the footer buttons; from 768 px, just left of the zoom
  // buttons' column (bottom-24 right-4, 36 px wide) so it does not cover them
  return vw < 768 ? { d: 135, right: 6 } : { d: 177, right: 58 }
}

/** Where the portal stands on the globe, for a window this wide: its width and height, and its distance from the right
 * edge and from the bottom of the screen. */
export const globePortalBox = (vw: number) => {
  const at = portalLayout(vw)
  return { ...at, h: at.d + portalRise(PORTAL_LOOK.shape, at.d), bottom: CHICKEN_GROUND_H - 6 }
}

/** The portal's left edge on the globe, for a window this wide. */
export function chickenPortalLeft(vw: number) {
  const { d, right } = portalLayout(vw)
  return vw - right - d
}

// The horizontal span the chicken's entrance must avoid: the portal plus a margin around it, so she
// never drops straight into it and leaves the globe right away.
export function chickenPortalAvoid(vw: number): [number, number][] {
  const margin = 70
  return [[chickenPortalLeft(vw) - margin, vw]]
}

// a portal standing in a moving world (the Pátio): its centre x and the ground's y in the world element's units; z:
// its stacking in the world (a portal inside a house goes over the house drawn open)
export type ChickenPortalWorld = { host: React.RefObject<HTMLElement | null>; x: number; groundY: number; d: number; z?: number; room?: string | null }

export function ChickenPortal({ engine, href = "/patio", visible = true, world, label = msg("Playground"), modeSwitch = false, id, actors, onEnter, enabled = true, instructionMode = 'hover', birth, closeAfterSpawn = false, holdOpen = false, startClosed = false, characterSelect = false, look: asked }: {
  engine: ChickenEngine | null
  href?: string
  visible?: boolean
  // placed in the world (moves with its camera) instead of the screen's bottom-right corner
  world?: ChickenPortalWorld
  label?: string
  id?: string
  actors?: () => ChickenEngine[]
  onEnter?: (actor: ChickenEngine) => boolean
  enabled?: boolean
  instructionMode?: 'always' | 'hover'
  // asked once per engine, when the world is ready: true brings her out of this portal even without coming from
  // another one (a Pátio's Portal de nascimento)
  birth?: () => boolean
  // under the button, an online / local switch: how the Pátio's lobby starts (local by default)
  modeSwitch?: boolean
  // the ring closes once the chickens came out of it, and opens again only while one comes out of it or is sucked in
  closeAfterSpawn?: boolean
  // kept open (the Modo editor)
  holdOpen?: boolean
  // with closeAfterSpawn: it starts shut (no one is born here)
  startClosed?: boolean
  // once she is in, the character selection (components/chicken/character-select.tsx) opens over the flash before
  // the page changes; Voltar brings her back out of the ring
  characterSelect?: boolean
  // its shape and style (a layout's `portalLook`); absent: the game's look
  look?: Partial<PortalLook>
}) {
  const lookKey = JSON.stringify(portalLook(asked)), look = useMemo(() => JSON.parse(lookKey) as PortalLook, [lookKey])
  const lookRef = useRef(look)
  lookRef.current = look
  const top = portalTop(look.shape)
  const t = useT()
  const router = useRouter()
  const local = !!onEnter
  const portalId = id ?? (world ? 'patio' : 'globe')
  const runtimeRef = useRef({ actors, onEnter, enabled, instructionMode, birth, closeAfterSpawn, holdOpen, characterSelect })
  runtimeRef.current = { actors, onEnter, enabled, instructionMode, birth, closeAfterSpawn, holdOpen, characterSelect }
  useEffect(() => { preloadPortalSounds() }, [])
  const [picking, setPicking] = useState(false)
  // kept across the drawing effect's restarts (a new Pátio keeps the ring that was already shut)
  const shutRef = useRef<PortalShut>(createPortalShut(startClosed))
  const isShut = () => runtimeRef.current.closeAfterSpawn && shutRef.current.phase !== "open"
  const candidateRef = useRef<ChickenEngine | null>(null)
  const arrivalReady = useRef<ChickenEngine | null>(null)
  const arrivalChecked = useRef(new WeakSet<ChickenEngine>())
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const [showInstruction, setShowInstruction] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef(engine)
  engineRef.current = engine
  const visibleRef = useRef(visible)
  visibleRef.current = visible
  const [layout, setLayout] = useState<{ d: number; right: number } | null>(null)
  const [entering, setEntering] = useState(false)
  const [touching, setTouching] = useState(false)
  const enterRef = useRef<((allowWalk?: boolean) => void) | null>(null)
  const [buttonW, setButtonW] = useState(170)
  // the button (and the switch under it): the animation keeps it over the ring
  const buttonRef = useRef<HTMLDivElement>(null)
  const [entryMode, setEntryMode] = useState<LobbyMode>(defaultEntryMode)
  useEffect(() => { if (modeSwitch) setEntryMode(loadEntryMode()) }, [modeSwitch])
  const pickMode = (mode: LobbyMode) => { setEntryMode(mode); saveEntryMode(mode) }
  // the ring's centre on the screen, kept up to date by the animation (the button and the flash follow it)
  const centerRef = useRef<{ x: number; y: number } | null>(null)
  const transitionRef = useRef<{ at: number; engine: ChickenEngine | null; timer: ReturnType<typeof setTimeout> } | null>(null)
  const [flashAt, setFlashAt] = useState<{ x: number; y: number } | null>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const worldRef = useRef(world)
  worldRef.current = world
  const worldD = world?.d
  // keyed on the host ref, not on `world`: the Pátio builds a new `world` object on every render (each move in the
  // editor), and a setHost per render chained into React's "Maximum update depth exceeded" while dragging
  const worldHost = world?.host
  useEffect(() => { if (worldHost) setHost(h => (h === worldHost.current ? h : worldHost.current)) }, [worldHost])

  useEffect(() => { if (!local) router.prefetch(href) }, [router, href, local])
  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') pointerRef.current = { x: e.clientX, y: stageY(e.clientY) } }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useEffect(() => () => {
    const transition = transitionRef.current
    if (!transition) return
    clearTimeout(transition.timer)
    transition.engine?.setPortalEntry(null)
    transitionRef.current = null
  }, [href])

  // size and place: in the right corner of the ground
  useEffect(() => {
    const place = () => {
      const { d, right } = worldD ? { d: worldD, right: 0 } : portalLayout(stageWidth())
      setLayout(l => (l && l.d === d && l.right === right ? l : { d, right }))
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [worldD])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !layout) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const { d } = layout
    const r = d / 2, pad = padOf(d), rise = r * (top - 1)
    const width = d + pad * 2, height = width + rise
    const cx = width / 2, cy = pad + r + rise
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Below Alta the ring starts lite; any device whose full ring averages under ~36 fps switches to it.
    let lite = graphicsQuality() !== "high"
    let dpr = 1, halo: Halo | null = null, haloHue = -1, film: PortalFilm = null
    const setup = () => {
      dpr = lite ? 1 : Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      haloHue = -1
    }
    setup()
    const strandCount = () => lite ? 3 : 6
    const strandPoints = () => lite ? 36 : 64

    let strands = makeStrands(strandCount(), r, 6, strandPoints())
    let arcs: Arc[] = []
    const sparks: Spark[] = []
    let portalPressPointer: { id: number; walk: boolean } | null = null
    let rot = 0, styleT = Math.random() * 60, last = performance.now(), nextStrands = 0, drawnAt = 0
    let power = 1 // glow strength: rises as she comes close, flares on entering
    let enteredAt = transitionRef.current?.at ?? 0, raf = 0
    let slowFrames = 0, measured = 0, cleared = false
    let enteringEngine = transitionRef.current?.engine ?? null
    // the corner's canvas is fixed: its place only changes with the window (one in the world is read every frame)
    const inWorld = !!worldD
    let box = canvas.getBoundingClientRect()
    const onResize = () => { box = canvas.getBoundingClientRect() }
    window.addEventListener("resize", onResize)
    const visualCenter = (center: { x: number; y: number }) => {
      const zoom = inWorld ? liveCamera.zoom : 1
      return {
        x: stageWidth() / 2 + (center.x - stageWidth() / 2) * zoom,
        y: stageHeight() / 2 + (center.y - stageHeight() / 2) * zoom,
      }
    }
    const insidePortal = (x: number, y: number) => {
      const center = centerRef.current
      const shown = center && visualCenter(center)
      return !!shown && portalReach(x - shown.x, y - shown.y, top) <= r * (inWorld ? liveCamera.zoom : 1)
    }
    const onPortalPointerDown = (e: PointerEvent) => {
      portalPressPointer = !document.body.classList.contains('pigchicken-camera-mode') && e.isPrimary && e.button === 0 && insidePortal(e.clientX, stageY(e.clientY)) ? { id: e.pointerId, walk: !!buttonRef.current?.querySelector('button')?.contains(e.target as Node) } : null
    }
    const onPortalPointerUp = (e: PointerEvent) => {
      const press = portalPressPointer
      const beganInside = press?.id === e.pointerId
      portalPressPointer = null
      if (beganInside && !document.body.classList.contains('pigchicken-camera-mode') && insidePortal(e.clientX, stageY(e.clientY))) enterRef.current?.(press?.walk)
    }
    const onPortalPointerCancel = () => { portalPressPointer = null }
    window.addEventListener("pointerdown", onPortalPointerDown, true)
    window.addEventListener("pointerup", onPortalPointerUp, true)
    window.addEventListener("pointercancel", onPortalPointerCancel, true)

    const enter = () => {
      if (enteredAt || isShut() || !runtimeRef.current.enabled || !visibleRef.current || !candidateRef.current) return
      const center = centerRef.current
      if (!center || !touchesPortal(candidateRef.current.getMotionState(), { ...center, r, top }, true)) return
      enteredAt = performance.now()
      enteringEngine = candidateRef.current
      portalGate(enteringEngine, portalId).block()
      enteringEngine?.setPortalEntry({ ...center, durationMs: ENTER_MS })
      setTouching(false)
      setFlashAt(runtimeRef.current.onEnter ? null : visualCenter(center))
      setEntering(true)
      playPortalSound("enter")
      // (with the character selection, she arrives only once it is confirmed)
      if (!runtimeRef.current.onEnter && !runtimeRef.current.characterSelect) markPortalArrival(href === '/' ? 'globe' : 'patio')
      const actor = enteringEngine
      transitionRef.current = { at: enteredAt, engine: actor, timer: setTimeout(() => {
        const teleport = runtimeRef.current.onEnter
        if (!teleport) {
          // she stays in the ring, the flash stays up and the selection opens over it
          if (runtimeRef.current.characterSelect) { setPicking(true); return }
          router.push(href); return
        }
        // true: the handler took her (to the pair's portal, or hidden until another Pátio opens); false: she comes back
        if (actor && !teleport(actor)) actor.setPortalEntry(null)
        enteredAt = 0; enteringEngine = null; transitionRef.current = null
        setEntering(false); setTouching(false); setShowInstruction(false)
      }, ENTER_MS) }
    }

    enterRef.current = (allowWalk = false) => {
      if (enteredAt || isShut() || !runtimeRef.current.enabled || !visibleRef.current) return
      if (candidateRef.current) { enter(); return }
      const center = centerRef.current
      const actor = engineRef.current
      if (allowWalk && center && actor) actor.walkToPortal(portalId, center)
    }

    const frame = (now: number) => {
      raf = requestGameFrame(frame)
      enteredAt = transitionRef.current?.at ?? 0
      enteringEngine = transitionRef.current?.engine ?? null
      const elapsed = now - last
      const world = worldRef.current
      if (inWorld && world) box = canvas.getBoundingClientRect()
      const zoom = inWorld ? liveCamera.zoom : 1
      const pcxScreen = box.left + cx * zoom, pcyScreen = box.top - stageTop() + cy * zoom
      const pcx = (pcxScreen - stageWidth() / 2) / zoom + stageWidth() / 2
      const pcy = (pcyScreen - stageHeight() / 2) / zoom + stageHeight() / 2
      centerRef.current = { x: pcx, y: pcy }
      if (enteredAt) enteringEngine?.setPortalEntry({ x: pcx, y: pcy, durationMs: ENTER_MS })
      // ---------- characters and destination arrival ----------
      let near = 0
      const runtime = runtimeRef.current
      const eng = engineRef.current
      // ---------- closing after the spawn ----------
      const shut = shutRef.current
      if (runtime.closeAfterSpawn) {
        // open while it is held, or someone is coming out of it or being sucked into it
        let needed = runtime.holdOpen || !!enteredAt
        if (!needed) for (const actor of runtime.actors?.() ?? (eng ? [eng] : [])) {
          const st = actor.getMotionState()
          if ((st.state === "portal" || st.state === "portalArrival") && overlapsPortal(st, { x: pcx, y: pcy, r, top })) { needed = true; break }
        }
        stepPortalShut(shut, now, needed, !!eng)
      }
      const openness = runtime.closeAfterSpawn ? portalOpenness(shut, now) : 1
      // shutting (or shut) it cannot be used
      const active = runtime.enabled && visibleRef.current && !(runtime.closeAfterSpawn && shut.phase !== "open")
      if (eng && !runtime.onEnter && !enteredAt) {
        // The world's initial camera/spawn runs in its first frame. Place the
        // arrival afterwards, so that setup cannot overwrite the destination.
        if (arrivalReady.current !== eng) arrivalReady.current = eng
        else if (!arrivalChecked.current.has(eng)) {
          arrivalChecked.current.add(eng)
          const arrived = takePortalArrival(portalId), born = runtime.birth?.() ?? false
          if (arrived || born) {
            portalGate(eng, portalId).block()
            eng.arriveAtPortal({ x: pcx, y: pcy, durationMs: ENTER_MS })
            playPortalSound('arrive')
          }
        }
      }
      const pane = primaryScreenRect(), stageY = stageTop()
      const onMain = box.right > pane.x && box.left < pane.x + pane.w && box.bottom > stageY + pane.y && box.top < stageY + pane.y + pane.h
      let candidate: ChickenEngine | null = null, suppressed = false
      if (!enteredAt) {
        const characters = runtime.actors?.() ?? (eng ? [eng] : [])
        for (const actor of characters) {
          const st = actor.getMotionState()
          const gate = portalGate(actor, portalId).update(st, { x: pcx, y: pcy, r, top }, actor.peekUse(now), active, actor.isWalkingToPortal(portalId))
          if (!active || gate.blocked) actor.cancelPortalWalk(portalId)
          suppressed ||= gate.blocked
          near = Math.max(near, 1 - Math.hypot(st.x - pcx, st.y - 80 * st.scale - pcy) / (r * 3.5))
          if (gate.touching && !candidate) candidate = actor
          if (gate.enter) { candidateRef.current = actor; enter(); return }
        }
        candidateRef.current = candidate
        setTouching(!!candidate)
        const pointer = pointerRef.current
        const hovered = pointer && portalReach(pointer.x - pcxScreen, pointer.y - pcyScreen, top) <= r * zoom
        setShowInstruction(!!(active && onMain && !suppressed && (candidate || (label.trim() && (hovered || runtime.instructionMode === 'always')))))
      }
      // Contact is sampled every game frame, even when the ring draws at ~30 FPS.
      if (!visibleRef.current && !enteredAt) { last = now; return }
      if (lite && !enteredAt && now - drawnAt < 30) return
      drawnAt = now
      // The button floats over the ring, kept inside the screen.
      const btn = buttonRef.current
      if (btn) {
        const w = btn.offsetWidth
        btn.style.left = `${Math.max(pane.x + 8, Math.min(pane.x + pane.w - 8 - w, pcxScreen - w / 2))}px`
        btn.style.top = `${pcyScreen - btn.offsetHeight / 2}px`
      }
      const dt = Math.min(0.05, elapsed / 1000); last = now
      if (!lite && !enteredAt) {
        measured++
        if (elapsed > 28) slowFrames++
        if (measured >= 90) {
          if (slowFrames > 45) { lite = true; setup(); strands = makeStrands(strandCount(), r, 6, strandPoints()); arcs = [] }
          measured = 0; slowFrames = 0
        }
      }
      // Contact/arrival gates above still run for offscreen local players. Only
      // the decorative canvas work sleeps; a transition always keeps drawing.
      const placed = worldRef.current
      const onOther = placed && visibleToSecondary({ x: placed.x - width / 2, y: placed.groundY + 6 - layout.d - pad - rise, w: width, h: height })
      if (!onMain && !onOther && !enteredAt) { sparks.length = 0; arcs = []; nextStrands = now; return }
      // shut: nothing to draw (cleared once)
      if (openness <= 0.001) {
        if (!cleared) { ctx.clearRect(0, 0, width, height); cleared = true }
        sparks.length = 0; arcs = []; nextStrands = now
        return
      }
      cleared = false
      const enterT = enteredAt ? Math.min(1, (now - enteredAt) / ENTER_MS) : 0
      // while closing: 0 to 1 (it flares, spins faster and its sparks are sucked in)
      const closeT = shut.phase === "closing" && runtime.closeAfterSpawn ? Math.min(1, (now - shut.at) / PORTAL_CLOSE_MS) : 0
      const sizing = openness !== 1
      const target = 1 + near * 0.8 + enterT * 2.4 + closeT * 1.8
      power += (target - power) * Math.min(1, dt * 8)

      // ---------- animate ----------
      const look = lookRef.current, bolts = look.style === "bolt", colour = portalHue(look) - 210 + 360
      rot += dt * (0.25 + near * 0.6 + enterT * 4 + closeT * 7)
      styleT += dt * (reduce ? 0.25 : 1) * (1 + near * 0.6 + enterT * 4 + closeT * 5)
      const strandR = r * openness
      if (bolts && (now >= nextStrands || sizing)) {
        strands = makeStrands(strandCount(), strandR, (5 + near * 3 + enterT * 6) * Math.min(1, openness), strandPoints())
        nextStrands = now + (reduce ? 260 : (lite ? 90 : 55) - enterT * 25)
      }
      if (bolts && !lite && !reduce && !sizing && Math.random() < dt * (3 + near * 10 + enterT * 30)) arcs.push(makeArc(cx, cy, r, top))
      arcs = arcs.filter(a => (a.life -= dt * 7) > 0)
      if (Math.random() < dt * (12 + near * 20 + enterT * 60 + closeT * 90) * (lite ? 0.4 : 1)) {
        const inward = enterT || closeT
        sparks.push({ a: Math.random() * Math.PI * 2, r: strandR + (Math.random() - 0.5) * 10, vr: inward ? -60 - Math.random() * 80 - closeT * 120 : (Math.random() - 0.5) * 30, va: (Math.random() - 0.5) * 1.2, life: 0, max: 0.5 + Math.random() * 0.9, size: 0.8 + Math.random() * 1.6 })
      }
      if (closeT) for (const s of sparks) s.vr = Math.min(s.vr, -140)

      // ---------- draw ----------
      ctx.clearRect(0, 0, width, height)
      const ringR = strandR * (1 + enterT * 0.12)
      if (!bolts) film = paintPortal(ctx, look, cx, cy, ringR, styleT, power, film)
      else if (lite) {
        if (haloHue !== look.hue) { halo = makeHalo(r, top, look.hue, dpr); haloHue = look.hue }
        drawBoltsLite(ctx, cx, cy, ringR, { strands, top, hue: look.hue }, rot, power * Math.max(1, look.glow / 100), halo)
      } else drawBolts(ctx, cx, cy, ringR, { strands, top, hue: look.hue }, rot, power * Math.max(1, look.glow / 100))

      ctx.save()
      ctx.globalCompositeOperation = "lighter"
      for (const a of arcs) {
        ctx.beginPath()
        a.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
        ctx.strokeStyle = boltColour(colour, 201, 100, 83, a.life)
        ctx.lineWidth = 1.2
        ctx.shadowColor = boltColour(colour, 209, 100, 61, 1); ctx.shadowBlur = 8
        ctx.stroke()
      }
      ctx.shadowBlur = 0
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.life += dt; s.r += s.vr * dt; s.a += s.va * dt
        if (s.life >= s.max || s.r < 2) { sparks.splice(i, 1); continue }
        const k = 1 - s.life / s.max
        const at = onPortal(cx, cy, s.a, s.r, top)
        ctx.fillStyle = boltColour(colour, 196, 100, 89, bolts ? k : k * 0.6)
        ctx.beginPath(); ctx.arc(at.x, at.y, s.size, 0, Math.PI * 2); ctx.fill()
      }
      // the last spark where it closed
      if (closeT > 0.6) {
        const k = (closeT - 0.6) / 0.4, pr = r * (0.12 + 0.22 * Math.sin(k * Math.PI))
        const pop = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr)
        pop.addColorStop(0, boltColour(colour, 195, 100, 96, 0.9 * (1 - k)))
        pop.addColorStop(0.4, boltColour(colour, 203, 100, 72, 0.6 * (1 - k)))
        pop.addColorStop(1, boltColour(colour, 221, 100, 58, 0))
        ctx.fillStyle = pop
        ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()

      if (flashRef.current && enteredAt) flashRef.current.style.opacity = String(Math.min(1, enterT * enterT * 1.15))
    }
    raf = requestGameFrame(frame)
    return () => {
      cancelGameFrame(raf)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("pointerdown", onPortalPointerDown, true)
      window.removeEventListener("pointerup", onPortalPointerUp, true)
      window.removeEventListener("pointercancel", onPortalPointerCancel, true)
      enterRef.current = null
      const characters = runtimeRef.current.actors?.() ?? (engineRef.current ? [engineRef.current] : [])
      characters.forEach(actor => actor.cancelPortalWalk(portalId))
    }
  }, [layout, router, href, worldD, host, portalId, label, top])

  if (!layout || (world && !host)) return null
  const pad = padOf(layout.d), rise = portalRise(look.shape, layout.d), width = layout.d + pad * 2, height = width + rise, seen = visible ? opacityOf(look) : 0
  const canvas = (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-chicken-portal
      data-patio-portal-room={world?.room ?? undefined}
      className={world ? "pointer-events-none absolute transition-opacity duration-700" : "pointer-events-none fixed z-[66] transition-opacity duration-700"}
      style={world
        ? { width, height, left: world.x - width / 2, top: world.groundY + 6 - layout.d - pad - rise, opacity: seen, zIndex: world.z }
        : { width, height, right: layout.right - pad, bottom: CHICKEN_GROUND_H - 6 - pad, opacity: seen }}
    />
  )
  // the character selection: Jogar goes on to the Pátio; Voltar takes her out of the ring and drops her from above
  const pickDone = () => { setPicking(false); markPortalArrival(href === '/' ? 'globe' : 'patio'); router.push(href) }
  const pickBack = () => {
    const transition = transitionRef.current
    // she leaves the ring and falls again from above the screen, away from the portal (the left part of the screen)
    if (transition) { clearTimeout(transition.timer); transition.engine?.setPortalEntry(null); transition.engine?.dropAt(window.innerWidth * (0.12 + Math.random() * 0.5)) }
    transitionRef.current = null
    setPicking(false); setEntering(false); setTouching(false); setShowInstruction(false); setFlashAt(null)
  }

  // first place of the button (the animation keeps it on the ring from then on)
  const c = centerRef.current
  const cOnScreen = c && (world
    ? { x: stageWidth() / 2 + (c.x - stageWidth() / 2) * liveCamera.zoom, y: stageHeight() / 2 + (c.y - stageHeight() / 2) * liveCamera.zoom }
    : c)
  const btnStyle: React.CSSProperties = c
    ? { left: Math.max(8, cOnScreen!.x - buttonW / 2), top: cOnScreen!.y - 18 }
    : { right: Math.max(8, layout.right + layout.d / 2 - buttonW / 2), bottom: CHICKEN_GROUND_H - 6 + layout.d / 2 - 18 }
  const tint = portalHue(look) + 150
  const flash = flashAt
    ? `${flashAt.x}px ${flashAt.y}px`
    : `calc(100% - ${layout.right + layout.d / 2}px) calc(100% - ${CHICKEN_GROUND_H - 6 + layout.d / 2}px)`
  return (
    <>
      {world && host ? createPortal(canvas, host) : canvas}
      {showInstruction && visible && !entering && (
        <div
          data-chicken-ignore
          ref={el => { buttonRef.current = el; if (el && Math.abs(el.offsetWidth - buttonW) > 1) setButtonW(el.offsetWidth) }}
          className="pointer-events-auto fixed z-[195] flex select-none flex-col items-center gap-1.5 animate-in fade-in zoom-in-95 duration-200"
          style={{ ...btnStyle, touchAction: "manipulation" }}
        >
          <button
            type="button"
            aria-label={t("Usar portal")}
            aria-description={label.trim() ? t(label.trim()) : undefined}
            onClick={e => { if (e.detail === 0) enterRef.current?.(true) }}
            disabled={!touching && !engine?.canWalkToPortal()}
            title={touching ? t("Usar portal (mesmo comando de Pegar)") : engine?.canWalkToPortal() ? t("Ir até o portal e entrar") : t("Aproxime o boneco para usar o portal")}
            className="whitespace-nowrap rounded-full border border-transparent px-4 py-2 font-semibold text-sm text-white transition [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] hover:border-[#7cc4ff]/70 hover:bg-[#123080]/90 hover:shadow-[0_0_18px_rgba(60,150,255,0.6)] focus-visible:border-[#7cc4ff]/70 focus-visible:bg-[#123080]/90 focus-visible:outline-none active:scale-95 active:border-[#7cc4ff]/70 active:bg-[#123080]/90 active:shadow-[0_0_18px_rgba(60,150,255,0.6)] disabled:cursor-default"
          >
            {label.trim() ? t(label) : t("Usar")}
          </button>
          {modeSwitch && <EntryModeSwitch mode={entryMode} onChange={pickMode} />}
        </div>
      )}
      {entering && flashAt && (
        <div
          ref={flashRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[300]"
          style={{
            opacity: 0,
            background: `radial-gradient(circle at ${flash}, ${boltColour(tint, 201, 100, 96, 1)} 0, ${boltColour(tint, 211, 100, 68, 0.95)} 18%, ${boltColour(tint, 228, 81, 30, 0.97)} 55%, ${boltColour(tint, 233, 82, 6, 1)} 100%)`,
          }}
        />
      )}
      {picking && <CharacterSelect onConfirm={pickDone} onCancel={pickBack} />}
    </>
  )
}

// online / local, a label on each side of the switch (local: a lobby of this computer's players)
function EntryModeSwitch({ mode, onChange }: { mode: LobbyMode; onChange: (mode: LobbyMode) => void }) {
  const t = useT()
  const online = mode === "online"
  const side = (m: LobbyMode, text: string) => (
    <button type="button" onClick={() => onChange(m)} aria-pressed={mode === m} className={mode === m ? "text-white" : "text-white/55 hover:text-white"}>{text}</button>
  )
  return (
    <div className="flex items-center gap-2 px-3 py-1 font-mono text-[11px] [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]" title={online ? t("Entra no lobby online aberto (até 13 players)") : t("Lobby só com os players deste computador")}>
      {side("online", t("online"))}
      <button
        type="button"
        role="switch"
        aria-checked={!online}
        aria-label={t("Lobby local")}
        onClick={() => onChange(online ? "local" : "online")}
        className="relative h-4 w-8 rounded-full border border-[#7cc4ff]/60 bg-[#123080]/70"
      >
        <span className="absolute top-0.5 h-2.5 w-2.5 rounded-full bg-[#9fd4ff] shadow-[0_0_6px_#7cc4ff] transition-[left] duration-150" style={{ left: online ? 3 : 17 }} />
      </button>
      {side("local", t("local"))}
    </div>
  )
}
