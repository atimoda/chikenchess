// What this browser remembers about the Modo editor's docked panel, and where the panel opens. Pure: the screen and
// the storage are read by components/pigchicken/editor-dock.tsx.
//
// The panel has one side for each way the screen is turned: on a wide one (a desktop, a phone lying down) it docks at
// the right, on an upright one (taller than wide) at the bottom, until the person chooses another side for that way.
export type DockSide = "right" | "top" | "bottom"
/** `side` is where it docks on a wide screen and `tall` on an upright one; `w` and `h` are its width and height. */
export type DockPref = { on: boolean; w: number; side: DockSide; h: number; tall: DockSide }

const SIDES: DockSide[] = ["right", "top", "bottom"]
const isSide = (v: unknown): v is DockSide => SIDES.includes(v as DockSide)

/** Nothing chosen yet: docked, at the right of a wide screen and at the bottom of an upright one. */
export const DEFAULT_DOCK_PREF: DockPref = { on: true, w: 300, side: "right", h: 260, tall: "bottom" }

/** An upright screen: taller than wide. */
export const tallScreen = (width: number, height: number) => height > width

/** What was saved, or the default. A choice saved before there was a side for the upright screen keeps a top or
 *  bottom panel there too; one at the right goes to the bottom, as the right is no place for it on that screen. */
export function parseDockPref(saved: unknown): DockPref {
  const s = saved as Partial<DockPref> | null
  if (!s || typeof s !== "object" || typeof s.on !== "boolean" || !Number.isFinite(s.w)) return DEFAULT_DOCK_PREF
  const side = isSide(s.side) ? s.side : DEFAULT_DOCK_PREF.side
  return {
    on: s.on, w: s.w as number, side,
    h: Number.isFinite(s.h) ? s.h as number : DEFAULT_DOCK_PREF.h,
    tall: isSide(s.tall) ? s.tall : side === "right" ? DEFAULT_DOCK_PREF.tall : side,
  }
}

/** The side it docks at on this screen. */
export const dockSideOf = (pref: DockPref, tall: boolean): DockSide => (tall ? pref.tall : pref.side)

/** A side's button: the side the panel is docked at undocks it; another one (or any, when it floats) docks it there,
 *  and that becomes the side of this way of holding the screen only. */
export function chooseDockSide(pref: DockPref, tall: boolean, next: DockSide): DockPref {
  if (pref.on && dockSideOf(pref, tall) === next) return { ...pref, on: false }
  return tall ? { ...pref, on: true, tall: next } : { ...pref, on: true, side: next }
}
