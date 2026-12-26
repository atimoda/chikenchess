"use client"

// The rain between the layers of the scenery (one canvas per plane, from behind the mountains to before the screen)
// and, in front, the gusts, the hurricane, the storm's dark and the lightning's light. Each canvas only exists while
// there is something to draw. What there is: lib/pigchicken/weather-live.ts.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { graphicsQuality, isLowGraphics } from "@/lib/quality"
import { cameraFor } from "@/lib/pigchicken/live-camera"
import { stageHeight, stageTop, stageWidth } from "@/lib/stage-size"
import { SKY_DEFAULT, type SkyParams } from "@/lib/pigchicken/sky"
import { RAIN_PLANES, dayHour, hourStep, rainAngle, type WeatherParams } from "@/lib/pigchicken/weather"
import { subscribeWeather, weatherClock, weatherNow, weatherShown, windAt } from "@/lib/pigchicken/weather-live"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { glDrops, glFarBolt } from "./draw/gl/weather"
import { drawsItself, taken } from "./draw/gl/scenery"
import type { GlStage } from "./draw/gl/batch"
import { DROP, drawDrops, drawFarBolt, drawGust, drawSpin, drawSplashes, type Drop } from "./draw/weather"
import { farBolts, flash } from "./weather-play"

const useShown = () => useSyncExternalStore(subscribeWeather, weatherShown, () => "")
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
const FAR_BOLT_MS = 420
const LAST = RAIN_PLANES.length - 1

// one plane's rain: its drops in screen px, moved and drawn for the camera
function createPlane(plane: number) {
  const size = plane / LAST, depth = RAIN_PLANES[plane], drops: Drop[] = []
  let camX: number | null = null, camY = 0, angle: number | null = null
  return (ctx: CanvasRenderingContext2D | GlStage, W: number, H: number, cam: { x: number; y: number; zoom: number }, dt: number, still: boolean) => {
    const w = weatherNow(), rain = w.rain, level = rain?.planes[plane] ?? 0
    const panX = camX === null ? 0 : cam.x - camX, panY = camX === null ? 0 : cam.y - camY
    camX = cam.x; camY = cam.y
    if (!rain || level <= 0) return
    const p = w.p, d = DROP[rain.kind], low = isLowGraphics(graphicsQuality())
    const n = Math.round(260 * (W * H) / (1600 * 900) * d.count * p.amount / 100 * (0.6 + 1.1 * rain.heavy) * (low ? 0.5 : 1) * (plane === LAST ? 0.55 : 1))
    while (drops.length < n) drops.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), s: Math.random() })
    // the wind in the middle of what is seen leans it, softly
    const wind = windAt(w, cam.x + W / 2, WORLD_GROUND_Y - 260), want = rainAngle(p, rain.seed, w.now, wind.x)
    angle = angle === null ? want : angle + (want - angle) * Math.min(1, dt * 2.5)
    const fall = 1050 * d.fall * p.fall / 100 * (0.35 + 0.65 * size) * (1 + 0.2 * rain.heavy)
    const vx = Math.sin(angle) * fall, vy = Math.cos(angle) * fall, pad = 60
    if (!still) for (let i = 0; i < n; i++) {
      const o = drops[i], k = 0.8 + 0.4 * o.z
      o.x += vx * k * dt - panX * (1 - depth) * cam.zoom; o.y += vy * k * dt + panY * (1 - depth) * cam.zoom
      if (o.y > H + pad) { o.y -= H + pad * 2; o.x = Math.random() * W }
      o.x = ((o.x + pad) % (W + pad * 2) + W + pad * 2) % (W + pad * 2) - pad
      if (o.y < -pad) o.y += H + pad * 2
    }
    const strong = level * (0.6 + 0.4 * rain.heavy)
    if ("canvas" in ctx && "gl" in ctx) glDrops(ctx, { x: 0, y: 0, z: 1 }, rain.kind, drops, n, size, strong, vx, vy)
    else drawDrops(ctx as CanvasRenderingContext2D, rain.kind, drops, n, size, strong, vx, vy)
  }
}

