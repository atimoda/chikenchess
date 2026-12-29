"use client"

// The Pátio drawn from its layout (lib/pigchicken/layout.ts): each layer's scenery (platforms, trees) and the
// invisible floors and walls the chicken's engine reads (`data-chicken-platforms`). The game's own things
// (dummies, racks, buttons) are drawn on the game's canvas (parquinho.tsx) and only placed from here.
import { Fragment, memo, useEffect, useMemo, useRef, useSyncExternalStore } from "react"
import { ELEMENT_DEFS, drawnApart, elementBounds, elementCorners, elementFloorLine, elementOutline, isDecorOnly, isHard, layoutCollisionDepth, rackTable, treeWorldSurfaces, turnedLines, type LayoutElement, type LayoutLayer } from "@/lib/pigchicken/layout"
import { houseSurfaces, normalizeHouse } from "@/lib/pigchicken/houses"
import { TRAMPOLINE_DEFAULTS, TRAMPOLINE_LEVELS } from "@/lib/pigchicken/trampoline"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { byDepth, depthFilter, depthGlow, depthRuns, layerPasses } from "@/lib/pigchicken/depth-look"
import { followCamera, followDepth } from "@/lib/pigchicken/live-camera"
import { PowerArt, PowerFloors, PowerLines } from "./power-art"
import { towerColliders } from "@/lib/pigchicken/power-towers"
import { TreeArt, TreeStyles } from "./patio-trees"
import { SceneryRegion } from "./scenery-region"
import { useBareScenery } from "@/hooks/use-reduced-graphics"
import { defaultDome } from "@/lib/pigchicken/dome"
import { DomeArt, PlacedDomeArt } from "./dome-art"
import { CourtArt, PlacedCourtArt } from "./court-art"
import { CoopArt, FarmPropArt } from "./farm-art"
import { defaultCourt } from "@/lib/pigchicken/football"
import { coopFloors, defaultCoop, defaultFarmProp } from "@/lib/pigchicken/farm"
import { HouseArt, PlacedHouseArt } from "./house-art"
import { TownHouseGlow } from "./street/town-house"
import { shiningHouse } from "@/lib/pigchicken/town-front"
import { DOME_SOLIDS, elementRoom, houseRooms, roomFloorSlab, roomLedges } from "@/lib/pigchicken/house-rooms"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { CustomTreeArt, CustomTreeStyles } from "./tree-art"
import { SceneryWindStyles } from "./scenery-wind-bend"
import { LanesArt, ZoneArt } from "./sound-zone-art"
import { IslandStyles, SurfaceArt } from "./surface-art"
import { OperaArt } from "./opera-art"
import { FactoryArt, FactoryGlow } from "./factory-art"
import { FretboardArt } from "./fretboard-art"
import { LessonArt } from "./lesson-art"
import { PortalOutline } from "./portal-look-fields"
import { NECK, fretLines } from "@/lib/pigchicken/fretboard"
import { FACTORY_LIFT, FACTORY_WALKWAY, factoryLines } from "@/lib/pigchicken/factory"
import { FACTORY_ROOF } from "@/lib/pigchicken/factory-building"
import { OPERA_AWNING, operaLines, operaShellOutline, operaStageOutline } from "@/lib/pigchicken/opera-building"
import { WindmillArt, WindmillStyles } from "./windmill-art"
import { defaultWindmill, windmillColliders } from "@/lib/pigchicken/windmill"
import { WindVaneArt } from "./wind-vane-art"
import { defaultWindVane } from "@/lib/pigchicken/wind-vane"
import { LighthouseArt, LighthouseBeamSvg, LighthouseStyles } from "./lighthouse-art"
import { defaultLighthouse, lighthouseBeamReach } from "@/lib/pigchicken/lighthouse"
import { PoleLampGlow, StreetLampArt, StreetLampGlow } from "./street-lamp-art"
import { defaultStreetLamp, lampOn, lampOverhang, poleLamp } from "@/lib/pigchicken/street-lamp"
import { ChalkboardArt } from "./chalkboard-art"
import { BalustradeArt, BuildingArt } from "./building-art"
import { BALUSTRADE_FLOOR, buildingSurfaces, normalizeBalustrade, normalizeBuilding } from "@/lib/pigchicken/buildings"
import { chessStool, chessTop } from "@/lib/pigchicken/chess-table"
import { tractorColliders } from "@/lib/pigchicken/tractor"
import { defaultMonkeyBars, defaultSlide, defaultSwing, formatColliderLines, monkeyBarsGeometry, seesawGeometry, seesawPlank, slideGeometry, swingGeometry, swingSeatPose } from "@/lib/pigchicken/playground"
import { starFlyerColliders } from "@/lib/pigchicken/starflyer"
import { ferrisColliders } from "@/lib/pigchicken/ferriswheel"
import { coasterColliders, defaultCoaster } from "@/lib/pigchicken/rollercoaster"
import { mineActivatorTile } from "@/lib/pigchicken/mine-activator"
import { mineActivatorStore } from "@/lib/pigchicken/mine-activator-store"

