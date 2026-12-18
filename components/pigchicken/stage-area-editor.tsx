"use client"

import { useEffect, useRef, useState } from "react"
import { useT } from "@/lib/i18n"
import { areaPreview, areaReach, loadArea, MAP_AREA, MAX_SCALE, saveArea, stageBounds, type AreaSettings, type Bounds, type StageAreaSetup } from "@/lib/pigchicken/stage-area"
import { drawStageArea } from "./draw/stage-area"

const green = "#39ff88"

export function StageAreaEditor({ setup, playing }: { setup: StageAreaSetup; playing: boolean }) {
  const t = useT()
  const { map, world, x, y, player, key } = setup
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(() => loadArea(key))
  const { reach, scale } = settings
  const infinite = scale === MAX_SCALE
  const size = infinite ? t("Infinito") : `${scale}%`
  const custom = reach || scale !== 100
  const canvas = useRef<HTMLCanvasElement>(null)
  const distances = reach ?? areaReach(map.bounds, x, y)
  const limits = areaReach(world, x, y)
  const save = (next: AreaSettings) => { saveArea(key, next); setSettings(next) }

  useEffect(() => {
    if (!open) return
    const bounds = stageBounds(map, world, x, y, settings)
    const area = bounds ? { bounds: bounds === "infinite" ? world : bounds, holes: [] } : map
    areaPreview.current = bounds === "infinite" ? null : area
    const el = canvas.current
    const ctx = el?.getContext("2d")
    if (el && ctx) {
      const b = area.bounds, a = map.bounds
      const left = Math.min(a.left, b.left, player.x), top = Math.min(a.top, b.top, player.y)
      const right = Math.max(a.right, b.right, player.x), bottom = Math.max(a.bottom, b.bottom, player.y)
      const sx = (el.width - 56) / Math.max(1, right - left), sy = (el.height - 44) / Math.max(1, bottom - top)
      const px = (v: number) => 28 + (v - left) * sx, py = (v: number) => 22 + (v - top) * sy
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.save()
      ctx.translate(px(0), py(0)); ctx.scale(sx, sy)
      if (bounds) drawStageArea(ctx, map, "#83928c", true, true)
      drawStageArea(ctx, area, green, true, true)
      ctx.restore()
      ctx.fillStyle = "#ffba58"
      ctx.fillRect(px(x) - 8, py(y) - 8, 16, 16)
      ctx.beginPath(); ctx.arc(px(player.x), py(player.y), 7, 0, 2 * Math.PI)
      ctx.strokeStyle = "#07130d"; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = "white"; ctx.fill()
    }
    return () => { if (areaPreview.current === area) areaPreview.current = null }
  }, [open, settings, world, map, x, y, player])

  const labels = { left: t("Esquerda"), right: t("Direita"), top: t("Topo"), bottom: t("Base") }
  return <details className="mx-4 mb-3" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer py-1">{t("Zona da música")} <span className="text-[#93a79a]">· {scale !== 100 ? size : reach ? t("Personalizada") : t(setup.name)}</span></summary>
    <canvas ref={canvas} width={840} height={212} className="mt-1 w-full rounded bg-black/30" aria-label={t("Zona da música")} />
    <div className="mb-2 flex flex-wrap items-center gap-x-3 text-[11px]">
      <span className="text-[#ffba58]">■ {setup.device.startsWith("vitrola:") ? t("Vitrola toca-discos") : t("Jukebox")}</span>
      <span>● {t("Jogador")}</span>
      {custom && <button type="button" disabled={playing} onClick={() => save(MAP_AREA)} className="ml-auto p-1 text-[#39ff88] underline disabled:opacity-50">{t("Usar zona do mapa")}</button>}
    </div>
    <label className="mb-1 block">
      <span className="flex justify-between">{t("Tamanho da zona")} <output className="text-[#39ff88]">{size}</output></span>
      <input type="range" aria-label={t("Tamanho da zona")} aria-valuetext={size} disabled={playing} className="block h-6 w-full accent-[#39ff88]"
        min={10} max={MAX_SCALE} step={10} value={scale} onKeyDown={e => e.stopPropagation()}
        onChange={e => save({ reach, scale: e.target.valueAsNumber })} />
    </label>
    <fieldset disabled={playing || infinite} className="grid grid-cols-2 gap-x-5 gap-y-1 disabled:opacity-50">
      {(Object.keys(labels) as (keyof Bounds)[]).map(side => {
        const max = Math.max(0, Math.round(limits[side])), min = Math.min(max, 50)
        const value = Math.min(max, Math.round(distances[side]))
        return <label key={side} className="min-w-0">
          <span className="flex justify-between gap-1 text-[11px]">{labels[side]} <output className="text-[#93a79a]">{value}</output></span>
          <input type="range" aria-label={labels[side]} className="block h-6 w-full accent-[#39ff88]" min={min} max={max} value={value}
            onKeyDown={e => e.stopPropagation()} onChange={e => save({ reach: { ...distances, [side]: e.target.valueAsNumber }, scale })} />
        </label>
      })}
    </fieldset>
  </details>
}