/** A plane of rain inside the backdrop (plane: its number in RAIN_PLANES), undoing the camera and the zoom. */
export function RainPlane({ plane }: { plane: number }) {
  const on = useShown()
  // the farthest one also shows the lightning behind the mountains
  return on && (!on.startsWith("|") || plane === 0) ? <RainPlaneCanvas plane={plane} /> : null
}
function RainPlaneCanvas({ plane }: { plane: number }) {
  const boxRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const box = boxRef.current, c = canvasRef.current, ctx = c?.getContext("2d")
    if (!box || !c || !ctx) return
    const cam = cameraFor(box), still = reducedMotion(), paint = createPlane(plane)
    // the far planes at half the pixels: they are thin and pale
    const px = plane < 3 || isLowGraphics(graphicsQuality()) ? 0.6 : 1
    let raf = 0, last = performance.now(), clean = false
    const boltsAt = (t: number) => plane === 0 ? farBolts.filter(b => t - b.at < FAR_BOLT_MS) : []
    // with the scenery in WebGL it is drawn there, between the same layers (draw/gl/scenery.ts)
    const stop = drawsItself(box, {
      can: () => weatherNow().rain?.kind !== "notes",
      draw: (gl, W, H) => {
        const t = performance.now(), dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t
        if (!still) for (const b of boltsAt(t)) glFarBolt(gl, b.x * W, H * 0.8, b.seed, (t - b.at) / FAR_BOLT_MS, t)
        paint(gl, W, H, cam, dt, still)
      },
    })
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      if (taken(box)) return
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t
      const bolts = boltsAt(t)
      if (!(weatherNow().rain?.planes[plane]) && !bolts.length && clean) return
      const z = cam.zoom || 1, W = Math.max(1, stageWidth()), H = Math.max(1, stageHeight())
      box.style.transform = `translate3d(${cam.x - (W / 2) * (1 - z) / z}px,${-cam.y - (H / 2) * (1 - z) / z}px,0)`
      box.style.width = `${W / z}px`; box.style.height = `${H / z}px`
      const cw = Math.round(W * px), ch = Math.round(H * px)
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch); ctx.setTransform(px, 0, 0, px, 0, 0)
      if (!still) for (const b of bolts) drawFarBolt(ctx, b.x * W, H * 0.8, b.seed, (t - b.at) / FAR_BOLT_MS, t)
      paint(ctx, W, H, cam, dt, still)
      clean = !(weatherNow().rain?.planes[plane]) && !bolts.length
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); stop() }
  }, [plane])
  return <div ref={boxRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0" style={{ transformOrigin: "0 0" }}><canvas ref={canvasRef} className="block h-full w-full" /></div>
}

/** Before everything of the world: the last plane of the rain, the gusts, the hurricane, the dark and the lightning. */
export function WeatherFront() { return useShown() ? <WeatherFrontCanvas /> : null }
function WeatherFrontCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvasRef.current, ctx = c?.getContext("2d")
    if (!c || !ctx) return
    const cam = cameraFor(c), still = reducedMotion(), paint = createPlane(LAST)
    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
      const w = weatherNow(), z = cam.zoom || 1, W = Math.max(1, stageWidth()), H = Math.max(1, stageHeight()), top = `${stageTop()}px`
      if (c.style.top !== top) c.style.top = top
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = `${W}px`; c.style.height = `${H}px` }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H)
      // nothing of it falls on the black border past the world's sides
      const left = Math.max(0, W / 2 * (1 - z) - cam.x * z), right = Math.min(W, W / 2 * (1 - z) + (w.worldW - cam.x) * z)
      if (right <= left) return
      ctx.save(); ctx.beginPath(); ctx.rect(left, 0, right - left, H); ctx.clip()
      if (w.gloom > 0) { ctx.fillStyle = w.rain?.kind === "acid" ? "#12200a" : "#0a1220"; ctx.globalAlpha = 0.34 * w.gloom; ctx.fillRect(0, 0, W, H) }
      // in world units
      const t = w.now % 10000, view = { x: cam.x + (W / 2) * (1 - 1 / z), y: -cam.y + (H / 2) * (1 - 1 / z), w: W / z, h: H / z }
      ctx.setTransform(z, 0, 0, z, W / 2 * (1 - z) - cam.x * z, H / 2 * (1 - z) + cam.y * z)
      for (const g of w.gusts) drawGust(ctx, g, still ? 0 : t, view)
      if (w.spin) drawSpin(ctx, w.spin, still ? 0 : t, view)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const ground = H / 2 * (1 - z) + (cam.y + WORLD_GROUND_Y) * z
      if (w.rain && !still && ground < H) drawSplashes(ctx, w.rain.kind, W, ground, w.rain.planes[LAST - 1], z, t)
      paint(ctx, W, H, cam, dt, still)
      // the lightning's light: one soft flash, none with reduced motion
      const k = (now - flash.at) / 420
      if (k >= 0 && k < 1 && !still) { ctx.globalAlpha = 0.42 * flash.power * (1 - k) ** 2; ctx.fillStyle = "#e6ecff"; ctx.fillRect(0, 0, W, H) }
      ctx.restore()
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed left-0 z-[203] block" />
}

/** The Pátio's sky while the day runs: its own, at the hour of the clock (its colours go by the hour then). */
export function useDaySky(sky: SkyParams | undefined, weather: WeatherParams | undefined): SkyParams | undefined {
  const minutes = weather?.clock ? weather.day : 0
  const [hour, setHour] = useState<number | null>(null)
  useEffect(() => {
    if (!minutes) { setHour(null); return }
    const read = () => { const step = hourStep(minutes, isLowGraphics(graphicsQuality()) ? 15 : 8); setHour(Math.round(Math.floor(dayHour(weatherClock(), minutes) / step) * step * 100) / 100) }
    read()
    const id = window.setInterval(read, 1000)
    return () => window.clearInterval(id)
  }, [minutes])
  return useMemo(() => minutes && hour !== null ? { ...(sky ?? SKY_DEFAULT), hour, follow: true } : sky, [sky, hour, minutes])
}
