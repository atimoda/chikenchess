"use client"

// Vagalumes: fixed stage overlay (z-203, above scenery, items, characters and foreground, below HUD/panels) with
// screen blend mode so each firefly casts a soft, gradual radial light over the game world around it.
import { useEffect, useRef } from "react"
import { graphicsQuality, isLowGraphics } from "@/lib/quality"
import { useBareScenery } from "@/hooks/use-reduced-graphics"
import { cameraFor } from "@/lib/pigchicken/live-camera"
import { stageHeight, stageTop, stageWidth } from "@/lib/stage-size"
import { fireflyCount, fireflyGlow, type FirefliesParams } from "@/lib/pigchicken/fireflies"

type Firefly = {
  x: number
  y: number
  z: number
  ang: number
  speed: number
  turnPh: number
  turnRate: number
  blinkPh: number
  blinkRate: number
  tint: number
}

const TINTS: readonly [string, string][] = [
  ["rgba(216,255,102,", "rgba(255,255,220,"], // yellow-lime
  ["rgba(255,230,109,", "rgba(255,252,225,"], // warm gold
  ["rgba(184,255,87,", "rgba(244,255,216,"],  // bright chartreuse
]

const CORE_SPRITE_SIZE = 32
const LIGHT_SPRITE_SIZE = 128

function makeCoreSprite(haloRgba: string, coreRgba: string): HTMLCanvasElement {
  const s = document.createElement("canvas")
  s.width = CORE_SPRITE_SIZE
  s.height = CORE_SPRITE_SIZE
  const g = s.getContext("2d")
  if (!g) return s
  const c = CORE_SPRITE_SIZE / 2
  const grad = g.createRadialGradient(c, c, 0, c, c, c)
  grad.addColorStop(0, `${coreRgba}1)`)
  grad.addColorStop(0.18, `${coreRgba}0.92)`)
  grad.addColorStop(0.4, `${haloRgba}0.48)`)
  grad.addColorStop(0.72, `${haloRgba}0.12)`)
  grad.addColorStop(1, `${haloRgba}0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, CORE_SPRITE_SIZE, CORE_SPRITE_SIZE)
  return s
}

/** Smooth multi-stop radial light falloff (gradual degradation to zero at the edge, no hard ring). */
function makeLightSprite(haloRgba: string, coreRgba: string): HTMLCanvasElement {
  const s = document.createElement("canvas")
  s.width = LIGHT_SPRITE_SIZE
  s.height = LIGHT_SPRITE_SIZE
  const g = s.getContext("2d")
  if (!g) return s
  const c = LIGHT_SPRITE_SIZE / 2
  const grad = g.createRadialGradient(c, c, 0, c, c, c)
  grad.addColorStop(0, `${coreRgba}0.34)`)
  grad.addColorStop(0.14, `${haloRgba}0.25)`)
  grad.addColorStop(0.32, `${haloRgba}0.15)`)
  grad.addColorStop(0.52, `${haloRgba}0.075)`)
  grad.addColorStop(0.72, `${haloRgba}0.028)`)
  grad.addColorStop(0.88, `${haloRgba}0.007)`)
  grad.addColorStop(1, `${haloRgba}0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, LIGHT_SPRITE_SIZE, LIGHT_SPRITE_SIZE)
  return s
}

export function Fireflies({ fireflies, editing = false }: { fireflies: FirefliesParams; editing?: boolean }) {
  const bare = useBareScenery() && !editing
  if (bare || fireflies.amount <= 0) return null
  return <FirefliesCanvas fireflies={fireflies} />
}