// one element's art filling its box
// placed: the element as it stands in the Pátio (a house there opens when someone goes in), not a preview of it
export const ElementArt = memo(function ElementArt({ el, worldX, worldY, editing, placed, withBeam = true }: { el: Pick<LayoutElement, "kind" | "params" | "w" | "h"> & { depth?: number; id?: string }; worldX?: number; worldY?: number; editing?: boolean; placed?: boolean; withBeam?: boolean }) {
  if ((el.kind === "pole" || el.kind === "tower") && el.params.power) return <PowerArt kind={el.kind} power={el.params.power} w={el.w} h={el.h} depth={el.depth} />
  if (el.kind === "zone") return el.params.zone ? <ZoneArt zone={el.params.zone} /> : null
  if (el.kind === "lanes") return el.params.lanes ? <LanesArt lanes={el.params.lanes} w={el.w} h={el.h} editing={editing} /> : null
  if (el.kind === "chalkboard") return el.params.chalkboard ? <ChalkboardArt board={el.params.chalkboard} w={el.w} h={el.h} /> : null
  if (el.kind === "dome") return placed && el.id ? <PlacedDomeArt el={{ id: el.id, params: el.params }} /> : <DomeArt dome={el.params.dome ?? defaultDome()} id={el.id} />
  if (el.kind === "court") return placed && el.id ? <PlacedCourtArt id={el.id} court={el.params.court ?? defaultCourt()} w={el.w} h={el.h} /> : <CourtArt court={el.params.court ?? defaultCourt()} w={el.w} h={el.h} />
  if (el.kind === "coop") return <CoopArt coop={el.params.coop ?? defaultCoop()} />
  if (el.kind === "farmprop") return <FarmPropArt prop={el.params.farmProp ?? defaultFarmProp()} w={el.w} h={el.h} />
  if (el.kind === "house") return placed && el.id ? <PlacedHouseArt id={el.id} house={el.params.house ?? normalizeHouse(null)} w={el.w} h={el.h} /> : <HouseArt house={el.params.house ?? normalizeHouse(null)} w={el.w} h={el.h} />
  if (el.kind === "building") return <BuildingArt building={el.params.building ?? normalizeBuilding(null)} w={el.w} h={el.h} />
  if (el.kind === "opera") return <OperaArt />
  if (el.kind === "factory") return <FactoryArt />
  if (el.kind === "fretboard") return <FretboardArt />
  if (el.kind === "lesson") return <LessonArt game={el.params.lesson?.game ?? "clave"} />
  if (el.kind === "windmill") return <WindmillArt windmill={el.params.windmill ?? defaultWindmill()} />
  if (el.kind === "windvane") return <WindVaneArt vane={el.params.windvane ?? defaultWindVane()} w={el.w} h={el.h} x={worldX} y={worldY} />
  if (el.kind === "lighthouse") return <LighthouseArt lighthouse={el.params.lighthouse ?? defaultLighthouse()} showBeam={withBeam} />
  if (el.kind === "streetlamp") return <StreetLampArt lamp={el.params.streetlamp ?? defaultStreetLamp()} w={el.w} h={el.h} glow={withBeam} />
  if (el.kind === "balustrade") return <BalustradeArt balustrade={el.params.balustrade ?? normalizeBalustrade(null)} w={el.w} h={el.h} />
  if ((el.kind === "ground" || el.kind === "wall") && el.params.surface) return <SurfaceArt surface={el.params.surface} w={el.w} h={el.h} />
  if (el.kind === "tree" && el.params.tree) return <CustomTreeArt tree={el.params.tree} worldX={worldX} />
  if (el.kind === "trampoline") {
    const { strength } = el.params.trampoline ?? TRAMPOLINE_DEFAULTS
    const { pad, trim } = TRAMPOLINE_LEVELS[strength - 1]
    return <svg aria-hidden="true" data-trampoline-strength={strength} viewBox="0 0 200 48" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path d="M18 12h164l-10 29H28Z" fill="#161e2a" />
      <path d="M13 44h174M35 18v21m130-21v21" fill="none" stroke="#525d70" strokeWidth="6" strokeLinecap="round" />
      <path d={Array.from({ length: strength }, (_, i) => {
        const x = 46 + (i + 0.5) * 108 / strength
        return `M${x - 8} 16l16 5-16 5 16 5-16 5 16 5`
      }).join(" ")} fill="none" stroke={trim} strokeWidth="3" strokeLinejoin="round" />
      <rect width="200" height="16" rx="4" fill={pad} />
      <path d="M5 2h190M10 11h12m156 0h12" fill="none" stroke={trim} strokeWidth="4" strokeLinecap="round" />
    </svg>
  }
  if (el.kind === "portal") return <PortalOutline look={el.params.portalLook} className="border-[3px] shadow-[0_0_8px_#408cff,inset_0_0_8px_#408cff]" />
  if (el.kind === "pine" || el.kind === "blossom") return <TreeArt kind={el.kind} seed={el.params.seed ?? 1} flip={el.params.flip} delay={((el.params.seed ?? 0) % 70) / 10} worldX={worldX} />
  if (el.kind === "terrace") return <div className="absolute inset-0 rounded-sm border-t-4 border-[#ffd166] shadow-[0_6px_0_#5c120d,0_14px_18px_rgba(40,8,4,0.35)]" style={{ background: "linear-gradient(#d8402f, #9a2117 55%, #1f6b62 55%, #1f6b62 80%, #ffd166 80%, #ffd166 88%, #7a1710 88%)" }} />
  if (el.kind === "pillar") return <div className="absolute inset-0 rounded-md border border-primary/30 bg-[#16241b] bg-[repeating-linear-gradient(0deg,transparent_0,transparent_46px,rgba(255,255,255,0.04)_46px,rgba(255,255,255,0.04)_48px)]" />
  if (el.kind === "platform") return <div className="absolute inset-0 rounded-md border border-primary/30 bg-[#16241b]" />
  return null
})

// something in a parallax depth of its own: slides with the camera inside the layer that already follows it
// pinned: on a fixed point of a layer of the scenery far behind (LayoutElement.backdrop), see live-camera
// filter: how its depth fades it (lib/pigchicken/depth-look.ts)
export function DepthLayer({ depth, pinned = false, filter, children, className = "pointer-events-none absolute left-0 top-0" }: { depth: number; pinned?: boolean; filter?: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? followDepth(ref.current, depth, pinned) : undefined), [depth, pinned])
  return <div ref={ref} className={className} style={filter ? { filter } : undefined}>{children}</div>
}

