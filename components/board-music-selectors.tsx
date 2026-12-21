"use client"

import type React from "react"
import { ChevronDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ROOTS, SCALES, type CreativeSession } from "@/lib/music/creative"
import { HARMONY_PLANS, type HarmonyPlanId } from "@/lib/music/harmony"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import { GoldenEggMark } from "@/components/match/egg-counter"

interface BoardMusicSelectorsProps {
  cityColor: string
  disabled?: boolean
  tonality: { root: CreativeSession["root"]; scale: CreativeSession["scale"] | null }
  baseTonality: Pick<CreativeSession, "root" | "scale">
  currentScaleLabel: string
  onTonalityChange: (root: CreativeSession["root"], scale: CreativeSession["scale"]) => void
  harmony: HarmonyPlanId
  onHarmonyChange: (harmony: HarmonyPlanId) => void
  openDropdown: BoardDropdownId
  setOpenDropdown: React.Dispatch<React.SetStateAction<BoardDropdownId>>
  /** "bottom": the copy in the bottom-right corner (components/match/player-kit-selectors.tsx), with its own menus that open upwards. */
  slot?: "top" | "bottom"
  /** Key and scale cannot change here (the progression still can): the header once a match started. */
  tonalityDisabled?: boolean
  /** Golden eggs a key/scale costs (lib/music/tonality-cost.ts); shown as "X [egg]" at the end of each item, none for 0. */
  costOf?: (root: CreativeSession["root"], scale: CreativeSession["scale"]) => number
}

/**
 * Header chips of the match (year/city title and the tone, scale and harmony
 * selectors) share the globe button's size and hover look: the same dark fill
 * and border, white letters and a glow in the city color. An open dropdown takes the pressed header buttons' look
 * (MATCH_HEADER_BUTTON_CLASS): the city color as background with dark letters.
 * Expects `--city-neon` on the element or an ancestor.
 */
export const BOARD_HEADER_CHIP_CLASS = "pointer-events-auto inline-flex h-9 max-w-full items-center gap-1 rounded-md border border-transparent bg-transparent px-2.5 leading-none text-[var(--city-neon)] transition-all hover:border-input hover:bg-input/50 hover:text-white hover:shadow-[0_0_10px_var(--city-neon)] data-[state=open]:border-[var(--city-neon)] data-[state=open]:bg-[var(--city-neon)] data-[state=open]:text-black data-[state=open]:shadow-none data-[state=open]:hover:border-[var(--city-neon)] data-[state=open]:hover:bg-[var(--city-neon)] data-[state=open]:hover:text-black focus-visible:border-[var(--city-neon)] focus-visible:outline-none disabled:pointer-events-none"

export type BoardDropdownId = "root" | "scale" | "harmony" | "bottom-kit" | "bottom-root" | "bottom-scale" | "bottom-harmony" | null

