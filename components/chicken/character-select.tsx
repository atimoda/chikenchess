"use client"

// Character selection, shown when the globe's portal takes her to the Pátio (components/chicken/chicken-portal.tsx):
// Classe, Raça and Especialidade, the last as three diagrams where each category's distance from the centre is its
// share of the Destreza (lib/chicken/dexterity.ts). Rules and storage in lib/chicken/character-pick.ts; the
// abilities' influence on the body in lib/chicken/roles.ts.
import { useEffect, useMemo, useRef, useState } from "react"
import { Bomb, Crosshair, Drum, Guitar, Hammer, HeartPulse, Magnet, Piano, Shield, Sword, Wind, X, type LucideIcon } from "lucide-react"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { getChickenConfig } from "@/lib/chicken/config"
import { lookOwned, unlockAllSaved } from "@/lib/chicken/unlocks"
import { CHAR_CLASSES, SPECIALTIES, breedOfLook, charClass, classOfBreed, classRaces, confirmCharacterPick, defaultDex, getCharacterPick, type CharClassId, type CharacterPick, type SpecialtyId } from "@/lib/chicken/character-pick"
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
      className={cn("relative h-16 w-16 shrink-0 transition-transform enabled:hover:-translate-y-0.5", locked && "opacity-40 grayscale")}
      style={{ filter: on ? "drop-shadow(0 0 8px rgba(31,211,154,0.55))" : undefined }}
    >
      <span className="absolute inset-0" style={{ clipPath: DIAMOND, background: on ? "#1fd39a" : "#3a3e42" }} />
      <span className="absolute inset-[2.5px] overflow-hidden" style={{ clipPath: DIAMOND, background: on ? "radial-gradient(90% 80% at 50% 75%, #24453a, #101a15)" : "radial-gradient(90% 80% at 50% 75%, #1a241f, #0b110e)" }}>
        <span className="absolute inset-[16%]">{children}</span>
      </span>
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      <h3 className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#93a79a]">
        <span className="h-px flex-1 bg-white/10" />{title}<span className="h-px flex-1 bg-white/10" />
      </h3>
      {children}
    </section>
  )
}

// ---------- a Destreza diagram ----------
// R: the distance of 0%; R0: of Virtuoso, a ring around the centre so two Virtuosos stand side by side
// (room above and below for the names of the nodes at 0%)
const BOX = 300, CX = BOX / 2, CY = 160, H = 300, R = 110, R0 = 34, NODE = 44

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
      <h4 className="text-xs font-semibold text-white/85">{title}</h4>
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
          const lean = side > 0.3 ? "-12px" : side < -0.3 ? "calc(-100% + 12px)" : "-50%"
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
                className="absolute grid cursor-grab place-items-center outline-none active:cursor-grabbing [&:focus-visible>span]:bg-white"
                style={{ width: NODE, height: NODE, left: -NODE / 2, top: -NODE / 2 }}
              >
                <span className="absolute inset-0" style={{ clipPath: DIAMOND, background: LEVEL_COLOR[lv] }} />
                <span className="absolute inset-[2px] grid place-items-center" style={{ clipPath: DIAMOND, background: "#101a15" }}>
                  {Icon && <Icon className="h-4 w-4" style={{ color: LEVEL_COLOR[lv] }} aria-hidden="true" />}
                </span>
              </button>
              <div className={cn("pointer-events-none absolute whitespace-nowrap text-[10px] leading-tight", side > 0.3 ? "text-left" : side < -0.3 ? "text-right" : "text-center")} style={{ left: 0, top: up ? -gap : gap, transform: `translate(${lean}, ${up ? "-100%" : "0"})` }}>
                <div className="font-semibold text-white">{name}</div>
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
  return { breed: breedOfLook(getChickenConfig().look), dex: defaultDex() }
}

export function CharacterSelect({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const t = useT()
  const [unlockAll, setUnlockAll] = useState(false)
  useEffect(() => { setUnlockAll(unlockAllSaved()) }, [])
  const owned = (breed: string) => lookOwned(LOOK_ART.breedLook(breed), unlockAll)
  const [pick, setPick] = useState<CharacterPick>(firstPick)
  const klass = classOfBreed(pick.breed)
  const races = classRaces(klass)
  // (a race that is not this player's any more: the base race of its class)
  const breed = owned(pick.breed) ? pick.breed : charClass(klass).base
  const race = races.find(r => r.id === breed)
  const pickClass = (id: CharClassId) => { if (id !== klass) setPick(p => ({ ...p, breed: charClass(id).base })) }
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
    <div data-chicken-ignore role="dialog" aria-modal="true" aria-label={t("Seleção de personagem")} className="fixed inset-0 z-[320] overflow-y-auto font-sans text-white animate-in fade-in duration-200">
      <div className="mx-auto my-4 grid w-[min(1000px,calc(100%-24px))] gap-5 rounded-2xl border border-white/10 bg-[#0b110e]/90 px-4 pb-5 pt-4 shadow-2xl backdrop-blur sm:px-6">
        <header className="relative grid justify-items-center gap-1">
          <button type="button" onClick={onCancel} aria-label={t("Voltar")} title={t("Voltar")} className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-md text-[#93a79a] hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
          <div className="h-36 w-36"><Figure breed={breed} /></div>
          <h2 className="text-xl font-bold tracking-wide">{title}</h2>
          {raceName && raceName !== t(charClass(klass).label) && <p className="text-xs uppercase tracking-[0.2em] text-[#93a79a]">{raceName}</p>}
        </header>

        <Section title={t("Classe")}>
          <div className="flex flex-wrap justify-center gap-2">
            {CHAR_CLASSES.map(c => <Tile key={c.id} on={c.id === klass} locked={!owned(c.base)} label={t(c.label)} onPick={() => pickClass(c.id)}><Figure breed={c.base} /></Tile>)}
          </div>
        </Section>

        <Section title={t("Raça")}>
          <div className="flex flex-wrap justify-center gap-2">
            {races.map(r => <Tile key={r.id} on={r.id === breed} locked={!owned(r.id)} label={t(r.label)} onPick={() => setPick(p => ({ ...p, breed: r.id }))}><Figure breed={r.id} /></Tile>)}
          </div>
        </Section>

        <Section title={t("Especialidade")}>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {SPECIALTIES.map(s => <DexDiagram key={s.id} title={t(s.label)} cats={s.cats} shares={pick.dex[s.id]} onChange={v => setDex(s.id, v)} />)}
          </div>
        </Section>

        <footer className="flex justify-center">
          <button ref={confirmRef} type="button" onClick={confirm} className="h-11 min-w-44 rounded-full border border-[#7cc4ff]/70 bg-[#0a1a4a]/85 px-6 font-semibold text-white shadow-[0_0_18px_rgba(60,150,255,0.6)] transition hover:bg-[#123080]/90 active:scale-95">
            {t("Jogar")}
          </button>
        </footer>
      </div>
    </div>
  )
}