// a layer of the world, back to front (lib/pigchicken/depth-look.ts): the scenery in the hour's light (`lit`), and out of
// it the Postes and Torres, which already have the silhouette's colour, and the lights
export const WorldLayer = memo(function WorldLayer({ elements, layer, editing, hour, lit }: { elements: LayoutElement[]; layer: LayoutLayer; editing: boolean; hour: number; lit?: { filter: string } }) {
  const passes = useMemo(() => layerPasses(elements, layer), [elements, layer])
  const nth = { scenery: 0, power: 0, light: 0 }
  return <>{passes.map(({ what, elements: only }) => {
    const key = `${what}-${nth[what]++}`
    if (what === "light") return <LightGlowLayer key={key} elements={only} layer={layer} editing={editing} hour={hour} />
    const art = <LayoutLayerView elements={elements} only={only} layer={layer} editing={editing} power={what === "power"} />
    return what === "power" ? <Fragment key={key}>{art}</Fragment> : <div key={key} className="absolute inset-0" style={lit}>{art}</div>
  })}</>
})

// the scenery of one layer, in world units (the parent moves with the camera), the deeper behind the nearer
// only: the part of the layer to draw (WorldLayer's), the whole of it by default. power: only the Postes and Torres with
// their wires (true), or everything else (false); missing: all of it
export const LayoutLayerView = memo(function LayoutLayerView({ elements, only, layer, editing, power }: { elements: LayoutElement[]; only?: LayoutElement[]; layer: LayoutLayer; editing: boolean; power?: boolean }) {
  // Baixíssima: the scenery that is only decoration is left out (never in the Modo editor)
  const bare = useBareScenery() && !editing
  const rooms = useMemo(() => houseRooms(elements), [elements])
  const runs = useMemo(() => depthRuns((only ?? elements).filter(el => el.layer === layer && !ELEMENT_DEFS[el.kind].entity
    && (power === undefined || power === drawnApart(el)) && (editing || !el.hidden) && !(bare && isDecorOnly(el))
    // a Quadro de lousa or Texto inside a house, and a platform or wall inside a dome, are drawn over the room's
    // interior by HouseRoomArt
    && !((el.kind === "chalkboard" || DOME_SOLIDS.includes(el.kind)) && elementRoom(rooms, el)))), [elements, only, layer, editing, power, bare, rooms])
  const poles = useMemo(() => only && new Set(only.map(el => el.id)), [only])
  const nth: Record<string, number> = {}
  return (
    <>
      {runs.map(({ depth, pinned, plain, elements }) => {
        const art = elements.map(el => (
          <SceneryRegion
            depth={el.depth}
            pinned={!!el.backdrop}
            key={el.id}
            bounds={poleLamp(el) || el.kind === "factory" ? lightBounds(el) : elementBounds(el)}
            aria-hidden="true"
            data-patio-el={el.id}
            className="absolute"
            style={{
              left: el.x, top: el.y, width: el.w, height: el.h,
              transform: el.rot ? `translate3d(0,0,0) rotate(${el.rot}deg)` : (el.kind === "pine" || el.kind === "blossom") ? "translate3d(0,0,0)" : undefined,
              opacity: el.hidden ? 0.35 * el.opacity : el.opacity,
              outline: el.hidden ? "2px dashed rgba(255,255,255,0.5)" : undefined,
            }}
          >
            <ElementArt el={el} editing={editing} placed withBeam={false} worldX={el.kind === "tree" || el.kind === "pine" || el.kind === "blossom" || el.kind === "windvane" ? el.x + el.w / 2 : undefined} worldY={el.kind === "windvane" ? el.y : undefined} />
          </SceneryRegion>
        ))
        const place = `${depth}${pinned ? "p" : ""}${plain ? "w" : ""}`, key = `${place}-${nth[place] = (nth[place] ?? 0) + 1}`
        return depth ? <DepthLayer key={key} depth={depth} pinned={pinned} filter={plain ? undefined : depthFilter(depth)}>{art}</DepthLayer> : <Fragment key={key}>{art}</Fragment>
      })}
      {power !== false && <PowerLines elements={elements} layer={layer} poles={poles} />}
    </>
  )
})

// The light of a Farol, a Poste de luz, a Poste de energia with a Luminária or a house of a street, drawn outside the sky's contraluz/night
// darkening filter so it shines across dark skies; one with no light to give at this hour of the sky has none.
export function lightOf(el: Pick<LayoutElement, "kind" | "params" | "w" | "h">, hour: number): React.ReactNode {
  if (el.kind === "lighthouse") {
    const lighthouse = el.params.lighthouse ?? defaultLighthouse()
    return lighthouse.intensity > 0 ? <LighthouseBeamSvg lighthouse={lighthouse} /> : null
  }
  if (el.kind === "streetlamp") {
    const lamp = el.params.streetlamp ?? defaultStreetLamp()
    return lampOn(lamp, hour) ? <StreetLampGlow lamp={lamp} w={el.w} h={el.h} /> : null
  }
  if (shiningHouse(el)) return <TownHouseGlow house={el.params.house!} w={el.w} h={el.h} />
  if (el.kind === "factory") return <FactoryGlow />
  const lamp = poleLamp(el)
  return lamp && lampOn(lamp, hour) ? <PoleLampGlow lamp={lamp} w={el.w} h={el.h} /> : null
}

