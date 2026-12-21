"use client"

// Visão Matrix (lib/pigchicken/matrix-vision.ts): layers over the whole scene of the Pátio, above every layer of the
// world (sky, scenery, characters, the canvas in front) and below the interface (header, inventories, touch
// controls). The DOM scene cannot be read pixel by pixel, so the "shader" is made of blends that the browser composes:
//   0. veil: a black veil between the far scenery and the characters (z 188), so they stand out;
//   1. code: a black screen full of white glyphs, multiplied over the scene, so it only shows through the glyphs (each
//      thing seems built of code). Dim glyphs everywhere, bright streams falling down the columns;
//   2. tint: a backdrop filter over all that, turning it neon green and bright again;
//   3. rain: the same streams in green, screen-blended, so the code also glows over the dark, with a white head.
// It runs its own frame loop only while it shows, and fades in and out (MATRIX_FADE_MS).
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { graphicsQuality, isLowGraphics } from "@/lib/quality"
import { MATRIX_FADE_MS, matrixVision } from "@/lib/pigchicken/matrix-vision"

// half-width katakana (most mirrored, as in the film), digits and a few signs
const GLYPHS = Array.from({ length: 0xff9d - 0xff66 + 1 }, (_, i) => String.fromCharCode(0xff66 + i)).concat("0123456789Z:.=*+-<>¦|日".split(""))
// over the scene already multiplied by the code: green, then brighter again (after the green, so bright things
// stay green instead of clipping to white)
const TINT = "grayscale(1) contrast(1.1) sepia(1) hue-rotate(68deg) saturate(4) brightness(1.7)"
// the far scenery (sky, mountains, the Pátio's own layer) goes this dark, so the characters, creatures and items stand
// out as the brightest code
const VEIL = 0.58
// the plain scene between the glyphs (0–255): enough to read the shapes, little enough to look made of code
const GAP = 62
// the dim glyphs' brightness (0–1), per column between these
const FLOOR_LO = 0.55, FLOOR_HI = 1
// the streams fade away in this many seconds (the trail length comes from the speed)
const TRAIL_S = 1.25, FADE_STEP = 1 / 30

type Drop = { y: number; speed: number; row: number }

function atlas(glyphs: string[], cw: number, ch: number, scale: number, color: string, glow: number) {
  const c = document.createElement("canvas")
  c.width = Math.ceil(cw * scale) * glyphs.length; c.height = Math.ceil(ch * scale)
  const g = c.getContext("2d")!
  const w = Math.ceil(cw * scale)
  g.font = `bold ${Math.round(ch * scale * 0.9)}px "MS Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Osaka", monospace`
  g.textAlign = "center"; g.textBaseline = "middle"
  g.fillStyle = color
  if (glow) { g.shadowColor = color; g.shadowBlur = glow * scale }
  glyphs.forEach((ch2, i) => {
    g.save()
    g.translate(i * w + w / 2, c.height / 2)
    // digits and signs as they are; the katakana mirrored
    if (i < 56 && i % 5 !== 0) g.scale(-1, 1)
    g.fillText(ch2, 0, 0)
    g.restore()
  })
  return { canvas: c, w, h: c.height }
}

