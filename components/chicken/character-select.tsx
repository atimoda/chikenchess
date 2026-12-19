"use client"

// Character selection, shown when the globe's portal takes her to the Pátio (components/chicken/chicken-portal.tsx):
// Classe, Raça and Especialidade, the last as three diagrams where each category's distance from the centre is its
// share of the Destreza (lib/chicken/dexterity.ts). Rules and storage in lib/chicken/character-pick.ts; the
// abilities' influence on the body in lib/chicken/roles.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Bomb, Crosshair, Drum, Guitar, Hammer, HeartPulse, Magnet, Piano, Shield, Sword, Wind, X, type LucideIcon } from "lucide-react"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { getChickenConfig } from "@/lib/chicken/config"
import { lookOwned, unlockAllSaved } from "@/lib/chicken/unlocks"
import { CHAR_CLASSES, SPECIALTIES, breedOfLook, charClass, classOfBreed, classRaces, classDex, confirmCharacterPick, getCharacterPick, type CharClassId, type CharacterPick, type SpecialtyId } from "@/lib/chicken/character-pick"
import { DEX_LEVELS, DEX_MAX, dexLevel, distanceOfShare, setShare, shareAtDistance } from "@/lib/chicken/dexterity"
import { ROLE_IDS, ROLE_LABEL } from "@/lib/chicken/roles"
import { fullView } from "./chicken-vestiario"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