// the element's box with its light's reach, so it is drawn while only the light crosses the screen
function lightBounds(el: LayoutElement) {
  const b = elementBounds(el)
  if (el.kind === "lighthouse") {
    const reach = lighthouseBeamReach(el.w, (el.params.lighthouse ?? defaultLighthouse()).intensity)
    return { x: b.x - reach, y: b.y - Math.ceil(el.h * 0.4), w: b.w + reach * 2, h: b.h + Math.ceil(el.h * 0.6) }
  }
  if (el.kind === "factory") return { x: b.x - 60, y: b.y - FACTORY_ROOF, w: b.w + 120, h: b.h + FACTORY_ROOF + 20 }
  const o = shiningHouse(el) ? 60 : lampOverhang(el)
  return o ? { x: b.x - o, y: b.y - o, w: b.w + o * 2, h: b.h + o * 2 } : b
}

// the light of one layer's elements
export const LightGlowLayer = memo(function LightGlowLayer({ elements, layer, editing, hour }: { elements: LayoutElement[]; layer: LayoutLayer; editing: boolean; hour: number }) {
  const bare = useBareScenery() && !editing
  const lights = useMemo(
    () => byDepth(elements.filter(el => el.layer === layer && (!el.hidden || editing) && !(bare && isDecorOnly(el)) && lightOf(el, hour))),
    [elements, layer, editing, bare, hour],
  )
  if (!lights.length) return null
  return (
    <>
      {lights.map(el => {
        const glow = (
          <SceneryRegion
            depth={el.depth}
            pinned={!!el.backdrop}
            key={el.id}
            bounds={lightBounds(el)}
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{
              left: el.x, top: el.y, width: el.w, height: el.h,
              transform: el.rot ? `translate3d(0,0,0) rotate(${el.rot}deg)` : undefined,
              opacity: el.hidden ? 0.35 * el.opacity : depthGlow(el.depth ?? 0, el.opacity),
            }}
          >
            {lightOf(el, hour)}
          </SceneryRegion>
        )
        return el.depth ? <DepthLayer key={el.id} depth={el.depth} pinned={!!el.backdrop}>{glow}</DepthLayer> : glow
      })}
    </>
  )
})

// a Casa's roofs, lintels and sills as one-way floors; turned, they turn with it (a quarter turn leaves only its box)
const HouseCollider = memo(function HouseCollider({ id, x, y, w, h, rot, house, depth }: Pick<LayoutElement, 'id' | 'x' | 'y' | 'w' | 'h' | 'rot'> & { house: NonNullable<LayoutElement['params']['house']>; depth: number }) {
  const { box, lines } = useMemo(() => {
    const el = { x, y, w, h, rot }, b = elementBounds(el)
    return { box: `${b.x},${b.y},${b.w},${b.h}`, lines: turnedLines(el, houseSurfaces(house, w, h).map(({ points }) => points)) }
  }, [house, x, y, w, h, rot])
  return <div data-chicken-id={id} data-chicken-depth={depth} data-chicken-world-box={box} data-chicken-line={lines} data-chicken-nearby className="absolute" />
})

const TreeCollider = memo(function TreeCollider({ id, x, y, w, h, rot, tree, depth }: Pick<LayoutElement, 'id' | 'x' | 'y' | 'w' | 'h' | 'rot'> & { tree: NonNullable<LayoutElement['params']['tree']>; depth: number }) {
  const { box, floors, walls } = useMemo(() => {
    const el = { x, y, w, h, rot }
    const b = elementBounds(el)
    const surface = treeWorldSurfaces(el, tree)
    const encode = (groups: typeof surface.floors) => groups.map(line =>
      line.map(([x, y]) => `${(x - b.x).toFixed(2)},${(y - b.y).toFixed(2)}`).join(' ')).join('|')
    return { box: `${b.x},${b.y},${b.w},${b.h}`, floors: encode(surface.floors), walls: encode(surface.walls) }
  }, [x, y, w, h, rot, tree])
  if (!floors && !walls) return null
  return <div data-chicken-id={id} data-chicken-depth={depth} data-chicken-world-box={box} data-chicken-line={floors || undefined}
    data-chicken-walls={walls || undefined} data-chicken-nearby className="absolute" />
})

// a Prédio: its roofs' top edges and eaves are one-way floors (lib/pigchicken/buildings.ts)
const BuildingCollider = memo(function BuildingCollider({ id, x, y, w, h, rot, building, depth }: Pick<LayoutElement, 'id' | 'x' | 'y' | 'w' | 'h' | 'rot'> & { building: NonNullable<LayoutElement['params']['building']>; depth: number }) {
  const { box, lines } = useMemo(() => {
    const el = { x, y, w, h, rot }, b = elementBounds(el)
    return { box: `${b.x},${b.y},${b.w},${b.h}`, lines: turnedLines(el, buildingSurfaces(building, w, h)) }
  }, [building, x, y, w, h, rot])
  if (!lines) return null
  return <div data-chicken-id={id} data-chicken-depth={depth} data-chicken-world-box={box} data-chicken-line={lines} data-chicken-nearby className="absolute" />
})

// a closed outline (a Chão or Parede, or any "Objeto duro"): the engine reads its edges as floors (facing up),
// walls (steep) and ceilings (facing down); `data-chicken-hard` makes all of them solid and blocks walking through
// shut: a closed building, whose ceilings stop her whole body
const ShapeCollider = memo(function ShapeCollider({ id, outline, hard, depth, room, shell, shut }: { id: string; outline: [number, number][]; hard: boolean; depth: number; room?: string; shell?: boolean; shut?: boolean }) {
  const { box, shape } = useMemo(() => {
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1])
    const x = Math.min(...xs), y = Math.min(...ys)
    return {
      box: `${x},${y},${Math.max(...xs) - x},${Math.max(...ys) - y}`,
      shape: outline.map(([px, py]) => `${(px - x).toFixed(2)},${(py - y).toFixed(2)}`).join(" "),
    }
  }, [outline])
  return <div data-chicken-id={id} data-chicken-depth={depth} data-chicken-world-box={box} data-chicken-shape={shape} data-chicken-room={room} data-chicken-hollow={shell || undefined} data-chicken-hard={hard || undefined} data-chicken-shut={shut || undefined} data-chicken-nearby className="absolute" />
})