function MatrixLayers({ shown }: { shown: boolean }) {
  const tintRef = useRef<HTMLDivElement>(null)
  const codeRef = useRef<HTMLDivElement>(null)
  const floorRef = useRef<HTMLCanvasElement>(null)
  const trailRef = useRef<HTMLCanvasElement>(null)
  const rainRef = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(false)
  // (one frame at opacity 0 first, so the fade in runs)
  useEffect(() => {
    if (!shown) { setVisible(false); return }
    const raf = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [shown])

  useEffect(() => {
    const floor = floorRef.current, trail = trailRef.current, rain = rainRef.current
    const fc = floor?.getContext("2d"), tc = trail?.getContext("2d"), rc = rain?.getContext("2d")
    if (!floor || !trail || !rain || !fc || !tc || !rc) return
    const low = isLowGraphics(graphicsQuality())
    const scale = Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5)
    const cw = low ? 13 : 10, ch = low ? 17 : 14
    const white = atlas(GLYPHS, cw, ch, scale, "#ffffff", 0)
    const green = atlas(GLYPHS, cw, ch, scale, "#22ff66", 1.5)
    const head = atlas(GLYPHS, cw, ch, scale, "#e6ffee", 5)
    let cols = 0, rows = 0, W = 0, H = 0
    let glyph = new Uint8Array(0), colLight = new Float32Array(0), drops: Drop[][] = []
    const pick = () => (Math.random() * GLYPHS.length) | 0
    const newDrop = (anywhere: boolean): Drop => {
      const y = anywhere ? Math.random() * rows * 1.4 - rows * 0.4 : -Math.random() * rows * 0.8
      return { y, speed: 7 + Math.random() * 17, row: Math.floor(y) }
    }
    const put = (ctx: CanvasRenderingContext2D, a: { canvas: HTMLCanvasElement; w: number; h: number }, c: number, r: number, g: number, alpha = 1) => {
      ctx.globalAlpha = alpha
      ctx.drawImage(a.canvas, g * a.w, 0, a.w, a.h, c * a.w, r * a.h, a.w, a.h)
    }
    const floorCell = (c: number, r: number) => {
      fc.globalAlpha = 1; fc.fillStyle = "#000"
      fc.fillRect(c * white.w, r * white.h, white.w, white.h)
      put(fc, white, c, r, glyph[r * cols + c], colLight[c] * (0.55 + Math.random() * 0.45))
    }
    const fit = () => {
      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight)
      if (w === W && h === H) return
      W = w; H = h
      cols = Math.ceil(W / cw); rows = Math.ceil(H / ch)
      for (const cv of [floor, trail, rain]) { cv.width = cols * white.w; cv.height = rows * white.h }
      for (const cv of [floor, trail, rain]) { cv.style.width = `${cols * cw}px`; cv.style.height = `${rows * ch}px` }
      glyph = new Uint8Array(cols * rows).map(pick)
      colLight = new Float32Array(cols).map(() => FLOOR_LO + Math.random() * (FLOOR_HI - FLOOR_LO))
      drops = Array.from({ length: cols }, () => Array.from({ length: 1 + (Math.random() < 0.45 ? 1 : 0) }, () => newDrop(true)))
      fc.globalAlpha = 1; fc.fillStyle = "#000"; fc.fillRect(0, 0, floor.width, floor.height)
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) put(fc, white, c, r, glyph[r * cols + c], colLight[c] * (0.55 + Math.random() * 0.45))
      tc.globalAlpha = 1; tc.fillStyle = "#000"; tc.fillRect(0, 0, trail.width, trail.height)
      rc.clearRect(0, 0, rain.width, rain.height)
    }
    let raf = 0, last = performance.now(), fadeAcc = 0
    const fadeAlpha = 1 - Math.exp(-FADE_STEP / (TRAIL_S / 3))
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      fit()
      // the streams fade a step at a time (big enough steps that they really go black)
      fadeAcc += dt
      while (fadeAcc >= FADE_STEP) {
        fadeAcc -= FADE_STEP
        tc.globalAlpha = fadeAlpha; tc.fillStyle = "#000"; tc.fillRect(0, 0, trail.width, trail.height)
        rc.globalCompositeOperation = "destination-out"; rc.globalAlpha = fadeAlpha; rc.fillStyle = "#000"
        rc.fillRect(0, 0, rain.width, rain.height); rc.globalCompositeOperation = "source-over"
      }
      // a few dim glyphs change
      const swaps = Math.ceil(cols * rows * dt * 0.04)
      for (let i = 0; i < swaps; i++) {
        const c = (Math.random() * cols) | 0, r = (Math.random() * rows) | 0
        glyph[r * cols + c] = pick()
        floorCell(c, r)
      }
      for (let c = 0; c < cols; c++) {
        const list = drops[c]
        for (let i = 0; i < list.length; i++) {
          const d = list[i]
          d.y += d.speed * dt
          const to = Math.floor(d.y)
          while (d.row < to) {
            // the old head turns green, the new one white
            if (d.row >= 0 && d.row < rows) {
              rc.globalAlpha = 1
              rc.clearRect(c * green.w, d.row * green.h, green.w, green.h)
              put(rc, green, c, d.row, glyph[d.row * cols + c])
            }
            d.row++
            if (d.row >= 0 && d.row < rows) {
              const g = pick()
              glyph[d.row * cols + c] = g
              put(tc, white, c, d.row, g)
              put(rc, head, c, d.row, g)
            }
          }
          if (d.row > rows + 2) list[i] = newDrop(false)
        }
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const fade = { opacity: visible ? 1 : 0, transition: `opacity ${MATRIX_FADE_MS}ms ease` }
  const tint = visible ? TINT : "none"
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[188] bg-black" style={{ opacity: visible ? VEIL : 0, transition: fade.transition }} />
      <div ref={codeRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[205] overflow-hidden" style={{ ...fade, mixBlendMode: "multiply", background: `rgb(${GAP},${GAP},${GAP})` }}>
        <canvas ref={floorRef} className="absolute left-0 top-0 block" style={{ mixBlendMode: "lighten" }} />
        <canvas ref={trailRef} className="absolute left-0 top-0 block" style={{ mixBlendMode: "lighten" }} />
      </div>
      <div ref={tintRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[205]" style={{ backdropFilter: tint, WebkitBackdropFilter: tint, transition: `backdrop-filter ${MATRIX_FADE_MS}ms ease, -webkit-backdrop-filter ${MATRIX_FADE_MS}ms ease` }} />
      <canvas ref={rainRef} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[205]" style={{ ...fade, mixBlendMode: "screen", opacity: visible ? 0.55 : 0 }} />
    </>
  )
}

/** The Visão Matrix over the Pátio, while some event holds it on (and while it fades away). */
export function MatrixVision() {
  const covering = useSyncExternalStore(matrixVision.subscribe, () => matrixVision.covering(), () => false)
  const active = useSyncExternalStore(matrixVision.subscribe, () => matrixVision.active(), () => false)
  return covering ? <MatrixLayers shown={active} /> : null
}
