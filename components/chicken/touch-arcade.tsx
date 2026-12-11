"use client"

// Skeuomorphic fightstick visuals (default) and translucent fallback for mobile touch controls.
// Shared by the movement stick + run/brood/jump buttons (chicken-layer.tsx) and the Pátio's
// aim/fire stick + punch/throw/wheel/grab buttons (parquinho.tsx).
import { useId, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"

export type ArcadeButtonTone = "run" | "down" | "jump" | "melee" | "throw" | "wheel" | "grab" | "equip"
export type ArcadeStickTone = "move" | "aim"

type CapPalette = { hi: string; mid: string; lo: string; tr: string; trDown: string }

const BUTTON_PALETTES: Record<ArcadeButtonTone, CapPalette> = {
  run: { hi: "#93c5fd", mid: "#2563eb", lo: "#1e3a8a", tr: "border-white/30 bg-white/12 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  down: { hi: "#fde68a", mid: "#f59e0b", lo: "#b45309", tr: "border-white/30 bg-white/12 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  jump: { hi: "#86efac", mid: "#16a34a", lo: "#14532d", tr: "border-white/30 bg-white/12 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  melee: { hi: "#fca5a5", mid: "#ef4444", lo: "#991b1b", tr: "border-white/30 bg-white/10 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  throw: { hi: "#d8b4fe", mid: "#9333ea", lo: "#581c87", tr: "border-white/30 bg-white/10 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  wheel: { hi: "#cbd5e1", mid: "#64748b", lo: "#334155", tr: "border-white/30 bg-white/10 text-white/80", trDown: "border-white/70 bg-white/35 text-white/80" },
  grab: { hi: "#67e8f9", mid: "#06b6d4", lo: "#0e7490", tr: "border-[#4cc9f0] bg-[#4cc9f0]/20 text-white", trDown: "border-white/70 bg-white/35 text-white" },
  equip: { hi: "#e2e8f0", mid: "#94a3b8", lo: "#475569", tr: "border-[#9aa0a8] bg-[#9aa0a8]/20 text-white", trDown: "border-white/70 bg-white/35 text-white" },
}

const STICK_PALETTES: Record<ArcadeStickTone, { hi: string; mid: string; lo: string; trBorder: string }> = {
  move: { hi: "#ff7a84", mid: "#dc2626", lo: "#7f1d1d", trBorder: "border-white/30" },
  aim: { hi: "#fde68a", mid: "#eab308", lo: "#854d0e", trBorder: "border-[#ffd166]/50" },
}

type PadHandler = (e: ReactPointerEvent<HTMLButtonElement>) => void

export function ArcadeButton({
  label,
  size,
  tone,
  down,
  translucent,
  textButton = false,
  buttonRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  children,
}: {
  label: string
  size: number
  tone: ArcadeButtonTone
  down: boolean
  translucent: boolean
  textButton?: boolean
  buttonRef?: (el: HTMLButtonElement | null) => void
  onPointerDown: PadHandler
  onPointerMove?: PadHandler
  onPointerUp: PadHandler
  onPointerCancel: PadHandler
  onLostPointerCapture: PadHandler
  children: ReactNode
}) {
  const p = BUTTON_PALETTES[tone]

  if (translucent) {
    return (
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-pressed={down}
        className={`pointer-events-auto relative flex shrink-0 items-center justify-center rounded-full border-2 backdrop-blur-[2px] transition-colors ${textButton ? "font-mono text-[9px] uppercase" : ""} ${down ? p.trDown : p.tr}`}
        style={{ width: size, height: size, touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onLostPointerCapture}
        onContextMenu={e => e.preventDefault()}
      >
        {children}
      </button>
    )
  }

  const vars = { "--arc-hi": p.hi, "--arc-mid": p.mid, "--arc-lo": p.lo } as CSSProperties
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      aria-pressed={down}
      className="touch-arc-btn pointer-events-auto relative flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, touchAction: "none", ...vars }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      onContextMenu={e => e.preventDefault()}
    >
      <span className="touch-arc-well pointer-events-none relative flex h-full w-full items-center justify-center rounded-full">
        <span className={`touch-arc-cap relative flex h-full w-full items-center justify-center overflow-hidden rounded-full ${textButton ? "font-mono text-[9px] font-bold uppercase tracking-tight" : ""}`}>
          {children}
        </span>
      </span>
    </button>
  )
}

export function arcadeStickContainerClass(tone: ArcadeStickTone, translucent: boolean) {
  if (translucent) return `pointer-events-auto rounded-full border-2 ${STICK_PALETTES[tone].trBorder} bg-white/10 backdrop-blur-[2px]`
  return "pointer-events-auto rounded-full"
}

export function ArcadeStickVisual({
  knob,
  tone,
  translucent,
  size = 112,
  knobSize = 48,
  fireAt,
}: {
  knob: { x: number; y: number }
  tone: ArcadeStickTone
  translucent: boolean
  size?: number
  knobSize?: number
  fireAt?: number
}) {
  const gradId = useId()

  if (translucent) {
    return (
      <>
        {fireAt !== undefined && (
          <div
            className="pointer-events-none absolute rounded-full border-2 border-white/40"
            style={{ inset: (size - size * fireAt) / 2 - 4, opacity: 0.35 }}
          />
        )}
        <div
          className="pointer-events-none absolute rounded-full border-2 border-white/50 bg-white/30"
          style={{ width: knobSize, height: knobSize, left: (size - knobSize) / 2 + knob.x, top: (size - knobSize) / 2 + knob.y }}
        />
      </>
    )
  }

  const p = STICK_PALETTES[tone]
  const cx = size / 2
  const cy = size / 2
  // 3/4 perspective: small base sits slightly lower than centre so a stub of chrome shaft shows even at rest
  const baseX = cx
  const baseY = cy + 10
  const restYOffset = -12
  const ballCx = cx + knob.x
  const ballCy = cy + knob.y + restYOffset
  const sx = (-knob.x * 0.15).toFixed(1)
  const sy = (10 - knob.y * 0.12).toFixed(1)
  const ballVars = {
    "--ball-hi": p.hi,
    "--ball-mid": p.mid,
    "--ball-lo": p.lo,
    width: knobSize,
    height: knobSize,
    left: ballCx - knobSize / 2,
    top: ballCy - knobSize / 2,
    boxShadow: `${sx}px ${sy}px 14px rgba(0,0,0,0.52), inset 0 -5px 8px rgba(0,0,0,0.45), inset 0 2px 4px rgba(255,255,255,0.35)`,
  } as CSSProperties

  return (
    <>
      {fireAt !== undefined && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={cx} cy={cy} r={(size * fireAt) / 2 - 2} fill="none" stroke="rgba(250, 204, 21, 0.35)" strokeWidth="1.5" strokeDasharray="5 5" />
        </svg>
      )}
      {/* Compact anodized base + recessed socket */}
      <div className="touch-arc-base pointer-events-none absolute rounded-full" style={{ width: 46, height: 46, left: baseX - 23, top: baseY - 23 }}>
        <div className="touch-arc-socket absolute inset-[7px] rounded-full" />
      </div>
      {/* Sliding dust washer */}
      <div className="touch-arc-washer pointer-events-none absolute rounded-full" style={{ width: 24, height: 24, left: baseX - 12 + knob.x * 0.16, top: baseY - 12 + knob.y * 0.16 }} />
      {/* Dynamic chrome shaft */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#374151" />
            <stop offset="30%" stopColor="#f9fafb" />
            <stop offset="55%" stopColor="#d1d5db" />
            <stop offset="80%" stopColor="#6b7280" />
            <stop offset="100%" stopColor="#1f2937" />
          </linearGradient>
        </defs>
        <line x1={baseX + 1.5} y1={baseY + 3} x2={ballCx + 2} y2={ballCy + 5} stroke="rgba(0,0,0,0.48)" strokeWidth="11" strokeLinecap="round" />
        <line x1={baseX} y1={baseY} x2={ballCx} y2={ballCy} stroke={`url(#${gradId})`} strokeWidth="8.5" strokeLinecap="round" />
        <line x1={baseX - 1.5} y1={baseY - 0.5} x2={ballCx - 1.5} y2={ballCy - 0.5} stroke="rgba(255,255,255,0.65)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {/* Glossy 3D ball-top */}
      <div className="touch-arc-ball pointer-events-none absolute rounded-full" style={ballVars} />
    </>
  )
}