// a Mesa de chickenchess (lib/pigchicken/chess-table.ts): its table a hard block from its top to the floor, each stool
// a floating floor to stand on
function ChessTableCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const t = chessTop(el), w = t.r - t.l, h = t.floorY - t.top
  return <>
    <div data-chicken-id={`${el.id}:table`} data-chicken-depth={depth} data-chicken-world-box={`${t.l},${t.top},${w},${h}`} data-chicken-shape={`0,0 ${w},0 ${w},${h} 0,${h}`} data-chicken-hard data-chicken-nearby className="absolute" />
    {([0, 1] as const).map(side => {
      const s = chessStool(el, side)
      return <div key={side} data-chicken-id={`${el.id}:stool${side}`} data-chicken-depth={depth} data-chicken-world-box={`${s.l},${s.top},${s.r - s.l},${s.floor - s.top}`} className="absolute" style={{ left: s.l, top: s.top, width: s.r - s.l, height: s.floor - s.top }} />
    })}
  </>
}

// a Trator com caçamba (lib/pigchicken/tractor.ts): the trailer one hard outline (its floor between the walls, the
// walls keep the riders in), the hood and the cab's roof one-way floors. Drawn at its place; while it drives,
// components/pigchicken/tractor-play.ts moves their boxes (`data-tractor`) to where it is each frame
function TractorCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const flip = !!el.params.tractor?.flip
  const { trailer, floors } = useMemo(() => tractorColliders(flip), [flip])
  return <>
    <div data-tractor={el.id} data-tractor-part="trailer" data-chicken-id={`${el.id}:trailer`} data-chicken-depth={depth} data-chicken-world-box={`${el.x + trailer.x},${el.y + trailer.y},${trailer.w},${trailer.h}`}
      data-chicken-shape={trailer.poly.map(([x, y]) => `${x},${y}`).join(" ")} data-chicken-hard data-chicken-nearby className="absolute" />
    <div data-tractor={el.id} data-tractor-part="floors" data-chicken-id={`${el.id}:cab`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={floors.map(line => line.map(([x, y]) => `${x},${y}`).join(" ")).join("|")} data-chicken-nearby className="absolute" />
  </>
}

// Parquinho dynamic colliders (lib/pigchicken/playground.ts):
// Swing: top beam floor + one moving collider node per seat (updated each frame by playground-play.ts;
// `data-chicken-catch-dive` catches Chocar super-falls onto the seats)
function SwingCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const p = el.params.swing ?? defaultSwing()
  const g = useMemo(() => swingGeometry(el, p.count), [el.x, el.y, el.w, el.h, p.count])
  const beamLine = formatColliderLines([[[g.barL - el.x, g.barY - el.y], [g.barR - el.x, g.barY - el.y]]])
  return <>
    <div data-chicken-id={`${el.id}:beam`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={beamLine} data-chicken-nearby className="absolute" />
    {g.pivots.map((px, idx) => {
      const pose = swingSeatPose(px, g.barY, g.rope, g.seatHalf, 0)
      const initLine = formatColliderLines([[[pose.ax - el.x, pose.ay - el.y], [pose.bx - el.x, pose.by - el.y]]])
      return <div key={idx} data-playground-swing={el.id} data-playground-seat={idx} data-chicken-id={`${el.id}:seat:${idx}`} data-chicken-depth={depth}
        data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} data-chicken-line={initLine} data-chicken-catch-dive data-chicken-nearby className="absolute" />
    })}
  </>
}

// Seesaw: dynamic pivoting plank updated each frame by playground-play.ts (`data-chicken-catch-dive` catches Chocar super-falls)
function SeesawCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const initLine = useMemo(() => {
    const g = seesawGeometry(el), p = seesawPlank(g, -0.22)
    return formatColliderLines([[[p.ax - el.x, p.ay - el.y], [p.bx - el.x, p.by - el.y]]])
  }, [el.x, el.y, el.w, el.h])
  return <div data-playground-seesaw={el.id} data-chicken-id={`${el.id}:plank`} data-chicken-depth={depth}
    data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} data-chicken-line={initLine} data-chicken-catch-dive data-chicken-nearby className="absolute" />
}

