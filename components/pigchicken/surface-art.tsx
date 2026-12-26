"use client"

// The art of the Chãos (11 biomes, including Avatar-style Ilha flutuante and 3 hand-painted gouache ridges) and
// Paredes (3 styles): the element's outline filled with its texture, shaded towards the back, and the walkable top
// (the edges facing up) drawn with the biome's cap. Floating islands add sculpted cliff facets, sunlit grass tufts
// & golden flowers, optional animated waterfall, hanging crimson-gold banners and bobbing satellite rocks.
// Gouache biomes add sponged paint dabs, wet-on-wet top ridge transitions and an organic brush-dabbed edge filter.
import { memo, useId, useMemo } from "react"
import { isGouacheSurface, isStreetSurface, surfaceTopEdges, type SurfaceParams, type SurfacePoint } from "@/lib/pigchicken/surfaces"
import { PavementArt } from "./street/pavement"

type Look = {
  fill: string; shade: string; outline: string
  // the cap over the walkable top: widths and colours, back to front
  cap: [width: number, color: string][]
  pattern: { w: number; h: number; body: React.ReactNode }
  // Gouache dabbed top transition palette (highlight, mid-blend, deep accent)
  gouacheDabs?: [string, string, string]
}

const LOOKS: Record<Exclude<SurfaceParams["style"], "cobbles" | "paving">, Look> = {
  village: {
    fill: "#77707a", shade: "#3d3846", outline: "#34303c", cap: [[8, "#34303c"], [3, "#e2cbab"]],
    pattern: { w: 97, h: 81, body: <>
      <path d="M0 15l21 3 13-3 23 3 16-6 24 2M0 57l20-3 22 6 17-8 38 2M21 18l-4 20 3 16m51-40-8 23-4 15m-18 8-3 21m47-26-8 26" fill="none" stroke="#413b48" strokeWidth="1.4" opacity=".41" />
      <path d="M4 17l16 3 14-2m38 38 18-1m-64-1 13 4" fill="none" stroke="#b3a29a" strokeWidth="1.4" opacity=".41" />
    </> },
  },
  meadow: {
    fill: "#6b4a2e", shade: "#2e1f14", outline: "#2a1c12", cap: [[16, "#2f4a1c"], [11, "#5e9b35"], [3, "#9bd45a"]],
    pattern: { w: 60, h: 46, body: <>
      <ellipse cx="12" cy="14" rx="5" ry="3" fill="#8a6542" opacity=".55" />
      <ellipse cx="42" cy="31" rx="7" ry="4" fill="#4c3320" opacity=".5" />
      <path d="M28 6l6 2M5 36l8-1M50 12l5 3" stroke="#9b7550" strokeWidth="2" strokeLinecap="round" opacity=".45" />
    </> },
  },
  desert: {
    fill: "#d4a35f", shade: "#8d5f31", outline: "#7a5129", cap: [[9, "#9c6b37"], [5, "#f3d79e"]],
    pattern: { w: 80, h: 34, body: <>
      <path d="M0 10q10-6 20 0t20 0 20 0 20 0M0 27q10-6 20 0t20 0 20 0 20 0" fill="none" stroke="#b9854a" strokeWidth="2" opacity=".45" />
    </> },
  },
  snow: {
    fill: "#6f7b88", shade: "#38414c", outline: "#2f3740", cap: [[20, "#8c9bab"], [16, "#f4f8fb"], [4, "#ffffff"]],
    pattern: { w: 90, h: 70, body: <>
      <path d="M0 18l24 4 18-5 22 6 26-4M10 50l22-6 20 7 38-3M30 22l-5 22m40-21-6 24" fill="none" stroke="#4d5763" strokeWidth="1.6" opacity=".5" />
      <path d="M6 20l14 2m40 30 16-2" fill="none" stroke="#c8d4e0" strokeWidth="1.6" opacity=".5" />
    </> },
  },
  volcanic: {
    fill: "#2b2426", shade: "#120d0e", outline: "#0c0809", cap: [[9, "#4a3b39"], [2.5, "#ff8a3d"]],
    pattern: { w: 110, h: 84, body: <>
      <path d="M0 30l18 6 14-10 20 8 18-4 22 9 18-5M40 34l-6 22 10 14m36-31 4 20-12 18" fill="none" stroke="#ff6a2b" strokeWidth="2" opacity=".55" />
      <path d="M8 62l20-4 16 6" fill="none" stroke="#5a4744" strokeWidth="2" opacity=".6" />
    </> },
  },
  moon: {
    fill: "#9a9aa1", shade: "#3b3b44", outline: "#2b2b32", cap: [[8, "#5f5f68"], [3, "#e4e4e8"]],
    pattern: { w: 132, h: 96, body: <>
      <ellipse cx="30" cy="24" rx="17" ry="7" fill="#6c6c75" opacity=".6" />
      <path d="M13 24a17 7 0 0 0 34 0" fill="none" stroke="#d2d2d8" strokeWidth="1.6" opacity=".7" />
      <ellipse cx="96" cy="62" rx="24" ry="9" fill="#686871" opacity=".55" />
      <path d="M72 62a24 9 0 0 0 48 0" fill="none" stroke="#d2d2d8" strokeWidth="1.8" opacity=".65" />
      <ellipse cx="22" cy="78" rx="7" ry="3" fill="#71717a" opacity=".6" />
      <ellipse cx="78" cy="14" rx="5" ry="2.2" fill="#71717a" opacity=".6" />
      <circle cx="58" cy="44" r="1.6" fill="#c8c8ce" opacity=".6" /><circle cx="118" cy="30" r="1.3" fill="#c8c8ce" opacity=".6" />
    </> },
  },
  mars: {
    fill: "#b0532f", shade: "#4d1c0e", outline: "#3a1409", cap: [[9, "#7d311a"], [4, "#e39a68"]],
    pattern: { w: 116, h: 80, body: <>
      <path d="M0 16q14-5 29 0t29 0 29 0 29 0M0 52q14-5 29 0t29 0 29 0 29 0" fill="none" stroke="#c97a4f" strokeWidth="1.8" opacity=".4" />
      <ellipse cx="34" cy="34" rx="7" ry="4" fill="#6e2a16" opacity=".55" />
      <ellipse cx="88" cy="68" rx="9" ry="4.5" fill="#6e2a16" opacity=".5" />
      <ellipse cx="74" cy="30" rx="12" ry="4.5" fill="#8a3a1f" opacity=".55" />
      <path d="M62 30a12 4.5 0 0 0 24 0" fill="none" stroke="#e7a77a" strokeWidth="1.4" opacity=".55" />
      <circle cx="14" cy="66" r="2.2" fill="#5a2212" opacity=".6" /><circle cx="104" cy="40" r="1.8" fill="#5a2212" opacity=".6" />
    </> },
  },
  island: {
    fill: "#7c7582", shade: "#2c2b42", outline: "#2d2a3a",
    cap: [[22, "#243d1a"], [16, "#468928"], [9, "#88cf3d"], [3.5, "#d8f56a"]],
    pattern: { w: 120, h: 140, body: <>
      {/* Sculpted vertical cliff strata & sunlit faces */}
      <path d="M0 0h28l-6 140H0Z" fill="#9a8f88" opacity=".28" />
      <path d="M46 0h24l-5 140H40Z" fill="#464256" opacity=".38" />
      <path d="M88 0h22l-8 140H82Z" fill="#b4a496" opacity=".22" />
      <path d="M22 0l-4 46 6 38-5 56M68 0l-5 52 4 42-6 46M104 0l-6 60 5 80" fill="none" stroke="#2d293b" strokeWidth="2.2" opacity=".55" />
      <path d="M25 6l-3 36m46 10-4 34m38-18-4 42" fill="none" stroke="#d4c4b2" strokeWidth="1.8" opacity=".38" />
      <path d="M0 44l34 5 28-7 34 6 24-4M0 98l26-6 36 8 30-5 28 4" fill="none" stroke="#363247" strokeWidth="1.6" opacity=".4" />
      {/* Subtle cliff moss crevices */}
      <path d="M18 44q6 6 12 1M64 96q8 7 15 0" fill="none" stroke="#4d7a32" strokeWidth="2.4" strokeLinecap="round" opacity=".45" />
    </> },
  },
  gouachePink: {
    fill: "#d63870", shade: "#9c1d4c", outline: "#8f1c47",
    cap: [[28, "#ea7ca4"], [18, "#f3c7d7"], [9, "#fae6ee"]],
    gouacheDabs: ["#fae8ef", "#f1b6cb", "#e46090"],
    pattern: { w: 116, h: 96, body: <>
      {/* Sponged gouache paint dabs in magenta, rose & soft cotton-pink */}
      <ellipse cx="16" cy="18" rx="14" ry="8" transform="rotate(-14 16 18)" fill="#e75e90" opacity=".62" />
      <ellipse cx="58" cy="14" rx="17" ry="9" transform="rotate(11 58 14)" fill="#bd255b" opacity=".52" />
      <ellipse cx="96" cy="24" rx="15" ry="8.5" transform="rotate(-22 96 24)" fill="#ee81a8" opacity=".5" />
      <ellipse cx="34" cy="48" rx="18" ry="10" transform="rotate(18 34 48)" fill="#c42a62" opacity=".55" />
      <ellipse cx="78" cy="54" rx="16" ry="9" transform="rotate(-9 78 54)" fill="#e96494" opacity=".6" />
      <ellipse cx="12" cy="76" rx="14" ry="8" transform="rotate(15 12 76)" fill="#f2a8c2" opacity=".42" />
      <ellipse cx="52" cy="82" rx="19" ry="9.5" transform="rotate(-12 52 82)" fill="#e45387" opacity=".58" />
      <ellipse cx="102" cy="78" rx="15" ry="8" transform="rotate(24 102 78)" fill="#b82257" opacity=".52" />
      {/* Smaller stippled impasto flecks */}
      <circle cx="24" cy="30" r="5.5" fill="#f5c9d9" opacity=".42" />
      <circle cx="72" cy="34" r="6" fill="#f19bbb" opacity=".38" />
      <circle cx="44" cy="64" r="5" fill="#f7d5e2" opacity=".35" />
      <circle cx="92" cy="42" r="4.5" fill="#ab1f50" opacity=".45" />
      <circle cx="64" cy="70" r="5.5" fill="#f3b2c9" opacity=".38" />
      <circle cx="10" cy="46" r="4" fill="#a81d4e" opacity=".42" />
      <circle cx="108" cy="56" r="5" fill="#f4bfd2" opacity=".36" />
      <path d="M6 26q12-7 24 1M64 20q14 6 28-2M22 72q15-5 30 3M76 86q12-6 24 0" fill="none" stroke="#f9dce6" strokeWidth="3.5" strokeLinecap="round" opacity=".28" />
    </> },
  },
  gouachePeach: {
    fill: "#eaa96f", shade: "#ba6e38", outline: "#a35b2a",
    cap: [[26, "#e3985b"], [16, "#f4cda2"], [8, "#fcead4"]],
    gouacheDabs: ["#fcecd8", "#f4c89a", "#de8f52"],
    pattern: { w: 112, h: 92, body: <>
      {/* Dense tactile apricot/peach sponge dabs */}
      <ellipse cx="18" cy="16" rx="15" ry="9" transform="rotate(14 18 16)" fill="#f6cfa6" opacity=".68" />
      <ellipse cx="60" cy="18" rx="16" ry="8.5" transform="rotate(-16 60 18)" fill="#dc8f52" opacity=".56" />
      <ellipse cx="98" cy="16" rx="14" ry="8" transform="rotate(20 98 16)" fill="#f9dfc0" opacity=".58" />
      <ellipse cx="36" cy="44" rx="17" ry="10" transform="rotate(-10 36 44)" fill="#d68547" opacity=".54" />
      <ellipse cx="80" cy="48" rx="16" ry="9" transform="rotate(16 80 48)" fill="#f4c596" opacity=".64" />
      <ellipse cx="14" cy="72" rx="15" ry="8.5" transform="rotate(-18 14 72)" fill="#df9356" opacity=".58" />
      <ellipse cx="56" cy="76" rx="18" ry="9.5" transform="rotate(11 56 76)" fill="#f8d8b5" opacity=".6" />
      <ellipse cx="96" cy="74" rx="15" ry="8.5" transform="rotate(-14 96 74)" fill="#cf7c40" opacity=".52" />
      {/* Stippled highlights and warm ochre grains */}
      <circle cx="28" cy="28" r="5" fill="#fcf0df" opacity=".52" />
      <circle cx="72" cy="30" r="4.5" fill="#c97438" opacity=".46" />
      <circle cx="48" cy="56" r="5.5" fill="#fae3c6" opacity=".5" />
      <circle cx="102" cy="42" r="4.5" fill="#fcebd6" opacity=".48" />
      <circle cx="22" cy="56" r="4" fill="#c67135" opacity=".44" />
      <circle cx="84" cy="64" r="5" fill="#f9dfc0" opacity=".46" />
      <circle cx="40" cy="84" r="4" fill="#c87336" opacity=".42" />
      <circle cx="68" cy="8" r="4" fill="#fdf2e4" opacity=".48" />
      <path d="M8 34q11-6 22 2M54 36q12 5 24-3M18 82q14-4 28 2M74 62q10-5 20 1" fill="none" stroke="#fdf0de" strokeWidth="3.2" strokeLinecap="round" opacity=".34" />
    </> },
  },
  gouacheOrange: {
    fill: "#e85916", shade: "#a83206", outline: "#8f2804",
    cap: [[28, "#ed7c34"], [17, "#f5ae6d"], [8, "#fad2a4"]],
    gouacheDabs: ["#fad3a6", "#f49c54", "#d2450b"],
    pattern: { w: 120, h: 96, body: <>
      {/* Vivid vermilion-orange gouache brushstrokes & sponge texture */}
      <ellipse cx="20" cy="18" rx="18" ry="8.5" transform="rotate(-11 20 18)" fill="#f4782e" opacity=".62" />
      <ellipse cx="68" cy="16" rx="19" ry="9" transform="rotate(14 68 16)" fill="#cd420b" opacity=".56" />
      <ellipse cx="106" cy="24" rx="15" ry="8" transform="rotate(-19 106 24)" fill="#f6984a" opacity=".48" />
      <ellipse cx="38" cy="48" rx="20" ry="9.5" transform="rotate(15 38 48)" fill="#f27229" opacity=".58" />
      <ellipse cx="88" cy="52" rx="18" ry="9" transform="rotate(-13 88 52)" fill="#c93e09" opacity=".54" />
      <ellipse cx="16" cy="78" rx="17" ry="8.5" transform="rotate(10 16 78)" fill="#f69244" opacity=".5" />
      <ellipse cx="62" cy="80" rx="20" ry="9.5" transform="rotate(-8 62 80)" fill="#f06c24" opacity=".56" />
      <ellipse cx="104" cy="78" rx="16" ry="8" transform="rotate(18 104 78)" fill="#bf3907" opacity=".52" />
      {/* Warm sunlit flecks & deep terracotta dabs */}
      <circle cx="30" cy="30" r="5" fill="#f9b678" opacity=".42" />
      <circle cx="80" cy="34" r="5.5" fill="#f58b3c" opacity=".46" />
      <circle cx="52" cy="62" r="4.5" fill="#f8af6e" opacity=".38" />
      <circle cx="14" cy="52" r="4.5" fill="#b53306" opacity=".45" />
      <circle cx="96" cy="38" r="4.5" fill="#f9bd84" opacity=".36" />
      <circle cx="74" cy="68" r="5" fill="#b83607" opacity=".44" />
      <path d="M8 28q14-6 28 2M62 24q16 5 30-3M24 70q16-6 32 2M80 86q14-5 26 1" fill="none" stroke="#fbc892" strokeWidth="3.5" strokeLinecap="round" opacity=".28" />
    </> },
  },
  brick: {
    fill: "#9c4f3a", shade: "#4c2219", outline: "#3b2019", cap: [[6, "#3b2019"], [3, "#d9a789"]],
    pattern: { w: 48, h: 32, body: <>
      <path d="M0 0.75h48M0 16.75h48M24 0v16M0 16v16M48 16v16" fill="none" stroke="#d8c2a2" strokeWidth="1.5" opacity=".75" />
      <path d="M3 4h18M27 20h18" stroke="#c0705a" strokeWidth="2" opacity=".5" />
    </> },
  },
  stone: {
    fill: "#80838c", shade: "#3c3e46", outline: "#2c2e34", cap: [[6, "#2c2e34"], [3, "#c9ccd4"]],
    pattern: { w: 96, h: 72, body: <>
      <path d="M0 1h96M0 37h96M38 1v36M80 1v36M18 37v35M62 37v35" fill="none" stroke="#545862" strokeWidth="2.5" />
      <path d="M4 5h30M42 5h34M22 41h36M66 41h26" stroke="#a3a7b1" strokeWidth="2" opacity=".6" />
    </> },
  },
  wood: {
    fill: "#8a5a34", shade: "#3f2715", outline: "#2e1c0f", cap: [[6, "#2e1c0f"], [3, "#c99560"]],
    pattern: { w: 26, h: 120, body: <>
      <path d="M1 0v120" stroke="#5b3a20" strokeWidth="2.5" />
      <path d="M9 18q3 10 0 22M17 66q-3 12 0 26" fill="none" stroke="#6f4627" strokeWidth="1.5" opacity=".7" />
      <circle cx="6" cy="10" r="1.6" fill="#3a2414" /><circle cx="6" cy="110" r="1.6" fill="#3a2414" />
    </> },
  },
}