const ICONS: Record<string, LucideIcon> = {
  wind: Wind, strings: Guitar, keys: Piano, percussion: Drum,
  light: Sword, heavy: Hammer, utility: Bomb,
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

// the diamond's look: a border, the inside and what goes in it; on hover a light runs round the border with a glow
// that follows it (`lit`: the light can run; locked characters stay still)
function Diamond({ border, inside, lit, children }: { border: string; inside: string; lit: boolean; children: React.ReactNode }) {
  const sweep = <span className="absolute -inset-1/4 animate-spin" style={{ background: "conic-gradient(from 0deg, transparent 0 68%, rgba(255,255,255,0.95) 84%, transparent 100%)", animationDuration: "1.6s" }} />
  return (
    <>
      {lit && (
        <span aria-hidden="true" className="pointer-events-none absolute -inset-[6px] opacity-0 blur-[5px] transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="absolute inset-[6px] overflow-hidden" style={{ clipPath: DIAMOND }}>{sweep}</span>
        </span>
      )}
      <span className="absolute inset-0 overflow-hidden" style={{ clipPath: DIAMOND, background: border }}>
        {lit && <span className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">{sweep}</span>}
      </span>
      <span className="absolute inset-[3px] overflow-hidden" style={{ clipPath: DIAMOND, background: inside }}>{children}</span>
    </>
  )
}

// a tile: a diamond with the character in it; locked characters are grey and cannot be picked
function Tile({ on, locked, label, onPick, children }: { on: boolean; locked: boolean; label: string; onPick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      disabled={locked}
      onClick={onPick}
      className={cn("group relative shrink-0 outline-none", locked && "opacity-40 grayscale")}
      style={{ width: TILE, height: TILE, filter: on ? "drop-shadow(0 0 8px rgba(31,211,154,0.55))" : undefined }}
    >
      <Diamond lit={!locked} border={on ? "#1fd39a" : "#3a3e42"} inside={on ? "radial-gradient(90% 80% at 50% 75%, #24453a, #101a15)" : "radial-gradient(90% 80% at 50% 75%, #1a241f, #0b110e)"}>
        <span className="absolute inset-[16%]">{children}</span>
      </Diamond>
    </button>
  )
}

// one row of tiles that never wraps: centred when it fits, else it scrolls sideways, dragged with the mouse (a drag
// is not a click) or the finger (the browser's own scrolling). `still`: while the races fly, nothing is clipped
function DragRow({ still = false, rowRef, className, children }: { still?: boolean; rowRef?: React.Ref<HTMLDivElement>; className?: string; children: React.ReactNode }) {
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
      <div ref={rowRef} className="mx-auto flex w-max gap-2.5 px-4 sm:px-6">{children}</div>
    </div>
  )
}

// ---------- a Destreza diagram ----------
// R: the distance of 0%; R0: of Virtuoso, a ring around the centre so two Virtuosos stand side by side
// (room above and below for the names of the nodes at 0%)
const BOX = 360, CX = BOX / 2, CY = 214, H = 394, R = 150, R0 = 58, NODE = TILE

function DexDiagram({ title, cats, shares, onChange }: { title: string; cats: { id: string; label: string }[]; shares: number[]; onChange: (shares: number[]) => void }) {
  const t = useT()
  const boxRef = useRef<HTMLDivElement>(null)
  // the drag: which category, and the shares when it began (the others rescale from those, so going back restores them)
  const drag = useRef<{ i: number; base: number[]; pointer: number } | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  // an even count stands on the diagonals (four: two up, two down), so no two neighbours' names meet in the middle
  const angle = (i: number) => -Math.PI / 2 - (cats.length % 2 ? 0 : Math.PI / cats.length) + (i * Math.PI * 2) / cats.length
  const at = (i: number) => {
    const d = distanceOfShare(shares[i], R0, R), a = angle(i)
    return { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d }
  }
  const move = (e: React.PointerEvent) => {
    const g = drag.current, box = boxRef.current
    if (!g || g.pointer !== e.pointerId || !box) return
    const rect = box.getBoundingClientRect(), k = rect.width / BOX || 1
    const px = (e.clientX - rect.left) / k - CX, py = (e.clientY - rect.top) / k - CY
    const a = angle(g.i)
    // along its own spoke: the nearer the centre, the bigger its share
    onChange(setShare(g.base, g.i, shareAtDistance(px * Math.cos(a) + py * Math.sin(a), R0, R)))
  }
  const end = (e: React.PointerEvent) => { if (drag.current?.pointer === e.pointerId) { drag.current = null; setDragging(null) } }
  const key = (i: number) => (e: React.KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]
    const to = e.key === "Home" ? 0 : e.key === "End" ? DEX_MAX : step !== undefined ? shares[i] + step : null
    if (to === null) return
    e.preventDefault()
    onChange(setShare(shares, i, to))
  }
  return (
    <div className="grid justify-items-center gap-1">
      <h4 className="text-sm font-semibold text-white/85">{title}</h4>
      <div ref={boxRef} className="relative touch-none select-none" style={{ width: BOX, height: H }}>
        <svg className="absolute inset-0" width={BOX} height={H} aria-hidden="true">
          {/* a ring where each level begins (Iniciante outermost, Virtuoso innermost) */}
          {DEX_LEVELS.slice(1).map(l => <circle key={l.min} cx={CX} cy={CY} r={distanceOfShare(l.min, R0, R)} fill="none" stroke="rgba(255,255,255,0.07)" />)}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 4" />
          {cats.map((c, i) => <line key={c.id} x1={CX} y1={CY} x2={CX + Math.cos(angle(i)) * R} y2={CY + Math.sin(angle(i)) * R} stroke="rgba(255,255,255,0.1)" />)}
          <path d={`M${CX} ${CY - 7} L${CX + 7} ${CY} L${CX} ${CY + 7} L${CX - 7} ${CY} Z`} fill="#ffbf3a" opacity={0.8} />
        </svg>
        {cats.map((c, i) => {
          const p = at(i), Icon = ICONS[c.id], lv = dexLevel(shares[i]), name = t(c.label), level = t(DEX_LEVELS[lv].label)
          const still = dragging !== i
          // the name and level: above a node that points up (away from the others), else below it, leaning to its own side
          const up = Math.sin(angle(i)) < -0.3, gap = NODE / 2 + 2, side = Math.cos(angle(i))
          const lean = side > 0.3 ? `-${NODE / 4}px` : side < -0.3 ? `calc(-100% + ${NODE / 4}px)` : "-50%"
          return (
            <div key={c.id} className={cn("absolute", still && "transition-[left,top] duration-150")} style={{ left: p.x, top: p.y, zIndex: dragging === i ? 2 : 1 }}>
              <button
                type="button"
                role="slider"
                aria-label={name}
                aria-valuemin={0}
                aria-valuemax={DEX_MAX}
                aria-valuenow={shares[i]}
                aria-valuetext={`${level} (${shares[i]}%)`}
                onKeyDown={key(i)}
                onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); drag.current = { i, base: shares.slice(), pointer: e.pointerId }; setDragging(i) }}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                className="group absolute cursor-grab outline-none active:cursor-grabbing"
                style={{ width: NODE, height: NODE, left: -NODE / 2, top: -NODE / 2 }}
              >
                <Diamond lit border={LEVEL_COLOR[lv]} inside="#101a15">
                  <span className="absolute inset-0 grid place-items-center">{Icon && <Icon className="h-8 w-8" style={{ color: LEVEL_COLOR[lv] }} aria-hidden="true" />}</span>
                </Diamond>
              </button>
              <div className={cn("pointer-events-none absolute whitespace-nowrap text-xs leading-tight", side > 0.3 ? "text-left" : side < -0.3 ? "text-right" : "text-center")} style={{ left: 0, top: up ? -gap : gap, transform: `translate(${lean}, ${up ? "-100%" : "0"})` }}>
                <div className="text-[13px] font-semibold text-white">{name}</div>
                <div className="whitespace-nowrap" style={{ color: LEVEL_COLOR[lv] }}>{level} ({shares[i]}%)</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// the first pick: the last one confirmed, else the race of the look she has now with an even split
function firstPick(): CharacterPick {
  const saved = getCharacterPick()
  if (saved) return saved
  const breed = breedOfLook(getChickenConfig().look)
  return { breed, dex: classDex(classOfBreed(breed)) }
}

export function CharacterSelect({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const t = useT()
  const [unlockAll, setUnlockAll] = useState(false)
  useEffect(() => { setUnlockAll(unlockAllSaved()) }, [])
  const owned = (breed: string) => lookOwned(LOOK_ART.breedLook(breed), unlockAll)
  const [pick, setPick] = useState<CharacterPick>(firstPick)
  const klass = classOfBreed(pick.breed)
  // the races on screen: on a change of class the old ones go back into their class's tile and then the new class's
  // come out of its own, from behind and small, to their places (classRaces(shown) until the old ones are in)
  const [shown, setShown] = useState(klass)
  const [flying, setFlying] = useState(false)
  const races = classRaces(shown)
  const classEls = useRef(new Map<string, HTMLElement>())
  const raceEls = useRef(new Map<string, HTMLElement>())
  const comingOut = useRef(false)
  const centre = (el: HTMLElement | null | undefined) => { const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }
  const into = (el: HTMLElement, to: { x: number; y: number } | null) => { const c = centre(el); return c && to ? `translate(${to.x - c.x}px, ${to.y - c.y}px) scale(0.3)` : "scale(0.3)" }
  const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  useEffect(() => {
    if (klass === shown) return
    if (calm()) { setShown(klass); return }
    let gone = false
    setFlying(true)
    const home = centre(classEls.current.get(shown))
    const anims = [...raceEls.current.values()].map((el, i) => el.animate(
      [{ transform: "none", opacity: 1 }, { transform: into(el, home), opacity: 0 }],
      { duration: 230, delay: i * 12, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" },
    ))
    Promise.all(anims.map(a => a.finished)).catch(() => {}).then(() => { if (!gone) { comingOut.current = true; setShown(klass) } })
    return () => { gone = true; anims.forEach(a => a.cancel()) }
  }, [klass, shown])
  useLayoutEffect(() => {
    if (!comingOut.current) return
    comingOut.current = false
    const from = centre(classEls.current.get(shown))
    const anims = [...raceEls.current.values()].map((el, i) => el.animate(
      [{ transform: into(el, from), opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 340, delay: i * 28, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" },
    ))
    Promise.all(anims.map(a => a.finished)).catch(() => {}).then(() => setFlying(false))
  }, [shown])
  // (a race that is not this player's any more: the base race of its class)
  const breed = owned(pick.breed) ? pick.breed : charClass(klass).base
  const race = races.find(r => r.id === breed)
  // a class: its base race (if it is another class) and its Especialidade de fábrica, also when it is the one picked
  const pickClass = (id: CharClassId) => setPick(p => ({ breed: id === klass ? p.breed : charClass(id).base, dex: classDex(id) }))
  const setDex = (id: SpecialtyId, shares: number[]) => setPick(p => ({ ...p, dex: { ...p.dex, [id]: shares } }))
  // the title: the class and its strongest ability (two Virtuosos: both; an even split: just the class)
  const roles = pick.dex.roles, top = Math.max(...roles)
  const leaders = ROLE_IDS.filter((_, i) => roles[i] === top)
  const title = [t(charClass(klass).label), leaders.length <= 2 ? leaders.map(id => ROLE_LABEL[id]).join(" / ") : ""].filter(Boolean).join(" ")
  const raceName = race ? t(race.label) : ""

  const confirmRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { confirmRef.current?.focus({ preventScroll: true }) }, [])
  const confirm = () => { confirmCharacterPick({ ...pick, breed }); onConfirm() }
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); cancelRef.current() } }
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [])

  return (
    <div data-chicken-ignore role="dialog" aria-modal="true" aria-label={t("Seleção de personagem")} className="fixed inset-0 z-[320] overflow-y-auto overflow-x-hidden font-sans text-white animate-in fade-in duration-200">
      <div className="mx-auto my-4 grid w-[min(1180px,calc(100%-24px))] gap-5 rounded-2xl border border-white/10 bg-[#0b110e]/90 px-4 pb-5 pt-4 shadow-2xl backdrop-blur sm:px-6">
        <header className="relative grid justify-items-center gap-1">
          <button type="button" onClick={onCancel} aria-label={t("Voltar")} title={t("Voltar")} className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-md text-[#93a79a] hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
          <div className="h-36 w-36"><Figure breed={breed} /></div>
          <h2 className="text-xl font-bold tracking-wide">{title}</h2>
          {raceName && raceName !== t(charClass(klass).label) && <p className="text-xs uppercase tracking-[0.2em] text-[#93a79a]">{raceName}</p>}
        </header>

        <div className="grid">
          <DragRow className="relative z-10">
            {CHAR_CLASSES.map(c => (
              <span key={c.id} ref={el => { if (el) classEls.current.set(c.id, el); else classEls.current.delete(c.id) }}>
                <Tile on={c.id === klass} locked={!owned(c.base)} label={t(c.label)} onPick={() => pickClass(c.id)}><Figure breed={c.base} /></Tile>
              </span>
            ))}
          </DragRow>
          <DragRow still={flying} key={shown}>
            {races.map(r => (
              <span key={r.id} ref={el => { if (el) raceEls.current.set(r.id, el); else raceEls.current.delete(r.id) }}>
                <Tile on={r.id === breed} locked={!owned(r.id)} label={t(r.label)} onPick={() => setPick(p => ({ ...p, breed: r.id }))}><Figure breed={r.id} /></Tile>
              </span>
            ))}
          </DragRow>
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {SPECIALTIES.map(s => <DexDiagram key={s.id} title={t(s.label)} cats={s.cats} shares={pick.dex[s.id]} onChange={v => setDex(s.id, v)} />)}
        </div>

        <footer className="flex justify-center">
          <button ref={confirmRef} type="button" onClick={confirm} className="h-11 min-w-44 rounded-full border border-[#7cc4ff]/70 bg-[#0a1a4a]/85 px-6 font-semibold text-white shadow-[0_0_18px_rgba(60,150,255,0.6)] transition hover:bg-[#123080]/90 active:scale-95">
            {t("Jogar")}
          </button>
        </footer>
      </div>
    </div>
  )
}