// Slide: walkable stair ramp + individual steps + top platform + curved chute + climbable posts/ladder + two-sided handrail
function SlideCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const p = el.params.slide ?? defaultSlide()
  const { floorLines, railLine, wallLines } = useMemo(() => {
    const g = slideGeometry(el.w, el.h, p.flip)
    return {
      floorLines: formatColliderLines([g.stairs, g.platform, g.chute, ...g.stepLines]),
      railLine: formatColliderLines([g.handrail]),
      wallLines: formatColliderLines(g.walls),
    }
  }, [el.w, el.h, p.flip])
  return <>
    <div data-chicken-id={`${el.id}:slide`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={floorLines} data-chicken-walls={wallLines} data-chicken-nearby className="absolute" />
    <div data-chicken-id={`${el.id}:rail`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={railLine} data-chicken-wire data-chicken-nearby className="absolute" />
  </>
}

// Trepa-trepa: overhead/mid two-sided monkey bars (`data-chicken-wire`), step rungs, and climbable vertical poles
function MonkeyBarsCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const p = el.params.monkeybars ?? defaultMonkeyBars()
  const { wireLine, rungLine, wallLine } = useMemo(() => {
    const g = monkeyBarsGeometry(el.w, el.h, p.style)
    return {
      wireLine: formatColliderLines(g.wires),
      rungLine: formatColliderLines(g.rungs),
      wallLine: formatColliderLines(g.poles),
    }
  }, [el.w, el.h, p.style])
  return <>
    {wireLine && <div data-chicken-id={`${el.id}:wires`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={wireLine} data-chicken-wire data-chicken-nearby className="absolute" />}
    {(rungLine || wallLine) && <div data-chicken-id={`${el.id}:frame`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={rungLine || undefined} data-chicken-walls={wallLine || undefined} data-chicken-nearby className="absolute" />}
  </>
}

// Casa de ópera (lib/pigchicken/opera-building.ts): its walls and ceilings in one hard piece, the stage with its steps
// in another, and the floors she goes up through: the gold line, the boxes, the stair
function OperaCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const { shell, stage, hung, plain, sides } = useMemo(() => {
    const at = ([x, y]: [number, number]): [number, number] => [el.x + x, el.y + y]
    return { shell: operaShellOutline().map(at), stage: operaStageOutline().map(at), ...operaLines() }
  }, [el.x, el.y])
  const place = { "data-chicken-depth": depth, "data-chicken-world-box": `${el.x + OPERA_AWNING.l},${el.y},${el.w - OPERA_AWNING.l},${el.h}`, "data-chicken-nearby": true, className: "absolute" }
  return <>
    <ShapeCollider id={`${el.id}:shell`} outline={shell} hard shut depth={depth} />
    <ShapeCollider id={`${el.id}:stage`} outline={stage} hard depth={depth} />
    <div data-chicken-id={`${el.id}:floors`} data-chicken-line={hung} data-chicken-walls={sides} data-chicken-wire {...place} />
    <div data-chicken-id={`${el.id}:pedestal`} data-chicken-line={plain} {...place} />
  </>
}

// Galinheiro (lib/pigchicken/farm.ts): its roof, its porch and its ramp
function CoopCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const flip = !!el.params.coop?.flip
  const lines = useMemo(() => formatColliderLines(coopFloors({ x: 0, y: 0, w: el.w, h: el.h }, flip)), [el.w, el.h, flip])
  return <div data-chicken-id={`${el.id}:coop`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} data-chicken-line={lines} data-chicken-nearby className="absolute" />
}
// Fábrica de mostarda (lib/pigchicken/factory-building.ts): the belts, which carry whoever is on them, the lift and the
// walkway (factory-play.ts moves these two: away from the world while their machine is out of time)
function FactoryCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const lines = useMemo(() => factoryLines(), [])
  const place = { "data-chicken-depth": depth, "data-chicken-nearby": true, className: "absolute" }
  return <>
    <div data-chicken-id={`${el.id}:belts`} data-chicken-line={lines} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} {...place} />
    <div data-chicken-id={`${el.id}:lift`} data-factory={el.id} data-factory-part="lift" data-chicken-line={`0,0 ${FACTORY_LIFT.r - FACTORY_LIFT.l},0`} data-chicken-world-box={`${el.x + FACTORY_LIFT.l},${el.y + el.h - FACTORY_LIFT.low},${FACTORY_LIFT.r - FACTORY_LIFT.l},24`} {...place} />
    <div data-chicken-id={`${el.id}:walkway`} data-factory={el.id} data-factory-part="walkway" data-chicken-line={`0,0 ${FACTORY_WALKWAY.r - FACTORY_WALKWAY.l},0`} data-chicken-world-box={`${el.x + FACTORY_WALKWAY.l},-90000,${FACTORY_WALKWAY.r - FACTORY_WALKWAY.l},24`} {...place} />
  </>
}

// Braço do violão (lib/pigchicken/fretboard.ts): its frets, a ladder up the neck (fretboard-play.ts takes them away while
// the neck is in pieces)
function FretboardCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const lines = useMemo(() => fretLines(), [])
  return <div data-chicken-id={`${el.id}:frets`} data-fretboard={el.id} data-chicken-depth={depth} data-chicken-line={lines} data-chicken-nearby
    data-chicken-world-box={`${el.x + NECK.l},${el.y + NECK.nut},${NECK.r - NECK.l},${NECK.end - NECK.nut}`} className="absolute" />
}

// Catavento solar (opt-in collider): walkable walkway/ledges/nacelle/hub crown + climbable tapered tower flanks
function WindmillCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const { floorLines, wallLines } = useMemo(() => {
    const c = windmillColliders(el.w, el.h)
    return { floorLines: formatColliderLines(c.floors), wallLines: formatColliderLines(c.walls) }
  }, [el.w, el.h])
  return <div data-chicken-id={`${el.id}:windmill`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
    data-chicken-line={floorLines} data-chicken-walls={wallLines} data-chicken-nearby className="absolute" />
}

// Around the World Star Flyer: walkable boarding deck + stairs + top pinnacle ledge + climbable lattice mast
function StarFlyerCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const chainLength = el.params.starflyer?.chainLength
  const { floorLines, wallLines } = useMemo(() => {
    const c = starFlyerColliders(el.w, el.h, chainLength)
    return { floorLines: formatColliderLines(c.floors), wallLines: formatColliderLines(c.walls) }
  }, [el.w, el.h, chainLength])
  return <div data-chicken-id={`${el.id}:starflyer`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
    data-chicken-line={floorLines} data-chicken-walls={wallLines} data-chicken-nearby className="absolute" />
}