// Finds the y coordinate of the highest walkable top edge at a given x (in SVG units), or null if none spans x
function topEdgeYAt(edges: [SurfacePoint, SurfacePoint][], x: number): number | null {
  let best: number | null = null
  for (const [a, b] of edges) {
    const minX = Math.min(a[0], b[0]), maxX = Math.max(a[0], b[0])
    if (x < minX || x > maxX || maxX - minX < 1e-3) continue
    const t = (x - a[0]) / (b[0] - a[0])
    const y = a[1] + (b[1] - a[1]) * t
    if (best === null || y < best) best = y
  }
  return best
}

// Sample points along the top edges for grass overhangs & golden wildflowers
function sampleTopFeatures(edges: [SurfacePoint, SurfacePoint][], w: number) {
  const tufts: { x: number; y: number; s: number; flower: boolean }[] = []
  const step = Math.max(22, Math.min(44, w / 12))
  let acc = step * 0.45, idx = 0
  for (const [a, b] of edges) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 6) continue
    let d = acc
    while (d < len - 6) {
      const t = d / len
      idx++
      tufts.push({
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        s: 0.75 + ((idx * 37) % 10) * 0.055,
        flower: idx % 3 === 1,
      })
      d += step
    }
    acc = Math.max(4, d - len)
  }
  return tufts
}