function FirefliesCanvas({ fireflies }: { fireflies: FirefliesParams }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paramsRef = useRef(fireflies)
  paramsRef.current = fireflies
  const low = isLowGraphics(graphicsQuality())

  useEffect(() => {
    const c = canvasRef.current, ctx = c?.getContext("2d")
    if (!c || !ctx) return
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const coreSprites = TINTS.map(([halo, core]) => makeCoreSprite(halo, core))
    const lightSprites = TINTS.map(([halo, core]) => makeLightSprite(halo, core))
    const bugs: Firefly[] = []
    const liveCamera = cameraFor(c)
    let raf = 0, last = performance.now(), camX = liveCamera.x, camY = liveCamera.y
    let lastTop = -1, lastW = -1, lastH = -1

    const make = (W: number, H: number, pad: number): Firefly => ({
      x: Math.random() * (W + pad * 2) - pad,
      y: Math.random() * (H + pad * 2) - pad,
      z: 0.68 + Math.random() * 0.32,
      ang: Math.random() * Math.PI * 2,
      speed: 12 + Math.random() * 20,
      turnPh: Math.random() * Math.PI * 2,
      turnRate: 0.5 + Math.random() * 1.1,
      blinkPh: Math.random() * Math.PI * 2,
      blinkRate: 1.1 + Math.random() * 1.7,
      tint: Math.floor(Math.random() * coreSprites.length),
    })

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000))
      last = t
      const z = liveCamera.zoom || 1
      const W = Math.max(1, stageWidth()), H = Math.max(1, stageHeight()), top = stageTop()
      if (top !== lastTop || W !== lastW || H !== lastH) {
        c.style.top = `${top}px`
        c.style.width = `${W}px`
        c.style.height = `${H}px`
        lastTop = top; lastW = W; lastH = H
      }
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }

      const p = paramsRef.current
      const rawN = fireflyCount(p.amount, W, H)
      const n = low ? Math.max(rawN > 0 ? 1 : 0, Math.round(rawN * 0.5)) : rawN
      const pad = Math.max(32, Math.min(360, Math.round(p.lightRadius * z)))
      while (bugs.length < n) bugs.push(make(W, H, pad))
      if (bugs.length > n) bugs.length = n

      const panX = liveCamera.x - camX, panY = liveCamera.y - camY
      camX = liveCamera.x
      camY = liveCamera.y

      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = low ? "source-over" : "lighter"
      const spanW = W + pad * 2, spanH = H + pad * 2
      const coreScale = Math.max(0.5, Math.min(1.6, z))

      for (const b of bugs) {
        if (!reducedMotion) {
          b.turnPh += b.turnRate * dt
          b.ang += (Math.sin(b.turnPh) * 1.1 + Math.cos(b.turnPh * 0.43) * 0.5) * dt
          const v = b.speed * b.z * coreScale
          b.x += Math.cos(b.ang) * v * dt - panX * b.z * z
          b.y += (Math.sin(b.ang) * v * 0.72 - 3.2 * b.z) * dt + panY * b.z * z
          b.blinkPh += b.blinkRate * dt
        }
        b.x = ((b.x + pad) % spanW + spanW) % spanW - pad
        b.y = ((b.y + pad) % spanH + spanH) % spanH - pad

        const glow = reducedMotion ? 0.65 : fireflyGlow(b.blinkPh)
        if (p.lightRadius > 0) {
          const lightR = p.lightRadius * b.z * z * (0.85 + 0.25 * glow)
          ctx.globalAlpha = glow * (low ? 0.42 : 0.78) * (0.55 + 0.45 * b.z)
          ctx.drawImage(lightSprites[b.tint], b.x - lightR, b.y - lightR, lightR * 2, lightR * 2)
        }
        const coreR = (4.5 + 5.5 * b.z) * coreScale * (0.75 + 0.35 * glow)
        ctx.globalAlpha = glow * (0.45 + 0.55 * b.z)
        ctx.drawImage(coreSprites[b.tint], b.x - coreR, b.y - coreR, coreR * 2, coreR * 2)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = "source-over"
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [low])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 z-[203] block"
      style={low ? undefined : { mixBlendMode: "screen" }}
    />
  )
}
