// The Pátio's scenery behind everything: a dusk sky, a low sun, soft clouds, mountain ranges and tree lines, in
// layers that follow the camera at different rates (parallax) along the whole world, the temple included.
// live-camera moves each layer directly: a layer with depth p moves p * camX to the right,
// so on screen it scrolls (1 - p) as fast as
// the ground. The art is generated once from a fixed seed, so it is the same on every screen and every visit.
"use client"

import { memo, useEffect, useId, useMemo, useRef, useState } from "react"
import { followParallax, followSideways, watchCameraRegion } from "@/lib/pigchicken/live-camera"
import { WORLD_GROUND_Y, WORLD_TOP } from "@/lib/pigchicken/world"
import { classicLook, depthColor, mix, rangeColor, skyGradient, skyRadial, type SkyLook, type SkyTexStyle } from "@/lib/pigchicken/sky"
import { FOREST_DEFAULT, forestDraw, type ForestParams } from "@/lib/pigchicken/forest"
import { trees } from "@/lib/pigchicken/forest-draw"
import { MOUNTAINS_DEFAULT, MOUNTAIN_LIFT, MOUNTAIN_OUTLINE_PX, type MountainParams } from "@/lib/pigchicken/mountains"
import { rng, shadeFaces, snowRegion } from "@/lib/pigchicken/mountain-draw"
import { BACKDROP_BOTTOM, BACKDROP_PAD_L, BACKDROP_PAD_R, CLOUD_DEPTH, backdropLayerTop, FOREST_FAR, FOREST_NEAR, MOUNTAIN_RANGES, SUN_DEPTH, backdropCopies, backdropLayerW, rangeRidge, type BackdropLayerId } from "@/lib/pigchicken/backdrop-layers"
import { cloudReach, cumulusClouds, gouacheClouds, softClouds, type CloudShape } from "@/lib/pigchicken/cloud-draw"
import { CLOUDS_DEFAULT, type CloudParams } from "@/lib/pigchicken/clouds"
import type { SnowfallParams } from "@/lib/pigchicken/snowfall"
import { Snowfall } from "./snowfall"
import { RAIN_PLANES } from "@/lib/pigchicken/weather"
import { RainPlane } from "./weather-layers"
import type { SeagullParams } from "@/lib/pigchicken/seagulls"
import { Seagulls } from "./seagulls"
import { auroraOpacity, type AuroraParams } from "@/lib/pigchicken/aurora"
import { AuroraLayer } from "./aurora"
import { skylineDepth, type SkylineParams, type SkylineRow } from "@/lib/pigchicken/skyline"
import { CITY_LAYERS } from "@/lib/pigchicken/cityscape"
import { CityscapeArt } from "./cityscape-art"
import { skylineShapes, type SkylineShapes } from "@/lib/pigchicken/skyline-draw"

const G = WORLD_GROUND_Y
// the layers' reach, widths and depths are shared with the editor (Postes e Torres pinned to a layer)
const BOTTOM = BACKDROP_BOTTOM, PAD_L = BACKDROP_PAD_L, PAD_R = BACKDROP_PAD_R
const layerW = backdropLayerW

