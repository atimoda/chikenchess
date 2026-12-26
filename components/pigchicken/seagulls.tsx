"use client"

// Gaivotas: flocks of seagulls flying across the sky with animated wing-flapping (opening and closing their wings),
// rendered on a screen-sized canvas over the sky and clouds and behind the Pátio's things. Undoes camera and zoom
// every frame so it covers the screen at any zoom, sliding gently in parallax against camera movement.
import { useEffect, useRef } from "react"
import { graphicsQuality, isLowGraphics } from "@/lib/quality"
import { cameraFor } from "@/lib/pigchicken/live-camera"
import { drawsItself } from "./draw/gl/scenery"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { seagullCount, seagullWingPose, type SeagullParams, type SeagullStyle } from "@/lib/pigchicken/seagulls"

type Bird = {
  flock: number
  /** Offset from its flock centre (px) */
  ox: number
  oy: number
  /** Individual wandering position when flock is low (0..1 normalised) */
  ux: number
  uy: number
  /** Depth (0.55 far .. 1.0 near) */
  z: number
  /** Wing-flap animation phase & rate */
  flapPh: number
  flapRate: number
  /** Gentle vertical bobbing phase */
  bobPh: number
  /** Slight hand-painted asymmetry per bird */
  skew: number
  scale: number
  /** Travel direction (+1 right, -1 left) */
  dir: number
}

type Flock = {
  x: number
  y: number
  speed: number
  bobPh: number
  dir: number
}

const MARGIN = 90

function drawGouacheGull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  span: number,
  lift: number,
  spread: number,
  bend: number,
  skew: number,
  dir: number,
  color: string,
  style: SeagullStyle,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir, 1)
  // Subtle organic tilt like hand-painted birds banking in flight
  ctx.rotate(skew * 0.14 - lift * 0.06)

  const hw = span * 0.5 * spread
  const tipY = -lift * span * 0.44
  const elbowX = hw * 0.46
  const elbowY = -bend * span * 0.2 - lift * span * 0.16
  // Slight left/right wing variation for natural perspective & hand-painted charm
  const lTipX = -hw * (0.94 + skew * 0.12)
  const lTipY = tipY * (0.92 - skew * 0.12) - span * 0.06
  const rTipX = hw * (1.04 - skew * 0.08)
  const rTipY = tipY * (1.06 + skew * 0.1) - span * 0.03
  const lElbowX = -elbowX * 0.96
  const lElbowY = elbowY * 0.95
  const rElbowX = elbowX * 1.04
  const rElbowY = elbowY * 1.05

  if (style === "gouache") {
    // Bold tapered brush silhouette inspired by the gouache birds: thicker at the V-joint and inner wings, tapering to rounded tips
    const thick = Math.max(2.2, span * 0.145)
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    // Filled tapered wing polygon for expressive brush weight
    ctx.beginPath()
    ctx.moveTo(lTipX, lTipY)
    ctx.quadraticCurveTo(lElbowX, lElbowY - thick * 0.35, 0, -thick * 0.15)
    ctx.quadraticCurveTo(rElbowX, rElbowY - thick * 0.4, rTipX, rTipY)
    ctx.quadraticCurveTo(rElbowX * 0.92, rElbowY + thick * 0.72, 0, thick * 0.78)
    ctx.quadraticCurveTo(lElbowX * 0.92, lElbowY + thick * 0.68, lTipX, lTipY)
    ctx.closePath()
    ctx.fill()

    // Main brushstroke pass with soft rounded caps
    ctx.lineWidth = thick * 0.72
    ctx.beginPath()
    ctx.moveTo(lTipX, lTipY)
    ctx.quadraticCurveTo(lElbowX, lElbowY, 0, thick * 0.25)
    ctx.quadraticCurveTo(rElbowX, rElbowY, rTipX, rTipY)
    ctx.stroke()

    // Subtle secondary dry-brush feathering along the upper ridge
    ctx.globalAlpha *= 0.45
    ctx.lineWidth = thick * 0.42
    ctx.beginPath()
    ctx.moveTo(lTipX * 0.96, lTipY - thick * 0.18)
    ctx.quadraticCurveTo(lElbowX, lElbowY - thick * 0.22, 0.5, thick * 0.1)
    ctx.quadraticCurveTo(rElbowX, rElbowY - thick * 0.22, rTipX * 0.97, rTipY - thick * 0.14)
    ctx.stroke()
  } else {
    // Clean, graceful thin-stroke gull silhouette
    ctx.strokeStyle = color
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = Math.max(1.5, span * 0.085)
    ctx.beginPath()
    ctx.moveTo(lTipX, lTipY)
    ctx.quadraticCurveTo(lElbowX, lElbowY, 0, span * 0.04)
    ctx.quadraticCurveTo(rElbowX, rElbowY, rTipX, rTipY)
    ctx.stroke()
  }
  ctx.restore()
}

