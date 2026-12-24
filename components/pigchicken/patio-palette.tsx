"use client"

// Paleta de cores (lib/pigchicken/palette.ts): PaletteFilter, the layers that recolour whatever is behind them (the
// whole scene in ParquinhoPlay, a small scene in each option's preview); PalettePicker, the options; PaletteFields,
// Configurações do Pátio → Paleta de cores; PatioLookDialog, the question on entering a Pátio one may edit.
import { useId, useState, useSyncExternalStore, type CSSProperties } from "react"
import { PatioRange } from "@/components/ui/patio-range"
import { cn } from "@/lib/utils"
import { msg, useT } from "@/lib/i18n"
import type { PatioSettings } from "@/lib/pigchicken/patio-settings"
import { PALETTES, PALETTE_INKS, PALETTE_RANGE, loadLookAsk, matrixValues, paletteMatrices, paletteOf, saveLookAsk, type PaletteLevel, type PaletteParams } from "@/lib/pigchicken/palette"
import { SKY_DEFAULT, SKY_HOUR, hourLabel, hourStops, skyLook, type SkyLook, type SkyParams } from "@/lib/pigchicken/sky"
import { normalizeWeather } from "@/lib/pigchicken/weather"

// Only Chromium runs an SVG filter over what is behind an element (iPhone's Chrome is Safari inside: "CriOS"). The
// others get the same shadows and lights from blends; the warm and the cool inks only tint there.
const noSubscribe = () => () => {}
const useSvgBackdrop = () => useSyncExternalStore(noSubscribe, () => /Chrom(e|ium)\//.test(navigator.userAgent), () => true)

export function PaletteFilter({ palette: p, className }: { palette: PaletteParams; className?: string }) {
  const id = `palette-${useId().replace(/[^\w-]/g, "")}`
  const svg = useSvgBackdrop()
  const layer = cn("pointer-events-none inset-0", className)
  if (!svg) {
    const behind = `saturate(${(0.15 + 0.6 * p.split / 100).toFixed(2)}) contrast(${p.contrast}%) brightness(${100 + p.brightness}%)`
    const soft = (c: string) => `color-mix(in srgb, ${c} ${Math.round(Math.min(100, p.split) * 0.25)}%, transparent)`
    const at: CSSProperties = { opacity: p.amount / 100 }
    return <>
      <div aria-hidden="true" className={layer} style={{ ...at, backdropFilter: behind, WebkitBackdropFilter: behind }} />
      <div aria-hidden="true" className={layer} style={{ ...at, mixBlendMode: "multiply", background: p.light }} />
      <div aria-hidden="true" className={layer} style={{ ...at, mixBlendMode: "screen", background: p.dark }} />
      <div aria-hidden="true" className={layer} style={{ ...at, mixBlendMode: "soft-light", background: `linear-gradient(${soft(p.cool)}, ${soft(p.warm)})` }} />
    </>
  }
  const m = paletteMatrices(p), k = p.amount / 100
  // (the values are in the id: Chromium keeps the old picture of a backdrop filter whose <filter> only changed inside)
  const key = `${id}-${[p.dark, p.light, p.warm, p.cool].join("").replaceAll("#", "")}-${p.amount}-${p.contrast}-${p.brightness + 50}-${p.split}`
  return <>
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id={key} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values={matrixValues(m.measure)} />
        <feColorMatrix type="matrix" values={matrixValues(m.ink)} result="inks" />
        {k < 1 && <feComposite in="inks" in2="SourceGraphic" operator="arithmetic" k1="0" k2={k} k3={1 - k} k4="0" />}
      </filter>
    </svg>
    <div aria-hidden="true" className={layer} style={{ backdropFilter: `url(#${key})` }} />
  </>
}

// a small Pátio in the sky of the chosen hour: sky, sun or moon, mountains, trees, ground, a house and a chicken
function MiniScene({ look }: { look: SkyLook }) {
  const id = `mini-${useId().replace(/[^\w-]/g, "")}`
  const y = (v: number) => Math.max(8, Math.min(60, (v + 200) / 1070 * 46))
  return (
    <svg aria-hidden="true" viewBox="0 0 96 72" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{look.stops.map((s, i) => <stop key={i} offset={s.at} stopColor={s.color} />)}</linearGradient>
      <rect width="96" height="50" fill={`url(#${id})`} />
      {look.moon.opacity > 0 && <circle cx="26" cy={y(look.moon.y)} r="5" fill="#eef2ff" opacity={look.moon.opacity} />}
      {look.sun.opacity > 0 && <circle cx="26" cy={y(look.sun.y)} r="7" fill={look.sun.color} opacity={look.sun.opacity} />}
      <path d="M0 48 14 32 25 42 42 24 58 42 72 30 96 46V56H0Z" fill={look.ranges[1]} />
      <path d="M0 50q6-8 12 0 6-10 14 0 6-7 12 0 8-9 14 0 6-8 14 0 8-10 14 0 8-7 16 0v8H0Z" fill={look.trees[0]} />
      <g style={{ filter: look.scenery }}>
        <rect y="55" width="96" height="17" fill="#5f8f45" /><rect y="60" width="96" height="12" fill="#8a5a36" />
        <path d="M62 36h22v19H62Z" fill="#e9dcc0" /><path d="M58 37 73 26 88 37Z" fill="#b5452f" /><path d="M70 44h7v11h-7Z" fill="#4a7fb5" />
      </g>
      <path d="M27 46q8 4 11-5 7-1 7 6-1 9-9 9-8 0-9-10Z" fill="#fff" /><path d="M38 41q0-4 3-2 2-3 3 0 2 0 1 4Z" fill="#e23b2e" /><path d="M45 44l5 2-5 1.500Z" fill="#f5a623" />
      <circle cx="42.500" cy="44" r=".9" fill="#111" /><path d="M34 56v3M38 56v3" stroke="#f5a623" strokeWidth="1.300" />
    </svg>
  )
}

/** The options, Sem filtro first, each with the small Pátio seen through it. Choosing one starts at its own values. */
export function PalettePicker({ palette, sky, onChange }: { palette: PaletteParams | undefined; sky: SkyParams | undefined; onChange: (p: PaletteParams | undefined) => void }) {
  const t = useT()
  const look = skyLook(sky)
  const option = (label: string, value: PaletteParams | undefined) => {
    const on = palette?.id === value?.id
    return (
      <button key={value?.id ?? "none"} type="button" role="radio" aria-checked={on} onClick={() => { if (!on) onChange(value && { ...value }) }} data-pad-autofocus={on ? "" : undefined} className="group grid min-w-0 gap-1 text-center">
        <span className={cn("relative block aspect-[4/3] w-full overflow-hidden rounded-md border-2 [isolation:isolate]", on ? "border-[#ffd166]" : "border-white/15 group-hover:border-white/50")}>
          <MiniScene look={look} />
          {value && <PaletteFilter palette={on && palette ? palette : value} className="absolute" />}
        </span>
        <span className={cn("text-[10px] leading-tight", on ? "text-white" : "text-[#b9c7b9]")}>{t(label)}</span>
      </button>
    )
  }
  return (
    <div role="radiogroup" aria-label={t("Paleta de cores")} className="grid grid-cols-5 gap-2">
      {option(msg("Sem filtro"), undefined)}
      {PALETTES.map(p => option(p.label, p.params))}
    </div>
  )
}

const LEVELS: { id: PaletteLevel; label: string; hint: string }[] = [
  { id: "amount", label: msg("Intensidade"), hint: msg("Quanto do filtro aparece sobre as cores do Pátio.") },
  { id: "contrast", label: msg("Contraste"), hint: msg("A distância entre as sombras e as luzes.") },
  { id: "brightness", label: msg("Claridade"), hint: msg("Leva a cena para as luzes ou para as sombras da paleta.") },
  { id: "split", label: msg("Força das cores"), hint: msg("Quanto aparecem as cores quentes e frias. 0: só sombras e luzes.") },
]

export function PaletteFields({ palette, sky, onChange }: { palette: PaletteParams | undefined; sky: SkyParams | undefined; onChange: (p: PaletteParams | undefined) => void }) {
  const t = useT()
  const [ask, setAsk] = useState(loadLookAsk)
  const base = palette && paletteOf(palette.id)?.params
  return (
    <div className="grid gap-3 px-4 pb-4">
      <PalettePicker palette={palette} sky={sky} onChange={onChange} />
      {palette && base && <div className="grid gap-field">
        <div className="mb-1 grid grid-cols-4 gap-1.5">
          {PALETTE_INKS.map(k => (
            <label key={k.id} onDoubleClick={() => onChange({ ...palette, [k.id]: base[k.id] })} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 text-center text-[10px] text-[#b9c7b9]">
              <input type="color" aria-label={t(k.label)} value={palette[k.id]} onChange={e => onChange({ ...palette, [k.id]: e.target.value })} className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent p-0" />
              {t(k.label)}
            </label>
          ))}
        </div>
        {LEVELS.map(l => (
          <PatioRange key={l.id} label={t(l.label)} {...PALETTE_RANGE[l.id]} value={palette[l.id]} display={`${l.id === "brightness" && palette[l.id] > 0 ? "+" : ""}${palette[l.id]}%`}
            changed={palette[l.id] !== base[l.id]} onReset={() => onChange({ ...palette, [l.id]: base[l.id] })} onChange={v => onChange({ ...palette, [l.id]: v })} hint={t(l.hint)} />
        ))}
      </div>}
      <label className="flex min-h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3 py-1.5" title={t("Ao criar ou abrir um Pátio que você pode editar, pergunta a paleta de cores e a hora do dia. Vale neste navegador.")}>
        <span>{t("Perguntar ao entrar no Pátio")}</span>
        <input type="checkbox" checked={ask} onChange={e => { setAsk(e.target.checked); saveLookAsk(e.target.checked) }} className="h-5 w-5 shrink-0 accent-[var(--primary)]" />
      </label>
    </div>
  )
}

/** On entering a Pátio one may edit: its palette and its hour, changed live behind the box. */
export function PatioLookDialog({ settings, onChange, onClose }: { settings: PatioSettings | undefined; onChange: (s: PatioSettings) => void; onClose: () => void }) {
  const t = useT()
  const [ask, setAsk] = useState(loadLookAsk)
  const sky = settings?.sky, weather = settings?.weather
  // (the day that runs decides the hour: its switch shows, and turning it off gives the hour back)
  const [hadClock] = useState(!!weather?.clock)
  const s = sky ?? SKY_DEFAULT
  return (
    <>
      {/* a press outside closes it, and is not a shot */}
      <div aria-hidden="true" data-chicken-ignore className="fixed inset-0 z-[329]" onClick={onClose} />
      <div role="dialog" aria-label={t("Visual do Pátio")} data-chicken-ignore className="fixed left-1/2 top-1/2 z-[330] flex max-h-[calc(100dvh-24px)] w-[min(34rem,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-[#ffd166]/50 bg-[#101713] font-mono text-xs text-[#dfe8df] shadow-[0_20px_60px_rgba(0,0,0,0.6)] [text-shadow:none]">
        <div className="grid min-h-0 gap-4 overflow-y-auto p-4">
          <h2 className="text-sm text-white">{t("Paleta de cores")}</h2>
          <PalettePicker palette={settings?.palette} sky={sky} onChange={palette => {
            const { palette: _old, ...rest } = settings ?? {}
            onChange(palette ? { ...rest, palette } : rest)
          }} />
          <div className="grid gap-field">
            {hadClock && <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3">
              <span>{t("Tempo correndo")}</span>
              <input type="checkbox" checked={!!weather?.clock} onChange={e => {
                const { weather: _old, ...rest } = settings ?? {}
                const next = normalizeWeather({ ...weather, clock: e.target.checked })
                onChange(next ? { ...rest, weather: next } : rest)
              }} className="h-5 w-5 accent-[var(--primary)]" />
            </label>}
            {!weather?.clock && <PatioRange label={t("Hora do dia")} {...SKY_HOUR} value={s.hour} display={sky ? hourLabel(s.hour) : t("Clássico")}
              onChange={hour => onChange({ ...settings, sky: { ...s, hour, ...(s.follow ? { stops: hourStops(hour) } : {}) } })} />}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={ask} onChange={e => { setAsk(e.target.checked); saveLookAsk(e.target.checked) }} className="h-4 w-4 accent-[var(--primary)]" />
            {t("Perguntar ao entrar no Pátio")}
          </label>
          <button type="button" data-pad-close data-pad-start onClick={onClose} className="h-9 shrink-0 rounded-md border border-[#ffd166] bg-[#ffd166] px-5 font-bold text-[#05060c]">{t("Jogar")}</button>
        </div>
      </div>
    </>
  )
}