// the sky's texture: either soft horizontal streaks & grain ('grain'), or seamless swirling gouache brushstrokes &
// sponged paint dabs ('gouache'), made once per strength, streaks, grain and style as a small tile
function useSkyTexture(strength: number, streak = 0.5, grain = 0.5, style: SkyTexStyle = "grain") {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (strength <= 0) { setUrl(null); return }
    const c = document.createElement("canvas")
    if (style === "gouache") {
      const S = 256
      c.width = S; c.height = S
      const ctx = c.getContext("2d")
      if (!ctx) return
      const r = rng(131)
      // Neutral mid-grey base so soft-light/overlay/multiply/screen blend cleanly
      ctx.fillStyle = "rgb(128,128,128)"
      ctx.fillRect(0, 0, S, S)

      // Helper to paint wrapped across tile borders for seamless repetition
      const wrapped = (draw: (ox: number, oy: number) => void) => {
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) draw(ox, oy)
      }

      // 1. Broad curving gouache brushstrokes with visible bristle ridges (controlled by streak)
      if (streak > 0.01) {
        const arcCount = Math.round(14 + streak * 26)
        ctx.lineCap = "round"
        for (let i = 0; i < arcCount; i++) {
          const cx = r() * S, cy = r() * S
          const rad = 28 + r() * 78
          const a0 = r() * Math.PI * 2
          const sweep = (0.45 + r() * 1.15) * (r() < 0.5 ? 1 : -1)
          const bright = r() < 0.58
          const baseVal = bright ? 215 + Math.round(r() * 40) : 45 + Math.round(r() * 40)
          const alpha = (0.06 + r() * 0.14) * streak
          const bristles = 3 + Math.floor(r() * 4)
          for (let b = 0; b < bristles; b++) {
            const dr = (b - (bristles - 1) / 2) * (2.6 + r() * 2.2)
            const lw = 1.6 + r() * 3.4
            ctx.strokeStyle = `rgba(${baseVal},${baseVal},${baseVal},${(alpha * (0.65 + r() * 0.5)).toFixed(3)})`
            ctx.lineWidth = lw
            wrapped((ox, oy) => {
              ctx.beginPath()
              ctx.arc(cx + ox, cy + oy, Math.max(6, rad + dr), a0, a0 + sweep, sweep < 0)
              ctx.stroke()
            })
          }
        }
      }

      // 2. Sponged / dabbed gouache paint texture & subtle paper tooth (controlled by grain)
      if (grain > 0.01) {
        const dabCount = Math.round(65 + grain * 150)
        for (let i = 0; i < dabCount; i++) {
          const x = r() * S, y = r() * S
          const rx = 4 + r() * 15, ry = 3 + r() * 11, rot = r() * Math.PI
          const v = r() < 0.52 ? 195 + Math.round(r() * 60) : 55 + Math.round(r() * 45)
          const a = (0.045 + r() * 0.11) * grain
          ctx.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`
          wrapped((ox, oy) => {
            ctx.beginPath()
            ctx.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2)
            ctx.fill()
          })
        }
      }

      // 3. Apply overall strength alpha + fine tactile paint grain
      const img = ctx.getImageData(0, 0, S, S)
      const alphaScale = Math.min(1, strength) * 0.72
      const fine = grain * 26
      for (let i = 0; i < img.data.length; i += 4) {
        const n = (r() - 0.5) * fine
        const v = Math.max(0, Math.min(255, img.data[i] + n))
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v
        img.data[i + 3] = Math.round(255 * alphaScale)
      }
      ctx.putImageData(img, 0, 0)
      setUrl(c.toDataURL())
      return
    }

    c.width = 256; c.height = 128
    const ctx = c.getContext("2d")
    if (!ctx) return
    const img = ctx.createImageData(256, 128), r = rng(97)
    for (let y = 0; y < 128; y++) {
      // a row's own drift (the streak) plus fine grain. The drift is walked over two tile widths and the two halves
      // are cross-faded, so the row ends where it starts and the tile repeats without a seam
      const walk: number[] = []
      let row = r() - 0.5
      for (let k = 0; k < 512; k++) { row += (r() - 0.5) * 0.08; row *= 0.985; walk.push(row) }
      for (let x = 0; x < 256; x++) {
        const t = x / 256, drift = walk[x + 256] * (1 - t) + walk[x] * t
        const v = 128 + (drift * 1.8 * streak + (r() - 0.5) * 1.2 * grain) * 255
        const i = (y * 256 + x) * 4
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v))
        img.data[i + 3] = Math.round(255 * Math.min(1, strength) * 0.55)
      }
    }
    ctx.putImageData(img, 0, 0)
    setUrl(c.toDataURL())
  }, [strength, streak, grain, style])
  return url
}

// stars: tiny dots high in the sky, one path; count and size are multipliers (Céu e luz → Estrelas)
function stars(w: number, seed: number, count = 1, size = 1) {
  const r = rng(seed)
  let d = ""
  for (let i = 0; i < (w / 9) * count; i++) {
    const x = r() * w, y = -300 + Math.pow(r(), 1.6) * 900, s = (0.6 + r() * 1.6) * size
    d += `M${x.toFixed(0)} ${y.toFixed(0)}m-${s} 0a${s} ${s} 0 1 0 ${s * 2} 0a${s} ${s} 0 1 0 -${s * 2} 0`
  }
  return d
}
const CLASSIC = classicLook()

// the sky with its bands curved round the sun (Curvatura): the rings' centre follows the sun sideways (0.97, like
// its layer) by a transform only, so moving the camera never repaints the gradient
function RadialSky({ look, left, width, top, height, cx, spaceY }: { look: SkyLook; left: number; width: number; top: number; height: number; cx: number; spaceY: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current ? followSideways(ref.current, 0.97) : undefined, [])
  return <div ref={ref} data-scenery-period="0" data-scenery-cap="1" className="absolute" style={{ left, width, top, height, background: skyRadial(look, top, -200, G - 60, cx - left, undefined, 1, spaceY) ?? undefined }} />
}

// one parallax layer: depth p (0 = with the ground, 1 = fixed on the screen)
// id: which one it is (the editor shows it alone while a Poste or Torre is being pinned to it)
// top: how far up its box reaches (backdropLayerTop: 0, or above it for whatever is drawn higher); the drawing keeps
// the world's y, so a taller box never moves it
// copies: how many times it repeats, mirrored, on each side (backdropCopies: only zoomed out past 50%); repeat: the
// id of the part that repeats (by default all of it)
function Layer({ p, w, id, top = 0, copies = 0, repeat, children }: { p: number; w: number; id: BackdropLayerId | `skyline${number}` | `city-${string}`; top?: number; copies?: number; repeat?: string; children: React.ReactNode }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => ref.current ? followParallax(ref.current, p) : undefined, [p])
  const uid = useId()
  const x0 = -copies * w, total = (2 * copies + 1) * w, all = `px-layer-${id}-${uid}`
  const sides = copies > 0 ? Array.from({ length: copies * 2 }, (_, i) => i < copies ? i - copies : i - copies + 1) : []
  return (
    <svg ref={ref} aria-hidden="true" data-backdrop-layer={id} className="absolute" viewBox={`${x0} ${top} ${total} ${BOTTOM - top}`} style={{ left: -PAD_L + x0, top, width: total, height: BOTTOM - top, overflow: "hidden" }}>
      {copies > 0 && !repeat ? <g id={all}>{children}</g> : children}
      {/* odd copies mirrored, so each one meets its neighbour's edge */}
      {sides.map(j => <use key={j} href={`#${repeat ?? all}`} transform={j % 2 ? `translate(${(j + 1) * w},0) scale(-1,1)` : `translate(${j * w},0)`} />)}
    </svg>
  )
}

// One cloud: an svg of its own, as big as the cloud and its blur. The blur is painted once into it and the wind
// only moves the whole svg (a transform the compositor runs by itself), so a drifting cloud never repaints.
// sun: where the light comes from, in the layer's own units: every puff is lit on that side and shaded on the other.
// blur: the soft edge, in units. fray: how far a noise pushes the outline around (Desfiado), in units, and grain:
// that noise's size. wind: the drift's speed (0 holds the cloud still)
function Cloud({ c, id, lit, shade, wind = 1, sun, blur, fray = 0, grain = 1, gouache = false }: { c: CloudShape; id: string; lit: string; shade: string; wind?: number; sun: [number, number]; blur: number; fray?: number; grain?: number; gouache?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const reach = cloudReach(c), pad = Math.ceil(blur * 3 + fray * 0.6 + (gouache ? 14 : 0)) + 2
  const x = c.x + reach.l - pad, y = c.y - c.top - pad, w = reach.r - reach.l + pad * 2, h = c.top + c.bottom + pad * 2
  useEffect(() => ref.current ? watchCameraRegion(ref.current, { x: -PAD_L + x - c.drift, y, w: w + c.drift * 2, h }, CLOUD_DEPTH, true) : undefined, [x, y, w, h, c.drift])
  const dx = sun[0] - c.x, dy = sun[1] - c.y, far = Math.hypot(dx, dy) || 1, lx = dx / far, ly = dy / far
  const mid = mix(lit, shade, 0.35)
  const hasFilter = blur > 0 || fray > 0 || gouache
  return <svg ref={ref} className={wind > 0 ? "px-cloud absolute" : "absolute"} viewBox={`${x} ${y} ${w} ${h}`}
    style={{ left: x, top: y, width: w, height: h, opacity: c.o, willChange: wind > 0 ? "transform" : undefined, ["--d" as string]: `${(c.drift / Math.max(wind, 0.05)).toFixed(1)}s`, ["--a" as string]: `${c.drift}px` }}>
    <defs>
      {hasFilter && <filter id={`${id}-b`} filterUnits="userSpaceOnUse" x={x} y={y} width={w} height={h} colorInterpolationFilters="sRGB">
        {gouache ? <>
          <feTurbulence type="fractalNoise" baseFrequency={(0.055 / Math.max(0.5, grain)).toFixed(5)} numOctaves={3} seed={(c.dabs?.length ?? 5) + 17} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={Math.max(8, fray * 0.55)} xChannelSelector="R" yChannelSelector="G" />
        </> : fray > 0 && <>
          <feTurbulence type="fractalNoise" baseFrequency={(0.011 / grain).toFixed(5)} numOctaves={3} seed={c.puffs.length + 3} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={fray} xChannelSelector="R" yChannelSelector="G" />
        </>}
        {blur > 0 && <feGaussianBlur stdDeviation={gouache ? blur * 0.45 : blur} />}
      </filter>}
      {/* a puff: its lit face toward the sun, the shade round its far rim */}
      {c.puffs.length > 0 && <radialGradient id={`${id}-p`} cx={0.5 + lx * 0.12} cy={0.5 + ly * 0.12} r={0.68} fx={0.5 + lx * 0.34} fy={0.5 + ly * 0.34}>
        <stop offset="0" stopColor={lit} /><stop offset="0.45" stopColor={mix(lit, shade, 0.38)} /><stop offset="0.9" stopColor={shade} />
      </radialGradient>}
    </defs>
    <g filter={hasFilter ? `url(#${id}-b)` : undefined}>
      {c.lobes.map((l, k) => <ellipse key={k} cx={c.x + l.dx} cy={c.y + l.dy} rx={l.rx} ry={l.ry} fill={l.shade ? shade : lit} opacity={gouache ? 0.55 : undefined} />)}
      {c.puffs.map((p, k) => <circle key={k} cx={c.x + p.dx} cy={c.y + p.dy} r={p.r} fill={`url(#${id}-p)`} />)}
      {c.dabs?.map((d, k) => (
        <ellipse key={k} cx={c.x + d.dx} cy={c.y + d.dy} rx={d.rx} ry={d.ry}
          transform={`rotate(${d.rot} ${c.x + d.dx} ${c.y + d.dy})`}
          fill={d.tone === 0 ? lit : d.tone === 1 ? mid : shade} opacity={d.o} />
      ))}
    </g>
  </svg>
}

// the clouds' layer: a plain box at depth 0.9 that holds one svg per cloud
function CloudLayer({ w, opacity, children }: { w: number; opacity: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current ? followParallax(ref.current, CLOUD_DEPTH) : undefined, [])
  return <div ref={ref} aria-hidden="true" data-scenery data-backdrop-layer="clouds" className="absolute" style={{ left: -PAD_L, top: 0, width: w, height: 0, opacity }}>{children}</div>
}

// the ranges (depth, seed, feet, peaks, haze…) are MOUNTAIN_RANGES in lib/pigchicken/backdrop-layers.ts
const RANGES = MOUNTAIN_RANGES

// a building row's wall by its depth: the mountains' colour where they are, the tree lines' nearer in; the Névoa
// lightens it toward the haze the farther it is, and the Cor tints it
function skylineColor(look: SkyLook, row: SkylineRow) {
  const p = skylineDepth(row)
  let c = depthColor(look, p)
  c = mix(c, look.haze, row.haze / 100 * Math.max(0, Math.min(1, (p - 0.15) / 0.75)) * 0.6 * Math.min(1, look.hazeAmount))
  return row.wallAmount > 0 ? mix(c, row.wall, row.wallAmount / 100 * 0.85) : c
}

// one row of buildings (Configurações do Pátio → Prédios): the silhouettes, the facades in a lighter tone (or the
// Cor da fachada), the lights, and the haze rising from their feet
function SkylineArt({ s, row, w, look, id, haze }: { s: SkylineShapes; row: SkylineRow; w: number; look: SkyLook; id: string; haze: (w: number, id: string, top: number, o: number) => React.ReactNode }) {
  const wall = skylineColor(look, row)
  const light = mix("#ffffff", look.clouds.lit, 0.5)
  const tone0 = mix(wall, light, row.contrast / 100 * 0.6)
  const tone = row.faceAmount > 0 ? mix(tone0, row.face, row.faceAmount / 100) : tone0
  const panel = mix(wall, tone, 0.45)
  return <>
    <path d={s.body} fill={wall} />
    {s.side && <path d={s.side} fill={mix(wall, "#000000", 0.14)} />}
    <rect x={0} y={s.feet - 1} width={w} height={BOTTOM - s.feet + 1} fill={wall} />
    {s.antenna && <path d={s.antenna} stroke={wall} strokeWidth={2.5} fill="none" />}
    {s.panel && <path d={s.panel} fill={panel} />}
    {s.dots && <path d={s.dots} fill={row.lit > 0 ? row.light : tone} />}
    {s.win && <path d={s.win} stroke={tone} strokeWidth={s.winH} strokeDasharray={s.winDash} fill="none" />}
    {s.stripe && <path d={s.stripe} stroke={tone} strokeWidth={s.stripeW} fill="none" />}
    {s.code && <path d={s.code} stroke={tone} strokeWidth={s.codeW} strokeLinecap="round" fill="none" />}
    {s.slot && <path d={s.slot} stroke={tone} strokeWidth={s.slotH} strokeDasharray={s.slotDash} fill="none" />}
    {s.litWin && <path d={s.litWin} stroke={row.light} strokeWidth={s.winH} strokeDasharray={s.winDash} fill="none" />}
    {s.litCode && <path d={s.litCode} stroke={row.light} strokeWidth={s.codeW} strokeLinecap="round" fill="none" />}
    {s.led && <path d={s.led} stroke={row.light} strokeWidth={s.slotH} strokeDasharray={s.ledDash} fill="none" />}
    {row.haze > 0 && haze(w, id, s.feet - 160, row.haze / 100 * 0.7)}
  </>
}

// mountains: Configurações do Pátio → Montanhas (shape, snow, tint, gouache); their light and haze come from the sky
// clouds: Configurações do Pátio → Nuvens (amount, size, height, softness, wind, tint, kind…); snowfall: → Neve caindo;
// seagulls: → Gaivotas (flocks flapping across the sky);
// aurora: → Aurora (curtains of light at the sun's depth, behind the clouds); forest: → Mata (each tree line's
// density, size, pines, shape and tint; Céu e luz → Mata still hides both)
// skyline: → Prédios (rows of buildings, each at its own depth among the ranges and the tree lines)
// bare: "Qualidade e efeitos gráficos" Baixíssima (outside the Modo editor): only the sky, without its texture; the sun,
// stars, moon, aurora, clouds, seagulls, ranges, buildings, tree lines and snowfall are left out
export const ParallaxBackdrop = memo(function ParallaxBackdrop({ worldW, worldTop = WORLD_TOP, look = CLASSIC, mountains = MOUNTAINS_DEFAULT, forest = FOREST_DEFAULT, clouds: cloudSet = CLOUDS_DEFAULT, snowfall, seagulls, aurora, skyline, zoomMin = 0.5, bare = false }: { worldW: number; worldTop?: number; look?: SkyLook; mountains?: MountainParams; forest?: ForestParams; clouds?: CloudParams; snowfall?: SnowfallParams; seagulls?: SeagullParams; aurora?: AuroraParams; skyline?: SkylineParams; zoomMin?: number; bare?: boolean }) {
  // zoomed out far enough to see the whole world, the layers repeat past their ends
  const copies = (p: number) => backdropCopies(worldW, p, zoomMin)
  const wSun = layerW(worldW, SUN_DEPTH), wCloud = layerW(worldW, CLOUD_DEPTH)
  const wTreesFar = layerW(worldW, FOREST_FAR.p), wTrees = layerW(worldW, FOREST_NEAR.p)
  const far = forestDraw("far", forest.far), near = forestDraw("near", forest.near)
  const shapes = useMemo(() => ({
    treeFar: trees(wTreesFar, far.seed, G - 40, far.size, far.gap, far.forms), treeNear: trees(wTrees, near.seed, G - 6, near.size, near.gap, near.forms),
  }), [wTreesFar, wTrees, far.seed, far.size, far.gap, far.forms.join(), near.seed, near.size, near.gap, near.forms.join()])
  const treeFill = (i: 0 | 1) => { const l = i ? forest.near : forest.far; return l.tintAmount > 0 ? mix(look.trees[i], l.tint, l.tintAmount / 100 * 0.8) : look.trees[i] }
  const starsId = `patio-stars-${useId()}`
  const starPath = useMemo(() => stars(wSun, 5, look.starCount, look.starSize), [wSun, look.starCount, look.starSize])
  const { size: cSize, height: cHeight, spread: cSpread, shape: cShape, kind: cKind, puffs: cPuffs, detail: cDetail } = cloudSet
  const cloudList = useMemo(() => cKind === "cumulus"
    ? cumulusClouds(wCloud, 11 + cShape * 131, cSize / 100, cHeight / 100, cSpread / 100, cPuffs / 100, cDetail / 100)
    : cKind === "gouache"
      ? gouacheClouds(wCloud, 11 + cShape * 131, cSize / 100, cHeight / 100, cSpread / 100, cPuffs / 100, cDetail / 100)
      : softClouds(wCloud, 11 + cShape * 131, cSize / 100, cHeight / 100, cSpread / 100), [wCloud, cSize, cHeight, cSpread, cShape, cKind, cPuffs, cDetail])
  const { show, ranges: rangeCount, height, lift, rough, snow, snowEdge, shape, peak, shadeStyle, snowPeaks, snowStyle, snowSide } = mountains
  const ranges = useMemo(() => !show ? [] : RANGES.slice(0, rangeCount).map((r, i) => {
    const w = layerW(worldW, r.p), seed = r.seed + shape * 101, up = lift * MOUNTAIN_LIFT.unit
    const rg = rangeRidge(worldW, i, { height, lift, rough, shape, peak })
    // the snow comes down at most 60% of the way to the feet: of each peak's own height, or of the highest one's
    const snowD = snowRegion(rg, { amount: snow / 100, perPeak: snowPeaks, style: snowStyle, edge: snowEdge / 100, side: snowSide / 100 }, seed + 7)
    return { ...r, i, w, d: rg.d, line: rg.line, top: rg.top, base: r.base - up, hazeTop: r.hazeTop - up, shade: shadeFaces(rg, shadeStyle, BOTTOM, seed + 13), snow: snowD }
  }).sort((a, b) => b.p - a.p), [worldW, show, rangeCount, height, lift, rough, snow, snowEdge, shape, peak, shadeStyle, snowPeaks, snowStyle, snowSide])
  const buildings = useMemo(() => (skyline?.rows ?? []).map((row, i) => {
    if (!row.show) return null
    const p = skylineDepth(row), w = layerW(worldW, p)
    return { i, p, w, row, s: skylineShapes(w, row, 61 + i * 17 + row.shape * 101) }
  }).filter(b => b !== null), [worldW, skyline])
  const rangeFill = (p: number) => mountains.tintAmount > 0 ? mix(rangeColor(look, p), mountains.tint, mountains.tintAmount / 100 * 0.8) : rangeColor(look, p)
  // the clouds' light, with the Nuvens tint and volume (how much the shaded underside shows)
  const cloudLit = cloudSet.tintAmount > 0 ? mix(look.clouds.lit, cloudSet.tint, cloudSet.tintAmount / 100) : look.clouds.lit
  const skyShade = cloudSet.tintAmount > 0 ? mix(look.clouds.shade, cloudSet.tint, cloudSet.tintAmount / 200) : look.clouds.shade
  const cloudShade = mix(cloudLit, cloudSet.shadeTintAmount > 0 ? mix(skyShade, cloudSet.shadeTint, cloudSet.shadeTintAmount / 100) : skyShade, cloudSet.volume / 100)
  const cloudAlpha = look.clouds.opacity * cloudSet.opacity / 100
  const texture = useSkyTexture(bare ? 0 : look.texture, look.textureLook.streak, look.textureLook.grain, look.textureLook.style)
  const { treeFar, treeNear } = shapes
  const amount = cloudSet.amount / 100
  const shownClouds = cloudList.map((c, i) => ({ c, i })).filter(({ i }) => amount >= 1 || ((i * 0.618) % 1) < amount)
  // the haze at the foot of each range (aerial perspective): the horizon's colour fading up
  const haze = (w: number, id: string, top: number, o: number) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.haze} stopOpacity="0" />
          <stop offset="1" stopColor={look.haze} stopOpacity={Math.min(1, o * look.hazeAmount)} />
        </linearGradient>
      </defs>
      <rect x={0} y={top} width={w} height={G + 40 - top} fill={`url(#${id})`} />
      {/* below the horizon the haze stays at its densest, down to the layer's foot */}
      <rect x={0} y={G + 39} width={w} height={BOTTOM - G - 39} fill={look.haze} opacity={Math.min(1, o * look.hazeAmount)} />
    </>
  )
  // the moon keeps its place; the sun may be moved sideways (Posição do sol)
  const moonX = PAD_L + 1350 + 900, sunX = PAD_L + 1350 + look.sun.x
  // a Pátio taller than the default (Altura limite past WORLD_TOP): the sky reaches that much higher, and its fade into
  // the far colour stretches with it, so the sky fills the whole world up to its limit
  const taller = Math.max(0, WORLD_TOP - worldTop)
  const skyTop = -4200 - taller, spaceY = -2600 - taller
  // the sun's layer reaches up to its highest star, glow or moon
  const sunGlowR = look.sun.r * 7.8 * look.sun.glowSize
  const sunTop = backdropLayerTop(Math.min(look.stars > 0 ? -300 - 3 * look.starSize : 0, look.sun.opacity > 0 ? look.sun.y - sunGlowR : 0, look.moon.opacity > 0 ? look.moon.y - 150 : 0,
    look.horizonGlow > 0 ? 860 - 420 * Math.sqrt(look.sun.glowSize) : 0))
  const auroraShown = aurora ? auroraOpacity(aurora, look.night) : 0
  // the sky: the Pátio's gradient from y = -200 down to the horizon; it reaches far above the world's top and, in its last colour, down to the layers' foot
  const sky = look.radial.amount > 0
    ? <RadialSky look={look} left={-PAD_L - 4000 - worldW} width={2 * worldW + PAD_L + PAD_R + 8000} top={skyTop} height={BOTTOM - skyTop} cx={1350} spaceY={spaceY} />
    : <div data-scenery-period={texture ? Math.round((look.textureLook.style === "gouache" ? 512 : 1024) * look.textureLook.scale) : 256} data-scenery-cap="1" className="absolute" style={{
      left: -PAD_L - 4000, width: worldW + PAD_L + PAD_R + 8000, top: skyTop, height: BOTTOM - skyTop,
      background: skyGradient(look, skyTop, -200, G - 60, spaceY),
    }} />
  if (bare) return <div data-scenery aria-hidden="true" className="absolute inset-0">{sky}</div>
  return (
    <div data-scenery aria-hidden="true" className="absolute inset-0">
      {sky}
      {texture && <div data-scenery-texture className="absolute" style={{
        left: -PAD_L - 4000, width: worldW + PAD_L + PAD_R + 8000, top: Math.min(-1600, worldTop), height: G - Math.min(-1600, worldTop),
        backgroundImage: `url(${texture})`,
        backgroundSize: look.textureLook.style === "gouache"
          ? `${Math.round(512 * look.textureLook.scale)}px ${Math.round(512 * look.textureLook.scale)}px`
          : `${Math.round(1024 * look.textureLook.scale)}px ${Math.round(256 * look.textureLook.scale)}px`,
        mixBlendMode: look.textureLook.blend as React.CSSProperties["mixBlendMode"],
      }} />}
      <Layer p={SUN_DEPTH} w={wSun} id="sun" top={sunTop} copies={look.stars > 0 && starPath ? copies(SUN_DEPTH) : 0} repeat={starsId}>
        <defs>
          <radialGradient id="px-sun">
            <stop offset="0" stopColor={look.sun.glowColor} stopOpacity={Math.min(1, 0.55 * look.sun.glow + 0.05)} />
            <stop offset="0.35" stopColor={look.sun.glowColor} stopOpacity={Math.min(1, 0.22 * look.sun.glow)} />
            <stop offset="1" stopColor={look.sun.glowColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="px-moon">
            <stop offset="0" stopColor={look.sun.color} stopOpacity={Math.min(1, 0.55 * look.sun.glow + 0.05)} />
            <stop offset="0.35" stopColor={look.sun.color} stopOpacity={Math.min(1, 0.22 * look.sun.glow)} />
            <stop offset="1" stopColor={look.sun.color} stopOpacity="0" />
          </radialGradient>
          {/* Suavidade do sol: the disc stays whole up to its edge, then melts away */}
          <radialGradient id="px-disc">
            <stop offset="0" stopColor={look.sun.color} />
            <stop offset={Math.max(0, 1 - look.sun.soft) / (1 + look.sun.soft * 1.4)} stopColor={look.sun.color} />
            <stop offset="1" stopColor={look.sun.color} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="px-horizon" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={look.sun.color} stopOpacity={0.55} />
            <stop offset="0.5" stopColor={look.horizon} stopOpacity={0.25} />
            <stop offset="1" stopColor={look.horizon} stopOpacity="0" />
          </radialGradient>
          {look.sun.style === "gouache" && <>
            <filter id="px-sun-gouache" x="-18%" y="-18%" width="136%" height="136%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.048" numOctaves={3} seed={19} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={Math.max(4, look.sun.r * 0.12)} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <clipPath id="px-sun-clip">
              <circle cx={sunX} cy={look.sun.y} r={look.sun.r * (1 + look.sun.soft * 0.35)} />
            </clipPath>
          </>}
        </defs>
        {look.stars > 0 && starPath && <g id={starsId}><path d={starPath} fill="#f4f1ff" opacity={look.stars * 0.85} /></g>}
        {look.horizonGlow > 0 && <ellipse cx={sunX} cy={860} rx={1700 * look.sun.glowSize} ry={420 * Math.sqrt(look.sun.glowSize)} fill="url(#px-horizon)" opacity={look.horizonGlow} />}
        {look.moon.opacity > 0 && <>
          <circle cx={moonX} cy={look.moon.y} r={150} fill="url(#px-moon)" opacity={look.moon.opacity * 0.6} />
          <circle cx={moonX} cy={look.moon.y} r={30} fill="#eef0ff" opacity={look.moon.opacity} />
          <circle cx={moonX + 12} cy={look.moon.y - 6} r={26} fill={look.stops[0].color} opacity={look.moon.opacity * 0.85} />
        </>}
        {look.sun.opacity > 0 && <>
          <circle cx={sunX} cy={look.sun.y} r={sunGlowR} fill="url(#px-sun)" opacity={look.sun.opacity} />
          {look.sun.style === "gouache" ? (
            <g filter="url(#px-sun-gouache)" opacity={0.95 * look.sun.opacity}>
              {look.sun.soft > 0
                ? <circle cx={sunX} cy={look.sun.y} r={look.sun.r * (1 + look.sun.soft * 1.4)} fill="url(#px-disc)" />
                : <circle cx={sunX} cy={look.sun.y} r={look.sun.r} fill={look.sun.color} />}
              {/* Impasto hand-painted brush strokes across the sun disc */}
              <g clipPath="url(#px-sun-clip)" fill="none" strokeLinecap="round">
                <path d={`M${sunX - look.sun.r * 0.78} ${look.sun.y - look.sun.r * 0.25}Q${sunX} ${look.sun.y - look.sun.r * 0.56} ${sunX + look.sun.r * 0.8} ${look.sun.y - look.sun.r * 0.12}`} stroke={mix(look.sun.color, "#ffffff", 0.55)} strokeWidth={look.sun.r * 0.22} opacity="0.55" />
                <path d={`M${sunX - look.sun.r * 0.82} ${look.sun.y + look.sun.r * 0.28}Q${sunX + look.sun.r * 0.08} ${look.sun.y - look.sun.r * 0.06} ${sunX + look.sun.r * 0.76} ${look.sun.y + look.sun.r * 0.34}`} stroke={mix(look.sun.color, look.stops[0].color, 0.2)} strokeWidth={look.sun.r * 0.18} opacity="0.34" />
                <path d={`M${sunX - look.sun.r * 0.45} ${look.sun.y - look.sun.r * 0.72}Q${sunX - look.sun.r * 0.1} ${look.sun.y + look.sun.r * 0.05} ${sunX - look.sun.r * 0.52} ${look.sun.y + look.sun.r * 0.7}`} stroke={mix(look.sun.color, "#ffffff", 0.65)} strokeWidth={look.sun.r * 0.16} opacity="0.48" />
                <path d={`M${sunX + look.sun.r * 0.32} ${look.sun.y - look.sun.r * 0.75}Q${sunX + look.sun.r * 0.52} ${look.sun.y} ${sunX + look.sun.r * 0.22} ${look.sun.y + look.sun.r * 0.75}`} stroke={mix(look.sun.color, look.stops[0].color, 0.18)} strokeWidth={look.sun.r * 0.15} opacity="0.28" />
                <ellipse cx={sunX - look.sun.r * 0.18} cy={look.sun.y - look.sun.r * 0.14} rx={look.sun.r * 0.46} ry={look.sun.r * 0.26} transform={`rotate(-22 ${sunX} ${look.sun.y})`} fill={mix(look.sun.color, "#ffffff", 0.6)} opacity="0.32" />
                <circle cx={sunX} cy={look.sun.y} r={look.sun.r * 0.94} stroke={mix(look.sun.color, "#ffffff", 0.7)} strokeWidth={look.sun.r * 0.09} opacity="0.52" />
              </g>
            </g>
          ) : look.sun.soft > 0
            ? <circle cx={sunX} cy={look.sun.y} r={look.sun.r * (1 + look.sun.soft * 1.4)} fill="url(#px-disc)" opacity={0.9 * look.sun.opacity} />
            : <circle cx={sunX} cy={look.sun.y} r={look.sun.r} fill={look.sun.color} opacity={0.9 * look.sun.opacity} />}
        </>}
      </Layer>
      {aurora && auroraShown > 0 && <AuroraLayer worldW={worldW} aurora={aurora} opacity={auroraShown} />}
      {shownClouds.length > 0 && <CloudLayer w={wCloud} opacity={Math.min(1, cloudAlpha)}>
        <style>{`
          .px-cloud { animation: px-drift var(--d) ease-in-out infinite alternate; }
          @keyframes px-drift { from { transform: translateX(calc(var(--a) * -1)); } to { transform: translateX(var(--a)); } }
          @media (prefers-reduced-motion: reduce) { .px-cloud { animation: none; } }
        `}</style>
        {shownClouds.map(({ c, i }) => <Cloud key={i} id={`px-c${i}`} c={cloudAlpha > 1 ? { ...c, o: Math.min(0.95, c.o * cloudAlpha) } : c} lit={cloudLit} shade={cloudShade} wind={cloudSet.wind / 100}
          sun={[sunX, look.sun.y]} blur={cloudSet.soft * 0.1 * Math.max(0.6, cSize / 100)}
          fray={cKind === "cumulus" || cKind === "gouache" ? cDetail * 0.9 * Math.pow(cSize / 100, 0.8) : 0}
          grain={Math.sqrt(Math.max(0.3, cSize / 100))} gouache={cKind === "gouache"} />)}
      </CloudLayer>}
      {[...ranges.map(r => {
        const fill = rangeFill(r.p)
        // the snow takes the sun's light, or the colour chosen for it
        const lit = mix(fill, mix("#ffffff", look.clouds.lit, 0.4), 0.8)
        const snowFill = mountains.snowTintAmount > 0 ? mix(lit, mountains.snowTint, mountains.snowTintAmount / 100) : lit
        const g = mountains.gradient / 100
        const mg = mountains.gouache / 100
        const dabHi = mix(fill, "#ffffff", 0.34), dabLo = mix(fill, "#000000", 0.22)
        return { p: r.p, node: (
          <Layer key={r.i} p={r.p} w={r.w} id={`range${r.i}` as BackdropLayerId} copies={copies(r.p)} top={backdropLayerTop(r.top - mountains.outline / 100 * MOUNTAIN_OUTLINE_PX - mg * 14)}>
           <g opacity={mountains.opacity < 100 ? mountains.opacity / 100 : undefined}>
            <defs>
              {/* Degradê: darker at the tops, lighter at the feet */}
              {g > 0 && <linearGradient id={`px-mg${r.i}`} gradientUnits="userSpaceOnUse" x1="0" y1={r.top} x2="0" y2={r.base}>
                <stop offset="0" stopColor={mix(fill, "#000000", g * 0.3)} /><stop offset="1" stopColor={mix(fill, "#ffffff", g * 0.45)} />
              </linearGradient>}
              {mg > 0 && <>
                <filter id={`px-mgf${r.i}`} x="-2%" y="-4%" width="104%" height="108%" colorInterpolationFilters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency="0.045 0.065" numOctaves={3} seed={r.i * 19 + 5} result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale={4 + mg * 12} xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <pattern id={`px-mgp${r.i}`} patternUnits="userSpaceOnUse" width={124} height={104}>
                  <ellipse cx="20" cy="18" rx="18" ry="9" transform="rotate(-14 20 18)" fill={dabHi} opacity={(0.45 * mg).toFixed(2)} />
                  <ellipse cx="70" cy="22" rx="19" ry="10" transform="rotate(13 70 22)" fill={dabLo} opacity={(0.38 * mg).toFixed(2)} />
                  <ellipse cx="108" cy="16" rx="15" ry="8" transform="rotate(-18 108 16)" fill={dabHi} opacity={(0.4 * mg).toFixed(2)} />
                  <ellipse cx="42" cy="54" rx="20" ry="10" transform="rotate(15 42 54)" fill={dabHi} opacity={(0.42 * mg).toFixed(2)} />
                  <ellipse cx="92" cy="60" rx="18" ry="9.5" transform="rotate(-10 92 60)" fill={dabLo} opacity={(0.36 * mg).toFixed(2)} />
                  <ellipse cx="18" cy="86" rx="16" ry="8.5" transform="rotate(12 18 86)" fill={dabLo} opacity={(0.34 * mg).toFixed(2)} />
                  <ellipse cx="66" cy="88" rx="21" ry="10" transform="rotate(-11 66 88)" fill={dabHi} opacity={(0.4 * mg).toFixed(2)} />
                  <circle cx="32" cy="34" r="6" fill={dabHi} opacity={(0.35 * mg).toFixed(2)} />
                  <circle cx="84" cy="38" r="5.5" fill={dabHi} opacity={(0.32 * mg).toFixed(2)} />
                  <circle cx="54" cy="70" r="5" fill={dabLo} opacity={(0.32 * mg).toFixed(2)} />
                </pattern>
              </>}
            </defs>
            <g filter={mg > 0 ? `url(#px-mgf${r.i})` : undefined}>
              <path d={r.d} fill={g > 0 ? `url(#px-mg${r.i})` : fill} />
              {mg > 0 && <path d={r.d} fill={`url(#px-mgp${r.i})`} />}
              {mountains.shade > 0 && r.shade && <path d={r.shade} fill={mix(fill, "#000000", mountains.shade / 100 * 0.4)} opacity={g > 0 ? 0.85 : undefined} />}
              {r.snow && <>
                <defs><clipPath id={`px-snow${r.i}`}><path d={r.snow} /></clipPath></defs>
                <g clipPath={`url(#px-snow${r.i})`}>
                  <path d={r.d} fill={snowFill} />
                  {mg > 0 && <path d={r.d} fill={`url(#px-mgp${r.i})`} opacity="0.55" />}
                  {/* the snow's shaded faces: bluish, toward the range's own colour */}
                  {mountains.snowShade > 0 && r.shade && <path d={r.shade} fill={mix(snowFill, mix(fill, "#6f86c0", 0.5), mountains.snowShade / 100 * 0.6)} />}
                </g>
              </>}
              {mountains.outline > 0 && <path d={r.line} fill="none" stroke={mountains.outlineColor} strokeWidth={mountains.outline / 100 * MOUNTAIN_OUTLINE_PX} strokeLinejoin="round" />}
            </g>
           </g>
            {haze(r.w, `px-h${r.i + 1}`, r.hazeTop, r.haze)}
          </Layer>
        ) }
      }),
      ...(skyline?.city ? CITY_LAYERS.map(({ id, p }) => { const w = layerW(worldW, p); return { p: p as number, node: <Layer key={id} p={p} w={w} id={`city-${id}`} copies={copies(p)}>
        <CityscapeArt layer={id} w={w} look={look} id={`px-city-${id}`} />
      </Layer> } }) : []),
      ...buildings.map(b => ({ p: b.p, node: <Layer key={`sk${b.i}`} p={b.p} w={b.w} id={`skyline${b.i}`} copies={copies(b.p)} top={backdropLayerTop(b.s.top)}>
        <SkylineArt s={b.s} row={b.row} w={b.w} look={look} id={`px-sk${b.i}`} haze={haze} />
      </Layer> })),
      // the rain (lib/pigchicken/weather.ts), a plane between each group of layers; the last one is before the screen
      ...RAIN_PLANES.slice(0, -1).map((p, i) => ({ p: p as number, node: <RainPlane key={`rain${i}`} plane={i} /> })),
      ...(look.forest ? [
        { p: FOREST_FAR.p, node: forest.far.show && <Layer key="ff" p={FOREST_FAR.p} w={wTreesFar} id="forestFar" copies={copies(FOREST_FAR.p)}>
          <path d={treeFar.trunks} fill={treeFill(0)} /><path d={treeFar.crowns} fill={treeFill(0)} />
          <rect x={0} y={FOREST_FAR.top} width={wTreesFar} height={BOTTOM - G + 42} fill={treeFill(0)} />
        </Layer> },
        { p: FOREST_NEAR.p, node: forest.near.show && <Layer key="fn" p={FOREST_NEAR.p} w={wTrees} id="forestNear" copies={copies(FOREST_NEAR.p)}>
          <path d={treeNear.trunks} fill={treeFill(1)} /><path d={treeNear.crowns} fill={treeFill(1)} />
        </Layer> },
      ] : [])].sort((a, b) => b.p - a.p).map(l => l.node)}
      {seagulls && seagulls.amount > 0 && <Seagulls seagulls={seagulls} />}
      {snowfall && snowfall.amount > 0 && <Snowfall snow={snowfall} color={mix("#ffffff", look.clouds.lit, 0.25)} />}
    </div>
  )
})
