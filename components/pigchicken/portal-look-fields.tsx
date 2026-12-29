"use client"

// The look of a portal in its Editar (portal, entry and spawn): its shapes and its styles as small pictures of the
// portal itself, applied by a click, and its strength and hue. The pictures follow the other choices.
import { useEffect, useRef } from "react"
import { PatioRange } from "@/components/ui/patio-range"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { requestGameFrame, cancelGameFrame } from "@/lib/game-frame"
import { EGG_TOP, PORTAL_GLOW, PORTAL_HUE_MAX, PORTAL_LOOK, PORTAL_SHAPE_LABELS, PORTAL_SHAPES, PORTAL_STYLES, portalLook, portalTop, storedPortalLook, type PortalLook } from "@/lib/pigchicken/portal-look"
import { portalsInGl } from "./draw/gl/portals"
import { drawBolts, makeStrands } from "./draw/portal-bolts"
import { paintPortal } from "./draw/portal-paint"

const W = 46, H = 58, RADIUS = 16, EVERY_MS = 50

function paint(canvas: HTMLCanvasElement, look: PortalLook, t: number) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), ctx = canvas.getContext("2d")
  if (!ctx) return
  if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
  const top = portalTop(look.shape), cy = H / 2 + RADIUS * (top - 1) / 2
  if (look.style !== "bolt") { paintPortal(ctx, look, W / 2, cy, RADIUS, t, 1); return }
  // (its lightning thinner than a portal's, as this one is smaller)
  const strands = makeStrands(4, RADIUS, 2, 34).map(s => ({ ...s, w: s.w * 0.6 }))
  ctx.globalAlpha = Math.min(1, 0.75 * look.glow / 100)
  drawBolts(ctx, W / 2, cy, RADIUS, { strands, top, hue: look.hue }, 0, 0.7 * Math.max(1, look.glow / 100))
}

/** Its pictures moving in WebGL; still, and painted again when the look changes, without it. */
function useLivePictures(looks: PortalLook[]) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]), live = useRef(looks)
  live.current = looks
  const key = JSON.stringify(looks)
  useEffect(() => {
    const all = (t: number) => live.current.forEach((look, i) => { const c = canvases.current[i]; if (c) paint(c, look, t) })
    all(4)
    if (!portalsInGl() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0, at = 0
    const frame = (now: number) => {
      raf = requestGameFrame(frame)
      if (now - at < EVERY_MS) return
      at = now; all(now / 1000)
    }
    raf = requestGameFrame(frame)
    return () => cancelGameFrame(raf)
  }, [key])
  return (i: number) => (el: HTMLCanvasElement | null) => { canvases.current[i] = el }
}

export function PortalLookFields({ value, id, onChange }: { value?: Partial<PortalLook>; id: string; onChange: (look: Partial<PortalLook> | undefined, step?: string) => void }) {
  const t = useT()
  const look = portalLook(value)
  const set = (part: Partial<PortalLook>, step?: string) => onChange(storedPortalLook({ ...look, ...part }), step && `${step}:${id}`)
  const shapes = PORTAL_SHAPES.map(shape => ({ ...look, shape })), styles = PORTAL_STYLES.map(s => ({ ...look, style: s.id }))
  const picture = useLivePictures([...shapes, ...styles])
  const card = (i: number, on: boolean, name: string, pick: () => void) => (
    <button key={i} type="button" role="radio" aria-checked={on} aria-label={name} title={name} onClick={pick}
      className={cn("flex items-center justify-center overflow-hidden rounded-md border-2 bg-[#0b110e] transition-colors", on ? "border-primary" : "border-transparent hover:border-white/30")}>
      <canvas ref={picture(i)} aria-hidden="true" className="shrink-0" style={{ width: W, height: H }} />
    </button>
  )
  return <div className="grid gap-3">
    <div role="radiogroup" aria-label={t("Formato")} className="grid grid-cols-5 gap-1.5">
      {PORTAL_SHAPES.map((shape, i) => card(i, look.shape === shape, t(PORTAL_SHAPE_LABELS[shape]), () => set({ shape })))}
    </div>
    <div role="radiogroup" aria-label={t("Estilo")} className="grid grid-cols-5 gap-1.5 border-t border-white/10 pt-3">
      {PORTAL_STYLES.map((s, i) => card(PORTAL_SHAPES.length + i, look.style === s.id, t(s.label), () => set({ style: s.id })))}
    </div>
    <PatioRange label={t("Intensidade")} min={PORTAL_GLOW.min} max={PORTAL_GLOW.max} step={5} value={look.glow} display={`${look.glow}%`}
      changed={look.glow !== PORTAL_LOOK.glow} onReset={() => set({ glow: PORTAL_LOOK.glow })} onChange={glow => set({ glow }, "portal-glow")} />
    <PatioRange label={t("Matiz")} min={0} max={PORTAL_HUE_MAX} value={look.hue} display={`${look.hue}°`}
      changed={look.hue !== PORTAL_LOOK.hue} onReset={() => set({ hue: PORTAL_LOOK.hue })} onChange={hue => set({ hue }, "portal-hue")} />
  </div>
}

/** A portal's outline filling its box, whose width is the ring's (an egg stands over its top). */
export function PortalOutline({ look, className }: { look?: Partial<PortalLook>; className?: string }) {
  const egg = portalLook(look).shape === "egg"
  return <div aria-hidden="true" className={cn("absolute inset-x-0 bottom-0 border-[#7cc4ff] bg-blue-950/60", className)}
    style={egg ? { height: `${(1 + EGG_TOP) * 50}%`, borderRadius: `50% / ${EGG_TOP / (1 + EGG_TOP) * 100}% ${EGG_TOP / (1 + EGG_TOP) * 100}% ${100 / (1 + EGG_TOP)}% ${100 / (1 + EGG_TOP)}%` } : { height: "100%", borderRadius: "50%" }} />
}