// Sample organic sponged gouache dabs along the top walkable edges for wet-on-wet paint transitions
function sampleGouacheEdgeDabs(edges: [SurfacePoint, SurfacePoint][], w: number) {
  const dabs: { x: number; y: number; rx: number; ry: number; rot: number; tone: 0 | 1 | 2; o: number }[] = []
  const step = Math.max(12, Math.min(26, w / 22))
  let idx = 0
  for (const [a, b] of edges) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 6) continue
    const nx = -(b[1] - a[1]) / len
    const ny = (b[0] - a[0]) / len
    // Inward direction (down into the painted ridge)
    const inX = ny >= 0 ? nx : -nx
    const inY = ny >= 0 ? ny : -ny
    for (let d = step * 0.35; d < len - 3; d += step) {
      const t = d / len
      const bx = a[0] + (b[0] - a[0]) * t
      const by = a[1] + (b[1] - a[1]) * t
      for (let k = 0; k < 3; k++) {
        idx++
        const h1 = ((idx * 53 + 17) % 100) / 100
        const h2 = ((idx * 97 + 31) % 100) / 100
        const depth = k === 0 ? -2 + h1 * 9 : k === 1 ? 7 + h1 * 18 : 18 + h1 * 26
        const side = (h2 - 0.5) * step * 0.9
        const rx = (k === 0 ? 9 : k === 1 ? 11 : 10) + h1 * 9
        const ry = (k === 0 ? 5.5 : k === 1 ? 6.5 : 6) + h2 * 5.5
        dabs.push({
          x: bx + inX * depth + (b[0] - a[0]) / len * side,
          y: by + inY * depth + (b[1] - a[1]) / len * side,
          rx,
          ry,
          rot: Math.round((h2 - 0.5) * 64),
          tone: k as 0 | 1 | 2,
          o: k === 0 ? 0.72 + h1 * 0.22 : k === 1 ? 0.56 + h1 * 0.28 : 0.36 + h1 * 0.26,
        })
      }
    }
  }
  return dabs
}