export function Seagulls({ seagulls }: { seagulls: SeagullParams }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paramsRef = useRef(seagulls)
  paramsRef.current = seagulls

  useEffect(() => {
    const box = boxRef.current, c = canvasRef.current, ctx = c?.getContext("2d")
    if (!box || !c || !ctx) return
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const low = isLowGraphics(graphicsQuality())

    // 3 organic flocks flying at slightly different heights & speeds
    const flocks: Flock[] = [
      { x: 0.26, y: 0.24, speed: 30, bobPh: 0.4, dir: 1 },
      { x: 0.72, y: 0.19, speed: 24, bobPh: 2.3, dir: 1 },
      { x: 0.52, y: 0.32, speed: 27, bobPh: 4.1, dir: 1 },
    ]
    const birds: Bird[] = []
    const liveCamera = cameraFor(box)
    let raf = 0, last = performance.now(), camX = liveCamera.x, camY = liveCamera.y

    const makeBird = (index: number): Bird => {
      const fIdx = index % flocks.length
      // Cluster birds loosely in a diagonal flock like the painted birds near the sun
      const angle = (index * 2.39996) % (Math.PI * 2)
      const rad = 18 + Math.sqrt((index % 9) + 1) * 34
      return {
        flock: fIdx,
        ox: Math.cos(angle) * rad * 1.15,
        oy: Math.sin(angle) * rad * 0.72,
        ux: Math.random(),
        uy: Math.random(),
        z: 0.58 + Math.random() * 0.42,
        flapPh: Math.random() * Math.PI * 20,
        flapRate: 4.2 + Math.random() * 1.9,
        bobPh: Math.random() * Math.PI * 2,
        skew: (Math.random() - 0.5) * 2,
        scale: 0.78 + Math.random() * 0.44,
        dir: 1,
      }
    }

    // with the scenery in WebGL the flocks are laid there, behind the same things (draw/gl/scenery.ts)
    const stop = drawsItself(box, { can: () => c.width > 1, draw: (gl, W, H) => gl.film(c, 0, 0, W, 0, 0, H) })
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000))
      last = t
      const z = liveCamera.zoom || 1, W = Math.max(1, stageWidth()), H = Math.max(1, stageHeight())
      box.style.transform = `translate3d(${liveCamera.x - (W / 2) * (1 - z) / z}px,${-liveCamera.y - (H / 2) * (1 - z) / z}px,0)`
      box.style.width = `${W / z}px`
      box.style.height = `${H / z}px`
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }

      const p = paramsRef.current
      const rawN = seagullCount(p.amount, W, H)
      const n = low ? Math.max(rawN > 0 ? 1 : 0, Math.round(rawN * 0.6)) : rawN
      while (birds.length < n) birds.push(makeBird(birds.length))
      if (birds.length > n) birds.length = n

      const panX = liveCamera.x - camX, panY = liveCamera.y - camY
      camX = liveCamera.x
      camY = liveCamera.y

      const speedK = p.speed / 100
      const spanW = W + MARGIN * 2
      // Sky band vertically controlled by height (100 = very high near top, 0 = lower near horizon)
      const bandCenterY = H * (0.64 - (p.height / 100) * 0.48)
      const bandSpreadY = H * 0.22
      const flockMix = p.flock / 100

      if (!reducedMotion) {
        for (const f of flocks) {
          f.bobPh += dt * (0.45 + 0.3 * speedK)
          f.x += ((f.speed * speedK * dt - panX * 0.14) / spanW) * f.dir
          f.x = ((f.x % 1) + 1) % 1
        }
      }

      ctx.clearRect(0, 0, W, H)

      for (let i = 0; i < birds.length; i++) {
        const b = birds[i]
        const f = flocks[b.flock]
        if (!reducedMotion) {
          // Even at speed 0, birds keep a gentle idle wing-flap so the animation stays alive
          const flapSpeed = b.flapRate * (0.55 + 0.55 * Math.min(2, speedK))
          b.flapPh += flapSpeed * dt
          b.bobPh += dt * 1.25
          b.ux += ((22 * (0.5 + 0.5 * b.z) * speedK * dt - panX * 0.18 * b.z) / spanW) * b.dir
          b.ux = ((b.ux % 1) + 1) % 1
        }

        const fx = f.x * spanW - MARGIN + b.ox * (0.7 + 0.5 * b.z)
        const fy = bandCenterY + (f.y - 0.25) * bandSpreadY + Math.sin(f.bobPh) * 14 + b.oy * (0.7 + 0.4 * b.z) + panY * 0.08 * b.z
        const sx = b.ux * spanW - MARGIN
        const sy = bandCenterY + (b.uy - 0.5) * bandSpreadY * 1.9 + panY * 0.1 * b.z

        // Interpolate cleanly between individual flight and cohesive flock position
        const bx = ((fx * flockMix + sx * (1 - flockMix) + MARGIN) % spanW + spanW) % spanW - MARGIN
        const pose = seagullWingPose(reducedMotion ? 0.9 + i * 0.45 : b.flapPh)
        const by = fy * flockMix + sy * (1 - flockMix) + Math.sin(b.bobPh) * 4 + pose.bodyBob * 3.8 * (p.size / 100)

        const wingSpan = (26 + 16 * b.z) * b.scale * (p.size / 100)
        ctx.globalAlpha = 0.68 + 0.3 * b.z
        drawGouacheGull(ctx, bx, by, wingSpan, pose.lift, pose.spread, pose.bend, b.skew, b.dir, p.color, p.style)
      }
      ctx.globalAlpha = 1
    }

    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); stop() }
  }, [])

  return (
    <div ref={boxRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0" style={{ transformOrigin: "0 0" }}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