// Giant Fairground Ferris Wheel: walkable boarding deck + side stairs + hub ledge + climbable A-frame support legs
function FerrisCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const { floorLines, wallLines } = useMemo(() => {
    const c = ferrisColliders(el.w, el.h)
    return { floorLines: formatColliderLines(c.floors), wallLines: formatColliderLines(c.walls) }
  }, [el.w, el.h])
  return <div data-chicken-id={`${el.id}:ferriswheel`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
    data-chicken-line={floorLines} data-chicken-walls={wallLines} data-chicken-nearby className="absolute" />
}

// Roller Coaster: walkable boarding deck + side stairs + upright track runs (`data-chicken-line`) + two-sided loop ceilings (`data-chicken-wire`)
function CoasterCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const p = el.params.rollercoaster ?? defaultCoaster()
  const { floorLines, wireLines } = useMemo(() => {
    const c = coasterColliders(el.w, el.h, p)
    return { floorLines: formatColliderLines(c.floors), wireLines: formatColliderLines(c.wires) }
  }, [el.w, el.h, p])
  return <>
    {floorLines && <div data-chicken-id={`${el.id}:coaster`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={floorLines} data-chicken-nearby className="absolute" />}
    {wireLines && <div data-chicken-id={`${el.id}:coaster-loops`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
      data-chicken-line={wireLines} data-chicken-wire data-chicken-nearby className="absolute" />}
  </>
}

// Torre de transmissão with "Torre como plataforma": its bars and arms are two-sided lines (`data-chicken-wire`), its legs
// climbable walls
function TowerCollider({ el, model, depth }: { el: LayoutElement; model: string; depth: number }) {
  const { rungs, legs } = useMemo(() => {
    const c = towerColliders(model, el.w, el.h)
    return { rungs: formatColliderLines(c.rungs), legs: formatColliderLines(c.legs) }
  }, [model, el.w, el.h])
  return <div data-chicken-id={`${el.id}:tower`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
    data-chicken-line={rungs} data-chicken-walls={legs} data-chicken-wire data-chicken-nearby className="absolute" />
}

// An Ativador de grid de campo minado: its tile is a solid block while it can be filled (small and untouchable while
// it waits, it is none), so a player stands on it and slams its options
function MineActivatorCollider({ el, depth }: { el: LayoutElement; depth: number }) {
  const armed = useSyncExternalStore(mineActivatorStore.subscribe, mineActivatorStore.armed, () => true)
  if (!armed) return null
  const t = mineActivatorTile(el), w = t.r - t.l, h = t.bottom - t.top
  return <div data-chicken-id={`${el.id}:tile`} data-chicken-depth={depth} data-chicken-world-box={`${t.l},${t.top},${w},${h}`} data-chicken-shape={`0,0 ${w},0 ${w},${h} 0,${h}`} data-chicken-hard data-chicken-nearby className="absolute" />
}

// The rooms of the houses with someone of this browser inside (lib/pigchicken/house-rooms.ts): a hard ground floor
// and the storeys' one-way floors, read only by the engines of whoever is in that room (`data-chicken-room`; its
// walls and ceiling are her engine's limits, see parquinho.tsx). Nothing in front hides them.
const ROOM_DEPTH = 1e9
function HouseRoomColliders({ elements }: { elements: LayoutElement[] }) {
  const open = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.occupied, () => houseRoomsStore.occupied)
  const rooms = useMemo(() => (open.size ? houseRooms(elements).filter(room => open.has(room.id)) : []), [elements, open])
  return <>{rooms.map(room => {
    if (room.outline) return <ShapeCollider key={room.id} id={`room:${room.id}:shell`} room={room.id} shell outline={room.outline} hard depth={ROOM_DEPTH} />
    const { l, t, r, b } = room.room, w = roomFloorSlab(room)
    const lines = [...room.floors.map(y => [l, y, r, y]), ...roomLedges(room)]
    return [
      <div key={`${room.id}:ground`} data-chicken-room={room.id} data-chicken-id={`room:${room.id}:ground`} data-chicken-depth={ROOM_DEPTH}
        data-chicken-world-box={`${w.l},${w.t},${w.r - w.l},${w.b - w.t}`} data-chicken-shape={`0,0 ${w.r - w.l},0 ${w.r - w.l},${w.b - w.t} 0,${w.b - w.t}`} data-chicken-hard data-chicken-nearby className="absolute" />,
      lines.length > 0 && <div key={`${room.id}:floors`} data-chicken-room={room.id} data-chicken-id={`room:${room.id}:floors`} data-chicken-depth={ROOM_DEPTH}
        data-chicken-world-box={`${l},${t},${r - l},${b - t}`} data-chicken-line={lines.map(([ax, ay, bx, by]) => (ax < bx ? [ax, ay, bx, by] : [bx, by, ax, ay])).map(([ax, ay, bx, by]) => `${(ax - l).toFixed(2)},${(ay - t).toFixed(2)} ${(bx - l).toFixed(2)},${(by - t).toFixed(2)}`).join("|")} data-chicken-nearby className="absolute" />,
    ]
  })}</>
}

// what she stands on: one invisible box per solid element (its turned bounds); a sloped one is a ramp, a one-way
// floor along its upper edges. The ids stay the elements' own, so standing on one survives edits.
export const LayoutColliders = memo(function LayoutColliders({ elements }: { elements: LayoutElement[] }) {
  const rooms = useMemo(() => houseRooms(elements), [elements])
  return (
    <div data-chicken-platforms className="pointer-events-none absolute inset-0">
      {elements.map((el, index) => {
        const depth = layoutCollisionDepth(el, index)
        // in a parallax depth it is only scenery
        if (el.depth) return null
        if (el.kind === "tree" && el.params.tree) {
          const tree = el.params.tree
          if (!tree.climbTrunk && !tree.walkBranches && !tree.walkCrown) return null
          return <TreeCollider key={el.id} id={el.id} x={el.x} y={el.y} w={el.w} h={el.h} rot={el.rot} tree={tree} depth={depth} />
        }
        // a Mesa de chickenchess: the table is hard (a slam with Chocar lands on its top), the stools are platforms
        if (el.kind === "chesstable") return <ChessTableCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "mineactivator") return <MineActivatorCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "tower") return el.params.power?.climb && !el.hidden ? <TowerCollider key={el.id} el={el} model={el.params.power.model} depth={depth} /> : null
        if (el.kind === "tractor") return <TractorCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "swing") return <SwingCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "seesaw") return <SeesawCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "slide") return <SlideCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "monkeybars") return <MonkeyBarsCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "starflyer") return <StarFlyerCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "ferriswheel") return <FerrisCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "rollercoaster") return <CoasterCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "coop") return el.hidden ? null : <CoopCollider key={el.id} el={el} depth={depth} />
        // the net over a Quadra, for whoever is outside: she can stand on it
        if (el.kind === "court") return el.hidden ? null : <div key={el.id} data-chicken-id={`${el.id}:top`} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} data-chicken-line={`0,0 ${el.w},0`} data-chicken-nearby className="absolute" />
        if (el.kind === "factory") return el.hidden ? null : <FactoryCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "fretboard") return el.hidden ? null : <FretboardCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "opera") return el.hidden ? null : <OperaCollider key={el.id} el={el} depth={depth} />
        if (el.kind === "windmill") {
          if (!el.params.windmill?.collider) return null
          return <WindmillCollider key={el.id} el={el} depth={depth} />
        }
        // a Suporte de item's table: a platform to stand on and climb (only while its table is enabled)
        // (inside a house, only whoever is in there stands on it)
        if (el.kind === "rack") {
          if (!el.params.showTable) return null
          const t = rackTable(el), room = elementRoom(rooms, el)
          return <div key={el.id} data-chicken-id={el.id} data-chicken-room={room ?? undefined} data-chicken-depth={room ? ROOM_DEPTH : depth} data-chicken-world-box={`${t.x},${t.y},${t.w},${t.h}`} className="absolute" style={{ left: t.x, top: t.y, width: t.w, height: t.h }} />
        }
        if (!el.solid || ELEMENT_DEFS[el.kind].entity) return null
        if (el.kind === "trampoline" && el.params.trampoline) {
          return <div key={el.id} data-chicken-id={el.id} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`}
            data-chicken-bounce={`${el.params.trampoline.strength},${el.params.trampoline.angle}`} data-chicken-nearby className="absolute" />
        }
        // (turned a quarter, their roof lines would be upright: they stand as a plain box, like a turned platform)
        const upright = el.rot % 180 === 90
        if (el.kind === "house" && el.params.house && !upright) return <HouseCollider key={el.id} id={el.id} x={el.x} y={el.y} w={el.w} h={el.h} rot={el.rot} house={el.params.house} depth={depth} />
        if (el.kind === "building" && el.params.building && !upright) return <BuildingCollider key={el.id} id={el.id} x={el.x} y={el.y} w={el.w} h={el.h} rot={el.rot} building={el.params.building} depth={depth} />
        // the Mureta com cerca: a floating floor along the top of its wall, under the balustrade
        if (el.kind === "balustrade") return <div key={el.id} data-chicken-id={el.id} data-chicken-depth={depth} data-chicken-world-box={`${el.x},${el.y},${el.w},${el.h}`} data-chicken-line={`0,${BALUSTRADE_FLOOR} ${el.w},${BALUSTRADE_FLOOR}`} data-chicken-nearby className="absolute" />
        // (a platform or a wall inside a dome is only of whoever is in there)
        const room = DOME_SOLIDS.includes(el.kind) ? elementRoom(rooms, el) ?? undefined : undefined
        const outline = elementOutline(el) ?? (isHard(el) ? elementCorners(el) : null)
        if (outline) return <ShapeCollider key={el.id} id={el.id} outline={outline} hard={isHard(el)} depth={room ? ROOM_DEPTH : depth} room={room} />
        const b = elementBounds(el)
        const line = elementFloorLine(el)
        return <div key={el.id} data-chicken-id={el.id} data-chicken-room={room} data-chicken-depth={room ? ROOM_DEPTH : depth} data-chicken-world-box={`${b.x},${b.y},${b.w},${b.h}`} data-chicken-line={line ?? undefined} className="absolute" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />
      })}
      {rooms.map(room => room.outline && <ShapeCollider key={room.id} id={room.id} outline={room.outline} hard={false} depth={ROOM_DEPTH} />)}
      <PowerFloors elements={elements} />
      <HouseRoomColliders elements={elements} />
    </div>
  )
})

// a full-screen layer above or below the chicken whose world element follows the camera
// filter: the sky's light on the scenery (Configurações do Pátio → Céu e luz)
// (its filter changes softly: the scenery goes dark while someone is inside a house, components/pigchicken/house-dusk.tsx)
export function FollowLayer({ z, opacity = 1, width, filter = "none", children }: { z: number; opacity?: number; width: number; filter?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? followCamera(ref.current) : undefined), [])
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: z, opacity, filter: filter === "none" ? undefined : filter, transition: "filter 280ms ease" }}>
      <div ref={ref} className="absolute left-0 top-0" style={{ width, height: WORLD_GROUND_Y }}>
        {children}
      </div>
    </div>
  )
}

export function PatioTreeStyles() { return <><TreeStyles /><CustomTreeStyles /><SceneryWindStyles /><IslandStyles /><WindmillStyles /><LighthouseStyles /></> }
