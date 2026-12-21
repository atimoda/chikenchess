"use client"

// The bottom player's kit, key, scale and progression, in the match's bottom-right corner (the header shows the top
// player's). The kit changes during the match among the kits of the stages this player conquered; the others show
// dimmed with a padlock, and hovering or clicking one says "Locked (Campaign)". Once the match started the key and scale are this player's own and cost golden eggs. Docs: docs/mechanics/widgets/match-layout-and-kit.md.
import { useMemo, useState, type CSSProperties, type Dispatch, type Ref, type SetStateAction } from "react"
import { ChevronDown, Lock } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { BOARD_HEADER_CHIP_CLASS, BoardMusicSelectors, type BoardDropdownId } from "@/components/board-music-selectors"
import { getCityById } from "@/lib/cities-data"
import { DEFAULT_KIT_GROUPS } from "@/lib/music/city-kits"
import type { CreativeSession } from "@/lib/music/creative"
import type { HarmonyPlanId } from "@/lib/music/harmony"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

/** Every campaign stage's kit once, in map order, the unlocked ones first. */
export function orderedMatchKits(unlocked: ReadonlySet<string>): { id: string; label: string; locked: boolean }[] {
  const seen = new Set<string>()
  const all = DEFAULT_KIT_GROUPS.flatMap(group => group.kits).filter(kit => !seen.has(kit.id) && seen.add(kit.id)).map(kit => {
    const city = getCityById(kit.id)
    return { id: kit.id, label: city ? `${city.year} ${city.name.toUpperCase()}` : kit.label, locked: !unlocked.has(kit.id) }
  })
  return [...all.filter(kit => !kit.locked), ...all.filter(kit => kit.locked)]
}

interface PlayerKitSelectorsProps {
  cityColor: string
  /** The kit this player plays (a city id). */
  kitId: string
  /** Kits this player may pick (stages conquered and the match's own); null: the kit is fixed (online). */
  unlocked: ReadonlySet<string> | null
  onKitChange?: (cityId: string) => void
  tonality: { root: CreativeSession["root"]; scale: CreativeSession["scale"] | null }
  baseTonality: Pick<CreativeSession, "root" | "scale">
  currentScaleLabel: string
  onTonalityChange: (root: CreativeSession["root"], scale: CreativeSession["scale"]) => void
  harmony: HarmonyPlanId
  onHarmonyChange: (harmony: HarmonyPlanId) => void
  openDropdown: BoardDropdownId
  setOpenDropdown: Dispatch<SetStateAction<BoardDropdownId>>
  /** Golden eggs a key/scale costs once the match started (shown in each item). */
  costOf?: (root: CreativeSession["root"], scale: CreativeSession["scale"]) => number
  disabled?: boolean
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLDivElement>
}

export function PlayerKitSelectors({ cityColor, kitId, unlocked, onKitChange, openDropdown, setOpenDropdown, disabled, className, style, ref, ...music }: PlayerKitSelectorsProps) {
  const t = useT()
  const [lockedHint, setLockedHint] = useState<string | null>(null)
  const kits = useMemo(() => orderedMatchKits(unlocked ?? new Set([kitId])), [unlocked, kitId])
  const kitCity = getCityById(kitId)
  const kitLabel = kitCity ? `${kitCity.year} ${kitCity.name.toUpperCase()}` : kitId
  const chipStyle = { "--city-neon": cityColor, fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", letterSpacing: "inherit" } as CSSProperties
  const lockedText = t("Locked (Campaign)")
  return <div ref={ref} role="group" aria-label={t("Seu kit, tom, escala e progressão")}
    className={cn("flex flex-wrap items-center justify-end gap-x-1 gap-y-1 text-[11px] font-semibold leading-none tracking-[0.025em] sm:text-xs md:text-sm", className)}
    style={{ color: cityColor, fontFamily: '"Bitcount Prop Single", sans-serif', fontVariantNumeric: "tabular-nums", "--city-neon": cityColor, ...style } as CSSProperties}>
    {unlocked && onKitChange
      ? <DropdownMenu open={openDropdown === "bottom-kit"} onOpenChange={open => { if (!open) setLockedHint(null); setOpenDropdown(current => open ? "bottom-kit" : current === "bottom-kit" ? null : current) }}>
          <DropdownMenuTrigger asChild>
            <button disabled={disabled} type="button" aria-label={t("Kit")} title={t("Kit")} data-city-dropdown className={cn(BOARD_HEADER_CHIP_CLASS, "min-w-0 max-w-full uppercase")} style={chipStyle}>
              <span className="truncate">{kitLabel}</span><ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-70" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="z-[300] max-h-80 w-max min-w-64" style={{ color: cityColor, colorScheme: "dark", scrollbarColor: "rgba(255,255,255,.5) transparent", scrollbarWidth: "thin", "--city-dropdown-hover": `color-mix(in srgb, ${cityColor} 50%, black)` } as CSSProperties}>
            {kits.map(kit => <DropdownMenuItem key={kit.id}
              title={kit.locked ? lockedText : undefined}
              aria-disabled={kit.locked || undefined}
              onSelect={event => {
                if (kit.locked) { event.preventDefault(); setLockedHint(kit.id); return }
                if (kit.id !== kitId) onKitChange(kit.id)
              }}
              className={cn("group/kit flex items-center justify-between gap-3 whitespace-nowrap pl-2 text-xs",
                kit.locked ? "text-white/30 focus:bg-transparent data-[highlighted]:bg-transparent" : "hover:bg-[var(--city-dropdown-hover)] focus:bg-[var(--city-dropdown-hover)] data-[highlighted]:bg-[var(--city-dropdown-hover)]",
                !kit.locked && (kit.id === kitId ? "text-white" : "text-white/60"))}>
              <span>{kit.label}</span>
              {kit.locked && <span className="flex items-center gap-1.5 text-[10px] text-white/45">
                <span className={cn("hidden group-hover/kit:inline", lockedHint === kit.id && "inline")}>{lockedText}</span>
                <Lock aria-hidden="true" className="size-3" />
              </span>}
            </DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      : <span className={cn(BOARD_HEADER_CHIP_CLASS, "min-w-0 uppercase hover:border-transparent hover:bg-transparent hover:text-[var(--city-neon)] hover:shadow-none")} style={chipStyle}><span className="truncate">{kitLabel}</span></span>}
    <BoardMusicSelectors slot="bottom" disabled={disabled} cityColor={cityColor} openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} {...music} />
  </div>
}
