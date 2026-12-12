"use client"

// SVG art of the Catavento solar (lib/pigchicken/windmill.ts): tapered sunlit tower with bronze bands, mechanical base
// with a side walkway and glowing translucent veined leaf-blades spinning smoothly on the GPU around the hub center.
import { memo, useId } from "react"
import { WINDMILL_BLADE_COLORS, WINDMILL_TOWER_COLORS, type WindmillParams } from "@/lib/pigchicken/windmill"

const HUB_X = 140
const HUB_Y = 144

// One ornate translucent leaf-petal blade pointing straight up from (0, 0), rotated per blade around the hub
function LeafBlade({ angle, gradId, sheenId, col }: {
  angle: number
  gradId: string
  sheenId: string
  col: (typeof WINDMILL_BLADE_COLORS)["gold"]
}) {
  return (
    <g transform={`rotate(${angle})`}>
      {/* Dark bronze stalk connecting hub to petal base */}
      <rect x="-4.5" y="-26" width="9" height="19" rx="2" fill={col.frame} stroke="#231911" strokeWidth="1.2" />
      <rect x="-6.5" y="-22" width="13" height="3.5" rx="1" fill="#d4a348" stroke="#473214" strokeWidth="0.9" />

      {/* Outer translucent leaf membrane */}
      <path
        d="M0 -20 C-29 -48 -35 -98 0 -138 C35 -98 29 -48 0 -20 Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.9"
      />
      {/* Left half warm solar sheen for 3D sail camber */}
      <path
        d="M0 -21 C-27 -49 -33 -97 0 -136 Z"
        fill={`url(#${sheenId})`}
        fillOpacity="0.4"
      />

      {/* Inner structural ribs (leaf venation grid like the reference solar sails) */}
      <g stroke={col.frame} strokeOpacity="0.52" strokeWidth="1.35" fill="none" strokeLinecap="round">
        {/* Lateral curved leaf veins */}
        <path d="M0 -36 Q-10 -42 -15 -49 M0 -36 Q10 -42 15 -49" />
        <path d="M0 -54 Q-15 -61 -22 -70 M0 -54 Q15 -61 22 -70" />
        <path d="M0 -74 Q-17 -82 -24 -92 M0 -74 Q17 -82 24 -92" />
        <path d="M0 -94 Q-14 -102 -19 -111 M0 -94 Q14 -102 19 -111" />
        <path d="M0 -113 Q-8 -119 -11 -125 M0 -113 Q8 -119 11 -125" />
        {/* Longitudinal solar-panel ribs inside the sail */}
        <path d="M-8 -30 Q-17 -75 -7 -124" strokeOpacity="0.34" strokeWidth="1" />
        <path d="M8 -30 Q17 -75 7 -124" strokeOpacity="0.34" strokeWidth="1" />
      </g>

      {/* Luminous inner highlight along the veins */}
      <g stroke={col.vein} strokeOpacity="0.58" strokeWidth="1" fill="none" strokeLinecap="round">
        <path d="M0 -52 Q-14 -59 -20 -68 M0 -72 Q-16 -80 -22 -90 M0 -92 Q-13 -100 -17 -109" />
        <path d="M0 -24 C-24 -50 -29 -95 0 -132 C29 -95 24 -50 0 -24 Z" strokeWidth="1.4" strokeOpacity="0.55" />
      </g>

      {/* Sturdy metallic frame & central spine */}
      <path
        d="M0 -20 C-29 -48 -35 -98 0 -138 C35 -98 29 -48 0 -20 Z"
        fill="none"
        stroke={col.frame}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M0 -20 L0 -136" stroke={col.frame} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M-1 -24 L-1 -132" stroke={col.vein} strokeWidth="0.9" strokeOpacity="0.5" strokeLinecap="round" />
    </g>
  )
}

