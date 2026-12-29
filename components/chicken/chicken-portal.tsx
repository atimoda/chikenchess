"use client"

// Electric portal on the globe's ground: a ring of blue lightning standing in the right corner of the
// ground strip, half transparent, rising behind the footer buttons. While the player chicken is touching it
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
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { CHICKEN_GROUND_H } from "./chicken-layer"
import { graphicsQuality } from "@/lib/quality"
import { defaultEntryMode, loadEntryMode, saveEntryMode, type LobbyMode } from "@/lib/chicken/lobby"
import { sampleUrl } from "@/lib/music/sample-format"
import { mixGain } from "@/lib/pigchicken/mixer"
import { markPortalArrival, takePortalArrival, portalGate, touchesPortal, overlapsPortal, PORTAL_TRANSITION_MS, PORTAL_CLOSE_MS, createPortalShut, stepPortalShut, portalOpenness, type PortalShut } from "@/lib/chicken/portal"
import { stageHeight, stageTop, stageWidth, stageY } from "@/lib/stage-size"
import { msg, useT } from "@/lib/i18n"
import { CharacterSelect } from "./character-select"

const PAD = 34 // room around the ring for the glow, arcs and sparks
const OPACITY = 0.5 // the ring is half transparent
const ENTER_MS = PORTAL_TRANSITION_MS // from the touch to the navigation

type Strand = { pts: { a: number; r: number }[]; w: number; alpha: number }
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
function makeStrands(n: number, r: number, amp: number, points = 64): Strand[] {
  return Array.from({ length: n }, (_, k) => {
    const count = points + Math.floor(Math.random() * (points * 3 / 8))
    // the first strand runs on the ring, the others drift around it like loose wisps
    const off = k === 0 ? 0 : (Math.random() - 0.5) * amp * 2.2
    let jitter = 0
    const pts = Array.from({ length: count }, (_, i) => {
      jitter = jitter * 0.55 + (Math.random() - 0.5) * amp
      return { a: (i / count) * Math.PI * 2, r: r + off + jitter }
    })
    return { pts, w: k === 0 ? 2.4 : 0.8 + Math.random() * 1.4, alpha: k === 0 ? 1 : 0.35 + Math.random() * 0.5 }
  })
}

function makeArc(cx: number, cy: number, r: number): Arc {
  const a = Math.random() * Math.PI * 2
  const out = Math.random() < 0.6 ? 1 : -1
  const len = 10 + Math.random() * 22
  const pts = [{ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }]
  const steps = 4
  for (let i = 1; i <= steps; i++) {
    const d = r + out * (len * i) / steps
    const aa = a + (Math.random() - 0.5) * 0.25
    pts.push({ x: cx + Math.cos(aa) * d, y: cy + Math.sin(aa) * d })
  }
  return { pts, life: 1 }
}

// Lite ring (phones, or when the full one drops frames): canvas shadowBlur is the costly part, so the
// halo is drawn once into a sprite and the strands get a wide faint stroke instead of a blurred one.
function makeHalo(r: number, dpr: number) {
  const size = Math.ceil((r + PAD) * 2)
  const c = document.createElement("canvas")
  c.width = Math.round(size * dpr); c.height = Math.round(size * dpr)
  const g = c.getContext("2d")
  if (!g) return null
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  const cx = size / 2
  const core = g.createRadialGradient(cx, cx, r * 0.2, cx, cx, r * 1.05)
  core.addColorStop(0, "rgba(5,10,60,0.55)")
  core.addColorStop(0.75, "rgba(20,50,170,0.32)")
  core.addColorStop(1, "rgba(40,110,255,0)")
  g.fillStyle = core
  g.beginPath(); g.arc(cx, cx, r * 1.05, 0, Math.PI * 2); g.fill()
  g.globalCompositeOperation = "lighter"
  g.shadowColor = "#1f6bff"; g.shadowBlur = 26
  g.strokeStyle = "rgba(40,120,255,0.22)"; g.lineWidth = 12
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.stroke()
  return { canvas: c, size }
}

function drawRingLite(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, strands: Strand[], rot: number, power: number, halo: ReturnType<typeof makeHalo>) {
  if (halo) {
    const k = r / Math.max(1, halo.size / 2 - PAD), s = halo.size * k
    ctx.globalAlpha = Math.min(1, 0.7 + 0.3 * power)
    ctx.drawImage(halo.canvas, cx - s / 2, cy - s / 2, s, s)
    ctx.globalAlpha = 1
  }
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  for (const st of strands) {
    ctx.beginPath()
    st.pts.forEach((p, i) => {
      const x = cx + Math.cos(p.a + rot) * p.r, y = cy + Math.sin(p.a + rot) * p.r
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    })
    ctx.closePath()
    const a = st.alpha * Math.min(1, power)
    ctx.strokeStyle = `rgba(58,160,255,${0.25 * a})`
    ctx.lineWidth = st.w * 4
    ctx.stroke()
    ctx.strokeStyle = `rgba(110,200,255,${a})`
    ctx.lineWidth = st.w * (0.8 + 0.4 * power)
    ctx.stroke()
  }
  ctx.restore()
}

function drawRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, strands: Strand[], rot: number, power: number) {
  // dark core with a faint blue glow towards the rim
  const core = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.05)
  core.addColorStop(0, "rgba(5,10,60,0.55)")
  core.addColorStop(0.75, `rgba(20,50,170,${0.25 + 0.15 * power})`)
  core.addColorStop(1, "rgba(40,110,255,0)")
  ctx.fillStyle = core
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2); ctx.fill()

  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  // wide soft halo
  ctx.shadowColor = "#1f6bff"
  ctx.shadowBlur = 26 * power
  ctx.strokeStyle = `rgba(40,120,255,${0.22 * power})`
  ctx.lineWidth = 12
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()

  // lightning strands
  for (const s of strands) {
    ctx.beginPath()
    s.pts.forEach((p, i) => {
      const x = cx + Math.cos(p.a + rot) * p.r, y = cy + Math.sin(p.a + rot) * p.r
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.shadowColor = "#3aa0ff"
    ctx.shadowBlur = 14 * power
    ctx.strokeStyle = `rgba(110,200,255,${s.alpha * Math.min(1, power)})`
    ctx.lineWidth = s.w * (0.8 + 0.4 * power)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = `rgba(235,250,255,${0.7 * s.alpha * Math.min(1, power)})`
    ctx.lineWidth = Math.max(0.6, s.w * 0.35)
    ctx.stroke()
  }
  ctx.restore()
}

// the portal's size and its distance from the right edge for a window this wide
function portalLayout(vw: number) {
  // at the end of the ground, rising behind the footer buttons; from 768 px, just left of the zoom
  // buttons' column (bottom-24 right-4, 36 px wide) so it does not cover them
  return vw < 768 ? { d: 135, right: 6 } : { d: 177, right: 58 }
}

/** Where the portal stands on the globe, for a window this wide: its size, and its distance from the right edge and from
 * the bottom of the screen. */
export const globePortalBox = (vw: number) => ({ ...portalLayout(vw), bottom: CHICKEN_GROUND_H - 6 })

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

export function ChickenPortal({ engine, href = "/patio", visible = true, world, label = msg("Playground"), modeSwitch = false, id, actors, onEnter, enabled = true, instructionMode = 'hover', birth, closeAfterSpawn = false, holdOpen = false, startClosed = false, characterSelect = false }: {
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
}) {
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
    const size = d + PAD * 2
    const cx = size / 2, cy = size / 2, r = d / 2
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Below Alta the ring starts lite; any device whose full ring averages under ~36 fps switches to it.
    let lite = graphicsQuality() !== "high"
    let dpr = 1, halo: ReturnType<typeof makeHalo> = null
    const setup = () => {
      dpr = lite ? 1 : Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      halo = lite ? makeHalo(r, dpr) : null
    }
    setup()
    const strandCount = () => lite ? 3 : 6
    const strandPoints = () => lite ? 36 : 64

    let strands = makeStrands(strandCount(), r, 6, strandPoints())
    let arcs: Arc[] = []
    const sparks: Spark[] = []
    let portalPressPointer: { id: number; walk: boolean } | null = null
    let rot = 0, last = performance.now(), nextStrands = 0, drawnAt = 0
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
      return !!shown && Math.hypot(x - shown.x, y - shown.y) <= r * (inWorld ? liveCamera.zoom : 1)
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
      if (!center || !touchesPortal(candidateRef.current.getMotionState(), { ...center, r }, true)) return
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
          if ((st.state === "portal" || st.state === "portalArrival") && overlapsPortal(st, { x: pcx, y: pcy, r })) { needed = true; break }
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
          const gate = portalGate(actor, portalId).update(st, { x: pcx, y: pcy, r }, actor.peekUse(now), active, actor.isWalkingToPortal(portalId))
          if (!active || gate.blocked) actor.cancelPortalWalk(portalId)
          suppressed ||= gate.blocked
          near = Math.max(near, 1 - Math.hypot(st.x - pcx, st.y - 80 * st.scale - pcy) / (r * 3.5))
          if (gate.touching && !candidate) candidate = actor
          if (gate.enter) { candidateRef.current = actor; enter(); return }
        }
        candidateRef.current = candidate
        setTouching(!!candidate)
        const pointer = pointerRef.current
        const hovered = pointer && Math.hypot(pointer.x - pcxScreen, pointer.y - pcyScreen) <= r * zoom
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
      const onOther = placed && visibleToSecondary({ x: placed.x - size / 2, y: placed.groundY + 6 - layout.d - PAD, w: size, h: size })
      if (!onMain && !onOther && !enteredAt) { sparks.length = 0; arcs = []; nextStrands = now; return }
      // shut: nothing to draw (cleared once)
      if (openness <= 0.001) {
        if (!cleared) { ctx.clearRect(0, 0, size, size); cleared = true }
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
      rot += dt * (0.25 + near * 0.6 + enterT * 4 + closeT * 7)
      const strandR = r * openness
      if (now >= nextStrands || sizing) {
        strands = makeStrands(strandCount(), strandR, (5 + near * 3 + enterT * 6) * Math.min(1, openness), strandPoints())
        nextStrands = now + (reduce ? 260 : (lite ? 90 : 55) - enterT * 25)
      }
      if (!lite && !reduce && !sizing && Math.random() < dt * (3 + near * 10 + enterT * 30)) arcs.push(makeArc(cx, cy, r))
      arcs = arcs.filter(a => (a.life -= dt * 7) > 0)
      if (Math.random() < dt * (12 + near * 20 + enterT * 60 + closeT * 90) * (lite ? 0.4 : 1)) {
        const inward = enterT || closeT
        sparks.push({ a: Math.random() * Math.PI * 2, r: strandR + (Math.random() - 0.5) * 10, vr: inward ? -60 - Math.random() * 80 - closeT * 120 : (Math.random() - 0.5) * 30, va: (Math.random() - 0.5) * 1.2, life: 0, max: 0.5 + Math.random() * 0.9, size: 0.8 + Math.random() * 1.6 })
      }
      if (closeT) for (const s of sparks) s.vr = Math.min(s.vr, -140)

      // ---------- draw ----------
      ctx.clearRect(0, 0, size, size)
      const ringR = strandR * (1 + enterT * 0.12)
      if (lite) drawRingLite(ctx, cx, cy, ringR, strands, rot, power, halo)
      else drawRing(ctx, cx, cy, ringR, strands, rot, power)

      ctx.save()
      ctx.globalCompositeOperation = "lighter"
      for (const a of arcs) {
        ctx.beginPath()
        a.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
        ctx.strokeStyle = `rgba(170,225,255,${a.life})`
        ctx.lineWidth = 1.2
        ctx.shadowColor = "#3aa0ff"; ctx.shadowBlur = 8
        ctx.stroke()
      }
      ctx.shadowBlur = 0
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.life += dt; s.r += s.vr * dt; s.a += s.va * dt
        if (s.life >= s.max || s.r < 2) { sparks.splice(i, 1); continue }
        const k = 1 - s.life / s.max
        ctx.fillStyle = `rgba(200,240,255,${k})`
        ctx.beginPath(); ctx.arc(cx + Math.cos(s.a) * s.r, cy + Math.sin(s.a) * s.r, s.size, 0, Math.PI * 2); ctx.fill()
      }
      // the last spark where it closed
      if (closeT > 0.6) {
        const k = (closeT - 0.6) / 0.4, pr = r * (0.12 + 0.22 * Math.sin(k * Math.PI))
        const pop = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr)
        pop.addColorStop(0, `rgba(235,250,255,${0.9 * (1 - k)})`)
        pop.addColorStop(0.4, `rgba(110,200,255,${0.6 * (1 - k)})`)
        pop.addColorStop(1, "rgba(40,110,255,0)")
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
  }, [layout, router, href, worldD, host, portalId, label])

  if (!layout || (world && !host)) return null
  const size = layout.d + PAD * 2
  const canvas = (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-chicken-portal
      data-patio-portal-room={world?.room ?? undefined}
      className={world ? "pointer-events-none absolute transition-opacity duration-700" : "pointer-events-none fixed z-[66] transition-opacity duration-700"}
      style={world
        ? { width: size, height: size, left: world.x - size / 2, top: world.groundY + 6 - layout.d - PAD, opacity: visible ? OPACITY : 0, zIndex: world.z }
        : { width: size, height: size, right: layout.right - PAD, bottom: CHICKEN_GROUND_H - 6 - PAD, opacity: visible ? OPACITY : 0 }}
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
            background: `radial-gradient(circle at ${flash}, rgba(235,248,255,1) 0, rgba(90,170,255,0.95) 18%, rgba(15,40,140,0.97) 55%, rgba(3,6,30,1) 100%)`,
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
