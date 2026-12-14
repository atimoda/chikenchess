"use client"

// SVG art of the Farol (lib/pigchicken/lighthouse.ts): tapered red-and-cream 5-stripe coastal tower on a dark stone
// plinth, cantilevered dark-navy gallery with arched railing, glowing 3-bay lantern room, domed cupola with ball
// finial, and a GPU-composited 3D-projected rotating light beam with synchronized front-facing Fresnel flash.
import { memo, useId } from "react"
import { lighthouseBeamMetrics, type LighthouseParams } from "@/lib/pigchicken/lighthouse"

const LANTERN_X = 100
const LANTERN_Y = 83

// Tower structure (affected by the scene's sky light / contraluz filter when placed in the Pátio)
export const LighthouseTowerSvg = memo(function LighthouseTowerSvg({ lighthouse }: { lighthouse: LighthouseParams }) {
  const id = useId()
  const m = lighthouseBeamMetrics(lighthouse.intensity)

  return (
    <svg
      aria-hidden="true"
      data-lighthouse-intensity={lighthouse.intensity}
      data-lighthouse-speed={lighthouse.speed}
      viewBox="0 0 200 360"
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 size-full overflow-visible"
    >
      <defs>
        <clipPath id={`${id}twc`}>
          <path d="M64 132 L136 132 L160 342 L40 342 Z" />
        </clipPath>
        {/* Cylindrical lighting across the red-and-cream stripes */}
        <linearGradient id={`${id}cyl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="0.28" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="0.54" stopColor="#000000" stopOpacity="0" />
          <stop offset="0.82" stopColor="#0a1224" stopOpacity="0.24" />
          <stop offset="1" stopColor="#060c1a" stopOpacity="0.46" />
        </linearGradient>
        {/* Shadow cast by the cantilevered gallery deck onto the top red stripe */}
        <linearGradient id={`${id}shd`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070e1c" stopOpacity="0.58" />
          <stop offset="1" stopColor="#070e1c" stopOpacity="0" />
        </linearGradient>
        {/* Dark coastal navy metal for dome, gallery and base */}
        <linearGradient id={`${id}nvy`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b2d47" />
          <stop offset="0.38" stopColor="#112036" />
          <stop offset="1" stopColor="#081120" />
        </linearGradient>
        {/* Glowing warm yellow glass inside the lantern room */}
        <radialGradient id={`${id}gls`} cx="50%" cy="48%" r="60%">
          <stop offset="0" stopColor="#fffef0" />
          <stop offset="0.45" stopColor="#ffe96b" />
          <stop offset="1" stopColor="#f2b829" />
        </radialGradient>
        {/* Dim unlit twilight glass when intensity is 0 */}
        <linearGradient id={`${id}off`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c415e" />
          <stop offset="0.45" stopColor="#1d2d44" />
          <stop offset="1" stopColor="#121d2e" />
        </linearGradient>
      </defs>

      {/* Compact stepped dark-navy coastal stone plinth */}
      <g>
        <path d="M35 339 L165 339 L169 349 L31 349 Z" fill={`url(#${id}nvy)`} stroke="#070e1a" strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="38" y1="341" x2="162" y2="341" stroke="#314b6e" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M25 348 L175 348 L180 359 L20 359 Z" fill="#0b1526" stroke="#060c17" strokeWidth="2" strokeLinejoin="round" />
      </g>

      {/* Tapered 5-stripe tower body (Red · Cream · Red · Cream · Red) */}
      <g clipPath={`url(#${id}twc)`}>
        <rect x="38" y="132" width="124" height="42" fill="#e03217" />
        <rect x="38" y="174" width="124" height="42" fill="#fbf0d6" />
        <rect x="38" y="216" width="124" height="42" fill="#e03217" />
        <rect x="38" y="258" width="124" height="42" fill="#fbf0d6" />
        <rect x="38" y="300" width="124" height="42" fill="#e03217" />
        {/* Cylindrical volume shading & under-gallery shadow */}
        <rect x="38" y="132" width="124" height="210" fill={`url(#${id}cyl)`} />
        <rect x="38" y="132" width="124" height="16" fill={`url(#${id}shd)`} />
      </g>
      <path d="M64 132 L136 132 L160 342 L40 342 Z" fill="none" stroke="#091324" strokeWidth="2.4" strokeLinejoin="round" />

      {/* Lantern room glass chamber */}
      <rect x="70" y="64" width="60" height="50" fill={`url(#${id}off)`} />
      {m.on && (
        <g opacity={m.glassGlow}>
          <rect x="70" y="64" width="60" height="50" fill={`url(#${id}gls)`} />
          {/* Inner optical Fresnel lens core highlight */}
          <rect x="93" y="70" width="14" height="36" rx="6" fill="#ffffff" opacity="0.6" />
        </g>
      )}
      {/* Lantern vertical mullions (3 glass bays like the reference lighthouse) */}
      <g fill="#0c1729">
        <rect x="68" y="63" width="4.4" height="51" />
        <rect x="87.5" y="63" width="3.2" height="51" />
        <rect x="109.3" y="63" width="3.2" height="51" />
        <rect x="127.6" y="63" width="4.4" height="51" />
        <rect x="68" y="62.5" width="64" height="4" />
        <rect x="67" y="110" width="66" height="4.5" />
      </g>

      {/* Cantilevered gallery deck & tapered under-corbel */}
      <g>
        <path d="M56 121 L144 121 L136 133 L64 133 Z" fill="#0b1526" stroke="#070e1a" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="49" y="113" width="102" height="10" rx="4" fill={`url(#${id}nvy)`} stroke="#070e1a" strokeWidth="2" />
        <line x1="53" y1="115" x2="147" y2="115" stroke={m.on ? "#ffe88c" : "#3a557a"} strokeOpacity={m.on ? 0.55 * m.glassGlow : 0.35} strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Arched gallery railing / balustrade in front of the lower lantern */}
      <g stroke="#0c182b" strokeLinecap="round" fill="none">
        {/* Top curved handrail & subtle mid-rail */}
        <path d="M52 99 Q100 94 148 99" strokeWidth="3.2" />
        <path d="M54 106 Q100 102 146 106" strokeWidth="1.5" />
        {/* Evenly spaced vertical balusters */}
        <line x1="52" y1="96" x2="52" y2="114" strokeWidth="3.4" />
        <line x1="62" y1="98.2" x2="62" y2="114" strokeWidth="2.1" />
        <line x1="72" y1="97.3" x2="72" y2="114" strokeWidth="2.1" />
        <line x1="82" y1="96.7" x2="82" y2="114" strokeWidth="2.1" />
        <line x1="91" y1="96.4" x2="91" y2="114" strokeWidth="2.1" />
        <line x1="100" y1="96.2" x2="100" y2="114" strokeWidth="2.2" />
        <line x1="109" y1="96.4" x2="109" y2="114" strokeWidth="2.1" />
        <line x1="118" y1="96.7" x2="118" y2="114" strokeWidth="2.1" />
        <line x1="128" y1="97.3" x2="128" y2="114" strokeWidth="2.1" />
        <line x1="138" y1="98.2" x2="138" y2="114" strokeWidth="2.1" />
        <line x1="148" y1="96" x2="148" y2="114" strokeWidth="3.4" />
        {/* End post caps */}
        <circle cx="52" cy="95.5" r="2.6" fill="#0e1b2e" stroke="none" />
        <circle cx="148" cy="95.5" r="2.6" fill="#0e1b2e" stroke="none" />
      </g>

      {/* Cupola / Dome roof, overhanging eave rim and ball finial */}
      <g>
        <path d="M60 64 Q100 60 140 64 L137 56 Q100 52 63 56 Z" fill={`url(#${id}nvy)`} stroke="#070e1a" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M65 57 C65 31 81 23 100 23 C119 23 135 31 135 57 Z" fill={`url(#${id}nvy)`} stroke="#070e1a" strokeWidth="2" strokeLinejoin="round" />
        {/* Subtle rim highlight on dome so it reads clearly against dark night skies */}
        <path d="M74 49 C77 36 85 29 96 27.5" fill="none" stroke="#456691" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="93" y="19" width="14" height="5.5" rx="2.4" fill="#0e1b2e" stroke="#070e1a" strokeWidth="1.4" />
        <circle cx="100" cy="15.5" r="5" fill="#0e1b2e" stroke="#070e1a" strokeWidth="1.6" />
        <circle cx="98.3" cy="14" r="1.4" fill="#4f74a3" opacity="0.55" />
      </g>
    </svg>
  )
})

// Luminous rotating light beam, ambient lantern halo and front-facing Fresnel flash.
// Drawn outside the sky's contraluz darkening filter in the Pátio so the beacon blazes vividly at night.
export const LighthouseBeamSvg = memo(function LighthouseBeamSvg({
  lighthouse,
  still = false,
  beamScale = 1,
}: {
  lighthouse: LighthouseParams
  still?: boolean
  beamScale?: number
}) {
  const id = useId()
  const m = lighthouseBeamMetrics(lighthouse.intensity)
  if (!m.on) return null

  const absSpeed = Math.abs(lighthouse.speed)
  const spinSec = absSpeed > 0.1 ? 360 / absSpeed : 0
  const reverse = lighthouse.speed < 0
  const animated = !still && spinSec > 0
  const animStyle = animated
    ? { animationDuration: `${spinSec.toFixed(2)}s`, animationDirection: reverse ? ("reverse" as const) : ("normal" as const) }
    : undefined
  const reach = m.reachScale * beamScale

  return (
    <svg
      aria-hidden="true"
      data-lighthouse-beam="on"
      viewBox="0 0 200 360"
      preserveAspectRatio="xMidYMax meet"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <defs>
        {/* Warm golden circular lantern aura */}
        <radialGradient id={`${id}hl`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fffbe0" stopOpacity="0.88" />
          <stop offset="0.28" stopColor="#ffe46b" stopOpacity="0.44" />
          <stop offset="0.62" stopColor="#ffb838" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffa228" stopOpacity="0" />
        </radialGradient>
        {/* Bright front-facing Fresnel lens flash when the beam sweeps past the viewer */}
        <radialGradient id={`${id}fl`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="0.24" stopColor="#fff7ba" stopOpacity="0.78" />
          <stop offset="0.56" stopColor="#ffdb52" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffb326" stopOpacity="0" />
        </radialGradient>
        {/* Wide soft atmospheric scatter cone */}
        <linearGradient id={`${id}bw`} x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0" stopColor="#fff39e" stopOpacity="0.34" />
          <stop offset="0.45" stopColor="#ffdb58" stopOpacity="0.16" />
          <stop offset="0.82" stopColor="#ffb838" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffa028" stopOpacity="0" />
        </linearGradient>
        {/* Main golden sweeping beam cone (matches the iconic silhouette of the reference image) */}
        <linearGradient id={`${id}bm`} x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0" stopColor="#fffde0" stopOpacity="0.92" />
          <stop offset="0.28" stopColor="#ffea6e" stopOpacity="0.72" />
          <stop offset="0.68" stopColor="#ffc83d" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffa828" stopOpacity="0" />
        </linearGradient>
        {/* Concentrated white-gold Fresnel core near the lens */}
        <linearGradient id={`${id}bc`} x1="0" y1="0" x2="1" y2="0.08">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#fff8bd" stopOpacity="0.62" />
          <stop offset="1" stopColor="#ffe266" stopOpacity="0" />
        </linearGradient>
        {/* Luminous lantern pane boost (keeps the glass glowing vividly even under heavy night contraluz) */}
        <radialGradient id={`${id}gl`} cx="50%" cy="48%" r="58%">
          <stop offset="0" stopColor="#fffff2" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#ffe869" stopOpacity="0.72" />
          <stop offset="1" stopColor="#ffbe33" stopOpacity="0.25" />
        </radialGradient>
        {/* Horizontal anamorphic glint for the Fresnel flash */}
        <linearGradient id={`${id}glt`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff7bf" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff7bf" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Warm ambient aura radiating around the lantern room */}
      <circle
        cx={LANTERN_X}
        cy={LANTERN_Y}
        r={92 * (0.85 + 0.25 * m.reachScale)}
        fill={`url(#${id}hl)`}
        opacity={m.haloOpacity}
      />

      {/* Un-dimmed glowing lantern panes above the arched railing (keeps railing crisp in silhouette) */}
      <g opacity={m.glassGlow * 0.85}>
        <rect x="72.4" y="66.5" width="15.1" height="30.5" fill={`url(#${id}gl)`} />
        <rect x="90.7" y="66.5" width="18.6" height="29.5" fill={`url(#${id}gl)`} />
        <rect x="112.5" y="66.5" width="15.1" height="30.5" fill={`url(#${id}gl)`} />
      </g>

      {/* Rotating 3D-projected volumetric light cone centered at the Fresnel lens */}
      <g transform={`translate(${LANTERN_X} ${LANTERN_Y})`}>
        <g opacity={m.beamOpacity}>
          <g className={animated ? "patio-lighthouse-sweep" : undefined} style={animStyle}>
            <g transform={`scale(${reach.toFixed(3)} 1)`}>
              {/* Outer atmospheric scatter skirt for soft feathered edges */}
              <path d="M0 -21 L640 -96 L640 198 L0 21 Z" fill={`url(#${id}bw)`} />
              {/* Primary golden volumetric cone (slightly angled downward toward the horizon) */}
              <path d="M0 -15 L590 -46 L590 144 L0 15 Z" fill={`url(#${id}bm)`} />
              {/* Concentrated inner core beam */}
              <path d="M0 -9 L360 -16 L360 72 L0 9 Z" fill={`url(#${id}bc)`} opacity={m.coreOpacity} />
            </g>
          </g>
        </g>

        {/* Synchronized front-facing Fresnel lens flare (blooms when beam sweeps past the viewer) */}
        <g opacity={m.flashOpacity}>
          <g className={animated ? "patio-lighthouse-flash" : undefined} style={animStyle}>
            <circle cx="0" cy="0" r="64" fill={`url(#${id}fl)`} opacity={animated ? 1 : 0.34} />
            <ellipse cx="0" cy="0" rx="54" ry="4.5" fill={`url(#${id}glt)`} opacity={animated ? 0.72 : 0.2} />
          </g>
        </g>
      </g>
    </svg>
  )
})

// Combined art (tower + optional beam) used in previews, thumbnails and drag ghosts
export const LighthouseArt = memo(function LighthouseArt({
  lighthouse,
  still = false,
  showBeam = true,
  beamScale = 1,
}: {
  lighthouse: LighthouseParams
  still?: boolean
  showBeam?: boolean
  beamScale?: number
}) {
  return (
    <>
      <LighthouseTowerSvg lighthouse={lighthouse} />
      {showBeam && <LighthouseBeamSvg lighthouse={lighthouse} still={still} beamScale={beamScale} />}
    </>
  )
})

// Pure GPU keyframes for 3D-projected horizontal lighthouse sweep (24-step cosine curve) and synchronized front flash.
// Both animations share front=25% and back=75%, so animation-direction: reverse stays 100% locked in phase.
export function LighthouseStyles() {
  return (
    <style>{`
      @keyframes patio-lighthouse-sweep {
        0%      { transform: scaleX(1);      opacity: 0.94; }
        4.17%   { transform: scaleX(0.966);  opacity: 0.96; }
        8.33%   { transform: scaleX(0.866);  opacity: 0.99; }
        12.5%   { transform: scaleX(0.707);  opacity: 1; }
        16.67%  { transform: scaleX(0.5);    opacity: 0.98; }
        20.83%  { transform: scaleX(0.259);  opacity: 0.86; }
        25%     { transform: scaleX(0.001);  opacity: 0.35; }
        29.17%  { transform: scaleX(-0.259); opacity: 0.86; }
        33.33%  { transform: scaleX(-0.5);   opacity: 0.98; }
        37.5%   { transform: scaleX(-0.707); opacity: 1; }
        41.67%  { transform: scaleX(-0.866); opacity: 0.99; }
        45.83%  { transform: scaleX(-0.966); opacity: 0.96; }
        50%     { transform: scaleX(-1);     opacity: 0.94; }
        54.17%  { transform: scaleX(-0.966); opacity: 0.84; }
        58.33%  { transform: scaleX(-0.866); opacity: 0.72; }
        62.5%   { transform: scaleX(-0.707); opacity: 0.56; }
        66.67%  { transform: scaleX(-0.5);   opacity: 0.4; }
        70.83%  { transform: scaleX(-0.259); opacity: 0.24; }
        75%     { transform: scaleX(-0.001); opacity: 0.12; }
        79.17%  { transform: scaleX(0.259);  opacity: 0.24; }
        83.33%  { transform: scaleX(0.5);    opacity: 0.4; }
        87.5%   { transform: scaleX(0.707);  opacity: 0.56; }
        91.67%  { transform: scaleX(0.866);  opacity: 0.72; }
        95.83%  { transform: scaleX(0.966);  opacity: 0.84; }
        100%    { transform: scaleX(1);      opacity: 0.94; }
      }
      @keyframes patio-lighthouse-flash {
        0%      { transform: scale(0.58); opacity: 0.2; }
        12.5%   { transform: scale(0.72); opacity: 0.4; }
        18.75%  { transform: scale(0.96); opacity: 0.75; }
        25%     { transform: scale(1.26); opacity: 1; }
        31.25%  { transform: scale(0.96); opacity: 0.75; }
        37.5%   { transform: scale(0.72); opacity: 0.4; }
        50%     { transform: scale(0.58); opacity: 0.2; }
        75%     { transform: scale(0.44); opacity: 0.06; }
        100%    { transform: scale(0.58); opacity: 0.2; }
      }
      .patio-lighthouse-sweep { transform-origin: 0px 0px; animation: patio-lighthouse-sweep 8s linear infinite; will-change: transform, opacity; }
      .patio-lighthouse-flash { transform-origin: 0px 0px; animation: patio-lighthouse-flash 8s linear infinite; will-change: transform, opacity; }
      @media (prefers-reduced-motion: reduce) {
        .patio-lighthouse-sweep, .patio-lighthouse-flash { animation: none; }
      }
    `}</style>
  )
}
