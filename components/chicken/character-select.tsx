"use client"

// Character selection, shown when the globe's portal takes her to the Pátio (components/chicken/chicken-portal.tsx):
// Classe, Raça and Especialidade, the last as three diagrams where each category's distance from the centre is its
// level of Destreza (lib/chicken/dexterity.ts). Rules and storage in lib/chicken/character-pick.ts; the
// abilities' influence on the body in lib/chicken/roles.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Crosshair, Drum, Guitar, HeartPulse, Lock, Magnet, Shield, X } from "lucide-react"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { lookOwned, unlockAllSaved } from "@/lib/chicken/unlocks"
import { CHAR_CLASSES, SPECIALTIES, charClass, raceRowShift, classRaces, classDex, defaultDex, raceTitle, confirmCharacterPick, type CharClassId, type SpecialtyId } from "@/lib/chicken/character-pick"
import { DEX_LEVELS, DEX_MAX, DEX_TOTAL, distanceOfLevel, levelAtDistance, setLevel } from "@/lib/chicken/dexterity"
import { fullView } from "./chicken-vestiario"
import { BazookaIcon, CardIcon, KeysIcon, PistolIcon, TrumpetIcon } from "./dex-icons"
import { SaveToGameButton, useIsAdmin } from "@/components/admin/save-to-game-button"
import { saveDefaultClassDex, saveDefaultRaceDex } from "@/lib/admin/game-defaults-client"
import { isBaseRace, raceDex } from "@/lib/chicken/race-dex"
import { refreshGameDefaults } from "@/lib/game-defaults"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import { isPadFocus, usePadEvents } from "@/components/pad-nav"

const ICONS: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  wind: TrumpetIcon, strings: Guitar, keys: KeysIcon, percussion: Drum,
  light: PistolIcon, heavy: BazookaIcon, utility: CardIcon,
  healer: HeartPulse, control: Magnet, tank: Shield, fragger: Crosshair,
}
// from Desastre (grey) to Virtuoso (gold)
const LEVEL_COLOR = ["#7d858c", "#b9c2c9", "#7fe0b3", "#3fcf6b", "#3d8bff", "#b45cff", "#ffbf3a"]

// the diamond's clip: a square turned on its point
const DIAMOND = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)"

function Figure({ breed }: { breed: string }) {
  const html = useMemo(() => {
    const look = LOOK_ART.breedLook(breed)
    return { view: fullView(look), art: LOOK_ART.compose(look) }
  }, [breed])
  return <svg viewBox={html.view} aria-hidden="true" className="h-full w-full" dangerouslySetInnerHTML={{ __html: html.art }} />
}

// the size of every diamond: the characters' tiles and the diagrams' categories
const TILE = 77
// the races fit under the classes like a honeycomb: each one between two of the row above, as far from them (edge to
// edge) as the classes are from each other (GAP, tip to tip). STEP: from one tile's centre to the next in a row;
// DROP: from the classes' centres to the races'
const GAP = 10, STEP = TILE + GAP, DROP = TILE + GAP * Math.SQRT2 - STEP / 2