export const WindmillArt = memo(function WindmillArt({ windmill, still = false }: { windmill: WindmillParams; still?: boolean }) {
  const id = useId()
  const bc = WINDMILL_BLADE_COLORS[windmill.bladeStyle] ?? WINDMILL_BLADE_COLORS.gold
  const tc = WINDMILL_TOWER_COLORS[windmill.towerStyle] ?? WINDMILL_TOWER_COLORS.ivory
  const absSpeed = Math.abs(windmill.speed)
  const spinSec = absSpeed > 0.1 ? 360 / absSpeed : 0
  const reverse = windmill.speed < 0
  const blades = Math.max(2, Math.min(6, Math.round(windmill.blades)))
  // With 3 blades, start at 26 deg so the silhouette matches the iconic reference pose
  const startAngle = blades === 3 ? 26 : 0

  return (
    <svg
      aria-hidden="true"
      data-windmill-blades={blades}
      viewBox="0 0 280 360"
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 size-full overflow-visible"
    >
      <defs>
        <linearGradient id={`${id}tw`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tc.light} />
          <stop offset="0.48" stopColor={tc.mid} />
          <stop offset="1" stopColor={tc.shadow} />
        </linearGradient>
        <linearGradient id={`${id}bd`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tc.band} />
          <stop offset="0.4" stopColor="#f5d57a" />
          <stop offset="1" stopColor={tc.bandDark} />
        </linearGradient>
        <linearGradient id={`${id}bl`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={bc.deep} />
          <stop offset="0.42" stopColor={bc.mid} />
          <stop offset="1" stopColor={bc.light} />
        </linearGradient>
        <linearGradient id={`${id}sh`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}hb`} cx="35%" cy="35%" r="65%">
          <stop offset="0" stopColor="#ffe599" />
          <stop offset="0.55" stopColor={tc.band} />
          <stop offset="1" stopColor={tc.bandDark} />
        </radialGradient>
      </defs>

      {/* Small mechanical side railing / platform on the right of the base (as in the reference image) */}
      <g stroke={tc.outline} strokeWidth="1.8" strokeLinecap="round">
        <rect x="172" y="330" width="38" height="7" rx="2" fill={tc.base} />
        <line x1="178" y1="330" x2="178" y2="314" />
        <line x1="191" y1="330" x2="191" y2="314" />
        <line x1="204" y1="330" x2="204" y2="314" />
        <line x1="175" y1="314" x2="207" y2="314" stroke={tc.band} strokeWidth="2.2" />
        <line x1="176" y1="322" x2="206" y2="322" strokeWidth="1.2" opacity=".7" />
        {/* Little upright gear mast */}
        <line x1="197" y1="330" x2="197" y2="300" strokeWidth="2.2" />
        <circle cx="197" cy="298" r="3.5" fill={tc.band} />
      </g>

      {/* Grounded stone & iron pedestal base */}
      <g>
        <path d="M98 354 L106 318 L174 318 L182 354 Z" fill={tc.base} stroke={tc.outline} strokeWidth="2.4" strokeLinejoin="round" />
        {/* Side buttress struts */}
        <path d="M104 354 L112 318 L120 318 L116 354 Z" fill="#4f4a48" stroke={tc.outline} strokeWidth="1.5" />
        <path d="M164 354 L160 318 L168 318 L176 354 Z" fill="#3d3a3d" stroke={tc.outline} strokeWidth="1.5" />
        {/* Foundation plinth */}
        <rect x="92" y="348" width="96" height="10" rx="3" fill="#423d3c" stroke={tc.outline} strokeWidth="2" />
        {/* Arched doorway & glowing side portholes */}
        <path d="M132 348 V332 A8 8 0 0 1 148 332 V348 Z" fill="#231f24" stroke={tc.band} strokeWidth="1.6" />
        <circle cx="120" cy="336" r="3.4" fill="#ffd97d" stroke={tc.outline} strokeWidth="1.3" />
        <circle cx="160" cy="336" r="3.4" fill="#ffd97d" stroke={tc.outline} strokeWidth="1.3" />
      </g>

      {/* Slender tapered tower body */}
      <g>
        <path
          d="M126 154 L111 318 L169 318 L154 154 Z"
          fill={`url(#${id}tw)`}
          stroke={tc.outline}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Subtle vertical architectural panel seams */}
        <line x1="133" y1="158" x2="127" y2="316" stroke={tc.outline} strokeWidth="1" opacity=".18" />
        <line x1="147" y1="158" x2="153" y2="316" stroke={tc.outline} strokeWidth="1" opacity=".24" />
        {/* Warm window slits along the shaft */}
        <rect x="137.5" y="218" width="5" height="14" rx="2.5" fill="#3a3335" stroke={tc.band} strokeWidth="1" />
        <rect x="137" y="284" width="6" height="16" rx="3" fill="#3a3335" stroke={tc.band} strokeWidth="1" />

        {/* Ornate golden/bronze metallic bands wrapping the tower */}
        <path d="M114.5 270 L165.5 270 L166.5 279 L113.5 279 Z" fill={`url(#${id}bd)`} stroke={tc.outline} strokeWidth="1.6" />
        <path d="M123.5 174 L156.5 174 L157.5 182 L122.5 182 Z" fill={`url(#${id}bd)`} stroke={tc.outline} strokeWidth="1.6" />
        <path d="M108 313 L172 313 L173 321 L107 321 Z" fill={`url(#${id}bd)`} stroke={tc.outline} strokeWidth="1.8" />
        {/* Top mechanical collar under nacelle */}
        <rect x="122" y="148" width="36" height="11" rx="3" fill={tc.base} stroke={tc.outline} strokeWidth="1.8" />
      </g>

      {/* Rotating leaf-blade rotor centered cleanly at (HUB_X, HUB_Y) */}
      <g transform={`translate(${HUB_X} ${HUB_Y})`}>
        <g
          className={!still && spinSec > 0 ? (reverse ? "patio-windmill-spin-ccw" : "patio-windmill-spin") : undefined}
          style={!still && spinSec > 0 ? { animationDuration: `${spinSec.toFixed(2)}s` } : undefined}
        >
          {Array.from({ length: blades }, (_, i) => (
            <LeafBlade
              key={i}
              angle={startAngle + (i * 360) / blades}
              gradId={`${id}bl`}
              sheenId={`${id}sh`}
              col={bc}
            />
          ))}
        </g>

        {/* Central bronze & iron hub cap in front of the blades */}
        <circle r="19" fill="#3d3228" stroke="#1e1712" strokeWidth="2.4" />
        <circle r="14.5" fill={`url(#${id}hb)`} stroke="#4a3314" strokeWidth="1.6" />
        {/* Decorative bronze bolts around the hub ring */}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i * Math.PI) / 3
          return <circle key={i} cx={Math.cos(a) * 11.2} cy={Math.sin(a) * 11.2} r="1.4" fill="#4a3314" />
        })}
        <circle r="7.5" fill="#2d231b" stroke="#f5d47a" strokeWidth="1.5" />
        <circle cx="-1.8" cy="-1.8" r="2.6" fill="#fff3c4" opacity=".8" />
      </g>
    </svg>
  )
})

// Pure GPU rotation keyframes around (0, 0) inside the hub-translated group
export function WindmillStyles() {
  return (
    <style>{`
      @keyframes patio-windmill-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes patio-windmill-spin-ccw { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      .patio-windmill-spin { transform-origin: 0px 0px; animation: patio-windmill-spin 20s linear infinite; will-change: transform; }
      .patio-windmill-spin-ccw { transform-origin: 0px 0px; animation: patio-windmill-spin-ccw 20s linear infinite; will-change: transform; }
      @media (prefers-reduced-motion: reduce) {
        .patio-windmill-spin, .patio-windmill-spin-ccw { animation: none; }
      }
    `}</style>
  )
}
