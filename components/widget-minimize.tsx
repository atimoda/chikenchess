"use client"

// Minimizar, shared by every match widget (Mixer, Piece Params, Spectrogram, Debug, Piece Debug, Bot Control), in the
// campaign, online and over the Pátio: a second round button right of the power button folds the widget down to its
// title strip and opens it again. Each widget shows `WidgetTitleStrip` in place of its content while minimized, sizes
// its `Resizable` with `WIDGET_MINIMIZED_CLASS` and turns its resize handles off (`useWidgetResize`). The game keeps
// which widgets are minimized with `useWidgetMinimize`; `WidgetToggleLayer` draws the button over the board for the
// floating widgets, and each widget draws its own when stacked (phones).
import type React from "react"
import { useCallback, useState, type CSSProperties, type ReactNode } from "react"
import { ChevronDown, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

/** Height of a minimized widget: its title strip (px). */
export const WIDGET_STRIP_PX = 32
/** How far right of the power button's left edge the Minimizar button sits (px). */
export const WIDGET_MINIMIZE_OFFSET_PX = 36
/** On a widget's `Resizable` while minimized: only the title strip's height, whatever size it was resized to (which
 * it gets back when it opens: the size stays in the Resizable's own state). */
export const WIDGET_MINIMIZED_CLASS = "!h-8 !min-h-0 !max-h-8"

const NEVER = () => false
/** Which widgets of a match are minimized, by id; `folded`: the ones that begin so (a function that never changes). */
export function useWidgetMinimize(folded: (id: string) => boolean = NEVER) {
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(() => new Set())
  const toggle = useCallback((id: string) => setFlipped(prev => {
    const next = new Set(prev)
    if (!next.delete(id)) next.add(id)
    return next
  }), [])
  const is = useCallback((id: string) => flipped.has(id) !== folded(id), [flipped, folded])
  return { is, toggle }
}

interface WidgetMinimizeButtonProps {
  /** The widget's name, as on its power button ("Mixer", "Piece Params"...). */
  name: string
  minimized: boolean
  onToggle: () => void
  /** The widget is on: the border follows the power button's. */
  isOn?: boolean
  className?: string
  style?: CSSProperties
}

/** The round Minimizar / Restaurar button, right of a widget's power button. */
export function WidgetMinimizeButton({ name, minimized, onToggle, isOn = true, className, style }: WidgetMinimizeButtonProps) {
  const t = useT()
  const label = t(minimized ? "Restaurar {name}" : "Minimizar {name}", { name: t(name) })
  return <button
    type="button"
    data-no-drag
    aria-label={label}
    aria-expanded={!minimized}
    title={label}
    className={cn("flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-background text-white shadow-md transition-colors hover:text-[#60a5fa]", className)}
    style={{ borderColor: isOn ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)", backgroundColor: isOn ? undefined : "color-mix(in srgb, var(--background) 50%, transparent)", ...style }}
    onPointerDown={event => event.stopPropagation()}
    onMouseDown={event => event.stopPropagation()}
    onTouchStart={event => event.stopPropagation()}
    onClick={event => { event.stopPropagation(); onToggle() }}
  >
    {minimized ? <ChevronDown className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
  </button>
}

interface WidgetBackButtonProps {
  onBack: () => void
  isOn?: boolean
  className?: string
  style?: CSSProperties
  buttonRef?: React.Ref<HTMLButtonElement>
}

/** The round Voltar button at the top-right corner of the FX widget, matching On/Off and Minimizar. */
export function WidgetBackButton({ onBack, isOn = true, className, style, buttonRef }: WidgetBackButtonProps) {
  const t = useT()
  return <button
    ref={buttonRef}
    type="button"
    data-no-drag
    aria-label={t("Back to Score")}
    title={t("Back to the instrument list")}
    className={cn("flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-background text-white shadow-md transition-colors hover:text-[#60a5fa]", className)}
    style={{ borderColor: isOn ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)", backgroundColor: isOn ? undefined : "color-mix(in srgb, var(--background) 50%, transparent)", ...style }}
    onPointerDown={event => event.stopPropagation()}
    onMouseDown={event => event.stopPropagation()}
    onTouchStart={event => event.stopPropagation()}
    onClick={event => { event.stopPropagation(); onBack() }}
  >
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" /></svg>
  </button>
}

/** The Voltar button anchored at the top-right corner of a widget; hidden (kept as anchor) while portalized. */
export function WidgetBackAnchor({ portalized, ...button }: WidgetBackButtonProps & { portalized?: boolean }) {
  return <WidgetBackButton {...button} className={cn("absolute z-[70]", portalized && "invisible pointer-events-none", button.className)}
    style={{ top: -5, right: -8, ...button.style }} />
}

/** The Minimizar button inside a widget, next to its power button; hidden (but kept as an anchor) while
 * `WidgetToggleLayer` draws it over the board. */
export function WidgetMinimizeAnchor({ portalized, ...button }: WidgetMinimizeButtonProps & { portalized?: boolean }) {
  return <WidgetMinimizeButton {...button} className={cn("absolute z-[70]", portalized && "invisible pointer-events-none", button.className)}
    style={{ top: -5, left: WIDGET_MINIMIZE_OFFSET_PX - 8, ...button.style }} />
}

/** What a minimized widget shows: its title alone, centred on the strip (the strip is the widget's drag handle). */
export function WidgetTitleStrip({ children, dimmed = false, className }: { children: ReactNode; dimmed?: boolean; className?: string }) {
  return <div className={cn("pointer-events-none relative z-50 flex h-8 items-center justify-center pl-16 pr-3", dimmed && "opacity-50 grayscale", className)}>
    <span className="truncate font-mono text-xs font-bold uppercase tracking-wider text-white">{children}</span>
  </div>
}