export function BoardMusicSelectors({ disabled = false, cityColor, tonality, baseTonality, currentScaleLabel, onTonalityChange, harmony, onHarmonyChange, openDropdown, setOpenDropdown, slot = "top", tonalityDisabled = false, costOf }: BoardMusicSelectorsProps) {
  const t = useT()
  const bottom = slot === "bottom"
  const ids = bottom ? { root: "bottom-root", scale: "bottom-scale", harmony: "bottom-harmony" } as const : { root: "root", scale: "scale", harmony: "harmony" } as const
  const menu = (id: Exclude<BoardDropdownId, null>) => ({ open: openDropdown === id, onOpenChange: (open: boolean) => setOpenDropdown(current => open ? id : current === id ? null : current) })
  const side = bottom ? "top" as const : "bottom" as const
  const triggerClass = BOARD_HEADER_CHIP_CLASS
  const triggerStyle = {
    "--city-neon": cityColor,
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    letterSpacing: "inherit",
    textTransform: "uppercase",
  } as React.CSSProperties
  const menuStyle = {
    color: cityColor,
    colorScheme: "dark",
    scrollbarColor: "rgba(255,255,255,.5) transparent",
    scrollbarWidth: "thin",
    "--city-dropdown-hover": `color-mix(in srgb, ${cityColor} 50%, black)`,
  } as React.CSSProperties
  const menuItemClass = (selected: boolean) => cn(
    "whitespace-nowrap pl-2 [&>span:first-child]:hidden text-xs hover:bg-[var(--city-dropdown-hover)] focus:bg-[var(--city-dropdown-hover)] data-[highlighted]:bg-[var(--city-dropdown-hover)]",
    selected ? "text-white" : "text-white/60",
    costOf && "flex items-center justify-between gap-4",
  )
  const price = (root: CreativeSession["root"], scale: CreativeSession["scale"]) => {
    const cost = costOf?.(root, scale) ?? 0
    return cost > 0 ? <span className="flex shrink-0 items-center gap-1 tabular-nums text-amber-200" aria-label={t("{n} golden eggs", { n: cost })}>{cost}<GoldenEggMark /></span> : null
  }

  return <div role="group" aria-label={t("Tom, escala e harmonia")} className="contents">
    <DropdownMenu {...menu(ids.root)}>
      <DropdownMenuTrigger asChild>
        <button disabled={disabled || tonalityDisabled} type="button" aria-label={t("Tom da partida")} data-city-dropdown className={`${triggerClass} min-w-0 max-w-full`} style={triggerStyle}>
          <span className="truncate">{tonality.root}</span><ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={bottom ? "end" : "start"} className={cn(bottom ? "z-[300]" : "z-[135]", "max-h-72 w-max min-w-0")} style={menuStyle}>
        <DropdownMenuRadioGroup value={tonality.root} onValueChange={root => onTonalityChange(root as CreativeSession["root"], baseTonality.scale)}>
          {ROOTS.map(root => <DropdownMenuRadioItem key={root} value={root} className={menuItemClass(root === tonality.root)}><span>{root}</span>{price(root, baseTonality.scale)}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>

    <DropdownMenu {...menu(ids.scale)}>
      <DropdownMenuTrigger asChild>
        <button disabled={disabled || tonalityDisabled} type="button" aria-label={t("Escala da partida")} data-city-dropdown className={`${triggerClass} min-w-0 max-w-full`} style={triggerStyle}>
          <span className="truncate">{currentScaleLabel}</span><ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={bottom ? "end" : "start"} className={cn(bottom ? "z-[300]" : "z-[135]", "max-h-72 w-max min-w-0")} style={menuStyle}>
        <DropdownMenuRadioGroup value={tonality.scale ?? "__active-scale"} onValueChange={scale => { if (scale !== "__active-scale") onTonalityChange(baseTonality.root, scale as CreativeSession["scale"]) }}>
          {tonality.scale === null && <DropdownMenuRadioItem value="__active-scale" disabled className={menuItemClass(true)} title={currentScaleLabel}>{currentScaleLabel} · {t("vigente")}</DropdownMenuRadioItem>}
          {Object.keys(SCALES).map(scale => <DropdownMenuRadioItem key={scale} value={scale} className={menuItemClass(scale === tonality.scale)}><span>{scale}</span>{price(baseTonality.root, scale as CreativeSession["scale"])}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>

    <DropdownMenu {...menu(ids.harmony)}>
      <DropdownMenuTrigger asChild>
        <button disabled={disabled} type="button" aria-label={t("Harmonia da partida")} data-city-dropdown className={`${triggerClass} min-w-0 max-w-full`} style={triggerStyle}>
          <span className="truncate">{t(HARMONY_PLANS[harmony].compactLabel)}</span><ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" className={cn(bottom ? "z-[300]" : "z-[135]", "max-h-72 w-max min-w-0 max-w-[min(90vw,24rem)]")} style={menuStyle}>
        <DropdownMenuRadioGroup value={harmony} onValueChange={value => onHarmonyChange(value as HarmonyPlanId)}>
          {Object.entries(HARMONY_PLANS).map(([id, plan]) => <DropdownMenuRadioItem key={id} value={id} className={menuItemClass(id === harmony)}>{t(plan.label)}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
}