// the diamond's look: a border, the inside and what goes in it; on hover a light runs round the border with a glow
// that follows it (`lit`: the light can run; locked characters stay still)
function Diamond({ border, inside, lit, children }: { border: string; inside: string; lit: boolean; children: React.ReactNode }) {
  const sweep = <span className="absolute -inset-1/4 animate-spin" style={{ background: "conic-gradient(from 0deg, transparent 0 68%, rgba(255,255,255,0.95) 84%, transparent 100%)", animationDuration: "1.6s" }} />
  return (
    <>
      {lit && (
        <span aria-hidden="true" className="pointer-events-none absolute -inset-[6px] opacity-0 blur-[5px] transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[pad-focus]:opacity-100">
          <span className="absolute inset-[6px] overflow-hidden" style={{ clipPath: DIAMOND }}>{sweep}</span>
        </span>
      )}
      <span className="absolute inset-0 overflow-hidden" style={{ clipPath: DIAMOND, background: border }}>
        {lit && <span className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[pad-focus]:opacity-100">{sweep}</span>}
      </span>
      <span className="absolute inset-[3px] overflow-hidden" style={{ clipPath: DIAMOND, background: inside }}>{children}</span>
    </>
  )
}

// a tile: a diamond with the character in it; locked characters are grey (a click on one is the caller's: it says
// no). `onHover`: a mouse came in (true) or left (false); the name shows in the selection's title, not as a tooltip
// `near`: not picked, but a race of its own is (a class tile while another race of the class is picked). The gamepad's
// focus shows what the hover shows (components/pad-nav.tsx); `first`: where its focus starts
function Tile({ on, near = false, locked, label, first = false, onPick, onHover, children }: { on: boolean; near?: boolean; locked: boolean; label: string; first?: boolean; onPick: () => void; onHover?: (over: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-disabled={locked || undefined}
      aria-label={label}
      onClick={onPick}
      onPointerEnter={e => { if (e.pointerType === "mouse") onHover?.(true) }}
      onPointerLeave={e => { if (e.pointerType === "mouse") onHover?.(false) }}
      onFocus={e => { if (isPadFocus(e.currentTarget)) onHover?.(true) }}
      onBlur={() => onHover?.(false)}
      data-pad-ring="none"
      data-pad-autofocus={first || undefined}
      className="group relative shrink-0 cursor-pointer outline-none"
      style={{ width: TILE, height: TILE, filter: on ? "drop-shadow(0 0 8px rgba(31,211,154,0.55))" : undefined }}
    >
      <span className={cn("absolute inset-0", locked && "opacity-40 grayscale")}>
        <Diamond lit={!locked} border={on ? "#1fd39a" : near ? "#1d7a5d" : "#3a3e42"} inside={on ? "radial-gradient(90% 80% at 50% 75%, #24453a, #101a15)" : "radial-gradient(90% 80% at 50% 75%, #1a241f, #0b110e)"}>
          <span className="absolute inset-[16%]">{children}</span>
        </Diamond>
      </span>
    </button>
  )
}

// one row of tiles that never wraps: centred when it fits, else it scrolls sideways, dragged with the mouse (a drag
// is not a click) or the finger (the browser's own scrolling). `still`: while the races fly, nothing is clipped
function DragRow({ still = false, rowRef, className, innerClassName = "flex gap-2.5", children }: { still?: boolean; rowRef?: React.Ref<HTMLDivElement>; className?: string; innerClassName?: string; children: React.ReactNode }) {
  const drag = useRef<{ x: number; left: number; moved: boolean; id: number } | null>(null)
  const dragged = useRef(false)
  const boxRef = useRef<HTMLDivElement>(null)
  return (
    <div
      ref={boxRef}
      className={cn("-mx-4 py-2 [scrollbar-width:none] sm:-mx-6 [&::-webkit-scrollbar]:hidden", still ? "overflow-visible" : "overflow-x-auto overflow-y-hidden", className)}
      style={{ touchAction: "pan-x pan-y" }}
      onPointerDown={e => { dragged.current = false; if (e.pointerType === "mouse" && boxRef.current) drag.current = { x: e.clientX, left: boxRef.current.scrollLeft, moved: false, id: e.pointerId } }}
      onPointerMove={e => {
        const g = drag.current, box = boxRef.current
        if (!g || g.id !== e.pointerId || !box) return
        if (!g.moved && Math.abs(e.clientX - g.x) > 5) { g.moved = true; box.setPointerCapture(e.pointerId) }
        if (g.moved) box.scrollLeft = g.left - (e.clientX - g.x)
      }}
      onPointerUp={() => { dragged.current = !!drag.current?.moved; drag.current = null }}
      onClickCapture={e => { if (dragged.current) { dragged.current = false; e.stopPropagation(); e.preventDefault() } }}
      onPointerCancel={() => { drag.current = null }}
    >
      <div ref={rowRef} className={cn("mx-auto w-max px-4 sm:px-6", innerClassName)}>{children}</div>
    </div>
  )
}

// ---------- a Destreza diagram ----------
// R: the distance of Desastre; R0: of Virtuoso, a ring around the centre; the levels between are evenly spaced rings
// (room above and below for the names of the nodes at the edge)
const BOX = 360, CX = BOX / 2, CY = 214, H = 394, R = 150, R0 = 58, NODE = TILE

// a category's diamond: the size of a tile at the centre (Virtuoso), half of it at the edge (Desastre)
const nodeSize = (level: number) => NODE * (0.5 + 0.5 * level / DEX_MAX)

// `off`: no class picked yet: grey and faded, all the categories as far from the centre, not to be moved, and their
// names and levels hidden (they fade in with the first class and out when there is none again)
function DexDiagram({ label, cats, levels, onChange, off = false }: { label: string; cats: { id: string; label: string }[]; levels: number[]; onChange: (levels: number[]) => void; off?: boolean }) {
  const t = useT()
  const boxRef = useRef<HTMLDivElement>(null)
  // where each category stands, and what its text says: while it fades out, still the levels it had
  const stand = off ? cats.map(() => DEX_TOTAL / cats.length) : levels
  const [said, setSaid] = useState(levels)
  if (!off && said !== levels) setSaid(levels)
  // the drag: which category, and the levels when it began (the others change from those, so going back restores them)
  const drag = useRef<{ i: number; base: number[]; pointer: number } | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  // an even count stands on the diagonals (four: two up, two down), so no two neighbours' names meet in the middle
  const angle = (i: number) => -Math.PI / 2 - (cats.length % 2 ? 0 : Math.PI / cats.length) + (i * Math.PI * 2) / cats.length
  const at = (i: number) => {
    const d = distanceOfLevel(stand[i], R0, R), a = angle(i)
    return { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d }
  }
  const move = (e: React.PointerEvent) => {
    const g = drag.current, box = boxRef.current
    if (!g || g.pointer !== e.pointerId || !box) return
    const rect = box.getBoundingClientRect(), k = rect.width / BOX || 1
    const px = (e.clientX - rect.left) / k - CX, py = (e.clientY - rect.top) / k - CY
    const a = angle(g.i)
    // along its own spoke, from ring to ring: the nearer the centre, the higher its level
    onChange(setLevel(g.base, g.i, levelAtDistance(px * Math.cos(a) + py * Math.sin(a), R0, R)))
  }
  const end = (e: React.PointerEvent) => { if (drag.current?.pointer === e.pointerId) { drag.current = null; setDragging(null) } }
  // the gamepad (components/pad-nav.tsx): A grabs the focused category and A again lets go of it, B lets go with the
  // levels they had back; while grabbed ↑/↓ take it a level up or down, LT/RT two, and the left stick pulled toward
  // the centre takes it up (away, down), the further it is pushed the faster; like a drag the others change from the
  // levels at the grab
  const groupRef = useRef<HTMLDivElement>(null)
  const padGrab = useRef<{ i: number; base: number[]; value: number } | null>(null)
  const padSet = (g: { i: number; base: number[]; value: number }, v: number) => { g.value = Math.max(0, Math.min(DEX_MAX, v)); onChange(setLevel(g.base, g.i, g.value)) }
  const letGo = (restore: boolean) => { const g = padGrab.current; if (!g) return; padGrab.current = null; setDragging(null); if (restore) onChange(g.base) }
  usePadEvents(groupRef, {
    press: (d, target) => {
      const g = padGrab.current
      if (!g) {
        const i = Number(target.closest("[data-dex-cat]")?.getAttribute("data-dex-cat"))
        if (d.action !== "a" || off || !Number.isInteger(i)) return false
        padGrab.current = { i, base: levels.slice(), value: levels[i] }
        setDragging(i)
        return true
      }
      if (d.action === "a" || d.action === "b") { letGo(d.action === "b"); return true }
      // (Start lets go and plays)
      if (d.action === "start") { letGo(false); return false }
      const step = d.source === "button" ? ({ up: 1, down: -1, lt: -2, rt: 2 } as Partial<Record<string, number>>)[d.action] : undefined
      if (step) padSet(g, Math.round(g.value) + step)
      return true
    },
    stick: d => {
      const g = padGrab.current
      if (!g || d.stick !== "l") return false
      const a = angle(g.i)
      padSet(g, g.value - (d.x * Math.cos(a) + d.y * Math.sin(a)) * d.mag * 5 * d.dt)
      return true
    },
  })
  const key = (i: number) => (e: React.KeyboardEvent) => {
    if (off) return
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 2, PageDown: -2 }[e.key]
    const to = e.key === "Home" ? 0 : e.key === "End" ? DEX_MAX : step !== undefined ? levels[i] + step : null
    if (to === null) return
    e.preventDefault()
    onChange(setLevel(levels, i, to))
  }
  return (
    <div ref={groupRef} role="group" aria-label={label} className={cn("grid justify-items-center transition-[opacity,filter] duration-300", off && "opacity-40 grayscale")}>
      <div ref={boxRef} className="relative touch-none select-none" style={{ width: BOX, height: H }}>
        <svg className="absolute inset-0" width={BOX} height={H} aria-hidden="true">
          {/* a ring for each level (Desastre's is the dashed one, Virtuoso's the innermost) */}
          {DEX_LEVELS.slice(1).map((l, i) => <circle key={l} cx={CX} cy={CY} r={distanceOfLevel(i + 1, R0, R)} fill="none" stroke="rgba(255,255,255,0.07)" />)}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 4" />
          {cats.map((c, i) => <line key={c.id} x1={CX} y1={CY} x2={CX + Math.cos(angle(i)) * R} y2={CY + Math.sin(angle(i)) * R} stroke="rgba(255,255,255,0.1)" />)}
          <path d={`M${CX} ${CY - 7} L${CX + 7} ${CY} L${CX} ${CY + 7} L${CX - 7} ${CY} Z`} fill="#ffbf3a" opacity={0.8} />
        </svg>
        {cats.map((c, i) => {
          const p = at(i), Icon = ICONS[c.id], color = LEVEL_COLOR[Math.round(stand[i])], name = t(c.label), level = t(DEX_LEVELS[said[i]])
          // (dragged, the categories jump from ring to ring; a change of class glides)
          const ease = dragging === null ? "duration-300 ease-out" : "duration-100 ease-out"
          const size = nodeSize(stand[i])
          // the name and level, centred on the diamond: above one that points up (away from the others), else below it
          const up = Math.sin(angle(i)) < -0.3, gap = size / 2 + 2
          return (
            <div key={c.id} className={cn("absolute transition-[left,top]", ease)} style={{ left: p.x, top: p.y, zIndex: dragging === i ? 2 : 1 }}>
              <button
                type="button"
                role="slider"
                aria-label={name}
                aria-valuemin={0}
                aria-valuemax={DEX_MAX}
                aria-valuenow={levels[i]}
                aria-valuetext={level}
                aria-disabled={off || undefined}
                tabIndex={off ? -1 : undefined}
                data-dex-cat={i}
                data-pad-grab
                data-pad-ring="none"
                onBlur={() => { if (padGrab.current?.i === i) letGo(false) }}
                onKeyDown={key(i)}
                onPointerDown={e => { if (off) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); drag.current = { i, base: levels.slice(), pointer: e.pointerId }; setDragging(i) }}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                className={cn("group absolute outline-none transition-[width,height,left,top]", off ? "cursor-default" : "cursor-grab active:cursor-grabbing", ease)}
                style={{ width: size, height: size, left: -size / 2, top: -size / 2 }}
              >
                <Diamond lit={!off} border={color} inside="#101a15">
                  <span className="absolute inset-0 grid place-items-center">{Icon && <Icon className={cn("transition-[width,height]", ease)} style={{ color, width: size * 0.4, height: size * 0.4 }} aria-hidden="true" />}</span>
                </Diamond>
              </button>
              <div className={cn("pointer-events-none absolute whitespace-nowrap text-center text-xs leading-tight transition-[top,opacity]", ease, off && "opacity-0")} style={{ left: 0, top: up ? -gap : gap, transform: `translate(-50%, ${up ? "-100%" : "0"})` }}>
                <div className="text-[13px] font-semibold text-white">{name}</div>
                <div className="whitespace-nowrap" style={{ color: LEVEL_COLOR[said[i]] }}>{level}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CharacterSelect({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const t = useT()
  const [unlockAll, setUnlockAll] = useState(false)
  useEffect(() => { setUnlockAll(unlockAllSaved()) }, [])
  const owned = (breed: string) => lookOwned(LOOK_ART.breedLook(breed), unlockAll)
  // it opens empty: a class opens its races, a race (one of hers) opens the Especialidade
  const [klass, setKlass] = useState<CharClassId | null>(null)
  const [breed, setBreed] = useState<string | null>(null)
  // the diagrams are always there: an even split before a class, then the class's Especialidade de fábrica
  const [dex, setDexAll] = useState<Record<SpecialtyId, number[]>>(defaultDex)
  // under the mouse: a race (its preview) or a class (just its name in the title)
  const [hover, setHover] = useState<string | null>(null)
  // a locked race just clicked: shown (with its lock) while the figure says no
  const [denied, setDenied] = useState<string | null>(null)
  // the races on screen: the first ones come out of their class's tile, from behind and small, to their places; to
  // another class the row swaps at once; with the class unpicked they go back into its tile and the row closes
  const [shown, setShown] = useState<CharClassId | null>(null)
  const [flying, setFlying] = useState(false)
  // a class's races, the ones she has first (each part keeping the class's order: the base race leads)
  const raceList = (id: CharClassId) => { const list = classRaces(id); return [...list.filter(r => owned(r.id)), ...list.filter(r => !owned(r.id))] }
  // (from one class straight to another the row just swaps: the new class's races, in the same render)
  const rowClass = shown && klass ? klass : shown
  // (the class's own tile is its base race: the row holds the others)
  const races = rowClass ? raceList(rowClass).filter(r => r.id !== charClass(rowClass).base) : []
  const rowShift = rowClass ? raceRowShift(races.length, CHAR_CLASSES.findIndex(c => c.id === rowClass) - (CHAR_CLASSES.length - 1) / 2, CHAR_CLASSES.length) : 0
  const classEls = useRef(new Map<string, HTMLElement>())
  const raceEls = useRef(new Map<string, HTMLElement>())
  const comingOut = useRef(false)
  const centre = (el: HTMLElement | null | undefined) => { const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }
  const into = (el: HTMLElement, to: { x: number; y: number } | null) => { const c = centre(el); return c && to ? `translate(${to.x - c.x}px, ${to.y - c.y}px) scale(0.3)` : "scale(0.3)" }
  const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  useEffect(() => {
    if (klass === shown) return
    if (calm()) { setShown(klass); return }
    // from a class to another: the row swaps at once (rowClass), with no closing in between
    if (shown && klass) { setShown(klass); return }
    setFlying(true)
    if (!shown) { comingOut.current = true; setShown(klass); return }
    let gone = false
    const home = centre(classEls.current.get(shown))
    const anims = [...raceEls.current.values()].map((el, i) => el.animate(
      [{ transform: "none", opacity: 1 }, { transform: into(el, home), opacity: 0 }],
      { duration: 230, delay: i * 12, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" },
    ))
    // (no class any more: the row just closes)
    Promise.all(anims.map(a => a.finished)).catch(() => {}).then(() => { if (!gone) { comingOut.current = !!klass; setShown(klass); if (!klass) setFlying(false) } })
    return () => { gone = true; anims.forEach(a => a.cancel()) }
  }, [klass, shown])
  useLayoutEffect(() => {
    if (!comingOut.current) return
    comingOut.current = false
    const from = centre(classEls.current.get(shown ?? ""))
    const anims = [...raceEls.current.values()].map((el, i) => el.animate(
      [{ transform: into(el, from), opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 340, delay: i * 28, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" },
    ))
    Promise.all(anims.map(a => a.finished)).catch(() => {}).then(() => setFlying(false))
  }, [shown])

  // a locked character says no: the big figure shakes its head
  const figRef = useRef<HTMLDivElement>(null)
  const deniedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(deniedTimer.current), [])
  const deny = (race?: string) => {
    clearTimeout(deniedTimer.current)
    setDenied(race ?? null)
    if (race) deniedTimer.current = setTimeout(() => setDenied(d => d === race ? null : d), 900)
    if (calm()) return
    figRef.current?.animate(
      [0, -9, 8, -6, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })),
      { duration: 380, easing: "ease-out" },
    )
  }
  const classLocked = (id: CharClassId) => !classRaces(id).some(r => owned(r.id))
  // a class: its tile is its base race, picked with its Especialidade de fábrica (the class's), and it opens the row
  // of its other races (a base she does not have: the first race she has). The class picked again on its base race:
  // back to no class; on another of its races: its base race again
  const pickClass = (id: CharClassId) => {
    if (classLocked(id)) { deny(); return }
    const base = charClass(id).base
    const off = id === klass && (breed === base || !owned(base))
    const first = off ? null : owned(base) ? base : raceList(id)[0]?.id ?? null
    setBreed(first); setHover(null); setDenied(null)
    setKlass(off ? null : id)
    setDexAll(off ? defaultDex() : first ? raceDex(first) : classDex(id))
  }
  // a race: its own Especialidade de fábrica
  const pickRace = (id: string) => { if (owned(id)) { setDenied(null); setBreed(id); setDexAll(raceDex(id)) } else deny(id) }
  const setDex = (id: SpecialtyId, levels: number[]) => setDexAll(d => ({ ...d, [id]: levels }))
  // the admin saves the diagrams as the class's Especialidade de fábrica (for everyone, lib/game-defaults.ts)
  const admin = useIsAdmin()
  useEffect(() => { void refreshGameDefaults() }, [])
  // (a race other than the class's base saves and reverts its own; the base race, the class's)
  const factoryDex = () => breed ? raceDex(breed) : klass ? classDex(klass) : defaultDex()
  const atFactory = !!klass && SPECIALTIES.every(s => factoryDex()[s.id].every((v, i) => dex[s.id][i] === v))
  const nameOf = (id: string | null) => { const r = id ? LOOK_ART.BREEDS.find(x => x.id === id) : undefined; return r ? t(raceTitle(r)) : "" }
  // the big figure: the race picked; the one under the mouse (or a locked one just clicked), see-through; nothing
  // picked yet, a grey ghost of the class (of the Chi before any class). A locked one shows its lock on it
  const peek = hover ?? denied
  const figure = peek ?? breed ?? (klass ? charClass(klass).base : "caipira")
  const ghost = peek ? peek !== breed : !breed
  const figureLocked = !!peek && !owned(peek)
  // the title: what is under the mouse, see-through; else the race picked, else the class (nothing before a class)
  const hoverName = peek ? nameOf(peek) : ""
  const title = hoverName || (breed ? nameOf(breed) : klass ? t(charClass(klass).label) : "")

  // the panel follows its content's height smoothly (the diagrams wrapping, the admin's buttons)
  const contentRef = useRef<HTMLDivElement>(null)
  const [panelH, setPanelH] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    const fit = () => setPanelH(el.offsetHeight)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => { dialogRef.current?.focus({ preventScroll: true }) }, [])
  const confirm = () => { if (breed && dex) { confirmCharacterPick({ breed, dex }); onConfirm() } }
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  useEffect(() => {
    // (not while another dialog over it, the Salvar no game's confirmation, takes the Esc)
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || [...document.querySelectorAll("[role=dialog][aria-modal=true]")].some(d => d !== dialogRef.current)) return
      e.preventDefault(); cancelRef.current()
    }
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [])

  return (
    <div ref={dialogRef} tabIndex={-1} data-chicken-ignore role="dialog" aria-modal="true" aria-label={t("Seleção de personagem")} className="fixed inset-0 z-[320] overflow-y-auto overflow-x-hidden font-sans text-white outline-none animate-in fade-in duration-200">
      <div className="flex min-h-full items-center justify-center py-4">
        <div className="w-[min(1180px,calc(100%-24px))] overflow-hidden rounded-2xl bg-[#0b110e]/90 shadow-2xl ring-1 ring-white/10 backdrop-blur" style={{ height: panelH ?? undefined, transition: "height 320ms cubic-bezier(.2,.7,.3,1)" }}>
        <div ref={contentRef} className="grid gap-5 px-4 pb-5 pt-4 sm:px-6">
          <header className="relative grid justify-items-center gap-1">
            <button type="button" onClick={onCancel} aria-label={t("Voltar")} title={t("Voltar")} className="absolute right-0 top-0 grid h-8 w-8 cursor-pointer place-items-center rounded-md text-[#93a79a] hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
            <h2 className={cn("min-h-7 text-xl font-bold tracking-wide transition-opacity duration-150", hoverName && "opacity-55")}>{title}</h2>
          </header>

          {/* the classes (each one its base race) and, fitted under them like a honeycomb, the class's other races;
              one row that scrolls as a whole, so the two always fit */}
          <DragRow still={flying} innerClassName="flex flex-col items-center">
            <div data-pad-row className="relative z-10 flex" style={{ gap: GAP }}>
              {CHAR_CLASSES.map((c, i) => (
                <span key={c.id} ref={el => { if (el) classEls.current.set(c.id, el); else classEls.current.delete(c.id) }}>
                  <Tile on={c.id === klass && breed === c.base} near={c.id === klass && breed !== c.base} locked={classLocked(c.id)} label={nameOf(c.base) || t(c.label)} first={i === 0} onPick={() => pickClass(c.id)} onHover={over => setHover(h => over ? c.base : h === c.base ? null : h)}><Figure breed={c.base} /></Tile>
                </span>
              ))}
            </div>
            {shown && races.length > 0 ? (
              <div data-pad-row className="relative z-[5] flex" style={{ gap: GAP, marginTop: DROP - TILE, paddingLeft: Math.max(0, rowShift) * 2 * STEP, paddingRight: Math.max(0, -rowShift) * 2 * STEP }}>
                {races.map(r => (
                  <span key={r.id} ref={el => { if (el) raceEls.current.set(r.id, el); else raceEls.current.delete(r.id) }}>
                    <Tile on={r.id === breed} locked={!owned(r.id)} label={t(raceTitle(r))} onPick={() => pickRace(r.id)} onHover={over => setHover(h => over ? r.id : h === r.id ? null : h)}><Figure breed={r.id} /></Tile>
                  </span>
                ))}
              </div>
            ) : (
              // no class yet: the row's place is already kept, so the panel does not grow when the races come
              // (built like a row, an empty tile in a span, so it has a row's exact height)
              <div aria-hidden="true" className="invisible flex" style={{ marginTop: DROP - TILE }}><span><span className="inline-block" style={{ width: TILE, height: TILE }} /></span></div>
            )}
          </DragRow>
          {/* the big figure: under the characters' rows, over the diagrams; Play sits 40 px to its right, centred on it */}
          <div className="relative z-10 grid justify-items-center">
            <div className="relative flex flex-col items-center gap-3">
              <div ref={figRef} className="relative h-36 w-36">
                <div className={cn("h-full w-full transition-[opacity,filter] duration-200", ghost && "opacity-45", (!peek && !breed) || figureLocked ? "grayscale" : "")}><Figure breed={figure} /></div>
                {figureLocked && <Lock aria-hidden="true" className="absolute bottom-1 right-1 h-7 w-7 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />}
              </div>
              <button type="button" data-pad-start onClick={confirm} disabled={!breed}
                className={cn(
                  "h-11 min-w-44 cursor-pointer whitespace-nowrap rounded-full border px-6 font-semibold text-white transition enabled:hover:bg-[#123080]/90 enabled:active:scale-95 disabled:cursor-default disabled:opacity-35 disabled:shadow-none sm:absolute sm:left-[calc(100%+40px)] sm:top-1/2 sm:-translate-y-1/2",
                  !breed && !klass ? "border-transparent bg-transparent shadow-none" : "border-[#7cc4ff]/70 bg-[#0a1a4a]/85 shadow-[0_0_18px_rgba(60,150,255,0.6)]",
                )}>
                {breed ? t("Jogar") : klass ? t("Selecione uma skin") : t("Selecione um personagem")}
              </button>
            </div>
          </div>
          <div className="relative flex flex-wrap justify-center gap-x-6 gap-y-2 sm:-mt-7">
            {SPECIALTIES.map(s => <DexDiagram key={s.id} label={t(s.label)} cats={s.cats} levels={dex[s.id]} onChange={v => setDex(s.id, v)} off={!klass} />)}
          </div>

          {/* (without a class it is hidden but keeps its place, for the same reason as the races' row) */}
          {admin && (
            <footer className={cn("relative flex flex-wrap items-center justify-end gap-3", !klass && "invisible")}>
              <SaveToGameButton part="classDex" save={async () => { if (klass) await (breed && !isBaseRace(breed) ? saveDefaultRaceDex(breed, dex) : saveDefaultClassDex(klass, dex)) }} onRevert={() => setDexAll(factoryDex())} revertDisabled={atFactory}
                className="justify-end border-t-0 pt-0" />
            </footer>
          )}
        </div>
        </div>
      </div>
    </div>
  )
}