export const SurfaceArt = memo(function SurfaceArt({ surface, w, h }: { surface: SurfaceParams; w: number; h: number }) {
  const id = useId()
  const street = isStreetSurface(surface.style) ? surface.style : null
  const look = LOOKS[surface.style as keyof typeof LOOKS] ?? LOOKS.village
  const isIsland = surface.style === "island"
  const isGouache = isGouacheSurface(surface.style)
  const { points, cap, topEdges, tufts, edgeDabs } = useMemo(() => {
    const poly: SurfacePoint[] = surface.points.map(([x, y]) => [(x * w) / 100, (y * h) / 100])
    const edges = surfaceTopEdges(poly)
    return {
      points: poly.map(p => p.join(",")).join(" "),
      cap: edges.map(([a, b]) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`).join(""),
      topEdges: edges,
      tufts: isIsland ? sampleTopFeatures(edges, w) : [],
      edgeDabs: isGouache ? sampleGouacheEdgeDabs(edges, w) : [],
    }
  }, [surface.points, w, h, isIsland, isGouache])

  // Island-specific anchors derived from the actual editable outline
  const islandExtras = useMemo(() => {
    if (!isIsland) return null
    const wfX = w * 0.56
    const wfTop = topEdgeYAt(topEdges, wfX)
    const wfW = Math.max(18, Math.min(54, w * 0.11))
    const bannerA = { x: w * 0.25, y: topEdgeYAt(topEdges, w * 0.25) }
    const bannerB = { x: w * 0.84, y: topEdgeYAt(topEdges, w * 0.84) }
    const bannerW = Math.max(12, Math.min(26, w * 0.052))
    const bannerH = Math.max(58, Math.min(160, h * 0.36))
    return { wfX, wfTop, wfW, bannerA, bannerB, bannerW, bannerH }
  }, [isIsland, topEdges, w, h])

  if (street) return <svg aria-hidden="true" data-surface-style={street} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible"><PavementArt kind={street} points={points} w={w} h={h} rails={surface.rails} /></svg>
  return (
    <svg aria-hidden="true" data-surface-style={surface.style} width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 overflow-visible">
      <defs>
        <pattern id={`${id}p`} patternUnits="userSpaceOnUse" width={look.pattern.w} height={look.pattern.h}>{look.pattern.body}</pattern>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.shade} stopOpacity="0" />
          <stop offset="1" stopColor={look.shade} stopOpacity={isIsland ? ".72" : isGouache ? ".34" : ".55"} />
        </linearGradient>
        {isGouache && (
          <>
            <clipPath id={`${id}gclip`}><polygon points={points} /></clipPath>
            <filter id={`${id}gf`} x="-6%" y="-10%" width="112%" height="120%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.065 0.09" numOctaves={3} seed={surface.style.length * 7} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={7} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </>
        )}
        {isIsland && (
          <>
            <clipPath id={`${id}clip`}><polygon points={points} /></clipPath>
            <linearGradient id={`${id}sun`} x1="0" y1="0" x2="1" y2="0.8">
              <stop offset="0" stopColor="#fff0cf" stopOpacity=".28" />
              <stop offset="0.45" stopColor="#fff0cf" stopOpacity=".04" />
              <stop offset="1" stopColor="#1e2238" stopOpacity=".35" />
            </linearGradient>
            <linearGradient id={`${id}wf`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
              <stop offset="0.22" stopColor="#ccf0ff" stopOpacity=".88" />
              <stop offset="0.78" stopColor="#92d8f8" stopOpacity=".74" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}bn`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d95232" />
              <stop offset="1" stopColor="#9e2c18" />
            </linearGradient>
            <radialGradient id={`${id}mist`} cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#ffffff" stopOpacity=".8" />
              <stop offset="0.55" stopColor="#dcf4ff" stopOpacity=".35" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </>
        )}
      </defs>

      {/* Satellite floating mini-rocks (Avatar style) */}
      {isIsland && surface.floatRocks !== false && (
        <g>
          <g className="patio-island-bob-a">
            <g transform={`translate(${-w * 0.08} ${h * 0.52})`}>
              <polygon points="0,4 16,0 32,5 25,28 15,44 6,24" fill="#6f6a7a" stroke="#2d2a3a" strokeWidth="2" strokeLinejoin="round" />
              <path d="M1 4l15-4 15 5" fill="none" stroke="#6db338" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3l13-3 13 4" fill="none" stroke="#c3ee62" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          <g className="patio-island-bob-b">
            <g transform={`translate(${w * 0.16} ${h * 0.84})`}>
              <polygon points="0,3 11,0 22,4 16,20 10,32 4,18" fill="#5b576a" stroke="#2d2a3a" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M1 3l10-3 10 4" fill="none" stroke="#5b9c30" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
          <g className="patio-island-bob-c">
            <g transform={`translate(${w * 0.94} ${h * 0.42})`}>
              <polygon points="0,4 13,0 26,4 20,24 12,38 5,20" fill="#686375" stroke="#2d2a3a" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M1 4l12-4 12 4" fill="none" stroke="#6cb337" strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </g>
        </g>
      )}

      {/* Main rock or gouache ridge polygon */}
      {isGouache ? (
        <g filter={`url(#${id}gf)`}>
          <polygon points={points} fill={look.fill} />
          <polygon points={points} fill={`url(#${id}p)`} />
          <polygon points={points} fill={`url(#${id}g)`} />
          {look.gouacheDabs && edgeDabs.length > 0 && (
            <g clipPath={`url(#${id}gclip)`}>
              {edgeDabs.map((d, i) => (
                <ellipse key={i} cx={d.x} cy={d.y} rx={d.rx} ry={d.ry} transform={`rotate(${d.rot} ${d.x} ${d.y})`} fill={look.gouacheDabs![d.tone]} opacity={d.o} />
              ))}
            </g>
          )}
        </g>
      ) : (
        <>
          <polygon points={points} fill={look.fill} />
          <polygon points={points} fill={`url(#${id}p)`} />
          {isIsland && <polygon points={points} fill={`url(#${id}sun)`} />}
          <polygon points={points} fill={`url(#${id}g)`} stroke={look.outline} strokeWidth="3" strokeLinejoin="round" />
        </>
      )}

      {/* Hanging vines & roots clinging under the island cliff */}
      {isIsland && (
        <g clipPath={`url(#${id}clip)`} opacity=".62">
          <path d={`M${w * 0.19} ${h * 0.14}q-4 ${h * 0.14} 3 ${h * 0.28}M${w * 0.41} ${h * 0.12}q5 ${h * 0.18} -2 ${h * 0.36}M${w * 0.74} ${h * 0.14}q-4 ${h * 0.16} 4 ${h * 0.32}`}
            fill="none" stroke="#3c5e28" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* Animated waterfall cascading down the cliff face */}
      {isIsland && surface.waterfall !== false && islandExtras && islandExtras.wfTop !== null && (() => {
        const { wfX, wfTop, wfW } = islandExtras
        const topY = wfTop + 2
        const botY = h * 1.08
        const hw = wfW / 2
        return (
          <g>
            {/* Soft blue-white water column */}
            <path d={`M${wfX - hw * 0.72} ${topY} Q${wfX - hw} ${(topY + botY) * 0.5} ${wfX - hw * 1.25} ${botY} L${wfX + hw * 1.25} ${botY} Q${wfX + hw} ${(topY + botY) * 0.5} ${wfX + hw * 0.72} ${topY} Z`}
              fill={`url(#${id}wf)`} />
            {/* Animated shimmering vertical water streams */}
            <g className="patio-island-fall" stroke="#ffffff" strokeLinecap="round" fill="none">
              <path d={`M${wfX - hw * 0.35} ${topY + 4} L${wfX - hw * 0.5} ${botY - 12}`} strokeWidth={Math.max(2, wfW * 0.14)} strokeDasharray="16 14" opacity=".8" />
              <path d={`M${wfX + hw * 0.05} ${topY + 2} L${wfX + hw * 0.08} ${botY - 6}`} strokeWidth={Math.max(2.5, wfW * 0.18)} strokeDasharray="22 12" opacity=".92" />
              <path d={`M${wfX + hw * 0.42} ${topY + 6} L${wfX + hw * 0.56} ${botY - 16}`} strokeWidth={Math.max(1.8, wfW * 0.11)} strokeDasharray="12 16" opacity=".72" />
            </g>
            {/* Crested foam where water spills over the grass ledge */}
            <ellipse cx={wfX} cy={topY + 3} rx={hw * 0.92} ry={5.5} fill="#ffffff" opacity=".92" />
            <ellipse cx={wfX - hw * 0.3} cy={topY + 7} rx={hw * 0.42} ry={3.5} fill="#e6f7ff" opacity=".82" />
            <ellipse cx={wfX + hw * 0.32} cy={topY + 6} rx={hw * 0.38} ry={3.2} fill="#ffffff" opacity=".85" />
            {/* Billowing mist clouds at the base */}
            <ellipse cx={wfX} cy={botY - 10} rx={hw * 2.4} ry={22} fill={`url(#${id}mist)`} />
            <ellipse cx={wfX - hw * 1.1} cy={botY - 4} rx={hw * 1.5} ry={16} fill={`url(#${id}mist)`} />
            <ellipse cx={wfX + hw * 1.1} cy={botY - 6} rx={hw * 1.6} ry={17} fill={`url(#${id}mist)`} />
          </g>
        )
      })()}

      {/* Hanging crimson & gold banners along the cliff rim (as in the Avatar-style reference) */}
      {isIsland && surface.banners !== false && islandExtras && (
        <g>
          {[
            { pt: islandExtras.bannerA, cls: "patio-island-banner-a", scale: 1 },
            { pt: islandExtras.bannerB, cls: "patio-island-banner-b", scale: 0.88 },
          ].map(({ pt, cls, scale }, idx) => {
            if (pt.y === null) return null
            const bw = islandExtras.bannerW * scale
            const bh = islandExtras.bannerH * scale
            const y0 = pt.y + 8
            return (
              <g key={idx} transform={`translate(${pt.x} ${y0})`}>
                {/* Small wooden crossbar mounting the banner to the cliff */}
                <line x1={-bw * 0.72} y1={0} x2={bw * 0.72} y2={0} stroke="#5c3b20" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx={-bw * 0.72} cy={0} r="2.2" fill="#e6b84c" />
                <circle cx={bw * 0.72} cy={0} r="2.2" fill="#e6b84c" />
                <g className={cls}>
                  {/* Banner cloth with slanted swallowtail tip */}
                  <polygon points={`${-bw / 2},1 ${bw / 2},1 ${bw / 2},${bh * 0.82} ${-bw / 2},${bh}`} fill={`url(#${id}bn)`} stroke="#691c0e" strokeWidth="1.2" />
                  {/* Diagonal golden stripe & warm edge trim */}
                  <polygon points={`${-bw / 2},${bh * 0.58} ${bw / 2},${bh * 0.44} ${bw / 2},${bh * 0.51} ${-bw / 2},${bh * 0.65}`} fill="#f5c542" opacity=".92" />
                  <line x1={-bw / 2 + 2.2} y1={2} x2={-bw / 2 + 2.2} y2={bh * 0.94} stroke="#f5c542" strokeWidth="1" opacity=".45" />
                  <line x1={bw / 2 - 2.2} y1={2} x2={bw / 2 - 2.2} y2={bh * 0.8} stroke="#f5c542" strokeWidth="1" opacity=".45" />
                </g>
              </g>
            )
          })}
        </g>
      )}

      {/* Walkable top cap */}
      {cap && (isGouache ? (
        <g filter={`url(#${id}gf)`}>
          {look.cap.map(([width, color], i) => <path key={i} d={cap} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={i === 0 ? 0.85 : 0.94} />)}
        </g>
      ) : (
        look.cap.map(([width, color], i) => <path key={i} d={cap} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />)
      ))}

      {/* Sunlit grass overhangs & golden flowers on floating island top */}
      {isIsland && tufts.length > 0 && (
        <g>
          {tufts.map((t, i) => (
            <g key={i} transform={`translate(${t.x} ${t.y})`}>
              {/* Little hanging grass tuft */}
              <path d={`M${-6 * t.s} 3 Q${-2 * t.s} ${13 * t.s} ${1 * t.s} ${11 * t.s} Q${4 * t.s} ${15 * t.s} ${7 * t.s} 3 Z`} fill="#468928" />
              <path d={`M${-4 * t.s} 1 Q0 ${8 * t.s} ${4 * t.s} 1`} fill="none" stroke="#9be048" strokeWidth="2.2" strokeLinecap="round" />
              {t.flower && (
                <>
                  <circle cx={-3 * t.s} cy={-5 * t.s} r={2.8 * t.s} fill="#ffd94a" />
                  <circle cx={2.5 * t.s} cy={-6.5 * t.s} r={2.2 * t.s} fill="#ffe97d" />
                  <circle cx={-3 * t.s} cy={-5 * t.s} r={1.1 * t.s} fill="#fff7cc" />
                </>
              )}
            </g>
          ))}
        </g>
      )}
    </svg>
  )
})

// Lightweight GPU/CSS animations for floating-island waterfall, banners and bobbing satellite rocks
export function IslandStyles() {
  return (
    <style>{`
      @keyframes patio-island-fall { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -68; } }
      @keyframes patio-island-bob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-9px); } }
      @keyframes patio-island-banner { 0%, 100% { transform: skewX(0deg) rotate(0deg); } 50% { transform: skewX(3.5deg) rotate(-2.2deg); } }
      .patio-island-fall { animation: patio-island-fall 1.15s linear infinite; }
      .patio-island-bob-a { animation: patio-island-bob 5.4s ease-in-out infinite; }
      .patio-island-bob-b { animation: patio-island-bob 6.8s ease-in-out -2.1s infinite; }
      .patio-island-bob-c { animation: patio-island-bob 6.1s ease-in-out -3.7s infinite; }
      .patio-island-banner-a { transform-origin: 0px 0px; animation: patio-island-banner 4.2s ease-in-out infinite; }
      .patio-island-banner-b { transform-origin: 0px 0px; animation: patio-island-banner 4.9s ease-in-out -1.8s infinite; }
      @media (prefers-reduced-motion: reduce) {
        .patio-island-fall, .patio-island-bob-a, .patio-island-bob-b, .patio-island-bob-c, .patio-island-banner-a, .patio-island-banner-b { animation: none; }
      }
    `}</style>
  )
}
