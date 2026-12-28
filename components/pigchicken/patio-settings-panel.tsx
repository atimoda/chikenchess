"use client"

// The Sun button's panel: the current Pátio's own settings (its limits), saved with the Pátio like its layout.
// Whoever may edit the Pátio changes them; everyone else sees them.
import { useRef, useState } from "react"
import { X } from "lucide-react"
import { FloatingPanel } from "@/components/ui/floating-panel"
import { PatioRange } from "@/components/ui/patio-range"
import { PatioDualRange } from "@/components/ui/patio-dual-range"
import type { PatioLayout } from "@/lib/pigchicken/layout"
import { NOTE_FORCE } from "@/lib/pigchicken/note-force"
import { NOTE_LOAD } from "@/lib/pigchicken/note-fuse"
import { DEFAULT_PATIO_SETTINGS, patioNoteForces, patioNoteLoad, PATIO_GROUND, PATIO_HEIGHT, PATIO_INVENTORY, PATIO_SCREENS, PATIO_ZOOM, PATIO_PIKS, normalizePatioPiks, patioFireflies, patioGround, patioHeight, patioInventoryLimit, patioItemGlow, patioPiks, patioPvp, patioSceneMusic, patioSettingsAtDefault, patioTemple, patioZoom, type PatioSettings, type PatioZoom } from "@/lib/pigchicken/patio-settings"
import { FIREFLIES_LIGHT_RADIUS, FIREFLIES_RANGE, normalizeFireflies, type FirefliesParams } from "@/lib/pigchicken/fireflies"
import { saveDefaultPatioSettings } from "@/lib/admin/game-defaults-client"
import { SaveToGameButton } from "@/components/admin/save-to-game-button"
import { SCENE_W, worldScenes } from "@/lib/pigchicken/world"
import { DEFAULT_PARQUINHO } from "@/lib/pigchicken/settings"
import { hourLabel } from "@/lib/pigchicken/sky"
import { AuroraFields, CloudFields, SeagullFields, SnowfallFields, MountainFields, SkyFields, StarFields } from "./sky-fields"
import { PaletteFields } from "./patio-palette"
import { paletteOf } from "@/lib/pigchicken/palette"
import { ForestFields } from "./forest-fields"
import { WeatherFields } from "./weather-fields"
import { SkylineFields } from "./skyline-fields"
import { backdropLayers } from "@/lib/pigchicken/backdrop-layers"
import { MOUNTAINS_DEFAULT } from "@/lib/pigchicken/mountains"
import { ITEM_GLOW, ITEM_GLOW_DISTANCE, ITEM_GLOW_GROUPS, itemGlowUnset, type ItemGlow } from "@/lib/pigchicken/item-glow"
import { msg, t as tr, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const units = (v: number) => v.toLocaleString("pt-BR")
// the zoom's slider runs on a log scale (each step the same proportion); its left end, below the floor, is the
// whole Pátio (Full Size)
const ZOOM_STEP = 0.05, ZOOM_LEFT = -3.4, ZOOM_RIGHT = Math.log2(PATIO_ZOOM.ceil)
const zoomPct = (z: number) => `${Math.round(z * 100)}%`
const zoomLabel = (z: PatioZoom) => `${z.min === 0 ? tr("Full Size") : zoomPct(z.min)} – ${zoomPct(z.max)}`

// the layers a row of Prédios can stand between: the ranges and the tree lines this Pátio shows
function skylineNeighbours(s: PatioSettings | undefined) {
  return backdropLayers({ mountains: s?.mountains ?? MOUNTAINS_DEFAULT, clouds: false, forest: s?.sky?.forest !== false })
    .filter(l => l.id !== "sun" && !(l.id === "forestFar" && s?.forest?.far.show === false) && !(l.id === "forestNear" && s?.forest?.near.show === false))
}

// a limit typed next to its slider, which only covers the usual range: Enter or leaving the field keeps it, Esc gives up
function LimitInput({ label, unit, min, max = Infinity, step, value, changed, onCommit }: { label: string; unit: string; min: number; max?: number; step: number; value: number; changed: boolean; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = (raw: string) => {
    setDraft(null)
    const n = Number(raw)
    if (raw.trim() !== "" && Number.isFinite(n) && Math.round(n) !== value) onCommit(Math.min(max, Math.max(min, Math.round(n))))
  }
  return (
    <label className="flex h-10 shrink-0 items-center gap-1 rounded-md bg-[#22302a] px-2.5 focus-within:ring-1 focus-within:ring-primary">
      <input aria-label={label} type="number" min={min} max={max === Infinity ? undefined : max} step={step} value={draft ?? String(value)}
        onChange={e => setDraft(e.target.value)} onBlur={e => commit(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") { commit(e.currentTarget.value); e.currentTarget.blur() }
          else if (e.key === "Escape") { e.currentTarget.value = String(value); e.currentTarget.blur() }
        }}
        className={`w-16 bg-transparent text-right font-bold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${changed ? "text-amber-300" : "text-white"}`} />
      <span className="text-white/60">{unit}</span>
    </label>
  )
}

// the panel's subjects, side by side at its top; one shows at a time
const TABS = [msg("Geral"), msg("Cores"), msg("Piks"), msg("Céu e luz"), msg("Tempo e clima"), msg("Estrelas"), msg("Aurora"), msg("Montanhas"), msg("Mata"), msg("Prédios"), msg("Nuvens"), msg("Gaivotas"), msg("Neve")] as const
type Tab = (typeof TABS)[number]

// (the Grade de blocos has its own panel: components/pigchicken/mine-grid-panel.tsx)
export function PatioSettingsPanel({ layout, screens, canEdit, onChange, onClose }: {
  layout: PatioLayout; screens: number; canEdit: boolean
  onChange: (layout: PatioLayout) => void; onClose: () => void
}) {
  const t = useT()
  const height = patioHeight(layout.settings)
  const ground = patioGround(layout.settings)
  // each field's own reset: what a new empty Pátio gets (the game's defaults file, the code's values where it has none)
  const base = { screens: DEFAULT_PATIO_SETTINGS.screens ?? DEFAULT_PARQUINHO.screens, height: patioHeight(DEFAULT_PATIO_SETTINGS), ground: patioGround(DEFAULT_PATIO_SETTINGS), inventory: patioInventoryLimit(DEFAULT_PATIO_SETTINGS), forces: patioNoteForces(DEFAULT_PATIO_SETTINGS), noteLoad: patioNoteLoad(DEFAULT_PATIO_SETTINGS), glow: patioItemGlow(DEFAULT_PATIO_SETTINGS), zoom: DEFAULT_PATIO_SETTINGS.zoom, fireflies: patioFireflies(DEFAULT_PATIO_SETTINGS) }
  // Reverter para o padrão: every field of this panel as a new empty Pátio gets it (the game's defaults file, the
  // code's values where it has none), so a Salvar no game right after it has nothing to write
  const revert = () => onChange({ ...layout, settings: patioSettingsAtDefault(layout.settings, base.screens) })
  const heightHint = t("Do chão até o teto do mundo, escalável. Sem limite máximo: arraste ou digite o valor.")
  const zoom = patioZoom(layout.settings)
  const inventory = patioInventoryLimit(layout.settings)
  const noteLoad = patioNoteLoad(layout.settings), forces = patioNoteForces(layout.settings)
  const itemsLabel = inventory === 1 ? t("{n} item", { n: inventory }) : t("{n} itens", { n: inventory })
  const glow = patioItemGlow(layout.settings)
  const fireflies = patioFireflies(layout.settings)
  const setFireflies = (patch: Partial<FirefliesParams>) => {
    const { fireflies: _old, ...rest } = layout.settings ?? {}
    const next = normalizeFireflies({ ...fireflies, ...patch })
    onChange({ ...layout, settings: next ? { ...rest, fireflies: next } : rest })
  }
  // Brilho dos itens: off with the default distance and colors takes it out of the Pátio's settings (as before it
  // existed); the distance and the colors of each group stay meanwhile
  const setGlow = (patch: Partial<ItemGlow>) => {
    const { itemGlow: _old, ...rest } = layout.settings ?? {}
    const next = { ...glow, ...patch }
    onChange({ ...layout, settings: itemGlowUnset(next) ? rest : { ...rest, itemGlow: next } })
  }
  const glowLabel = glow.amount ? (glow.min === glow.amount ? `${glow.amount}%` : `${glow.min}–${glow.amount}%`) : t("Desligado")
  const set = (next: PatioSettings) => onChange({ ...layout, settings: { ...layout.settings, ...next } })
  // Piks: all of it at the default takes it out of the Pátio's settings
  const piks = patioPiks(layout.settings), basePiks = patioPiks(DEFAULT_PATIO_SETTINGS)
  const setPiks = (patch: Partial<typeof piks>) => {
    const { piks: _old, ...rest } = layout.settings ?? {}
    const next = normalizePatioPiks({ ...piks, ...patch })
    onChange({ ...layout, settings: next ? { ...rest, piks: next } : rest })
  }
  const width = worldScenes(screens) * SCENE_W
  const widthHint = t("Telas do Parquinho antes do Templo e da Vila. O mundo inteiro tem {v} unidades de largura.", { v: units(width) })
  const [tab, setTab] = useState<Tab>("Geral")
  const body = useRef<HTMLDivElement>(null)
  const pick = (next: Tab) => { setTab(next); body.current?.scrollTo(0, 0) }
  return (
    <FloatingPanel id="patio-settings" aria-label={t("Configurações do Pátio")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(340, vw - 24), h: Math.min(canEdit ? 720 : 300, vh - 80) })} className="rounded-xl border border-[#ffd166]/40 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-4">
        <h2 className="flex-1 text-sm text-white">{t("Configurações do Pátio")}</h2>
        <button type="button" aria-label={t("Fechar")} onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-[#ffd166]"><X className="h-4 w-4" /></button>
      </div>
      {canEdit && (
        <div role="tablist" aria-label={t("Configurações do Pátio")} className="flex shrink-0 flex-wrap gap-x-3 px-4 pb-2">
          {TABS.map(id => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => pick(id)}
              className={cn("py-1 text-[11px] font-semibold uppercase tracking-widest text-[#ffd166] transition-opacity", tab !== id && "opacity-50 hover:opacity-100")}>{t(id)}</button>
          ))}
        </div>
      )}
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto">
      {canEdit ? (
        <>
          {tab === "Geral" && <>
          {/* Lock: whoever may not edit this Pátio plays it as it is, changing nothing in the panels of characters,
              items, scales, camera, layers and volumes (lib/pigchicken/patio-tuning.ts) */}
          <label className="mx-4 mb-3 flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t("Trava os ajustes deste Pátio (personagens, itens, escalas, câmera, camadas e volumes): só quem pode editá-lo muda")}>
            <span className={layout.settings?.locked ? "text-[#ffd166]" : undefined}>{t("Lock")}</span>
            <input type="checkbox" checked={!!layout.settings?.locked} onChange={e => { const { locked: _l, ...rest } = layout.settings ?? {}; onChange({ ...layout, settings: e.target.checked ? { ...rest, locked: true } : rest }) }} className="h-5 w-5 accent-[#ffd166]" />
          </label>
          <div className="grid gap-field px-4 pb-4">
          <div className="flex gap-1" title={widthHint}>
            <div className="min-w-0 flex-1">
              <PatioRange label={t("Largura limite")} min={PATIO_SCREENS.min} max={Math.max(PATIO_SCREENS.sliderMax, screens)} step={PATIO_SCREENS.step} value={screens}
                display="" changed={screens !== base.screens} onChange={v => set({ screens: v })} onReset={() => set({ screens: base.screens })} hint={widthHint} />
            </div>
            <LimitInput label={t("Largura limite")} unit={screens === 1 ? t("tela") : t("telas")} min={PATIO_SCREENS.min} max={PATIO_SCREENS.max} step={PATIO_SCREENS.step} value={screens} changed={screens !== base.screens} onCommit={v => set({ screens: v })} />
          </div>
          <div className="flex gap-1" title={heightHint}>
            <div className="min-w-0 flex-1">
              <PatioRange label={t("Altura limite")} min={PATIO_HEIGHT.min} max={Math.max(PATIO_HEIGHT.sliderMax, height)} step={PATIO_HEIGHT.step} value={height}
                display="" changed={height !== base.height}
                onChange={v => set({ height: v })}
                onReset={() => set({ height: base.height })}
                hint={heightHint} />
            </div>
            <LimitInput label={t("Altura limite")} unit="u" min={PATIO_HEIGHT.min} step={PATIO_HEIGHT.step} value={height} changed={height !== base.height} onCommit={v => set({ height: v })} />
          </div>
          <PatioRange label={t("Espaço abaixo do chão")} min={PATIO_GROUND.min} max={PATIO_GROUND.max} step={PATIO_GROUND.step} value={ground}
            display={t("{ground} px", { ground })} onChange={v => set({ ground: v })} onReset={() => set({ ground: base.ground })}
            hint={t("Quanto chão aparece abaixo dos bonecos (onde fica o inventário) e quanta borda preta aparece no teto e nas laterais do Pátio. No celular em pé, o fundo reserva espaço para os controles de toque.")} />
          <PatioRange label={t("Limite do inventário")} min={PATIO_INVENTORY.min} max={PATIO_INVENTORY.max} step={PATIO_INVENTORY.step} value={inventory}
            display={itemsLabel} onChange={v => set({ inventory: v })} onReset={() => set({ inventory: base.inventory })}
            hint={t("Quantos itens cada player carrega neste Pátio. Baixar o limite não tira itens de ninguém; só não cabem novos.")} />
          <PatioRange label={t("Força da nota de ataque")} min={NOTE_FORCE.min} max={NOTE_FORCE.max} step={NOTE_FORCE.step} value={forces.attack}
            display={String(forces.attack)} onChange={v => set({ noteAttack: v })} onReset={() => set({ noteAttack: base.forces.attack })}
            hint={t("Quanto cada nota de instrumento enche da barra de música de um alien ou zumbi, que vai até 100. Cheia, ele vira alma ou gente.")} />
          <PatioRange label={t("Força da nota de defesa")} min={NOTE_FORCE.min} max={NOTE_FORCE.max} step={NOTE_FORCE.step} value={forces.defense}
            display={String(forces.defense)} onChange={v => set({ noteDefense: v })} onReset={() => set({ noteDefense: base.forces.defense })}
            hint={t("Quanto cada nota de alien tira da barra de música do boneco ou do zumbi, que vai até 100. Rebatida sem virar nota de ataque, enche a do inimigo com a mesma força.")} />
          <PatioRange label={t("Notas dentro da nota de defesa")} min={NOTE_LOAD.min} max={NOTE_LOAD.max} step={NOTE_LOAD.step} value={noteLoad}
            display={String(noteLoad)} onChange={v => set({ noteLoad: v })} onReset={() => set({ noteLoad: base.noteLoad })}
            hint={t("Quantas notas dos instrumentos cabem dentro da nota de um alien. Um tiro de arma solta todas ao redor. 0: nenhuma entra.")} />
          <PatioDualRange label={t("Zoom")} min={ZOOM_LEFT} max={ZOOM_RIGHT} step={ZOOM_STEP}
            lo={zoom.min === 0 ? ZOOM_LEFT : Math.log2(zoom.min)} hi={Math.log2(zoom.max)} display={zoomLabel(zoom)}
            onChange={(a, b) => {
              const max = Math.round(2 ** b * 100) / 100
              set({ zoom: { min: 2 ** a < PATIO_ZOOM.floor ? 0 : Math.min(max, Math.round(2 ** a * 100) / 100), max } })
            }}
            onReset={() => set({ zoom: base.zoom })}
            hint={t("Até onde a câmera afasta (ponto da esquerda) e aproxima (ponto da direita). Na ponta esquerda, Full Size: afasta até o Pátio todo caber na tela.")} />
          <div className="space-y-1.5">
            <PatioDualRange label={t("Brilho dos itens")} min={ITEM_GLOW.min} max={ITEM_GLOW.max} step={ITEM_GLOW.step} lo={glow.min} hi={glow.amount}
              display={glowLabel} onChange={(min, amount) => setGlow({ min, amount })} onReset={() => setGlow({ min: base.glow.min, amount: base.glow.amount })}
              hint={t("Uma coluna de luz sobre cada item caído no chão e um contorno aceso em volta dele, na cor do grupo do item. Ponto da direita: o brilho com o boneco em cima do item; ponto da esquerda: na distância do brilho e além. Valores baixos ficam bem suaves.")} />
            {glow.min < glow.amount && (
              <PatioRange label={t("Distância do brilho")} min={ITEM_GLOW_DISTANCE.min} max={ITEM_GLOW_DISTANCE.max} step={ITEM_GLOW_DISTANCE.step} value={glow.distance}
                display={`${units(glow.distance)} u`} changed={glow.distance !== ITEM_GLOW_DISTANCE.default}
                onChange={distance => setGlow({ distance })} onReset={() => setGlow({ distance: ITEM_GLOW_DISTANCE.default })}
                hint={t("A partir desta distância entre o boneco e o item, o brilho fica no mínimo; mais perto, cresce até o máximo.")} />
            )}
            <div className="grid grid-cols-4 gap-1.5">
              {ITEM_GLOW_GROUPS.map(g => (
                <label key={g.id} title={t("Cor do brilho: {label}", { label: t(g.label) })} className="flex cursor-pointer flex-col items-center gap-1 text-[10px] text-[#b9c7b9]">
                  <input type="color" aria-label={t("Cor do brilho: {label}", { label: t(g.label) })} value={glow.colors[g.id]} onChange={e => setGlow({ colors: { ...glow.colors, [g.id]: e.target.value } })} className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent p-0" />
                  {t(g.label)}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <PatioRange label={t("Vagalumes")} min={FIREFLIES_RANGE.min} max={FIREFLIES_RANGE.max} step={FIREFLIES_RANGE.step} value={fireflies.amount}
              display={fireflies.amount ? String(fireflies.amount) : t("Desligado")} changed={fireflies.amount !== base.fireflies.amount}
              onChange={amount => setFireflies({ amount })} onReset={() => setFireflies({ amount: base.fireflies.amount })}
              hint={t("Quantidade de vagalumes pelo Pátio (0 a 100). Cada um ilumina suavemente em volta.")} />
            {fireflies.amount > 0 && (
              <PatioRange label={t("Raio da luz")} min={FIREFLIES_LIGHT_RADIUS.min} max={FIREFLIES_LIGHT_RADIUS.max} step={FIREFLIES_LIGHT_RADIUS.step} value={fireflies.lightRadius}
                display={fireflies.lightRadius ? `${fireflies.lightRadius} ${t("px")}` : t("Desligado")} changed={fireflies.lightRadius !== base.fireflies.lightRadius}
                onChange={lightRadius => setFireflies({ lightRadius })} onReset={() => setFireflies({ lightRadius: base.fireflies.lightRadius })}
                hint={t("Alcance do brilho gradual que cada vagalume espalha em volta. 0: só o ponto do vagalume.")} />
            )}
          </div>
          <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t("Cada cena toca a sua zona (Campo, Noite, Feira…). Desligado, só as Zonas do mapa tocam; fora delas não há percussão nem drone.")}>
            <span>{t("Zonas das cenas")}</span>
            <input type="checkbox" checked={patioSceneMusic(layout.settings)} onChange={e => {
              const { sceneMusic: _old, ...rest } = layout.settings ?? {}
              onChange({ ...layout, settings: e.target.checked ? rest : { ...rest, sceneMusic: false } })
            }} className="h-5 w-5 accent-[var(--primary)]" />
          </label>
          <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t("Tiros, golpes, arremessos e o gancho de um player tiram vida dos outros. Com a vida zerada, ele vira Kid e larga os itens.")}>
            <span>{t("Dano entre jogadores")}</span>
            <input type="checkbox" checked={patioPvp(layout.settings)} onChange={e => {
              const { pvp: _old, ...rest } = layout.settings ?? {}
              onChange({ ...layout, settings: e.target.checked ? { ...rest, pvp: true } : rest })
            }} className="h-5 w-5 accent-[var(--primary)]" />
          </label>
          <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t("Os terraços e a placa ao fundo da Vila dos Telhados, no fim do mundo. O Templo do Gongo e as casas da Vila são elementos do Modo editor.")}>
            <span>{t("Fundo da Vila")}</span>
            <input type="checkbox" checked={patioTemple(layout.settings)} onChange={e => {
              const { temple: _old, ...rest } = layout.settings ?? {}
              onChange({ ...layout, settings: e.target.checked ? rest : { ...rest, temple: false } })
            }} className="h-5 w-5 accent-[var(--primary)]" />
          </label>
          </div>
          </>}
          {tab === "Cores" && <PaletteFields palette={layout.settings?.palette} sky={layout.settings?.sky} onChange={palette => {
            const { palette: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: palette ? { ...rest, palette } : rest })
          }} />}
          {tab === "Piks" && <div className="grid gap-field px-4 pb-4">
            <PatioRange label={t("Zumbis e aliens que deixam Piks")} min={PATIO_PIKS.chance.min} max={PATIO_PIKS.chance.max} step={PATIO_PIKS.chance.step} value={piks.chance} display={`${piks.chance}%`}
              onChange={chance => setPiks({ chance })} onReset={() => setPiks({ chance: basePiks.chance })}
              hint={t("De cada 100 zumbis e aliens derrubados neste Pátio, quantos deixam Piks. Zero: nenhum.")} />
            <PatioRange label={t("Mínimo de Piks de cada um")} min={PATIO_PIKS.amount.min} max={PATIO_PIKS.amount.max} step={PATIO_PIKS.amount.step} value={piks.min}
              onChange={min => setPiks({ min, max: Math.max(min, piks.max) })} onReset={() => setPiks({ min: basePiks.min, max: Math.max(basePiks.min, piks.max) })}
              hint={t("Quanto deixa cada zumbi ou alien que deixa Piks: um valor sorteado do mínimo ao máximo.")} />
            <PatioRange label={t("Máximo de Piks de cada um")} min={PATIO_PIKS.amount.min} max={PATIO_PIKS.amount.max} step={PATIO_PIKS.amount.step} value={piks.max}
              onChange={max => setPiks({ max, min: Math.min(max, piks.min) })} onReset={() => setPiks({ max: basePiks.max, min: Math.min(basePiks.max, piks.min) })}
              hint={t("Quanto deixa cada zumbi ou alien que deixa Piks: um valor sorteado do mínimo ao máximo.")} />
            <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={t("Ligado, zumbis curados e aliens harmonizados pelas notas também deixam Piks. Desligado, só os derrubados por dano.")}>
              <span>{t("Também ao virar alma musical")}</span>
              <input type="checkbox" checked={piks.converted} onChange={e => setPiks({ converted: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
            </label>
            <PatioRange label={t("Por título do Campo minado")} min={PATIO_PIKS.mineTitle.min} max={PATIO_PIKS.mineTitle.max} step={PATIO_PIKS.mineTitle.step} value={piks.mineTitle}
              onChange={mineTitle => setPiks({ mineTitle })} onReset={() => setPiks({ mineTitle: basePiks.mineTitle })}
              hint={t("Piks que cada título do fim da rodada dá a quem o ganhou. Zero: nenhum.")} />
          </div>}
          {tab === "Céu e luz" && <SkyFields sky={layout.settings?.sky} onChange={sky => {
            const { sky: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: sky ? { ...rest, sky } : rest })
          }} />}
          {tab === "Tempo e clima" && <WeatherFields weather={layout.settings?.weather} base={DEFAULT_PATIO_SETTINGS.weather} onChange={weather => {
            const { weather: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: weather ? { ...rest, weather } : rest })
          }} />}
          {tab === "Estrelas" && <StarFields sky={layout.settings?.sky} onChange={sky => onChange({ ...layout, settings: { ...layout.settings, sky } })} />}
          {tab === "Aurora" && <AuroraFields aurora={layout.settings?.aurora} onChange={aurora => {
            const { aurora: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: aurora ? { ...rest, aurora } : rest })
          }} />}
          {tab === "Montanhas" && <MountainFields mountains={layout.settings?.mountains} onChange={mountains => {
            const { mountains: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: mountains ? { ...rest, mountains } : rest })
          }} />}
          {tab === "Mata" && <ForestFields forest={layout.settings?.forest} skyForest={layout.settings?.sky?.forest !== false} onChange={forest => {
            const { forest: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: forest ? { ...rest, forest } : rest })
          }} />}
          {tab === "Prédios" && <SkylineFields skyline={layout.settings?.skyline} layers={skylineNeighbours(layout.settings)} onChange={skyline => {
            const { skyline: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: skyline ? { ...rest, skyline } : rest })
          }} />}
          {tab === "Nuvens" && <CloudFields clouds={layout.settings?.clouds} skyClouds={layout.settings?.sky?.clouds} onChange={clouds => {
            const { clouds: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: clouds ? { ...rest, clouds } : rest })
          }} />}
          {tab === "Gaivotas" && <SeagullFields seagulls={layout.settings?.seagulls} onChange={seagulls => {
            const { seagulls: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: seagulls && seagulls.amount > 0 ? { ...rest, seagulls } : rest })
          }} />}
          {tab === "Neve" && <SnowfallFields snowfall={layout.settings?.snowfall} onChange={snowfall => {
            const { snowfall: _old, ...rest } = layout.settings ?? {}
            onChange({ ...layout, settings: snowfall ? { ...rest, snowfall } : rest })
          }} />}
        </>
      ) : (
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 px-4 text-[#dfe8df]">
          <dt>{t("Largura limite")}</dt><dd className="font-bold">{screens} {screens === 1 ? t("tela") : t("telas")} · {units(width)} u</dd>
          <dt>{t("Altura limite")}</dt><dd className="font-bold">{units(height)} u</dd>
          <dt>{t("Espaço abaixo do chão")}</dt><dd className="font-bold">{ground} {t("px")}</dd>
          <dt>{t("Limite do inventário")}</dt><dd className="font-bold">{itemsLabel}</dd>
          <dt>{t("Zoom")}</dt><dd className="font-bold">{zoomLabel(zoom)}</dd>
          <dt>{t("Brilho dos itens")}</dt><dd className="font-bold">{glow.min < glow.amount ? `${glowLabel} · ${units(glow.distance)} u` : glowLabel}</dd>
          <dt>{t("Vagalumes")}</dt><dd className="font-bold">{fireflies.amount ? (fireflies.lightRadius ? `${fireflies.amount} · ${fireflies.lightRadius} ${t("px")}` : String(fireflies.amount)) : t("Desligado")}</dd>
          <dt>{t("Zonas das cenas")}</dt><dd className="font-bold">{patioSceneMusic(layout.settings) ? t("Ligadas") : t("Desligadas")}</dd>
          <dt>{t("Cores")}</dt><dd className="font-bold">{t(paletteOf(layout.settings?.palette?.id ?? "")?.label ?? "Sem filtro")}</dd>
          <dt>{t("Céu")}</dt><dd className="font-bold">{layout.settings?.sky ? hourLabel(layout.settings.sky.hour) : t("Clássico")}</dd>
          <dt>{t("Dano entre jogadores")}</dt><dd className="font-bold">{patioPvp(layout.settings) ? t("Ligado") : t("Desligado")}</dd>
          <dt>{t("Fundo da Vila")}</dt><dd className="font-bold">{patioTemple(layout.settings) ? t("Sim") : t("Não")}</dd>
          <dt>{t("Lock")}</dt><dd className="font-bold">{layout.settings?.locked ? t("Travado") : t("Livre")}</dd>
          <dt>{t("Montanhas")}</dt><dd className="font-bold">{layout.settings?.mountains?.show === false ? t("Escondidas") : t("Visíveis")}</dd>
          <dt>{t("Gaivotas")}</dt><dd className="font-bold">{layout.settings?.seagulls?.amount ? `${layout.settings.seagulls.amount}%` : t("Desligado")}</dd>
        </dl>
      )}
      <SaveToGameButton part="settings" save={() => saveDefaultPatioSettings(layout.settings, screens)} onRevert={canEdit ? revert : undefined} className="justify-end px-4 py-3" />
      {!canEdit && <p className="px-4 py-3 text-[10px] leading-relaxed text-[#93a79a]">{t("Só quem pode editar este Pátio muda as configurações.")}</p>}
      </div>
    </FloatingPanel>
  )
}
