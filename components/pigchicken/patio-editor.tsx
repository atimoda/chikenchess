"use client"

// The Pátio's editor mode: everyone allowed to edit this Pátio (lib/pigchicken/edit-access.ts) changes its layout
// live. Click to select, Shift-click to add to the selection, drag the body to move or use Option to copy.
// Square corners resize and round corners turn. The toolbar applies shared actions to the selection.
// The game keeps running underneath: the keyboard moves her, and a click on empty space still shoots (with
// something selected, the first click there only clears the selection).
import type { StartGhostSession } from "@/lib/pigchicken/ghost-recorder"
import { StepSelect } from "@/components/ui/step-select"
import { PatioSelect } from "@/components/ui/patio-select"
import { PatioDisclosure } from "@/components/ui/patio-disclosure"
import { PatioRange } from "@/components/ui/patio-range"
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { ArrowDownToLine, Backpack, Copy, Ghost, Layers, Lock, LockOpen, Music, PackagePlus, PanelBottom, PanelRight, PanelTop, Pencil, Redo2, RotateCw, Shapes, Skull, Trash2, Undo2, X, type LucideIcon } from "lucide-react"
import { FloatingPanel, PanelInline } from "@/components/ui/floating-panel"
import { stageY } from "@/lib/stage-size"
import { PortalTargetFields } from "./portal-target-fields"
import { PortalLookFields, PortalOutline } from "./portal-look-fields"
import { portalLook, portalRise } from "@/lib/pigchicken/portal-look"
import { isFreeBlock, isSpawnPortal, rebalanceSpawnPortals, setSpawnChance, spawnChances, spawnPortalsOf } from "@/lib/pigchicken/spawn-portals"
import { cn } from "@/lib/utils"
import {
  ELEMENT_DEFS, HARD_KINDS, HORDE_BUTTONS, canHaveDepth, isMusicElement, isPowerElement, isSurfaceElement, defaultParams, HORDE_BUTTON_LABELS, isSpawnButton, LAYERS, LAYER_HINTS, LAYER_LABELS, createElement, elementBounds, elementsInWorld, layoutFloorBelow, occludesColliders,
  changeLayoutGhost, moveLayoutElements, normalizeElement, settleLayoutInWorld, storeElementPosition, createPortalPair, elementLabel, LAYOUT_MAX_ELEMENTS, portalPartner, type ElementKind, type ElementParams, type HordeButton, type LayoutElement, type PatioLayout, isMatchElement } from "@/lib/pigchicken/layout"
import { copyEditorElements, deleteEditorElements, editorHitOrder } from "@/lib/pigchicken/editor-elements"
import { isFixedKind } from "@/lib/pigchicken/fixed-instruments"
import { DUMMY_HP_RANGE } from "@/lib/pigchicken/dummies"
import { TRAMPOLINE_ANGLE, TRAMPOLINE_LEVELS } from "@/lib/pigchicken/trampoline"
import { rackRespawnDelay, RACK_DELAY_STEPS, RACK_REFILL_MAX } from "@/lib/pigchicken/racks"
import { pressRules, PRESS_GAP, PRESS_LIMIT_MAX, PRESS_WINDOW_STEPS } from "@/lib/pigchicken/button-limit"
import { switchRules, SWITCH_COUNT_MAX, SWITCH_EVERY_STEPS, SWITCH_MAX_LIMIT } from "@/lib/pigchicken/horde-switch"
import {
  ALIEN_HORDE_COUNT_MAX, ALIEN_HORDE_HEIGHT, ALIEN_HORDE_HP, ALIEN_HORDE_MOVES, ALIEN_HORDE_PATTERNS, ALIEN_HORDE_SHAPES, ALIEN_HORDE_SPEED,
  ALIEN_HORDE_NOTES_MAX, alienHordeRules, cleanAlienHorde, type AlienHordeConfig, type AlienHordeMove, type AlienHordePattern, type AlienHordeShape,
} from "@/lib/pigchicken/horde-aliens"
import { NEED_BY, NEED_COUNT, buttonNeed, waitsFor, type NeedBy } from "@/lib/pigchicken/button-chain"
import { CAGE_IDS, CAGE_SOULS_MAX, CONSUMABLE_IDS, DEFAULT_ITEMS, INSTRUMENT_IDS, KEY_IDS, MAGIC_IDS, MINE_ITEM_IDS, SPORTS_IDS, WEAPON_IDS, isCage, isPiks, loadItems, type ItemId } from "@/lib/pigchicken/items"
import { PIKS_MAX, PIKS_REWARD } from "@/lib/pigchicken/piks"
import { addChestItem, CHEST_GLOW, CHEST_RARITIES, defaultChest, type ChestRarity } from "@/lib/pigchicken/chests"
import { ChestFields, ItemOptGroups, LootList, PiksField } from "./chest-fields"
import { ITEM_BOX, ITEM_SVG } from "@/lib/pigchicken/art"
import { depthOffset, followCamera, liveCamera, onCameraMove, screenToWorld, worldToScreen } from "@/lib/pigchicken/live-camera"
import { moveToDepth } from "@/lib/pigchicken/backdrop-layers"
import { MOUNTAINS_DEFAULT } from "@/lib/pigchicken/mountains"
import { patioClouds } from "@/lib/pigchicken/clouds"
import { BackdropPin, type BackdropScene } from "./backdrop-pin"
import { ELEMENT_DEPTH, POWER_MODELS, POWER_SAG, POWER_WIRE, POLE_MODELS, TOWER_MODELS, defaultPower, linkedTo, spreadPower, toggleLink, type PowerParams } from "@/lib/pigchicken/power-lines"
import { SCENE_W, WORLD_GROUND_Y, sceneAt, templeScene, worldScenes } from "@/lib/pigchicken/world"
import { ZONES } from "@/lib/pigchicken/music"
import { defaultSoundZone, moveSceneEdge, sceneZoneParams, type SceneZones, type SoundZoneParams, withSceneZone } from "@/lib/pigchicken/sound-zones"
import { LanesFields, SoundZoneFields, SurfaceRebateFields } from "./sound-zone-panels"
import { MusicZonesLayer, type ZoneResize } from "./music-zones-layer"
import { DepthLayer, ElementArt } from "./patio-layout"
import { defaultDome } from "@/lib/pigchicken/dome"
import { DomeFields } from "./dome-fields"
import { HOUSE_STYLE_LABELS, HousePanel } from "./house-panel"
import { houseDraftSize, randomHouse, type HouseParams, type HouseStyle } from "@/lib/pigchicken/houses"
import { TREE_STYLES, randomTree, treeDraftSize, treePreset, type TreeParams } from "@/lib/pigchicken/trees"
import { CustomTreeArt } from "./tree-art"
import { TreePanel } from "./tree-panel"
import { SurfacePoints } from "./surface-points"
import { CoasterPoints } from "./coaster-points"
import { GROUND_BIOMES, ISLAND_DEFAULT_SIZE, ISLAND_SHAPE, SURFACE_STYLE_LABELS, WALL_STYLES, defaultSurface, surfaceStyles, type SurfaceParams } from "@/lib/pigchicken/surfaces"
import { WINDMILL_BLADE_LABELS, WINDMILL_BLADE_STYLES, WINDMILL_LIMITS, WINDMILL_TOWER_LABELS, WINDMILL_TOWER_STYLES, defaultWindmill, type WindmillBladeStyle, type WindmillParams, type WindmillTowerStyle } from "@/lib/pigchicken/windmill"
import { WindmillArt } from "./windmill-art"
import { VANE_BLADES, VANE_METAL_LABELS, VANE_METALS, VANE_WHEEL_LABELS, VANE_WHEELS, defaultWindVane, type VaneMetal, type VaneWheel, type WindVaneParams } from "@/lib/pigchicken/wind-vane"
import { WindVaneArt } from "./wind-vane-art"
import { OperaArt } from "./opera-art"
import { FactoryArt } from "./factory-art"
import { FretboardThumb } from "./fretboard-art"
import { FretboardFields } from "./fretboard-fields"
import { LessonThumb } from "./lesson-art"
import { LessonFields } from "./lesson-fields"
import { lessonFireworks } from "./lesson-play"
import { LESSONS, defaultLesson, lessonSize } from "@/lib/pigchicken/lessons"
import { LESSON_IDS } from "@/lib/pigchicken/lessons/types"
import { defaultFretboard } from "@/lib/pigchicken/fretboard"
import { fireWinFireworks } from "@/lib/pigchicken/win-event"
import { fretboardFireworks } from "./fretboard-play"
import { FACTORY_LIMITS, defaultFactory, type FactoryParams } from "@/lib/pigchicken/factory"
import { OPERA_LIMITS, defaultOpera, type OperaParams } from "@/lib/pigchicken/opera"
import { LIGHTHOUSE_LIMITS, defaultLighthouse, type LighthouseParams } from "@/lib/pigchicken/lighthouse"
import { LighthouseArt } from "./lighthouse-art"
import { LAMP_COVERS, LAMP_COVER_LABELS, LAMP_DEFAULT, LAMP_HOUR, LAMP_LIMITS, defaultPoleLamp, defaultStreetLamp, type LampLight, type PoleLampParams, type StreetLampParams } from "@/lib/pigchicken/street-lamp"
import { hourLabel } from "@/lib/pigchicken/sky"
import { StreetLampArt } from "./street-lamp-art"
import { offPaletteThumb, usePatioPlacement, type PatioPlacementHandlers } from "./use-patio-placement"
import { MARK_PALETTE, markGlyph } from "@/lib/input-glyphs"
import { InputGlyph } from "@/components/ui/input-glyph"
import { usePadStyle } from "@/hooks/use-pad-style"
import { isChickenControlsListening } from "@/lib/chicken/controls"
import { CHALK_TEXT_MAX, GHOST_OFFSET, GHOST_REACH, defaultChalkboard, type ChalkboardParams } from "@/lib/pigchicken/chalkboard"
import { GhostFields, type GhostCatalogFields } from "./ghost-fields"
import { MINE_ACTIVATOR_DAMAGE, MINE_ACTIVATOR_NOTES, MINE_ACTIVATOR_STEPS, defaultMineActivator, mineActivatorOptions, type MineActivatorParams } from "@/lib/pigchicken/mine-activator"
import { defaultMineGrid, type MineShape } from "@/lib/pigchicken/mine-grid"
import { defaultGoldBird } from "@/lib/pigchicken/gold-bird"
import { GoldBirdFields, GoldBirdThumb } from "./gold-bird-fields"
import { MatrixPillFields, MatrixPillThumb } from "./matrix-pill-fields"
import { defaultMatrixPill } from "@/lib/pigchicken/matrix-pill"
import { NpcFields, NpcThumb } from "@/components/pigchicken/npc-fields"
import { defaultNpc } from "@/lib/pigchicken/npc"
import { TractorFields, TractorThumb } from "./tractor-fields"
import { BallThumb, CourtFields, CourtThumb } from "./football-fields"
import { defaultCourt } from "@/lib/pigchicken/football"
import { CoopFields, CoopThumb, FarmPropFields, FarmPropThumb } from "./farm-fields"
import { FARM_PROPS, FARM_PROP_LABELS, FARM_PROP_SIZE, defaultCoop, defaultFarmProp } from "@/lib/pigchicken/farm"
import { CoasterFields, CoasterThumb, FerrisFields, FerrisThumb, MonkeyBarsFields, MonkeyBarsThumb, SeesawFields, SeesawThumb, SlideFields, SlideThumb, StarFlyerFields, StarFlyerThumb, SwingFields, SwingThumb } from "./playground-fields"
import { FireworkFields, FireworkLauncherFields, FireworkThumb } from "./firework-fields"
import { FIREWORK_PRESETS } from "@/lib/pigchicken/fireworks"
import { BOSS_WEATHER, WEATHER_EVENTS, type WeatherEvent } from "@/lib/pigchicken/weather"
import { queueFireworkBurst } from "@/lib/pigchicken/firework-bus"
import { defaultTractor } from "@/lib/pigchicken/tractor"
import { defaultMonkeyBars, defaultSeesaw, defaultSlide, defaultSwing, isPlaygroundElement, swingWidthForCount } from "@/lib/pigchicken/playground"
import { defaultStarFlyer } from "@/lib/pigchicken/starflyer"
import { defaultFerris } from "@/lib/pigchicken/ferriswheel"
import { defaultCoaster } from "@/lib/pigchicken/rollercoaster"
import { KitThumb, MatchActionField, MatchManagerFields, MatchThumb, TeamField } from "./soul-match-fields"
import { MATCH_TEAMS, defaultMatchRules } from "@/lib/pigchicken/soul-match"
import { BASE_KITS, BASE_KIT_HINT, BASE_KIT_LABEL, LOBBY_KITS, LOBBY_KIT_DEFS, lobbyTakesBirths, matchKit, matchKitBox, type MatchKit } from "@/lib/pigchicken/match-kits"
import { CHESS_BOT_LEVELS, CHESS_PRIZES, CHESS_RADII, CHESS_RANDOM, CHICKEN_LOCKS, chessRadiusLabel, defaultChessTable, type ChessPrize, type ChessTableParams, type ChickenLock } from "@/lib/pigchicken/chess-table"
import { BOT_LEVEL_NAMES, type BotLevel } from "@/lib/chess-bots"
import { chessCityLabel, chessCityOrder } from "./draw/chess-table"
import { GONG_FORGET, GONG_HITS, PLAYER_ACCURACY, PLAYER_HEARTS, defaultGong, defaultPlayer, type GongParams, type PlayerParams } from "@/lib/pigchicken/gong"
import { BUILDING_COLUMNS, BUILDING_LANTERNS, BUILDING_ROOFS, defaultBuilding, type BuildingParams } from "@/lib/pigchicken/buildings"
import { BalustradeArt, BuildingArt } from "./building-art"
import { EditorDock, useEditorDocked, useEditorDockSide, type DockSide } from "./editor-dock"
import { msg, useT } from "@/lib/i18n"

const UI = "header, aside, button, input, select, textarea, a, label, [data-chicken-ignore], [role='dialog']"
const HISTORY_MAX = 80

type Draft = { kind: "house"; value: HouseParams } | { kind: "tree"; value: TreeParams }
type Change = (next: PatioLayout) => void
// sx/sy: where the press began on the screen; wx/wy: the world point under it then; x/y/shift: the pointer now
type Gesture = { kind: "move" | "copy" | "resize" | "rotate" | "fineRotate"; step: string; origins?: ReadonlyMap<string, Offset>; turns?: Map<string, number>; id: string; pointer: number; sx: number; sy: number; wx: number; wy: number; x: number; y: number; shift: boolean; start: LayoutElement; corner?: [number, number]; moved: boolean }
type Handle = Exclude<Gesture["kind"], "copy">
type Offset = { x: number; y: number }

// ---------- history: one undo step per gesture ----------
function useHistory(layout: PatioLayout, onChange: Change) {
  const undo = useRef<PatioLayout[]>([]), redo = useRef<PatioLayout[]>([])
  const gesture = useRef<string | null>(null)
  const [, bump] = useState(0)
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  // `step`: a gesture id; changes with the same id after the first one join its undo step
  const commit = useCallback((next: PatioLayout, step?: string) => {
    if (!step || step !== gesture.current) {
      undo.current.push(layoutRef.current)
      if (undo.current.length > HISTORY_MAX) undo.current.shift()
      redo.current = []
      bump(n => n + 1)
    }
    gesture.current = step ?? null
    onChange(next)
  }, [onChange])
  const back = useCallback(() => {
    const prev = undo.current.pop(); if (!prev) return
    redo.current.push(layoutRef.current); gesture.current = null; bump(n => n + 1); onChange(prev)
  }, [onChange])
  const forward = useCallback(() => {
    const next = redo.current.pop(); if (!next) return
    undo.current.push(layoutRef.current); gesture.current = null; bump(n => n + 1); onChange(next)
  }, [onChange])
  return { commit, back, forward, canUndo: undo.current.length > 0, canRedo: redo.current.length > 0 }
}

const replaceEl = (layout: PatioLayout, el: LayoutElement): PatioLayout => ({ ...layout, elements: layout.elements.map(e => (e.id === el.id ? el : e)) })
// what gets linked to an element of this kind: a pole to poles, a tower to towers, a horde button or a Baú to horde buttons
const linkKind = (kind?: LayoutElement["kind"]) => (kind === "chest" ? "button" : kind)
const rad = (deg: number) => (deg * Math.PI) / 180
const snap45 = (deg: number) => ((Math.round(deg / 45) * 45) % 360 + 360) % 360
const dragPoint = (x: number, y: number, anchor?: LayoutElement) => {
  const point = screenToWorld(x, y)
  if (!anchor?.depth) return point
  const offset = depthOffset(anchor.depth, !!anchor.backdrop)
  return { x: point.x - offset.x, y: point.y - offset.y }
}
const moveOffset = (g: Gesture, point: Offset): Offset => {
  const x = point.x - g.wx, y = point.y - g.wy
  if (!g.shift) return { x, y }
  return Math.abs(x) >= Math.abs(y) ? { x, y: 0 } : { x: 0, y }
}
const turnOffset = (g: Gesture, point: Offset) => {
  const { x, y, w, h, rot } = g.start
  const angleAt = (xPos: number, yPos: number) => Math.atan2(yPos - y - h / 2, xPos - x - w / 2) * 180 / Math.PI
  const angle = angleAt(point.x, point.y)
  if (g.kind !== "fineRotate") return snap45(angle + 90) - rot
  const fine = Math.round(angle - angleAt(g.wx, g.wy))
  // Shift: the turned angle lands on a right angle or a diagonal
  return g.shift ? snap45(rot + fine) - rot : fine
}
const dragged = (g: Gesture, x: number, y: number) => Math.hypot(x - g.sx, y - g.sy) >= (g.kind === "fineRotate" ? 0.25 : 3)

// soundLayer: the "Zonas sonoras" layer (shared with the header's eye), editable here
// active: the switch in the panel's title; off, the panel stays open and its cards still place elements, but the
// elements cannot be selected, moved or edited and the Pátio plays as outside the editor
/** A tab of the palette for one of the Pátio header's panels: with the editing on, the panel is drawn in the tab
 *  (`panel`, in place); with it off, the tab opens and closes that panel floating (`open`/`setOpen`). */
export type PanelShortcut = { key: string; label: string; heading?: string; title: string; icon: LucideIcon; open: boolean; setOpen: (open: boolean) => void; panel: React.ReactNode }

/** The palette's tab on show. `held`: chosen by a shortcut of the Pátio's header with the editing off, so it shows in
 *  place even so, until Elementos or Itens is chosen. */
export type EditorTab = { key: string; held?: boolean }
type SetTab = React.Dispatch<React.SetStateAction<EditorTab>>
export const ELEMENTS_TAB: EditorTab = { key: "elements" }

/** An element's (or a scene's zone's) panel shown as a tab of its own in the docked palette. */
type ExtraTab = { key: string; label: string; panel: React.ReactNode; onClose: () => void }

export function PatioEditor({ layout, screens, onChange, onClose, onSpawnEnemy, soundLayer, onSoundLayer, onSoundLevel, shortcuts = [], active = true, onActive, palette = true, tab, onTab, zonesPopup = false, onZonesPopup, me, signedIn = false, ghostSession, onGhostSession }: { ghostSession?: boolean; onGhostSession?: StartGhostSession; layout: PatioLayout; palette?: boolean; screens: number; onChange: Change; onClose: () => void; active?: boolean; onActive?: (on: boolean) => void; onSpawnEnemy?: (kind: 'alien' | 'zombie', x: number, y: number) => void; soundLayer: number; onSoundLayer: () => void; onSoundLevel?: (percent: number) => void
  /** the tabs after Elementos and Zonas, each a header panel (Camadas, Grade de blocos, Configurações do Pátio, Câmera de Mira) */
  shortcuts?: PanelShortcut[]
  /** the palette's tab on show, kept by the page: the header's shortcuts choose it too */
  tab: EditorTab; onTab: SetTab
  /** Zonas in a floating panel of its own (the header's shortcut with the palette closed) */
  zonesPopup?: boolean; onZonesPopup?: (open: boolean) => void
  // who makes a Pátio new from a portal's Destino (the account, or this browser) and whether it may be saved/named
  me: string; signedIn?: boolean }) {
  const tr = useT()
  const history = useHistory(layout, onChange)
  const { back, forward, canUndo, canRedo } = history
  // the gesture under way; an element being moved, resized or turned falls only when let go
  const gesture = useRef<Gesture | null>(null)
  const [copyPreview, setCopyPreview] = useState<{ sources: LayoutElement[]; offset: Offset } | null>(null)
  const copySources = useRef<LayoutElement[]>([])
  const clipboard = useRef<{ sources: LayoutElement[]; context: LayoutElement[] } | null>(null)
  const gestureNumber = useRef(0)
  const cancelCopy = useCallback(() => {
    if (gesture.current?.kind !== "copy") return false
    gesture.current = null
    setCopyPreview(null)
    return true
  }, [])
  // every change lets the elements with gravity fall onto what is under them
  const commit = useCallback((next: PatioLayout, step?: string) => {
    const g = gesture.current
    const group = g?.origins ?? g?.turns
    const skip = g?.moved ? (group ? new Set(group.keys()) : g.id) : null
    history.commit(settleLayoutInWorld(next, screens, skip), step)
  }, [history.commit, screens])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const selected = selectedIds.at(-1) ?? null
  const [coasterNode, setCoasterNode] = useState<number>(0)
  const [panel, setPanel] = useState<"" | "layers" | "edit" | "delete">("")
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const shown = useMemo(() => elementsInWorld(layout, screens), [layout, screens])
  const hitElements = useMemo(() => editorHitOrder(shown), [shown])
  const sel = shown.find(e => e.id === selected) ?? null
  const selection = shown.filter(el => selectedIds.includes(el.id))
  const unlocked = selection.filter(el => !el.locked)
  const allLocked = !unlocked.length
  const withGravity = unlocked.filter(el => !el.depth)
  const allGravity = withGravity.length > 0 && withGravity.every(el => el.gravity)
  // the portals she may be born at; with more than one, each shows its chance in Editar
  const spawnPortals = useMemo(() => spawnPortalsOf(layout.elements), [layout])
  // with the Grade de blocos on, each of them also says whether its block starts open ("Bloco liberado")
  const gridOn = !!layout.settings?.mineGrid?.on
  const [draft, setDraft] = useState<Draft | null>(null)
  // the scene whose own zone is open in its panel (the "Zonas sonoras" layer)
  const [scenePanel, setScenePanel] = useState<number | null>(null)
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const selectedIdsRef = useRef(selectedIds)
  selectedIdsRef.current = selectedIds
  const currentSelection = useCallback(() => selectedIdsRef.current.flatMap(id => {
    const el = layoutRef.current.elements.find(item => item.id === id)
    return el ? [el] : []
  }), [])
  // "Ligar fios" on the selected pole or tower: a click on another one of its kind wires them, or unwires them
  const [linking, setLinking] = useState(false)
  const linkingRef = useRef(linking)
  linkingRef.current = linking
  useEffect(() => { if (panel !== "edit") setLinking(false) }, [panel])

  const selectMany = useCallback((ids: string[]) => { setSelectedIds(ids); setPanel(""); setLinking(false) }, [])
  const select = useCallback((id: string | null) => selectMany(id ? [id] : []), [selectMany])
  // switching the editor off lets go of the selection and its panels
  useEffect(() => { if (!active) { cancelCopy(); select(null); setScenePanel(null) } }, [active, cancelCopy, select])
  // a deleted (or undone) element is no longer selected
  useEffect(() => {
    if (!selectedIds.length) return
    const present = selectedIds.filter(id => shown.some(el => el.id === id))
    if (present.length !== selectedIds.length) selectMany(present)
  }, [shown, selectedIds, selectMany])

  const update = useCallback((el: LayoutElement, step?: string) => {
    const clean = normalizeElement(storeElementPosition(el, screens))
    if (!clean) return
    const cur = layoutRef.current, before = cur.elements.find(e => e.id === clean.id)
    // a pole's or tower's model and "Fios como plataforma" go to the whole line joined to it
    if (before && isPowerElement(clean.kind)) commit({ ...cur, elements: spreadPower(cur.elements, before, clean) }, step)
    else commit(replaceEl(cur, clean), step)
  }, [commit, screens])
  // a scene's own zone, saved in the Pátio's settings (null: back to the scene's own, in silence)
  const setSceneZone = useCallback((scene: number, zone: SoundZoneParams | null, step?: string) => {
    const cur = layoutRef.current
    const settings = { ...cur.settings, sceneZones: withSceneZone(cur.settings?.sceneZones, scene, zone) }
    if (!settings.sceneZones) delete settings.sceneZones
    commit({ ...cur, settings }, step)
  }, [commit])
  // the limit between two scenes' zones dragged in the "Zonas sonoras" layer
  const setSceneEdge = useCallback((scene: number, x: number, step: string) => {
    const cur = layoutRef.current, sceneEdges = moveSceneEdge(cur.settings?.sceneEdges, screens, scene, x)
    const settings = { ...cur.settings, sceneEdges }
    if (!sceneEdges) delete settings.sceneEdges
    commit({ ...cur, settings }, step)
  }, [commit, screens])
  // the sides of Zonas sonoras dragged in the layer (a shared limit moves both zones at once)
  const resizeZones = useCallback((changes: ZoneResize[], step: string) => {
    const cur = layoutRef.current
    const next = new Map(changes.map(c => [c.el.id, normalizeElement(storeElementPosition({ ...c.el, ...c.rect }, screens))]))
    commit({ ...cur, elements: cur.elements.map(e => next.get(e.id) ?? e) }, step)
  }, [commit, screens])
  const remove = useCallback((sources: LayoutElement[]) => {
    const current = layoutRef.current
    const next = deleteEditorElements(sources, current.elements)
    if (next === current.elements) return
    commit({ ...current, elements: next })
    const remaining = new Set(next.filter(el => el.kind !== 'loose' || !sources.some(source => source.id === el.id && source.kind === 'rack')).map(el => el.id))
    selectMany(selectedIdsRef.current.filter(id => remaining.has(id)))
  }, [commit, selectMany])
  const append = useCallback((elements: LayoutElement[], worldPosition = true, then?: (elements: LayoutElement[]) => LayoutElement[], selectAll = false) => {
    const current = layoutRef.current
    if (!elements.length || current.elements.length + elements.length > LAYOUT_MAX_ELEMENTS) return false
    const added = elements.map(el => normalizeElement(worldPosition ? storeElementPosition(el, screens) : el)!)
    // a new Portal de nascimento takes an equal part of the chance of being born
    const next = [...current.elements, ...added], shared = added.some(isSpawnPortal) ? rebalanceSpawnPortals(current.elements, next) : next
    commit({ ...current, elements: then ? then(shared) : shared })
    if (selectAll) selectMany(added.map(el => el.id))
    else select((added.find(el => el.kind === 'matchmanager') ?? added[0]).id)
    return true
  }, [commit, screens, select, selectMany])
  const duplicate = useCallback((sources: LayoutElement[], offset?: Offset, context = layoutRef.current.elements) => {
    const copies = copyEditorElements(sources, context, offset)
    const validIds = new Set([...layoutRef.current.elements, ...copies].map(el => el.id))
    for (const el of copies) {
      if (el.params.power?.links) el.params.power.links = el.params.power.links.filter(id => validIds.has(id))
    }
    append(copies, true, undefined, sources.length > 1)
  }, [append])
  const setSelectedFlags = (flag: "locked" | "gravity", value: boolean) => {
    const current = layoutRef.current
    commit({ ...current, elements: current.elements.map(el => (
      selectedIdsRef.current.includes(el.id) && (flag === "locked" || (!el.locked && !el.depth)) ? { ...el, [flag]: value } : el
    )) })
  }
  const floorBelow = useCallback((x: number, y: number) =>
    layoutFloorBelow(elementsInWorld(layoutRef.current, screens), x, y), [screens])
  // the Baú under a screen point that still takes an item (not locked, its list not full); the last one drawn first
  const chestAt = useCallback((clientX: number, clientY: number) => {
    const p = screenToWorld(clientX, clientY), m = CHEST_DROP_MARGIN
    return elementsInWorld(layoutRef.current, screens).findLast(e => e.kind === 'chest' && !e.locked && !e.depth && !!e.params.chest && !!addChestItem(e.params.chest, 'key')
      && p.x >= e.x - m && p.x <= e.x + e.w + m && p.y >= e.y - m && p.y <= e.y + e.h + m) ?? null
  }, [screens])
  // an item of the palette let go on a Baú goes inside it, always coming out
  const insertInChest = useCallback((chest: LayoutElement, item: ItemId) => {
    const next = chest.params.chest && addChestItem(chest.params.chest, item)
    if (next) update({ ...chest, params: { ...chest.params, chest: next } })
  }, [update])
  const add = useCallback((el: LayoutElement) => {
    // "Par de portais" makes two; "Portal para outro Pátio" stands on its own
    append(el.kind === 'portal' && el.params.portalTarget === undefined ? createPortalPair(el.x + el.w / 2, el.y + el.h / 2) : [el])
  }, [append])
  // a lobby or a base of the match (match-kits.ts), all at once: who arrives is born in a lobby's portal
  const addKit = useCallback((elements: LayoutElement[]) => {
    const portal = elements.some(el => el.kind === 'matchmanager') ? elements.find(el => el.kind === 'spawn') : undefined
    append(elements, true, portal ? next => lobbyTakesBirths(next, portal.id) : undefined)
  }, [append])

  const placement = usePatioPlacement((el, clientX, clientY) => {
    const point = screenToWorld(clientX, clientY)
    if (append([{ ...el, x: point.x - el.w / 2, y: point.y - el.h }]) && draft) {
      setDraft(null)
      setPanel('edit')
    }
  })
  const openDraft = (next: Draft) => {
    select(null)
    setDraft(next)
  }
  const edit = (el: LayoutElement) => {
    if (el.locked || !ELEMENT_DEFS[el.kind].editable) return
    setDraft(null)
    select(el.id)
    setPanel('edit')
  }
  const randomHouseElement = (style: HouseStyle) => {
    const { house, w, h } = randomHouse(style)
    return { ...createElement('house', 0, 0, { house }), w, h }
  }

  const selectedTree = sel?.kind === "tree" ? sel.params.tree : sel?.kind === "pine" || sel?.kind === "blossom"
    ? { ...treePreset(sel.kind === "pine" ? "pine" : "plum", sel.params.seed ?? 1), flip: !!sel.params.flip, climbTrunk: sel.solid }
    : undefined

  useEffect(() => {
    if (!active) return
    const onClipboardKey = (e: KeyboardEvent) => {
      if (ghostSession || !(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || isChickenControlsListening()) return
      const target = e.target as HTMLElement | null
      if (target?.closest?.('input, textarea, select, [role="dialog"], [role="alertdialog"]') || target?.isContentEditable) return
      if (e.code === "KeyC") {
        if (window.getSelection()?.isCollapsed === false) { e.stopPropagation(); return }
        const sources = currentSelection().filter(el => !el.locked && el.kind !== "entry")
        if (!sources.length) return
        const context = [...sources, ...sources.flatMap(el => portalPartner(el, layoutRef.current.elements) ?? [])]
        clipboard.current = structuredClone({ sources, context })
      } else if (e.code === "KeyV" && clipboard.current) {
        if (!e.repeat) duplicate(clipboard.current.sources, undefined, clipboard.current.context)
      } else return
      // C and V are also game controls. Take the editor shortcut before the game sees it.
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener("keydown", onClipboardKey, true)
    return () => window.removeEventListener("keydown", onClipboardKey, true)
  }, [active, currentSelection, duplicate, ghostSession])

  // keyboard: Esc clears the selection, Ctrl+Z / Ctrl+Shift+Z (or Ctrl+Y) undo and redo, Del deletes the selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ghostSession) return
      if (e.code === 'Escape') {
        if (cancelCopy() || placement.cancel()) { e.preventDefault(); return }
        if (draft) { e.preventDefault(); setDraft(null); return }
      }
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return
      const mod = e.ctrlKey || e.metaKey
      if (e.code === "Escape" && linkingRef.current) { e.preventDefault(); setLinking(false); return }
      if (e.code === "Escape" && selectedRef.current) { e.preventDefault(); select(null); return }
      if (mod && e.code === "KeyZ") { e.preventDefault(); if (e.shiftKey) forward(); else back(); return }
      if (mod && e.code === "KeyY") { e.preventDefault(); forward(); return }
      // Del deletes the selected element right away (Ctrl+Z brings it back); a focused outline point takes Del first
      if ((e.code === "Delete" || e.code === "Backspace") && !mod && !e.altKey && !e.defaultPrevented && selectedRef.current) {
        e.preventDefault()
        remove(currentSelection())
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [back, cancelCopy, currentSelection, forward, remove, select, placement.cancel, draft, ghostSession])

  // with something selected, the first click on empty space only clears the selection (it does not shoot)
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!selectedRef.current) return
      const t = e.target as Element | null
      if (t?.closest?.(UI) || t?.closest?.("[data-patio-editor]")) return
      e.stopPropagation()
      select(null)
    }
    window.addEventListener("pointerdown", onDown, true)
    return () => window.removeEventListener("pointerdown", onDown, true)
  }, [select])

  // ---------- gestures on the selected element: move, resize, turn ----------
  // A locked element does not hold the click: a press, a double click or the hover on it go to the first unlocked
  // element under the pointer (behind it, or around it inside its box), the way to reach a layer behind without
  // moving the one in front. Only with nothing else there does it take the click itself (to be selected and
  // unlocked). While wiring, a locked pole or tower of the selected one's kind still takes it.
  const through = useCallback((el: LayoutElement, x: number, y: number) => {
    if (!el.locked || (linkingRef.current && el.id !== selectedRef.current && linkKind(layoutRef.current.elements.find(e => e.id === selectedRef.current)?.kind) === el.kind)) return el
    for (const n of document.elementsFromPoint(x, y)) {
      const box = n.closest("[data-patio-hit]")
      const id = box?.getAttribute("data-patio-hit")
      if (!id || id === el.id || box?.hasAttribute("data-locked")) continue
      const hit = layoutRef.current.elements.find(e => e.id === id && !e.locked)
      if (hit) return hit
    }
    return el
  }, [])
  const passed = useRef<Element | null>(null)
  const peek = useCallback((el: LayoutElement, e: React.PointerEvent | null) => {
    const box = e?.currentTarget as Element | undefined
    const to = e && !gesture.current ? through(el, e.clientX, e.clientY) : el
    const node = to === el ? null : document.querySelector(`[data-patio-hit="${CSS.escape(to.id)}"]`)
    if (passed.current !== node) { passed.current?.removeAttribute("data-under"); node?.setAttribute("data-under", ""); passed.current = node }
    if (box) { if (node) box.setAttribute("data-through", selectedIdsRef.current.includes(to.id) ? "move" : "pick"); else box.removeAttribute("data-through") }
  }, [through])
  const begin = (handle: Handle, at: LayoutElement, corner?: [number, number]) => (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault(); e.stopPropagation()
    if (gesture.current?.kind === "copy") return
    const el = handle === "move" ? through(at, e.clientX, e.clientY) : at
    // wiring: another pole or tower of the same kind is wired to the selected one (or unwired); a new wire moves
    // the selection to it, to go on with the line
    const from = selectedRef.current
    if (linkingRef.current && from && from !== el.id) {
      // a horde button or a Baú: the button clicked is the one it waits for (or no longer does)
      const waiting = layoutRef.current.elements.find(item => item.id === from)
      if (waiting?.kind === "button" || waiting?.kind === "chest") {
        if (el.kind !== "button" || waitsFor(el, from, layoutRef.current.elements)) return
        const { needs, needsBy, needsCount, ...params } = waiting.params
        const next = { ...waiting, params: needs === el.id ? params : { ...params, needs: el.id, needsBy, needsCount } }
        commit({ ...layoutRef.current, elements: layoutRef.current.elements.map(item => item.id === from ? next : item) })
        setLinking(false)
        return
      }
      const r = toggleLink(layoutRef.current.elements, from, el.id)
      if (r) { commit({ ...layoutRef.current, elements: r.elements }); if (r.linked) setSelectedIds([el.id]) }
      return
    }
    const inSelection = selectedIdsRef.current.includes(el.id)
    const copying = handle === "move" && e.altKey
    if (!inSelection) {
      if (handle === "move" && e.shiftKey && !copying) {
        selectMany([...selectedIdsRef.current, el.id])
        return
      }
      select(el.id)
      if (!copying) return
    }
    const kind = copying ? "copy" : handle
    const turning = kind === "rotate" || kind === "fineRotate"
    const group = inSelection ? currentSelection() : [el]
    const turns = turning ? new Map(group.filter(item => !item.locked && ELEMENT_DEFS[item.kind].rotatable).map(item => [item.id, item.rot])) : undefined
    if (turns ? !turns.size : el.locked || (copying && el.kind === "entry")) return
    const origins = kind === "move" ? new Map(group.filter(item => !item.locked).map(item => [item.id, { x: item.x, y: item.y }])) : undefined
    if (copying) {
      const sources = group.filter(item => !item.locked && item.kind !== "entry")
      copySources.current = sources
    }
    const w = dragPoint(e.clientX, e.clientY, kind === "resize" ? undefined : el)
    gesture.current = { kind, step: `element:${++gestureNumber.current}`, origins, turns, id: el.id, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, wx: w.x, wy: w.y, x: e.clientX, y: e.clientY, shift: e.shiftKey, start: el, corner, moved: false }
    const capture = copying ? worldRef.current : e.currentTarget
    capture?.setPointerCapture(e.pointerId)
  }
  const turn = (turns: Map<string, number>, delta: number, step?: string) => {
    const current = layoutRef.current
    const elements = current.elements.map(el => {
      const original = turns.get(el.id)
      return original === undefined || el.locked ? el : { ...el, rot: ((original + delta) % 360 + 360) % 360 }
    })
    commit({ ...current, elements }, step)
  }
  // The pointer's travel is measured in world units (the world point under it now minus the one under the press),
  // so the element stays under the pointer at any zoom, also when the zoom or the camera changes mid-drag.
  // Shift while moving keeps the travel straight: horizontal or vertical, whichever is longer.
  const drag = (g: Gesture) => {
    if (!g.moved && !dragged(g, g.x, g.y)) return
    g.moved = true
    const s = g.start, step = g.step
    const p = dragPoint(g.x, g.y, g.kind === "resize" ? undefined : s)
    if (g.kind === "copy") {
      setCopyPreview({ sources: copySources.current, offset: moveOffset(g, p) })
      return
    }
    if (g.origins) {
      const current = layoutRef.current
      commit({ ...current, elements: moveLayoutElements(current.elements, g.origins, moveOffset(g, p), screens) }, step)
      return
    }
    if (g.turns) {
      turn(g.turns, turnOffset(g, p), step)
      return
    }
    // resize by a corner, in the element's own (turned) axes; the opposite corner stays put
    const dx = p.x - g.wx, dy = p.y - g.wy
    const [sx, sy] = g.corner!
    const a = rad(s.rot), c = Math.cos(a), sn = Math.sin(a)
    const lx = dx * c + dy * sn, ly = -dx * sn + dy * c
    const d = ELEMENT_DEFS[s.kind]
    let w = Math.max(d.minW, s.w + sx * lx), h = Math.max(d.minH, s.h + sy * ly)
    if (g.shift) { const k = Math.max(w / s.w, h / s.h); w = Math.max(d.minW, s.w * k); h = Math.max(d.minH, s.h * k) }
    const ox = (sx * (w - s.w)) / 2, oy = (sy * (h - s.h)) / 2
    const cx = s.x + s.w / 2 + ox * c - oy * sn, cy = s.y + s.h / 2 + ox * sn + oy * c
    update({ ...s, x: cx - w / 2, y: cy - h / 2, w, h }, step)
  }
  const onMove = (e: React.PointerEvent, g = gesture.current) => {
    if (!g || g.pointer !== e.pointerId) return
    g.x = e.clientX; g.y = e.clientY; g.shift = e.shiftKey
    drag(g)
  }
  // pressing or letting go of Shift, or a zoom / camera move, mid-drag applies at once (no pointer move needed)
  const dragRef = useRef(drag)
  dragRef.current = drag
  useEffect(() => {
    const again = () => { const g = gesture.current; if (g?.moved) dragRef.current(g) }
    const onShift = (e: KeyboardEvent) => {
      const g = gesture.current
      if (e.key !== "Shift" || !g || g.shift === (e.type === "keydown")) return
      g.shift = e.type === "keydown"; again()
    }
    window.addEventListener("keydown", onShift)
    window.addEventListener("keyup", onShift)
    window.addEventListener("blur", cancelCopy)
    const stop = onCameraMove(again)
    return () => { window.removeEventListener("keydown", onShift); window.removeEventListener("keyup", onShift); window.removeEventListener("blur", cancelCopy); stop() }
  }, [cancelCopy])
  const onUp = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    if (g.kind === "copy") {
      cancelCopy()
      if (e.type !== "pointerup" || (!g.moved && !dragged(g, e.clientX, e.clientY))) return
      const target = document.elementFromPoint(e.clientX, e.clientY)
      if (!target || target.closest('aside, header, [role="dialog"]')) return
      const ids = new Set(copySources.current.map(el => el.id))
      const sources = layoutRef.current.elements.filter(el => ids.has(el.id))
      g.shift = e.shiftKey
      duplicate(sources, moveOffset(g, dragPoint(e.clientX, e.clientY, g.start)))
      return
    }
    if (e.type === "lostpointercapture" && g.kind !== "move") return
    gesture.current = null
    // Apply the release coordinates even if a fast final pointer move was coalesced.
    if (g.kind === "move" && e.type === "pointerup" && (g.moved || dragged(g, e.clientX, e.clientY))) {
      onMove(e, g)
      return
    }
    if (g.turns && e.type === "pointerup") {
      if (g.moved || dragged(g, e.clientX, e.clientY)) {
        turn(g.turns, turnOffset(g, dragPoint(e.clientX, e.clientY, g.start)), g.step)
      } else if (g.kind === "rotate") turn(g.turns, 45)
      return
    }
    // let go: with gravity it falls now (in the same undo step as the drag)
    else if (g.moved) commit(layoutRef.current, g.step)
  }

  // ---------- the overlay in world units, following the camera ----------
  // The overlay only exists while editing is on, and the panel mounts before the switch turns on: follow the
  // camera each time it appears, or its handles sit where the camera was at x = 0 (objects of another screen).
  const worldRef = useRef<HTMLDivElement>(null)
  const previewElements = copyPreview ? [...new Set(copyPreview.sources.flatMap(el => {
    const mate = portalPartner(el, layout.elements)
    return mate ? [layout.elements.find(item => item.id === el.id) ?? el, mate] : [el]
  }))] : []
  useEffect(() => (active && worldRef.current ? followCamera(worldRef.current) : undefined), [active])
  const width = worldScenes(screens) * SCENE_W
  // what the scenery far behind shows, for pinning a Poste or Torre to one of its layers (Camadas do fundo)
  const settings = layout.settings
  const backdropScene = useMemo<BackdropScene>(() => ({
    worldW: width, mountains: settings?.mountains ?? MOUNTAINS_DEFAULT,
    clouds: patioClouds(settings?.clouds, settings?.sky?.clouds).amount > 0, forest: settings?.sky?.forest !== false,
  }), [width, settings?.mountains, settings?.clouds, settings?.sky?.clouds, settings?.sky?.forest])
  const wired = useMemo(() => linking && selected ? linkedTo(layout.elements, selected) : new Set<string>(), [linking, selected, layout.elements])
  const rotating = gesture.current?.moved ? gesture.current.turns : undefined
  const currentAngle = rotating ? selection.find(el => el.id === gesture.current?.id && rotating.has(el.id))?.rot ?? selection.find(el => rotating.has(el.id))?.rot : undefined

  const elementPanel = !sel ? null : panel === "layers" ? <LayersPanel el={sel} onChange={el => update(el)} onClose={() => setPanel("")} />
    : panel === "edit" && !draft ? (sel.kind === 'house' && sel.params.house
        ? <HousePanel key={sel.id} house={sel.params.house} dimensions={sel} onChange={(house, step) => update({ ...sel, params: { house } }, step && `${sel.id}:${step}`)} onClose={() => setPanel("")} />
        : selectedTree
          ? <TreePanel key={sel.id} tree={selectedTree} dimensions={sel} worldX={sel.x + sel.w / 2} legacy={sel.kind === "tree" ? undefined : <ElementArt el={sel} />}
            onChange={(tree, step) => update({ ...sel, kind: "tree", params: { tree } }, step && `${sel.id}:${step}`)} onClose={() => setPanel("")} />
          : <EditPanel key={sel.id} el={sel} suspended={ghostSession} onChange={(el, step) => update(el, step)} onClose={() => setPanel("")} onDelete={portalPartner(sel, layout.elements)?.locked ? undefined : () => remove([sel])} onSpawnEnemy={onSpawnEnemy} linking={linking} onLinking={setLinking} needed={!!buttonNeed(sel, layout.elements)} buttons={layout.elements.filter(e => e.kind === "button").length} backdropScene={backdropScene} matchOn={layout.elements.some(e => e.kind === "matchmanager")}
            coasterNode={coasterNode} onCoasterNode={setCoasterNode}
            portal={sel.kind === "portal" ? { hasPartner: !!portalPartner(sel, layout.elements), me, signedIn } : undefined}
            spawn={isSpawnPortal(sel) && spawnPortals.length > 1 ? {
              chance: spawnChances(spawnPortals)[spawnPortals.findIndex(p => p.id === sel.id)] ?? 0,
              onChance: v => commit({ ...layoutRef.current, elements: setSpawnChance(layoutRef.current.elements, sel.id, v) }, `spawn-chance:${sel.id}`),
            } : undefined}
            freeBlock={isSpawnPortal(sel) && gridOn ? { on: isFreeBlock(sel), last: isFreeBlock(sel) && spawnPortals.filter(isFreeBlock).length <= 1 } : undefined}
            ghosts={{ catalog: layout.ghosts, onSession: onGhostSession && !sel.depth ? (definition, mode, done) => onGhostSession(sel.id, definition, mode, done) : undefined, onCommit: (id, ghost) => commit(changeLayoutGhost(layoutRef.current, sel.id, id, ghost)) }}
            gridShape={settings?.mineGrid?.shape ?? defaultMineGrid().shape} />) : null
  const sceneZonePanel = active && soundLayer > 0 && scenePanel !== null && scenePanel < worldScenes(screens) && scenePanel !== templeScene(screens) ? (
        <SceneZonePanel key={scenePanel} scene={scenePanel} zones={layout.settings?.sceneZones} onChange={(zone, step) => setSceneZone(scenePanel, zone, step && `${step}:cena${scenePanel}`)}
          onReset={() => setSceneZone(scenePanel, null)} onClose={() => setScenePanel(null)} />
      ) : null
  // with the Modo editor docked and the editing on, these open as a tab of its own in the palette, named after what
  // they edit; choosing another tab closes them
  const [docked] = useEditorDocked()
  const inDock = palette && active && docked
  const extraTab: ExtraTab | null = !inDock ? null
    : elementPanel && sel ? { key: `x:el:${sel.id}`, label: elementLabel(sel), panel: elementPanel, onClose: () => setPanel("") }
    : sceneZonePanel && scenePanel !== null ? { key: `x:scene:${scenePanel}`, label: tr("Zona da cena {v}", { v: scenePanel + 1 }), panel: sceneZonePanel, onClose: () => setScenePanel(null) }
    : null
  return (
    <>
      <style>{`
        [data-patio-hit] { cursor: pointer; }
        [data-patio-hit]:hover { outline: 1px solid rgba(255,209,102,.7); outline-offset: 2px; }
        [data-patio-hit][data-sel] { outline: 2px solid #ffd166; outline-offset: 2px; cursor: move; }
        [data-patio-hit][data-sel][data-locked] { outline-color: #9aa0a8; cursor: default; }
        [data-patio-hit][data-link] { outline: 1px dashed rgba(123,223,242,.8); outline-offset: 2px; cursor: crosshair; }
        [data-patio-hit][data-locked][data-through]:not([data-sel]):hover { outline: none; }
        [data-patio-hit][data-locked][data-through="pick"] { cursor: pointer; }
        [data-patio-hit][data-locked][data-through="move"] { cursor: move; }
        [data-patio-hit][data-under]:not([data-sel]) { outline: 1px solid rgba(255,209,102,.7); outline-offset: 2px; }
        [data-patio-hit][data-link="on"] { outline: 2px solid #7bdff2; }
        .patio-corner { position: absolute; width: 28px; height: 28px; touch-action: none; display: grid; place-items: center; }
        .patio-corner span { width: 12px; height: 12px; border: 0 solid #ffd166; }
        @media (pointer: coarse) { .patio-corner { width: 44px; height: 44px; } .patio-corner span { width: 16px; height: 16px; } }
      `}</style>
      {active && <div data-patio-editor className="pointer-events-none fixed inset-0 z-[203] overflow-hidden">
        <div ref={worldRef} className="absolute left-0 top-0" style={{ width, height: WORLD_GROUND_Y }}
          onPointerMove={e => { if (e.target === e.currentTarget) onMove(e) }}
          onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}>
          {hitElements.map(el => {
            const link = !linking || !sel || el.id === sel.id || el.kind !== linkKind(sel.kind) ? undefined
              : el.kind === "button" ? (sel.params.needs === el.id ? "on" : waitsFor(el, sel.id, layout.elements) ? undefined : "can")
              : wired.has(el.id) ? "on" : "can"
            const box = <HitBox key={el.id} el={el} selected={selectedIds.includes(el.id)} link={link} begin={begin} onMove={onMove} onUp={onUp} edit={edit} through={through} peek={peek} />
            // in a parallax depth its handle slides with it
            return el.depth ? <DepthLayer key={el.id} depth={el.depth} pinned={!!el.backdrop}>{box}</DepthLayer> : box
          })}
          {copyPreview && previewElements.map(el => {
            const { x, y } = copyPreview.offset
            const position = storeElementPosition({ ...el, x: el.x + x, y: el.y + y }, screens)
            return <DepthLayer key={`copy:${el.id}`} depth={el.depth ?? 0} pinned={!!el.backdrop}>
              <div aria-hidden="true" className="absolute opacity-75 outline-2 outline-dashed outline-[#ffd166]"
                style={{ left: position.x, top: position.y, width: el.w, height: el.h, transform: `rotate(${el.rot}deg)` }}>
                {ELEMENT_DEFS[el.kind].entity
                  ? <div className="absolute inset-0 grid place-items-center"><Thumb entry={{ key: el.id, kind: el.kind, label: "", params: el.params }} /></div>
                  : <ElementArt el={{ kind: el.kind, params: el.params, w: el.w, h: el.h, depth: el.depth }} editing />}
              </div>
            </DepthLayer>
          })}
          {selection.length === 1 && sel && !sel.locked && isSurfaceElement(sel.kind) && <SurfacePoints el={sel} onChange={update} />}
          {selection.length === 1 && sel && !sel.locked && sel.kind === "rollercoaster" && <CoasterPoints el={sel} selectedNode={coasterNode} onSelectNode={setCoasterNode} onChange={update} />}
          {sel && (
            <DepthLayer depth={sel.depth ?? 0} pinned={!!sel.backdrop} className="pointer-events-none absolute left-0 top-0 z-[2]"><Toolbar
              el={sel}
              panel={panel}
              setPanel={setPanel}
              onLock={() => setSelectedFlags("locked", !allLocked)}
              onGravity={() => setSelectedFlags("gravity", !allGravity)}
              onRotate={begin("rotate", sel)}
              onRotateKey={() => turn(new Map(unlocked.filter(el => ELEMENT_DEFS[el.kind].rotatable).map(el => [el.id, el.rot])), 45)}
              currentAngle={currentAngle}
              onMove={onMove}
              onUp={onUp}
              onDuplicate={() => duplicate(currentSelection())}
              onDelete={() => remove(currentSelection())}
              deleteBlocked={!unlocked.some(el => el.kind !== "entry" && !portalPartner(el, layout.elements)?.locked)}
              count={selection.length}
              locked={allLocked}
              gravity={allGravity}
              canGravity={withGravity.length > 0}
              canRotate={unlocked.some(el => ELEMENT_DEFS[el.kind].rotatable)}
              canDuplicate={unlocked.some(el => el.kind !== "entry")}
              pair={selection.length === 1 && !!portalPartner(sel, layout.elements)}
            /></DepthLayer>
          )}
        </div>
      </div>}
      {!inDock && elementPanel}
      {active && soundLayer > 0 && <MusicZonesLayer elements={shown} screens={screens} sceneZones={layout.settings?.sceneZones} sceneEdges={layout.settings?.sceneEdges} sceneMusic={layout.settings?.sceneMusic !== false} editable opacity={soundLayer}
        onSceneEdge={setSceneEdge} onResizeZones={resizeZones}
        onZone={(el, zone, step) => { if (!el.locked) update({ ...el, params: { ...el.params, zone } }, step) }} onOpenZone={edit}
        onScene={setSceneZone} onSlam={setSceneZone} onOpenScene={s => { select(null); setScenePanel(s) }} />}
      {!inDock && sceneZonePanel}
      {(palette || zonesPopup) && <Palette open={palette} tab={tab} onTab={onTab} zonesPopup={zonesPopup} onZonesPopup={onZonesPopup} active={active} onActive={onActive} onAdd={add} onAddKit={addKit} hidden={!!draft} draggingScenery={!!placement.ghost}
        bindHouse={house => placement.bind(() => randomHouseElement(house.style), () => openDraft({ kind: "house", value: house }))}
        bindTree={tree => placement.bind(() => {
          const next = randomTree(tree.style)
          return { ...createElement("tree", 0, 0, { tree: next.tree }), w: next.w, h: next.h }
        }, () => openDraft({ kind: "tree", value: tree }))}
        canAddScenery={layout.elements.length < LAYOUT_MAX_ELEMENTS}
        soundLayer={soundLayer} onSoundLayer={onSoundLayer} onSoundLevel={onSoundLevel} shortcuts={shortcuts} extraTab={extraTab}
        floorBelow={floorBelow} chestAt={chestAt} onInsert={insertInChest} onClose={onClose} undo={back} redo={forward} canUndo={canUndo} canRedo={canRedo} />}
      {palette && draft?.kind === "house" && <HousePanel house={draft.value} onChange={value => setDraft({ kind: "house", value })} onClose={() => setDraft(null)} dragging={!!placement.ghost}
        previewDrag={placement.bind(() => ({ ...createElement('house', 0, 0, { house: draft.value }), ...houseDraftSize(draft.value) }))} />}
      {palette && draft?.kind === "tree" && <TreePanel tree={draft.value} onChange={value => setDraft({ kind: "tree", value })} onClose={() => setDraft(null)} dragging={!!placement.ghost}
        previewDrag={placement.bind(() => ({ ...createElement('tree', 0, 0, { tree: draft.value }), ...treeDraftSize(draft.value) }))} />}
      {placement.ghost && <div ref={placement.ghostRef} aria-hidden="true" className="pointer-events-none fixed z-[260] opacity-75"
        style={{ left: -placement.ghost.w / 2, top: -placement.ghost.h, width: placement.ghost.w, height: placement.ghost.h }}>
        <ElementArt el={placement.ghost} />
      </div>}
    </>
  )
}

// one element's hit area (turned like it) with its corners when selected
const HitBox = memo(function HitBox({ el, selected, link, begin, onMove, onUp, edit, through, peek }: {
  el: LayoutElement; selected: boolean; link?: "on" | "can"
  begin: (kind: Handle, el: LayoutElement, corner?: [number, number]) => (e: React.PointerEvent) => void
  onMove: (e: React.PointerEvent) => void; onUp: (e: React.PointerEvent) => void; edit: (el: LayoutElement) => void
  through: (el: LayoutElement, x: number, y: number) => LayoutElement; peek: (el: LayoutElement, e: React.PointerEvent | null) => void
}) {
  const d = ELEMENT_DEFS[el.kind]
  // (an egg stands taller than the box it is placed by)
  const rise = el.kind === "portal" || isSpawnPortal(el) ? portalRise(portalLook(el.params.portalLook).shape, el.w) : 0
  return (
    <div
      data-chicken-ignore
      data-patio-hit={el.id}
      data-sel={selected || undefined}
      data-locked={el.locked || undefined}
      data-link={link}
      aria-label={elementLabel(el)}
      className="pointer-events-auto absolute touch-none"
      style={{ left: el.x, top: el.y - rise, width: el.w, height: el.h + rise, transform: el.rot ? `rotate(${el.rot}deg)` : undefined }}
      onPointerDown={begin("move", el)}
      onPointerMove={e => { onMove(e); if (el.locked) peek(el, e) }}
      onPointerLeave={() => peek(el, null)}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onDoubleClick={e => { e.stopPropagation(); if (!e.altKey && !e.shiftKey) edit(through(el, e.clientX, e.clientY)) }}
      onContextMenu={e => e.preventDefault()}
    >
      {selected && !el.locked && d.resizable && ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][]).map(([sx, sy]) => (
        <div
          key={`${sx}${sy}`}
          className="patio-corner"
          style={{ left: sx < 0 ? -14 : undefined, right: sx > 0 ? -14 : undefined, top: sy < 0 ? -14 : undefined, bottom: sy > 0 ? -14 : undefined, cursor: sx * sy > 0 ? "nwse-resize" : "nesw-resize" }}
          onPointerDown={begin("resize", el, [sx, sy])}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <span style={{ [sy < 0 ? "borderTopWidth" : "borderBottomWidth"]: 3, [sx < 0 ? "borderLeftWidth" : "borderRightWidth"]: 3 } as React.CSSProperties} />
        </div>
      ))}
      {selected && !el.locked && d.rotatable && ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][]).map(([sx, sy]) => (
        <div key={`turn:${sx}:${sy}`} data-patio-turn aria-hidden="true" className="absolute grid size-5 touch-none place-items-center cursor-grab active:cursor-grabbing"
          style={{ left: sx < 0 ? -30 : undefined, right: sx > 0 ? -30 : undefined, top: sy < 0 ? -30 : undefined, bottom: sy > 0 ? -30 : undefined }}
          onPointerDown={begin("fineRotate", el)}>
          <span className="pointer-events-none size-2.5 rounded-full border-2 border-[#ffd166]" />
        </div>
      ))}
    </div>
  )
})

const TOOL = "inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#101713]/95 text-[#dfe8df] transition-colors hover:border-primary hover:text-white disabled:opacity-40"

// the selected element's bar, over its top-right corner
function Toolbar({ el, panel, setPanel, onLock, onGravity, onRotate, onRotateKey, currentAngle, onMove, onUp, onDuplicate, onDelete, deleteBlocked, pair, count, locked, gravity, canGravity, canRotate, canDuplicate }: {
  el: LayoutElement; panel: string; setPanel: (p: "" | "layers" | "edit" | "delete") => void
  onLock: () => void; onGravity: () => void; onRotate: (e: React.PointerEvent) => void; onMove: (e: React.PointerEvent) => void; onUp: (e: React.PointerEvent) => void
  onDuplicate: () => void; onDelete: () => void
  deleteBlocked: boolean; pair: boolean
  count: number; locked: boolean; gravity: boolean; canGravity: boolean; canRotate: boolean; canDuplicate: boolean
  onRotateKey: () => void; currentAngle?: number
}) {
  const tr = useT()
  const d = ELEMENT_DEFS[el.kind]
  const b = elementBounds(el)
  // Leave room outside the corners for the turn handles, including on a tilted element.
  const rise = el.kind === "portal" || isSpawnPortal(el) ? portalRise(portalLook(el.params.portalLook).shape, el.w) : 0
  const top = Math.max(b.y - rise - (d.rotatable ? 80 : 46), -2990)
  return (
    <div data-chicken-ignore className="pointer-events-auto absolute z-[2] flex items-center gap-1 font-mono text-[11px]" style={{ left: b.x + b.w, top, transform: "translateX(-100%)" }} onPointerDown={e => e.stopPropagation()}>
      {count === 1 && <span className="mr-1 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-white/80">{elementLabel(el)}</span>}
      {currentAngle !== undefined && <output className="rounded bg-black/70 px-1.5 py-0.5 tabular-nums text-white">{currentAngle}°</output>}
      <button type="button" className={cn(TOOL, locked && "border-amber-300 text-amber-300")} title={locked ? tr("Destrancar") : tr("Trancar (bloqueia mover, redimensionar, girar e apagar)")} aria-label={locked ? tr("Destrancar") : tr("Trancar")} aria-pressed={locked} onClick={onLock}>
        {locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
      </button>
      {!locked && (
        <>
          {canGravity && <button type="button" className={cn(TOOL, gravity && "border-sky-300 text-sky-300")} title={gravity ? tr("Gravidade ligada: cai até se apoiar em algo (clique para desligar)") : tr("Gravidade: cai até se apoiar em algo")} aria-label={tr("Gravidade")} aria-pressed={gravity} onClick={onGravity}>
            <ArrowDownToLine className="h-4 w-4" />
          </button>}
          {canRotate && (
            <button type="button" className={cn(TOOL, "touch-none")} title={tr("Girar: arraste (encaixa a cada 45°) ou clique para girar 45°")} aria-label={tr("Girar")} onPointerDown={onRotate} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={e => { if (e.detail === 0) onRotateKey() }}>
              <RotateCw className="h-4 w-4" />
            </button>
          )}
          {count === 1 && !d.entity && el.kind !== "dome" && (
            <button type="button" className={cn(TOOL, panel === "layers" && "border-primary text-white")} title={tr("Camada e colisões")} aria-label={tr("Camada e colisões")} aria-pressed={panel === "layers"} onClick={() => setPanel(panel === "layers" ? "" : "layers")}>
              <Layers className="h-4 w-4" />
            </button>
          )}
          {count === 1 && d.editable && (
            <button type="button" className={cn(TOOL, panel === "edit" && "border-primary text-white")} title={tr("Editar parâmetros")} aria-label={tr("Editar")} aria-pressed={panel === "edit"} onClick={() => setPanel(panel === "edit" ? "" : "edit")}>
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {count === 1 && el.kind === "entry" ? (
            <span className="whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-white/60">{tr("Pode mover; não apaga")}</span>
          ) : canDuplicate && <>
          <button type="button" className={TOOL} title={tr("Duplicar")} aria-label={tr("Duplicar")} onClick={onDuplicate}><Copy className="h-4 w-4" /></button>
          <div className="relative">
            <button
              type="button"
              className={cn(TOOL, "hover:border-red-400 hover:text-red-300", panel === "delete" && "border-red-400 text-red-300")}
              title={deleteBlocked ? tr("Destranque o outro portal para apagar o par") : tr("Apagar (Del ou clique duplo apagam sem confirmar)")}
              disabled={deleteBlocked}
              aria-label={tr("Apagar")}
              onClick={() => setPanel(panel === "delete" ? "" : "delete")}
              onDoubleClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            {panel === "delete" && (
              <div role="dialog" aria-label={tr("Confirmar")} className="absolute right-0 top-10 flex items-center gap-2 whitespace-nowrap rounded-lg border border-red-400/60 bg-[#101713] px-3 py-2 text-white shadow-lg">
                <span>{pair ? tr("Apagar os dois portais do par?") : tr("Apagar?")}</span>
                <button type="button" className="h-7 rounded-md border border-red-400 bg-red-500/80 px-2 font-bold" onClick={onDelete}>{tr("Apagar")}</button>
                <button type="button" className="h-7 rounded-md border border-white/20 px-2" onClick={() => setPanel("")}>{tr("Não")}</button>
              </div>
            )}
          </div>
          </>}
        </>
      )}
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3" title={hint}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--primary)]" />
    </label>
  )
}

// the parallax depth: 0 moves with the ground, near 95% stays almost still on the screen. Changing it keeps the
// element where it is on the screen now (its stored x and y are a layer's, at the camera's 0)
function DepthField({ el, onChange }: { el: LayoutElement; onChange: (el: LayoutElement) => void }) {
  const tr = useT()
  const d = el.depth ?? 0
  // a plain depth (pinned to a backdrop layer, it lets go of it)
  const setDepth = (next: number) => {
    const moved = moveToDepth(el, { depth: next }, depthOffset)
    onChange(next > 0 ? { ...moved, solid: false, shots: false, notes: false } : moved)
  }
  return <PatioRange label={tr("Profundidade")} min={ELEMENT_DEPTH.min * 100} max={ELEMENT_DEPTH.max * 100} step={ELEMENT_DEPTH.step * 100} value={Math.round(d * 100)}
    display={d ? `${Math.round(d * 100)}%` : tr("No chão")} changed={d > 0} onChange={v => setDepth(v / 100)} onReset={() => setDepth(0)}
    hint={tr("Quanto mais fundo, mais devagar ele passa quando a câmera anda, com menos contraste e luz, atrás dos mais próximos da mesma camada. 0 anda junto com o chão.")} />
}

// a Poste's or Torre's model, line and wires
function PowerFields({ el, power, onChange, linking = false, onLinking, backdropScene, onEnd, step = key => key }: { onEnd?: () => void; step?: (key: string) => string; el: LayoutElement; power: PowerParams; onChange: (el: LayoutElement, step?: string) => void; linking?: boolean; onLinking?: (on: boolean) => void; backdropScene?: BackdropScene }) {
  const tr = useT()
  const kind = el.kind as "pole" | "tower"
  const set = (p: Partial<PowerParams>, step?: string) => onChange({ ...el, params: { ...el.params, power: { ...power, ...p } } }, step)
  const models = kind === "pole" ? POLE_MODELS : TOWER_MODELS
  return <>
    <label className="grid gap-1">
      <span>{tr("Modelo")}</span>
      <StepSelect aria-label={tr("Modelo")} value={power.model} onChange={e => {
        const m = POWER_MODELS[e.target.value]
        // keeps its height and stands on the same base, in the new model's proportions
        const w = Math.round(el.h * m.w / m.h)
        onChange({ ...el, x: el.x + (el.w - w) / 2, w, params: { ...el.params, power: { ...power, model: m.id } } })
      }} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {models.map(id => <option key={id} value={id}>{tr(POWER_MODELS[id].label)}</option>)}
      </StepSelect>
    </label>
    {onLinking && <button type="button" aria-pressed={linking} onClick={() => onLinking(!linking)}
      title={kind === "pole" ? tr("Clique em outro poste para ligar os fios, ou desligar se já estiverem ligados. A seleção passa para o ligado, para seguir a linha. Esc termina.") : tr("Clique em outra torre para ligar os fios, ou desligar se já estiverem ligados. A seleção passa para a ligada, para seguir a linha. Esc termina.")}
      className={cn("h-9 shrink-0 rounded-md border", linking ? "border-[#7bdff2] bg-[#7bdff2]/15 text-white" : "border-white/15 hover:border-white/40")}>{tr("Ligar fios")}</button>}
    <div className="grid gap-field">
      <PatioRange label={tr("Caimento dos fios")} min={POWER_SAG.min} max={POWER_SAG.max} step={POWER_SAG.step} value={power.sag} display={`${power.sag}%`}
        changed={power.sag !== POWER_SAG.default} onReset={() => set({ sag: POWER_SAG.default })} onChange={sag => set({ sag }, `sag:${el.id}`)} />
      <PatioRange label={tr("Espessura dos fios")} min={POWER_WIRE.min} max={POWER_WIRE.max} step={POWER_WIRE.step} value={power.wire} display={tr("{wire} px", { wire: power.wire })}
        changed={power.wire !== POWER_WIRE.default} onReset={() => set({ wire: POWER_WIRE.default })} onChange={wire => set({ wire }, `wire:${el.id}`)} />
      <DepthField el={el} onChange={next => onChange(next)} />
    </div>
    {backdropScene && <BackdropPin el={el} scene={backdropScene} onChange={next => onChange(next)} />}
    <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={tr("A galinha pode pousar e andar nos fios, como numa plataforma de mão única. Só vale para os fios no plano do chão (sem Profundidade). Muda a linha inteira.")}>
      <span>{tr("Fios como plataforma")}</span>
      <input type="checkbox" checked={power.floor} onChange={e => set({ floor: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
    {kind === "tower" && <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={tr("A galinha pode subir pelas laterais e andar ou se pendurar nas barras e nos braços da torre, como numa escada. Só vale no plano do chão (sem Profundidade). Muda só esta torre.")}>
      <span>{tr("Torre como plataforma")}</span>
      <input type="checkbox" checked={!!power.climb} onChange={e => set({ climb: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>}
    {kind === "pole" && <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3">
      <span>{tr("Luminária")}</span>
      <input type="checkbox" checked={!!power.lamp} onChange={e => set({ lamp: e.target.checked ? defaultPoleLamp() : undefined })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>}
    {power.lamp && <div className="grid gap-field">
      <label className="grid gap-1">
        <span>{tr("Lado")}</span>
        <StepSelect aria-label={tr("Lado")} value={power.lamp.side} onChange={e => set({ lamp: { ...power.lamp!, side: e.target.value as PoleLampParams["side"] } })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
          <option value="left">{tr("Esquerda")}</option>
          <option value="right">{tr("Direita")}</option>
        </StepSelect>
      </label>
      <LampLightFields light={power.lamp} cone onEnd={onEnd} onChange={(patch, key) => set({ lamp: { ...power.lamp!, ...patch } }, key && step(key))} />
    </div>}
    <p className="text-[#93a79a]">{kind === "pole" ? tr("Trocar o modelo troca o de todos os postes ligados a este. Os pássaros pousam nos fios.") : tr("Trocar o modelo troca o de todas as torres ligadas a esta. Os pássaros pousam nos fios.")}</p>
  </>
}

// the layer dropdown and the collisions
function LayersPanel({ el, onChange, onClose }: { el: LayoutElement; onChange: (el: LayoutElement) => void; onClose: () => void }) {
  const tr = useT()
  return (
    <FloatingPanel data-pad-game id="patio-layers" overDock aria-label={tr("Camada e colisões")} initial={vw => ({ x: Math.max(12, vw - 312), y: 64, w: 300, h: 470 })} minW={240} minH={200} bodyClassName="gap-field p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="mb-2.5 flex shrink-0 items-center gap-2">
        <h2 className="flex-1 text-sm text-white">{tr("Camada · {label}", { label: elementLabel(el) })}</h2>
        <button type="button" aria-label={tr("Fechar")} onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>
      <div role="radiogroup" aria-label={tr("Camada")} className="grid gap-field">
        {[...LAYERS].reverse().map(l => (
          <label key={l} title={tr(LAYER_HINTS[l])} className={cn("flex cursor-pointer items-start gap-2 rounded-md border px-2 py-1.5", el.layer === l ? "border-primary bg-primary/10 text-white" : "border-white/10 hover:border-white/30")}>
            <input type="radio" name="patio-layer" checked={el.layer === l} onChange={() => onChange({ ...el, layer: l })} className="mt-0.5 accent-[var(--primary)]" />
            <span>{tr(LAYER_LABELS[l])}</span>
          </label>
        ))}
      </div>
      {canHaveDepth(el.kind) && <DepthField el={el} onChange={onChange} />}
      {el.depth ? <div className="grid gap-field border-t border-white/10 pt-3">
        <p className="text-[#93a79a]">{tr("Na profundidade ele é só cenário: sem colisões.")}</p>
        <Toggle label={tr("Invisível no jogo")} hint={tr("Só aparece no modo editor")} checked={el.hidden} onChange={v => onChange({ ...el, hidden: v })} />
        <PatioRange label={tr("Opacidade")} min={10} max={100} step={5} value={Math.round(el.opacity * 100)}
          display={`${Math.round(el.opacity * 100)}%`} onChange={v => onChange({ ...el, opacity: v / 100 })} />
      </div> : isMusicElement(el.kind) ? <p className="border-t border-white/10 pt-3 text-[#93a79a]">{el.kind === "zone" ? tr("A zona é invisível no jogo e não tem colisões.") : tr("As faixas não têm colisões: só mudam as notas que passam por elas.")}</p> : <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-field border-t border-white/10 pt-3">
        {el.kind === 'house'
          ? <p className="text-[#93a79a]">{tr("Base, telhado, peitoris e vergas são pisos de mão única. A galinha pode saltar através da fachada.")}</p>
          : el.kind === 'tree' ? <p className="text-[#93a79a]">{tr("Configure os apoios no Editor de árvores.")}</p>
          : el.kind === 'trampoline' ? <p className="text-[#93a79a]">{tr("O tampo impulsiona a galinha ao pousar.")}</p>
          : el.kind === 'windmill' ? <Toggle label={tr("Colisor (subir nele)")} checked={!!el.params.windmill?.collider} onChange={v => onChange({ ...el, params: { ...el.params, windmill: { ...(el.params.windmill ?? defaultWindmill()), collider: v } } })} />
          : <Toggle label={tr("Pisar (sólido)")} hint={tr("A galinha fica em cima e bate dos lados")} checked={el.solid} onChange={v => onChange({ ...el, solid: v })} />}
        {HARD_KINDS.includes(el.kind) && el.solid && <Toggle label={tr("Objeto duro")} hint={tr("Os bonecos não atravessam: não sobem por baixo, não passam pelos lados e não descem através dele.")}
          checked={!!el.hard} onChange={v => onChange({ ...el, hard: v })} />}
        <Toggle label={tr("Ocultar colisores atrás")} hint={tr("Em objetos opacos, recorta pisos e paredes cobertos pela fachada ou pela caixa do objeto.")}
          checked={occludesColliders(el)} onChange={v => onChange({ ...el, occludesColliders: v })} />
        <Toggle label={tr("Bloqueia tiros")} hint={tr("Balas, granadas e o feixe param nele")} checked={el.shots} onChange={v => onChange({ ...el, shots: v })} />
        <Toggle label={tr("Bloqueia notas")} hint={tr("As notas dos instrumentos param nele")} checked={el.notes} onChange={v => onChange({ ...el, notes: v })} />
        <SurfaceRebateFields rebate={el.rebate} onChange={rebate => { const { rebate: _old, ...rest } = el; onChange(rebate ? { ...rest, rebate } : rest) }} />
        <Toggle label={tr("Invisível no jogo")} hint={tr("Só aparece no modo editor")} checked={el.hidden} onChange={v => onChange({ ...el, hidden: v })} />
        <PatioRange label={tr("Opacidade")} min={10} max={100} step={5} value={Math.round(el.opacity * 100)}
          display={`${Math.round(el.opacity * 100)}%`} onChange={v => onChange({ ...el, opacity: v / 100 })} />
      </div>}
    </FloatingPanel>
  )
}

// the Edit panel for elements that do not have their own customizer
function EditPanel({ needed = false, buttons = 0, el, onChange, onClose, onDelete, onSpawnEnemy, linking, onLinking, portal, spawn, freeBlock, backdropScene, matchOn, gridShape, ghosts, suspended, coasterNode = 0, onCoasterNode }: { needed?: boolean; buttons?: number; suspended?: boolean; ghosts: GhostCatalogFields; gridShape: MineShape; matchOn?: boolean; spawn?: { chance: number; onChance: (value: number) => void }; freeBlock?: { on: boolean; last: boolean }; el: LayoutElement; onChange: (el: LayoutElement, step?: string) => void; onClose: () => void; onDelete?: () => void; onSpawnEnemy?: (kind: 'alien' | 'zombie', x: number, y: number) => void; linking?: boolean; onLinking?: (on: boolean) => void; portal?: { hasPartner: boolean; me: string; signedIn: boolean }; backdropScene?: BackdropScene; coasterNode?: number; onCoasterNode?: (index: number) => void }) {
  const tr = useT()
  const set = (p: ElementParams, step?: string) => onChange({ ...el, params: { ...el.params, ...p } }, step)
  const [msg, setMsg] = useState(el.params.message ?? "")
  const editSession = useId()
  const sliderGesture = useRef(0)
  const endSlider = () => { sliderGesture.current++ }
  const bounce = el.params.trampoline
  return (
    <FloatingPanel data-pad-game id="patio-edit" inert={suspended} overDock aria-label={tr("Editar elemento")} initial={vw => ({ x: Math.max(12, vw - 352), y: 64, w: 340, h: 380 })} minW={260} minH={200} bodyClassName="gap-field p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="mb-2.5 flex shrink-0 items-center gap-2">
        <h2 className="flex-1 text-sm text-white">{tr("Editar · {label}", { label: elementLabel(el) })}</h2>
        {onDelete && el.kind !== "entry" && !el.locked && <button type="button" aria-label={tr("Excluir")} title={tr("Excluir (Del)")} onClick={onDelete} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-red-400 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>}
        <button type="button" aria-label={tr("Fechar")} onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>
      {el.kind === "dummy" && (
        <>
          <section className="grid gap-2">
            <h3 className="text-[10px] uppercase tracking-wider text-[#93a79a]">{tr("Alvo de treino")}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onSpawnEnemy?.('alien', el.x + el.w / 2, el.y + el.h)} className="flex h-9 items-center justify-center gap-2 rounded-md border border-white/15 bg-[#0b110e] hover:border-primary hover:text-white"><Ghost className="h-4 w-4" />{tr("Alien aleatório")}</button>
              <button type="button" onClick={() => onSpawnEnemy?.('zombie', el.x + el.w / 2, el.y + el.h)} className="flex h-9 items-center justify-center gap-2 rounded-md border border-white/15 bg-[#0b110e] hover:border-primary hover:text-white"><Skull className="h-4 w-4" />{tr("Zumbi aleatório")}</button>
            </div>
            <p className="text-[10px] text-[#93a79a]">{tr("Cada botão cria um inimigo com raça sorteada ao lado deste alvo.")}</p>
          </section>
          <label className="grid gap-1">
            <span>{tr("Mensagem ao ser destruído")}</span>
            <textarea
              value={msg}
              maxLength={280}
              rows={4}
              onChange={e => { setMsg(e.target.value); set({ message: e.target.value }, `msg:${el.id}`) }}
              placeholder={tr("Uma dica para quem destruir este alvo")}
              className="resize-y rounded-md border border-white/15 bg-[#0b110e] p-2 text-[#dfe8df] outline-none focus:border-primary"
            />
            <span className="text-right text-[10px] text-[#93a79a]">{msg.length}/280</span>
          </label>
          <PatioRange label={tr("Vida total")} min={DUMMY_HP_RANGE.min} max={DUMMY_HP_RANGE.max} step={10} value={el.params.maxHp ?? 100}
            onChange={v => set({ maxHp: v }, `hp:${el.id}`)} />
        </>
      )}
      {(el.kind === "portal" || isSpawnPortal(el)) && <PortalLookFields value={el.params.portalLook} id={el.id} onChange={(look, step) => set({ portalLook: look }, step)} />}
      {spawn && <PatioRange label={tr("Chance de nascer aqui")} min={0} max={100} value={spawn.chance} display={`${spawn.chance}%`}
        hint={tr("A soma das chances de todos os portais de nascimento é sempre 100%: mexer nesta redistribui a diferença entre os outros.")} onChange={spawn.onChance} />}
      {freeBlock && <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={freeBlock.last ? tr("Pelo menos um portal precisa ter o bloco liberado.") : tr("O bloco onde este portal está nunca tem bomba, começa aberto e não fecha de novo: quem nasce aqui começa do lado aberto.")}>
        <span>{tr("Bloco liberado")}</span>
        <input type="checkbox" checked={freeBlock.on} disabled={freeBlock.last} onChange={e => set({ freeBlock: e.target.checked })} className="h-5 w-5 accent-[var(--primary)] disabled:opacity-40" />
      </label>}
      {el.kind === "portal" && <>
        {portal?.hasPartner && el.params.portalTarget === undefined && <p className="text-[#93a79a]">{tr("Este portal leva ao outro portal do mesmo par. Mova cada um separadamente. Duplicar ou apagar afeta o par inteiro.")}</p>}
        {portal && <PortalTargetFields el={el} hasPartner={portal.hasPartner} me={portal.me} signedIn={portal.signedIn} onChange={set} />}
        <label className="grid gap-1">
          <span>{tr("Texto da instrução / confirmação")}</span>
          <input aria-label={tr("Texto do portal")} maxLength={100} value={el.params.portalLabel ?? ''} onChange={e => set({ portalLabel: e.target.value }, `portal-label:${el.id}`)} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2" />
        </label>
        <label className="grid gap-1">
          <span>{tr("Mostrar instrução")}</span>
          <StepSelect aria-label={tr("Visibilidade da instrução do portal")} value={el.params.portalInstruction ?? 'hover'} onChange={e => set({ portalInstruction: e.target.value as 'always' | 'hover' })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
            <option value="hover">{tr("Ao encostar ou passar o ponteiro")}</option>
            <option value="always">{tr("Sempre visível")}</option>
          </StepSelect>
        </label>
      </>}
      {el.kind === "trampoline" && bounce && <>
        <div className="grid h-24 shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b110e]" aria-label={tr("Prévia do trampolim")}>
          <div className="relative h-12 w-48"><ElementArt el={el} /></div>
        </div>
        <div className="grid gap-field">
        <PatioRange label={tr("Força do impulso")} min={1} max={TRAMPOLINE_LEVELS.length} value={bounce.strength}
          display={tr("Nível {strength}", { strength: bounce.strength })} onEnd={endSlider}
          onChange={strength => set({ trampoline: { ...bounce, strength } }, `bounce-strength:${editSession}:${sliderGesture.current}`)} />
        <PatioRange label={tr("Direção do impulso")} min={-TRAMPOLINE_ANGLE} max={TRAMPOLINE_ANGLE} value={bounce.angle}
          display={bounce.angle === 0 ? tr("Vertical") : `${Math.abs(bounce.angle)}° ${bounce.angle < 0 ? "←" : "→"}`} onEnd={endSlider}
          onChange={angle => set({ trampoline: { ...bounce, angle } }, `bounce-angle:${editSession}:${sliderGesture.current}`)} />
        </div>
        <p className="text-[#93a79a]">{tr("Pouse por cima para quicar. Segure Agachar ou Chocar para atravessar.")}</p>
      </>}
      {el.kind === "loose" && (
        <label className="grid gap-1">
          <span>{tr("Item")}</span>
          <StepSelect aria-label={tr("Item solto")} value={el.params.item} onChange={e => set({ item: e.target.value as ItemId })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
            <ItemOptGroups money />
          </StepSelect>
        </label>
      )}
      {el.kind === "rack" && <>
        <label className="grid gap-1">
          <span>{tr("Item do suporte")}</span>
          <StepSelect aria-label={tr("Item do suporte")} value={el.params.item} onChange={e => { const item = e.target.value as ItemId; set({ item, respawnDelay: rackRespawnDelay(item) }) }} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
            <ItemOptGroups money />
          </StepSelect>
        </label>
        {(() => {
          const delay = el.params.respawnDelay ?? rackRespawnDelay(el.params.item ?? 'pistol')
          const at = RACK_DELAY_STEPS.reduce((best, v, i) => Math.abs(v - delay) < Math.abs(RACK_DELAY_STEPS[best] - delay) ? i : best, 0)
          const limit = el.params.refillLimit
          return <>
            <PatioRange label={tr("Tempo de reposição")} min={0} max={RACK_DELAY_STEPS.length - 1} value={at}
              display={delay >= 60 ? tr("{v} min", { v: (delay / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }) : `${delay.toLocaleString("pt-BR")} s`} onEnd={endSlider}
              hint={tr("Espera após pegar o item. Consumíveis: 0,1 s por padrão; armas e instrumentos: 2 s. Zero repõe imediatamente.")}
              onChange={i => set({ respawnDelay: RACK_DELAY_STEPS[i] }, `rack-delay:${editSession}:${sliderGesture.current}`)} />
            <PatioRange label={tr("Limite de reposição")} min={0} max={RACK_REFILL_MAX + 1} value={limit ?? RACK_REFILL_MAX + 1}
              display={limit === undefined ? "∞" : limit} onEnd={endSlider}
              hint={tr("Quantas vezes o suporte repõe o item depois do primeiro. No fim da barra: sem limite.")}
              onChange={v => set({ refillLimit: v > RACK_REFILL_MAX ? undefined : v }, `rack-refill:${editSession}:${sliderGesture.current}`)} />
          </>
        })()}
        <label className="flex items-center justify-between gap-3">
          <span>{tr("Exibir mesa")}</span>
          <input type="checkbox" checked={!!el.params.showTable} onChange={e => set({ showTable: e.target.checked || undefined })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>{tr("Exibir nome")}</span>
          <input type="checkbox" checked={!el.params.hideName} onChange={e => set({ hideName: !e.target.checked || undefined })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
      </>}
      {(el.kind === "rack" || el.kind === "loose") && el.params.item && isCage(el.params.item) && (
        <label className="grid gap-1" title={tr("Quantas almas cabem nesta gaiola. Vazio: o limite do modelo (painel Itens).")}>
          <span>{tr("Limite de almas")}</span>
          <input aria-label={tr("Limite de almas da gaiola")} type="number" min={1} max={CAGE_SOULS_MAX} step={1} placeholder={String(loadItems()[el.params.item].cageSouls)} value={el.params.cageSouls ?? ""} onChange={e => set({ cageSouls: e.target.value === "" ? undefined : Math.max(1, Math.min(CAGE_SOULS_MAX, Math.round(Number(e.target.value)))) }, `cage-souls:${el.id}`)} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2" />
        </label>
      )}
      {(el.kind === "rack" || el.kind === "loose") && el.params.item && isPiks(el.params.item) && (
        <PiksField min={1} value={el.params.piks ?? PIKS_REWARD.loose} onChange={piks => set({ piks }, `piks:${el.id}`)} title={tr("Quanto vale este bolo de notas. Quanto mais vale, mais grosso.")} />
      )}
      {el.kind === "miracao" && (
        <div className="grid gap-field">
          <PiksField value={el.params.piks ?? PIKS_REWARD.entity} max={PIKS_MAX} onChange={piks => set({ piks }, `piks:${el.id}`)} title={tr("Piks que a Entidade solta quando todas as vozes ficam afinadas. Zero: nenhum.")} />
          <PatioSelect label={tr("Clima do boss")} value={el.params.weather ?? BOSS_WEATHER} onChange={weather => set({ weather })}
            options={{ none: tr("Nenhum"), ...Object.fromEntries(WEATHER_EVENTS.map(e => [e.id, tr(e.label)])) } as Record<WeatherEvent | "none", string>} />
          <FireworkFields
            value={el.params.fireworks ?? FIREWORK_PRESETS.boss()}
            onChange={(fireworks, step) => set({ fireworks }, step && `miracao-${step}:${el.id}`)}
            onEnd={endSlider}
            onTest={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: el.params.fireworks ?? FIREWORK_PRESETS.boss() })}
          />
        </div>
      )}
      {isPowerElement(el.kind) && el.params.power && <PowerFields el={el} power={el.params.power} onChange={onChange} linking={linking} onLinking={onLinking} backdropScene={backdropScene} onEnd={endSlider} step={key => `${key}:${editSession}:${sliderGesture.current}`} />}
      {isSurfaceElement(el.kind) && el.params.surface && <SurfaceFields el={el} surface={el.params.surface} onChange={surface => set({ surface })} />}
      {el.kind === "zone" && el.params.zone && <SoundZoneFields zone={el.params.zone} onChange={(zone, step) => set({ zone }, step && `${step}:${el.id}`)} />}
      {el.kind === "lanes" && el.params.lanes && <LanesFields lanes={el.params.lanes} w={el.w} h={el.h} onChange={(lanes, step) => set({ lanes }, step && `${step}:${el.id}`)} />}
      {el.kind === "chalkboard" && el.params.chalkboard && <ChalkboardFields board={el.params.chalkboard} ghosts={ghosts} onChange={(chalkboard, step) => set({ chalkboard }, step && `${step}:${el.id}`)} />}
      {el.kind === "chest" && el.params.chest && (
        <ChestFields
          chest={el.params.chest}
          onChange={(chest, step) => set({ chest }, step && `${step}:${el.id}`)}
          onTestFireworks={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: el.params.chest!.fireworks, accent: CHEST_GLOW[el.params.chest!.rarity].color })}
        />
      )}
      {isFixedKind(el.kind) && (
        <label className="flex items-center justify-between gap-3" title={tr("Desligado: quem toca senta à esquerda do instrumento, olhando para a direita")}>
          <span>{tr("Virar para o outro lado")}</span>
          <input type="checkbox" checked={!!el.params.flip} onChange={e => set({ flip: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
      )}
      {el.kind === "chesstable" && (
        <ChessTableFields
          table={el.params.chessTable ?? defaultChessTable()}
          onChange={(chessTable, step) => set({ chessTable }, step && `${step}:${el.id}`)}
          onTestFireworks={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: (el.params.chessTable ?? defaultChessTable()).fireworks, accent: "#ffd34a" })}
        />
      )}
      {el.kind === "court" && <CourtFields court={el.params.court ?? defaultCourt()} onEnd={endSlider} onChange={(court, step) => set({ court }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "coop" && <CoopFields coop={el.params.coop ?? defaultCoop()} onEnd={endSlider} onChange={(coop, step) => set({ coop }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "farmprop" && <FarmPropFields prop={el.params.farmProp ?? defaultFarmProp()} onChange={farmProp => set({ farmProp })} />}
      {el.kind === "tractor" && <TractorFields tractor={el.params.tractor ?? defaultTractor()} onEnd={endSlider} onChange={(tractor, step) => set({ tractor }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "swing" && (
        <SwingFields
          swing={el.params.swing ?? defaultSwing()}
          onEnd={endSlider}
          onChange={(swing, step) => {
            const prevCount = (el.params.swing ?? defaultSwing()).count
            if (swing.count !== prevCount) {
              const nextW = swingWidthForCount(swing.count)
              const cx = el.x + el.w / 2
              onChange({ ...el, x: cx - nextW / 2, w: nextW, params: { ...el.params, swing } }, step && `${step}:${editSession}:${sliderGesture.current}`)
            } else {
              set({ swing }, step && `${step}:${editSession}:${sliderGesture.current}`)
            }
          }}
        />
      )}
      {el.kind === "seesaw" && <SeesawFields seesaw={el.params.seesaw ?? defaultSeesaw()} onEnd={endSlider} onChange={(seesaw, step) => set({ seesaw }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "slide" && <SlideFields slide={el.params.slide ?? defaultSlide()} onChange={slide => set({ slide })} />}
      {el.kind === "monkeybars" && <MonkeyBarsFields monkeybars={el.params.monkeybars ?? defaultMonkeyBars()} onChange={monkeybars => set({ monkeybars })} />}
      {el.kind === "starflyer" && <StarFlyerFields flyer={el.params.starflyer ?? defaultStarFlyer()} onEnd={endSlider} onChange={(starflyer, step) => set({ starflyer }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "ferriswheel" && <FerrisFields ferris={el.params.ferriswheel ?? defaultFerris()} onEnd={endSlider} onChange={(ferriswheel, step) => set({ ferriswheel }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "rollercoaster" && (
        <CoasterFields
          box={el}
          coaster={el.params.rollercoaster ?? defaultCoaster()}
          selectedNode={coasterNode}
          onSelectNode={idx => onCoasterNode?.(idx)}
          onEnd={endSlider}
          onChange={(rollercoaster, step) => set({ rollercoaster }, step && `${step}:${editSession}:${sliderGesture.current}`)}
          onRefit={(nextBox, rollercoaster) => onChange({ ...el, ...nextBox, params: { ...el.params, rollercoaster } })}
        />
      )}
      {el.kind === "firework" && (
        <FireworkLauncherFields
          launcher={el.params.firework ?? FIREWORK_PRESETS.launcher()}
          onEnd={endSlider}
          onChange={(firework, step) => set({ firework }, step && `${step}:${editSession}:${sliderGesture.current}`)}
          onTest={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: el.params.firework ?? FIREWORK_PRESETS.launcher() })}
        />
      )}
      {el.kind === "npc" && <NpcFields id={el.id} npc={el.params.npc ?? defaultNpc()} onEnd={endSlider} onChange={(npc, step) => set({ npc }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "goldbird" && <GoldBirdFields bird={el.params.goldBird ?? defaultGoldBird()} onEnd={endSlider} onChange={(goldBird, step) => set({ goldBird }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "matrixpill" && <MatrixPillFields pill={el.params.matrixPill ?? defaultMatrixPill()} onEnd={endSlider} onChange={(matrixPill, step) => set({ matrixPill }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "matchmanager" && (
        <MatchManagerFields
          rules={el.params.match ?? defaultMatchRules()}
          onEnd={endSlider}
          onChange={(match, step) => set({ match }, step && `${step}:${editSession}:${sliderGesture.current}`)}
          onTestFireworks={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: (el.params.match ?? defaultMatchRules()).fireworks })}
        />
      )}
      {el.kind === "matchbutton" && <MatchActionField action={el.params.matchAction ?? "start"} onChange={matchAction => set({ matchAction })} />}
      {el.kind === "teamsign" && <TeamField team={el.params.team ?? 0} onChange={team => set({ team })} />}
      {el.kind === "soulnest" && <TeamField team={el.params.team ?? 0} free={tr("De qualquer um")} onChange={team => set({ team })} />}
      {el.kind === "spawn" && matchOn && <TeamField team={el.params.team ?? -1} free={tr("Sem time")} onChange={team => set({ team: team === -1 ? undefined : team })} />}
      {el.kind === "mineactivator" && <MineActivatorFields activator={el.params.mineActivator ?? defaultMineActivator()} shape={gridShape} onChange={(mineActivator, step) => set({ mineActivator }, step && `${step}:${el.id}`)} />}
      {el.kind === "gong" && el.params.gong && <GongFields gong={el.params.gong} onChange={(gong, step) => set({ gong }, step && `${step}:${el.id}`)} />}
      {(el.kind === "jukebox" || el.kind === "vitrola") && (
        <PlayerFields
          player={el.params.player ?? defaultPlayer()}
          onChange={(player, step) => set({ player }, step && `${step}:${el.id}`)}
          onTestFireworks={() => queueFireworkBurst({ x: el.x + el.w / 2, y: el.y, config: (el.params.player ?? defaultPlayer()).fireworks })}
        />
      )}
      {el.kind === "building" && el.params.building && <BuildingFields building={el.params.building} onChange={(building, step) => set({ building }, step && `${step}:${el.id}`)} />}
      {el.kind === "dome" && <DomeFields key={el.id} id={el.id} dome={el.params.dome ?? defaultDome()} onEnd={endSlider} onChange={(dome, step) => set({ dome }, step && `dome:${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "lesson" && <LessonFields lesson={el.params.lesson ?? defaultLesson()} onEnd={endSlider} onTest={event => fireWinFireworks(event, lessonFireworks(el))} onChange={(lesson, step) => {
        // (another game: its own size, on the same floor and round the same middle)
        const { w, h } = lessonSize(lesson)
        onChange({ ...el, x: el.x + (el.w - w) / 2, y: el.y + el.h - h, w, h, params: { ...el.params, lesson } }, `${step}:${editSession}:${sliderGesture.current}`)
      }} />}
      {el.kind === "fretboard" && <FretboardFields fretboard={el.params.fretboard ?? defaultFretboard()} onEnd={endSlider} onTest={event => fireWinFireworks(event, fretboardFireworks(el))} onChange={(fretboard, step) => set({ fretboard }, `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "factory" && <FactoryFields factory={el.params.factory ?? defaultFactory()} onEnd={endSlider} onChange={(factory, step) => set({ factory }, `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "opera" && <OperaFields opera={el.params.opera ?? defaultOpera()} onEnd={endSlider} onChange={(opera, step) => set({ opera }, `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "windmill" && <WindmillFields windmill={el.params.windmill ?? defaultWindmill()} onEnd={endSlider} onChange={(windmill, step) => set({ windmill }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "windvane" && <WindVaneFields vane={el.params.windvane ?? defaultWindVane()} onEnd={endSlider} onChange={(windvane, step) => set({ windvane }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "lighthouse" && <LighthouseFields lighthouse={el.params.lighthouse ?? defaultLighthouse()} onEnd={endSlider} onChange={(lighthouse, step) => set({ lighthouse }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "streetlamp" && <StreetLampFields lamp={el.params.streetlamp ?? defaultStreetLamp()} onEnd={endSlider} onChange={(streetlamp, step) => set({ streetlamp }, step && `${step}:${editSession}:${sliderGesture.current}`)} />}
      {el.kind === "balustrade" && el.params.balustrade && (
        <label className="flex items-center justify-between gap-3" title={tr("O piso de pedra do pátio, embaixo do muro")}>
          <span>{tr("Piso de pedra")}</span>
          <input type="checkbox" checked={el.params.balustrade.courtyard} onChange={e => set({ balustrade: { courtyard: e.target.checked } })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
      )}
      {el.kind === "button" && (
        <label className="grid gap-1">
          <span>{tr("Ação ao acertar")}</span>
          <StepSelect value={el.params.action} onChange={e => set({ action: e.target.value as (typeof HORDE_BUTTONS)[number] })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
            {HORDE_BUTTONS.map(id => <option key={id} value={id}>{tr(HORDE_BUTTON_LABELS[id])}</option>)}
          </StepSelect>
        </label>
      )}
      {(el.kind === "button" ? buttons > 1 : el.kind === "chest" && buttons > 0) && <>
        <button type="button" aria-pressed={linking} onClick={() => onLinking?.(!linking)}
          title={tr("Fica trancado até a missão com o outro botão ser cumprida. Clique aqui e depois no outro botão, no Pátio; clicar no mesmo de novo solta. Esc cancela.")}
          className={cn("h-9 shrink-0 rounded-md border", linking ? "border-[#7bdff2] bg-[#7bdff2]/15 text-white" : needed ? "border-[#ffd166]/60 text-[#ffd166]" : "border-white/15 hover:border-white/40")}>
          {linking ? tr("Clique no outro botão") : needed ? tr("Trancado por outro botão") : tr("Trancar até outro botão")}
        </button>
        {needed && <label className="grid gap-1">
          <span>{tr("Missão que libera")}</span>
          <StepSelect value={el.params.needsBy ?? "press"} onChange={e => set({ needsBy: e.target.value as NeedBy })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
            {NEED_BY.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
          </StepSelect>
        </label>}
        {needed && (el.params.needsBy === "rebate" || el.params.needsBy === "cancel") && (
          <PatioRange label={tr("Quantas notas")} min={NEED_COUNT.min} max={NEED_COUNT.max} value={el.params.needsCount ?? NEED_COUNT.def}
            display={el.params.needsCount ?? NEED_COUNT.def} onEnd={endSlider} onReset={() => set({ needsCount: undefined })}
            onChange={v => set({ needsCount: v }, `needs-count:${editSession}:${sliderGesture.current}`)} />
        )}
      </>}
      {el.kind === "button" && el.params.action === "aliens" && (() => {
        const horde = alienHordeRules(el.params.alienHorde)
        const setHorde = (patch: Partial<AlienHordeConfig>, step?: string) =>
          set({ alienHorde: cleanAlienHorde({ ...el.params.alienHorde, ...patch }) }, step)
        return <>
          <label className="grid gap-1">
            <span>{tr("Padrão de aliens")}</span>
            <StepSelect value={horde.pattern} onChange={e => setHorde({ pattern: e.target.value as AlienHordePattern })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
              {ALIEN_HORDE_PATTERNS.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
            </StepSelect>
          </label>
          <label className="grid gap-1">
            <span>{tr("Formação")}</span>
            <StepSelect value={horde.shape} onChange={e => setHorde({ shape: e.target.value as AlienHordeShape })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
              {ALIEN_HORDE_SHAPES.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
            </StepSelect>
          </label>
          <label className="grid gap-1">
            <span>{tr("Movimentação")}</span>
            <StepSelect value={horde.move} onChange={e => setHorde({ move: e.target.value as AlienHordeMove })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
              {ALIEN_HORDE_MOVES.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
            </StepSelect>
          </label>
          <PatioRange label={tr("Altura")} min={ALIEN_HORDE_HEIGHT.min} max={ALIEN_HORDE_HEIGHT.max} step={ALIEN_HORDE_HEIGHT.step} value={horde.height}
            display={`${horde.height} px`} onEnd={endSlider} onReset={() => setHorde({ height: undefined })}
            onChange={v => setHorde({ height: v }, `alien-height:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("Velocidade")} min={ALIEN_HORDE_SPEED.min * 10} max={ALIEN_HORDE_SPEED.max * 10} value={Math.round(horde.speed * 10)}
            display={`${horde.speed.toLocaleString("pt-BR")}×`} onEnd={endSlider} onReset={() => setHorde({ speed: undefined })}
            onChange={v => setHorde({ speed: v / 10 }, `alien-speed:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("Vida")} min={ALIEN_HORDE_HP.min * 10} max={ALIEN_HORDE_HP.max * 10} value={Math.round(horde.hp * 10)}
            display={`${horde.hp.toLocaleString("pt-BR")}×`} onEnd={endSlider} onReset={() => setHorde({ hp: undefined })}
            onChange={v => setHorde({ hp: v / 10 }, `alien-hp:${editSession}:${sliderGesture.current}`)} />
          {!el.params.hordeSwitch && (
            <PatioRange label={tr("Quantidade")} min={0} max={ALIEN_HORDE_COUNT_MAX} value={horde.count}
              display={horde.count || tr("Padrão")} onEnd={endSlider} onReset={() => setHorde({ count: undefined })}
              hint={tr("Quantos aliens nascem por aperto. No início da barra: usa a quantidade do padrão.")}
              onChange={v => setHorde({ count: v }, `alien-count:${editSession}:${sliderGesture.current}`)} />
          )}
          <PatioRange label={tr("Notas por compasso")} min={0} max={ALIEN_HORDE_NOTES_MAX} value={horde.notes}
            display={horde.notes || tr("Nenhuma")} onEnd={endSlider} onReset={() => setHorde({ notes: undefined })}
            hint={tr("Quantas notas os aliens desta horda atiram nos players a cada 4 batidas. Dá para rebater com um golpe ou anular com a bicada.")}
            onChange={v => setHorde({ notes: v }, `alien-notes:${editSession}:${sliderGesture.current}`)} />
        </>
      })()}
      {el.kind === "button" && isSpawnButton(el.params.action) && (
        <label className="flex items-center justify-between gap-3" title={tr("Um golpe corpo a corpo liga ou desliga o botão; ligado, ele chama a horda sozinho.")}>
          <span>{tr("Modo switch")}</span>
          <input type="checkbox" checked={!!el.params.hordeSwitch} onChange={e => set({ hordeSwitch: e.target.checked || undefined })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
      )}
      {el.kind === "button" && isSpawnButton(el.params.action) && el.params.hordeSwitch && (() => {
        // what it calls while on (lib/pigchicken/horde-switch.ts); double click: the default
        const rules = switchRules(el.params)
        const at = SWITCH_EVERY_STEPS.reduce((best, v, i) => Math.abs(v - rules.every) < Math.abs(SWITCH_EVERY_STEPS[best] - rules.every) ? i : best, 0)
        return <>
          <PatioRange label={tr("Quantidade")} min={1} max={SWITCH_COUNT_MAX} value={rules.count}
            display={rules.count} onEnd={endSlider} onReset={() => set({ autoCount: undefined })}
            hint={tr("Quantos bichos ele chama de cada vez enquanto está ligado.")}
            onChange={v => set({ autoCount: v }, `auto-count:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("A cada")} min={0} max={SWITCH_EVERY_STEPS.length - 1} value={at}
            display={rules.every >= 60 ? tr("{v} min", { v: (rules.every / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }) : `${rules.every} s`}
            onEnd={endSlider} onReset={() => set({ autoEvery: undefined })}
            onChange={i => set({ autoEvery: SWITCH_EVERY_STEPS[i] }, `auto-every:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("Limite na tela")} min={1} max={SWITCH_MAX_LIMIT + 1} value={rules.max || SWITCH_MAX_LIMIT + 1}
            display={rules.max || "∞"} onEnd={endSlider} onReset={() => set({ autoMax: undefined })}
            hint={tr("Com essa quantidade de aliens e zumbis vivos, ele não chama mais nenhum. No fim da barra: sem limite.")}
            onChange={v => set({ autoMax: v > SWITCH_MAX_LIMIT ? 0 : v }, `auto-max:${editSession}:${sliderGesture.current}`)} />
        </>
      })()}
      {el.kind === "button" && el.params.action === "aliens" && !el.params.hordeSwitch && (() => {
        // how often it can be pressed (lib/pigchicken/button-limit.ts); double click: the default
        const rules = pressRules(el.params)
        const at = PRESS_WINDOW_STEPS.reduce((best, v, i) => Math.abs(v - rules.window) < Math.abs(PRESS_WINDOW_STEPS[best] - rules.window) ? i : best, 0)
        return <>
          <PatioRange label={tr("Limite de apertos")} min={1} max={PRESS_LIMIT_MAX + 1} value={rules.limit || PRESS_LIMIT_MAX + 1}
            display={rules.limit || "∞"} onEnd={endSlider} onReset={() => set({ pressLimit: undefined })}
            hint={tr("Quantas vezes o botão pode ser apertado dentro do tempo abaixo. Atingido o limite, ele fica cinza até poder de novo. No fim da barra: sem limite.")}
            onChange={v => set({ pressLimit: v > PRESS_LIMIT_MAX ? 0 : v }, `press-limit:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("A cada")} min={0} max={PRESS_WINDOW_STEPS.length - 1} value={at}
            display={rules.window >= 60 ? tr("{v} min", { v: (rules.window / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }) : `${rules.window} s`}
            dimmed={!rules.limit} onEnd={endSlider} onReset={() => set({ pressWindow: undefined })}
            onChange={i => set({ pressWindow: PRESS_WINDOW_STEPS[i] }, `press-window:${editSession}:${sliderGesture.current}`)} />
          <PatioRange label={tr("Intervalo mínimo")} min={PRESS_GAP.min * 10} max={PRESS_GAP.max * 10} value={Math.round(rules.gap * 10)}
            display={`${rules.gap.toLocaleString("pt-BR")} s`} onEnd={endSlider} onReset={() => set({ pressGap: undefined })}
            hint={tr("Tempo entre um aperto e o próximo; o botão fica cinza nesse intervalo.")}
            onChange={v => set({ pressGap: v / 10 }, `press-gap:${editSession}:${sliderGesture.current}`)} />
        </>
      })()}

    </FloatingPanel>
  )
}

// a Quadro de lousa (or, with Exibir quadro off, a Texto): its text (in chalk), whether the board shows behind it and
// the move its ghost does while a player is near
function ChalkboardFields({ board, ghosts, onChange }: { ghosts: GhostCatalogFields; board: ChalkboardParams; onChange: (board: ChalkboardParams, step?: string) => void }) {
  const tr = useT()
  const gesture = useRef(0)
  const end = () => { gesture.current++ }
  const padStyle = usePadStyle()
  const area = useRef<HTMLTextAreaElement>(null)
  const label = board.frame ? tr("Texto da lousa") : tr("Texto")
  // a key or button drawn on the board: its mark goes where the caret is (over the selection)
  const insert = (mark: string) => {
    const el = area.current
    const [from, to] = el ? [el.selectionStart, el.selectionEnd] : [board.text.length, board.text.length]
    const text = `${board.text.slice(0, from)}[${mark}]${board.text.slice(to)}`
    if (text.length > CHALK_TEXT_MAX) return
    onChange({ ...board, text }, "chalk-text")
    const caret = from + mark.length + 2
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(caret, caret) })
  }
  return <>
    <Toggle label={tr("Exibir quadro")} checked={board.frame} onChange={frame => onChange({ ...board, frame })} />
    <label className="grid gap-1">
      <span>{label}</span>
      <textarea ref={area} aria-label={label} value={board.text} maxLength={CHALK_TEXT_MAX} rows={6}
        onChange={e => onChange({ ...board, text: e.target.value }, "chalk-text")}
        className="resize-y rounded-md border border-white/15 bg-[#0b110e] p-2 text-[#dfe8df] outline-none focus:border-primary" />
    </label>
    <div role="group" aria-label={tr("Teclas e botões")} className="grid gap-1">
      {MARK_PALETTE.map(({ device, marks }) => <div key={device} className="flex flex-wrap gap-0.5">
        {marks.map(mark => <button key={mark} type="button" title={`[${mark}]`} onMouseDown={e => e.preventDefault()} onClick={() => insert(mark)}
          className="flex h-7 w-7 items-center justify-center rounded bg-black/30 text-[#dfe8df] hover:bg-primary/25">
          <InputGlyph char={markGlyph(mark, padStyle) ?? mark} name={mark} className="text-[24px]" />
        </button>)}
      </div>)}
    </div>
    <GhostFields board={board} {...ghosts} onChange={onChange} />
    {board.demo && <div className="grid gap-field">
      <PatioRange label={tr("Início · horizontal")} min={GHOST_OFFSET.min} max={GHOST_OFFSET.max} step={10} value={board.ghostX} onEnd={end}
        onChange={ghostX => onChange({ ...board, ghostX }, `chalk-x:${gesture.current}`)} />
      <PatioRange label={tr("Início · vertical")} min={GHOST_OFFSET.min} max={GHOST_OFFSET.max} step={10} value={board.ghostY} onEnd={end}
        onChange={ghostY => onChange({ ...board, ghostY }, `chalk-y:${gesture.current}`)} />
      <PatioRange label={tr("Aparece a")} min={GHOST_REACH.min} max={GHOST_REACH.max} step={10} value={board.reach} onEnd={end}
        onChange={reach => onChange({ ...board, reach }, `chalk-reach:${gesture.current}`)} />
    </div>}
  </>
}

// a Gongo: the strikes that press Tocar on the sequencer of its zone (and stop its song), how it forgets them
function GongFields({ gong, onChange }: { gong: GongParams; onChange: (gong: GongParams, step?: string) => void }) {
  const tr = useT()
  const set = (patch: Partial<GongParams>, step?: string) => onChange({ ...gong, ...patch }, step)
  const temple = <label className="flex items-center gap-2" title={tr("Bater nele joga o Templo do Gongo (a campanha dos aliens, ou a música escolhida no aparelho da zona dele) na cena em volta dele")}>
    <input type="checkbox" checked={gong.temple} onChange={e => set({ temple: e.target.checked })} />{tr("Gongo do Templo")}</label>
  if (gong.temple) return temple
  return <>
    {temple}
    <div className="grid gap-field">
      <PatioRange label={tr("Batidas para começar")} min={GONG_HITS.min} max={GONG_HITS.max} value={gong.hits} onChange={hits => set({ hits }, "gong-hits")} />
      <PatioRange label={tr("Esquecer as batidas depois de")} min={GONG_FORGET.min} max={GONG_FORGET.max} value={gong.forget} display={gong.forget ? `${gong.forget} s` : tr("Nunca")} onChange={forget => set({ forget }, "gong-forget")} />
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" checked={gong.lamps} onChange={e => set({ lamps: e.target.checked })} />{tr("Lâmpadas das batidas")}</label>
  </>
}

// an Ativador de grid de campo minado: the music and the damage that fill its two bars, whether only a Chave de ouro
// turns it on, and the block, gap and corners of the grid it turns on (the same values a slam on it steps through)
function MineActivatorFields({ activator: a, shape, onChange }: { activator: MineActivatorParams; shape: MineShape; onChange: (activator: MineActivatorParams, step?: string) => void }) {
  const tr = useT()
  return <div className="grid gap-field">
    <Toggle label={tr("Trancado (só Chave de ouro)")} hint={tr("Trancado, as barras não enchem: só uma Chave de ouro, ganha numa partida de ChickenChess, liga a grade.")} checked={a.lock} onChange={lock => onChange({ ...a, lock })} />
    {!a.lock && <>
      <PatioRange label={tr("Notas até ativar")} min={MINE_ACTIVATOR_NOTES.min} max={MINE_ACTIVATOR_NOTES.max} step={MINE_ACTIVATOR_NOTES.step} value={a.notes} onChange={notes => onChange({ ...a, notes }, "activator-notes")} />
      <PatioRange label={tr("Dano até ativar")} min={MINE_ACTIVATOR_DAMAGE.min} max={MINE_ACTIVATOR_DAMAGE.max} step={MINE_ACTIVATOR_DAMAGE.step} value={a.damage} onChange={damage => onChange({ ...a, damage }, "activator-damage")} />
    </>}
    {mineActivatorOptions(shape).map(option => (
      <label key={option} className="grid gap-1">
        <span>{tr(option === "cell" ? "Tamanho do bloco" : option === "gap" ? "Vão entre blocos" : "Cantos em octógono")}</span>
        <StepSelect aria-label={tr(option === "cell" ? "Tamanho do bloco" : option === "gap" ? "Vão entre blocos" : "Cantos em octógono")} value={a[option] === null ? "" : String(a[option])}
          onChange={e => onChange({ ...a, [option]: e.target.value === "" ? null : Number(e.target.value) })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
          {[...new Set([...MINE_ACTIVATOR_STEPS[option], a[option]])].map(v => <option key={v ?? "patio"} value={v === null ? "" : String(v)}>{v === null ? tr("O do Pátio") : option === "corner" ? `${v}%` : v}</option>)}
        </StepSelect>
      </label>
    ))}
  </div>
}

// a Mesa de xadrez: the options its matches start with (a slam on its top changes them while the Pátio is open)
function ChessTableFields({ table: t, onChange, onTestFireworks }: { table: ChessTableParams; onChange: (table: ChessTableParams, step?: string) => void; onTestFireworks?: () => void }) {
  const tr = useT()
  return <div className="grid gap-field">
    <label className="grid gap-1">
      <span>{tr("Ano/cidade")}</span>
      <StepSelect aria-label={tr("Ano/cidade")} value={t.city} onChange={e => onChange({ ...t, city: e.target.value })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {[CHESS_RANDOM, ...chessCityOrder()].map(id => <option key={id} value={id}>{chessCityLabel(id)}</option>)}
      </StepSelect>
    </label>
    <label className="grid gap-1">
      <span>{tr("Raio do som")}</span>
      <StepSelect aria-label={tr("Raio do som")} value={String(t.radius)} onChange={e => onChange({ ...t, radius: Number(e.target.value) })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {CHESS_RADII.map(r => <option key={r} value={r}>{chessRadiusLabel(r)}</option>)}
      </StepSelect>
    </label>
    <label className="grid gap-1" title={tr("Trancado, a mesa joga xadrez normal até alguém usar uma Chave nela.")}>
      <span>{tr("ChickenChess")}</span>
      <StepSelect aria-label={tr("ChickenChess")} value={t.chicken} onChange={e => onChange({ ...t, chicken: e.target.value as ChickenLock })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {CHICKEN_LOCKS.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
      </StepSelect>
    </label>
    <label className="grid gap-1" title={tr("A dificuldade do bot desta mesa. Um NPC que desafia nela joga com a dele.")}>
      <span>{tr("Dificuldade do bot")}</span>
      <StepSelect aria-label={tr("Dificuldade do bot")} value={t.bot} onChange={e => onChange({ ...t, bot: e.target.value as BotLevel })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {CHESS_BOT_LEVELS.map(l => <option key={l} value={l}>{tr(BOT_LEVEL_NAMES[l])}</option>)}
      </StepSelect>
    </label>
    <label className="flex items-center justify-between gap-2">
      <span>{tr("Mostrar foto da cidade")}</span>
      <input type="checkbox" checked={t.photo} onChange={e => onChange({ ...t, photo: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
    <label className="flex items-center justify-between gap-2" title={tr("Cidade e raio do som aparecem embaixo do tampo e mudam com um pulo segurando Chocar. Desligado, quem está na mesa lê o ano, a cidade e o estilo acima dela.")}>
      <span>{tr("Opções alteráveis na mesa")}</span>
      <input type="checkbox" checked={t.tags} onChange={e => onChange({ ...t, tags: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
    <label className="grid gap-1" title={tr("Quem recebe a Chave de ouro da partida. Com “Quem perde”, só leva a chave quem toma o xeque-mate: desistir ou sair não dá chave a ninguém.")}>
      <span>{tr("Chave de ouro para")}</span>
      <StepSelect aria-label={tr("Chave de ouro para")} value={t.prize} onChange={e => onChange({ ...t, prize: e.target.value as ChessPrize })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {CHESS_PRIZES.map(o => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
      </StepSelect>
    </label>
    <PiksField value={t.piks} onChange={piks => onChange({ ...t, piks })} title={tr("Piks de base da partida, multiplicados pelo jogo, pelo adversário e pelo resultado. Zero: nenhum.")} />
    <FireworkFields value={t.fireworks} onChange={(fireworks, step) => onChange({ ...t, fireworks }, step && `chess-${step}`)} onTest={onTestFireworks} />
  </div>
}

// a Jukebox or a Vitrola toca-discos: what its songs ask (the least accuracy at the end, the hearts)
function PlayerFields({ player, onChange, onTestFireworks }: { player: PlayerParams; onChange: (player: PlayerParams, step?: string) => void; onTestFireworks?: () => void }) {
  const tr = useT()
  const set = (patch: Partial<PlayerParams>, step?: string) => onChange({ ...player, ...patch }, step)
  return <div className="grid gap-field">
    <PatioRange label={tr("Precisão mínima")} min={PLAYER_ACCURACY.min} max={PLAYER_ACCURACY.max} step={5} value={player.minAccuracy} display={player.minAccuracy ? `${player.minAccuracy}%` : tr("Nenhuma")} onChange={minAccuracy => set({ minAccuracy }, "player-accuracy")} />
    <PatioRange label={tr("Corações")} min={PLAYER_HEARTS.min} max={PLAYER_HEARTS.max} value={player.hearts} onChange={hearts => set({ hearts }, "player-hearts")} />
    <LootList label={tr("Prêmio ao vencer")} groupLabel={tr("Prêmio ao vencer a música")} loot={player.prize} onChange={(prize, step) => set({ prize }, step && `player-${step}`)} />
    <PiksField value={player.piks} onChange={piks => set({ piks }, "player-piks")} title={tr("Piks que saem ao vencer a música. Zero: nenhum.")} />
    <FireworkFields value={player.fireworks} onChange={(fireworks, step) => set({ fireworks }, step && `player-${step}`)} onTest={onTestFireworks} />
  </div>
}

// a Prédio: its roof, storeys, columns, doors, lanterns, plaque and haze
function BuildingFields({ building: b, onChange }: { building: BuildingParams; onChange: (building: BuildingParams, step?: string) => void }) {
  const tr = useT()
  const set = (patch: Partial<BuildingParams>, step?: string) => onChange({ ...b, ...patch }, step)
  const bays = b.columns - 1
  return <>
    <label className="grid gap-1">
      <span>{tr("Telhado")}</span>
      <StepSelect aria-label={tr("Formato do telhado")} value={b.roof} onChange={e => set({ roof: e.target.value as BuildingParams["roof"] })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {Object.entries(BUILDING_ROOFS).map(([id, label]) => <option key={id} value={id}>{tr(label)}</option>)}
      </StepSelect>
    </label>
    <div className="grid gap-field">
      <PatioRange label={tr("Andares")} min={1} max={2} value={b.storeys} onChange={storeys => set({ storeys }, "building-storeys")} />
      <PatioRange label={tr("Colunas")} min={BUILDING_COLUMNS.min} max={BUILDING_COLUMNS.max} value={b.columns} onChange={columns => set({ columns, doors: Math.min(b.doors, columns - 1) }, "building-columns")} />
      <PatioRange label={tr("Portas")} min={0} max={bays} value={Math.min(b.doors, bays)} onChange={doors => set({ doors }, "building-doors")} />
      <PatioRange label={tr("Lanternas")} min={BUILDING_LANTERNS.min} max={BUILDING_LANTERNS.max} value={b.lanterns} onChange={lanterns => set({ lanterns }, "building-lanterns")} />
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" checked={b.ridge} onChange={e => set({ ridge: e.target.checked })} />{b.roof === "pyramid" ? tr("Ponta dourada") : tr("Cumeeira com dragões")}</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={b.plaque} onChange={e => set({ plaque: e.target.checked })} />{tr("Placa")}</label>
    <label className="flex items-center gap-2" title={tr("Desbotado na névoa do fundo; os telhados deixam de ser pisos")}><input type="checkbox" checked={b.haze} onChange={e => set({ haze: e.target.checked })} />{tr("Na névoa")}</label>
  </>
}

// a Chão's biome or a Parede's style, and how its outline is edited
function SurfaceFields({ el, surface, onChange }: { el: LayoutElement; surface: SurfaceParams; onChange: (surface: SurfaceParams) => void }) {
  const tr = useT()
  const ground = el.kind === "ground"
  const isIsland = ground && surface.style === "island"
  return <>
    <div className="grid h-28 shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b110e] p-2" aria-label={tr("Prévia")}>
      <div className="relative" style={{ height: 96, aspectRatio: `${el.w} / ${el.h}`, maxWidth: "100%" }}><ElementArt el={el} /></div>
    </div>
    <label className="grid gap-1">
      <span>{ground ? tr("Bioma") : tr("Tipo de parede")}</span>
      <StepSelect aria-label={ground ? tr("Bioma do chão") : tr("Tipo de parede")} value={surface.style} onChange={e => {
        const nextStyle = e.target.value as SurfaceParams["style"]
        if (nextStyle === "island") {
          onChange({ ...surface, style: nextStyle, waterfall: surface.waterfall ?? true, banners: surface.banners ?? true, floatRocks: surface.floatRocks ?? true })
        } else {
          onChange({ style: nextStyle, points: surface.points })
        }
      }} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {surfaceStyles(ground ? "ground" : "wall").map(style => <option key={style} value={style}>{tr(SURFACE_STYLE_LABELS[style])}</option>)}
      </StepSelect>
    </label>
    {isIsland && (
      <div className="grid gap-field">
        <label className="flex items-center justify-between gap-3">
          <span>{tr("Cachoeira")}</span>
          <input type="checkbox" checked={surface.waterfall !== false} onChange={e => onChange({ ...surface, waterfall: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>{tr("Flâmulas")}</span>
          <input type="checkbox" checked={surface.banners !== false} onChange={e => onChange({ ...surface, banners: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>{tr("Pedras flutuantes")}</span>
          <input type="checkbox" checked={surface.floatRocks !== false} onChange={e => onChange({ ...surface, floatRocks: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        <button type="button" onClick={() => onChange({ ...surface, points: ISLAND_SHAPE.map(p => [...p]) })} className="h-8 rounded-md border border-white/15 bg-[#0b110e] px-2 text-xs hover:border-primary hover:text-white">
          {tr("Aplicar forma de ilha")}
        </button>
      </div>
    )}
    {surface.style === "cobbles" && <label className="flex items-center justify-between gap-3">
      <span>{tr("Trilhos de bonde")}</span>
      <input type="checkbox" checked={!!surface.rails} onChange={e => onChange({ ...surface, rails: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>}
    <p className="text-[#93a79a]">{tr("Contorno com {n} pontos, em volta do objeto inteiro. Com ele selecionado, clique numa linha da borda para criar um ponto, arraste os pontos e dê dois cliques num ponto para removê-lo (mínimo 3). O contorno é o desenho e a colisão; “Objeto duro” fica em Camada e colisões.", { n: surface.points.length })}</p>
  </>
}

// a Catavento solar: blades, speed, blade tint and tower material
function OperaFields({ opera, onChange, onEnd }: { opera: OperaParams; onChange: (o: OperaParams, step: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const range = (key: keyof OperaParams, label: string, step: number, unit = "") => <PatioRange label={tr(label)} min={OPERA_LIMITS[key][0]} max={OPERA_LIMITS[key][1]} step={step} value={opera[key]} display={`${opera[key]}${unit}`} onChange={v => onChange({ ...opera, [key]: v }, `opera-${key}`)} onEnd={onEnd} />
  return <div className="grid gap-field">
    {range("seats", msg("Lugares por fileira"), 1)}
    {range("street", msg("Rua com zumbis"), 100, " px")}
    {range("square", msg("Praça sem zumbis"), 100, " px")}
    {range("piks", msg("Piks no final"), 100)}
  </div>
}

function FactoryFields({ factory, onChange, onEnd }: { factory: FactoryParams; onChange: (o: FactoryParams, step: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const range = (key: keyof FactoryParams, label: string, step: number, unit = "") => <PatioRange label={tr(label)} min={FACTORY_LIMITS[key][0]} max={FACTORY_LIMITS[key][1]} step={step} value={factory[key]} display={`${factory[key]}${unit}`} onChange={v => onChange({ ...factory, [key]: v }, `factory-${key}`)} onEnd={onEnd} />
  return <div className="grid gap-field">
    {range("time", msg("Tempo até a prensa"), 5, " s")}
    {range("pull", msg("Força das esteiras"), 5, " px/s")}
    {range("zombies", msg("Máximo de zumbis"), 1)}
    {range("piks", msg("Piks no final"), 100)}
  </div>
}

function WindmillFields({ windmill: wm, onChange, onEnd }: { windmill: WindmillParams; onChange: (wm: WindmillParams, step?: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const set = (patch: Partial<WindmillParams>, step?: string) => onChange({ ...wm, ...patch }, step)
  return <div className="grid gap-field">
    <div className="grid h-32 shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b110e] p-2" aria-label={tr("Prévia")}>
      <div className="relative h-28 w-24"><WindmillArt windmill={wm} /></div>
    </div>
    <label className="grid gap-1">
      <span>{tr("Cor das pás")}</span>
      <StepSelect aria-label={tr("Cor das pás")} value={wm.bladeStyle} onChange={e => set({ bladeStyle: e.target.value as WindmillBladeStyle })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {WINDMILL_BLADE_STYLES.map(s => <option key={s} value={s}>{tr(WINDMILL_BLADE_LABELS[s])}</option>)}
      </StepSelect>
    </label>
    <label className="grid gap-1">
      <span>{tr("Torre")}</span>
      <StepSelect aria-label={tr("Material da torre")} value={wm.towerStyle} onChange={e => set({ towerStyle: e.target.value as WindmillTowerStyle })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {WINDMILL_TOWER_STYLES.map(s => <option key={s} value={s}>{tr(WINDMILL_TOWER_LABELS[s])}</option>)}
      </StepSelect>
    </label>
    <PatioRange label={tr("Pás")} min={WINDMILL_LIMITS.blades.min} max={WINDMILL_LIMITS.blades.max} step={WINDMILL_LIMITS.blades.step} value={wm.blades} onChange={blades => set({ blades }, "wm-blades")} onEnd={onEnd} />
    <PatioRange
      label={tr("Velocidade")}
      min={WINDMILL_LIMITS.speed.min}
      max={WINDMILL_LIMITS.speed.max}
      step={WINDMILL_LIMITS.speed.step}
      value={wm.speed}
      display={wm.speed === 0 ? tr("Parado") : `${wm.speed > 0 ? "+" : ""}${wm.speed}°/s`}
      onChange={speed => set({ speed }, "wm-speed")}
      onEnd={onEnd}
    />
    <label className="flex items-center justify-between gap-3">
      <span>{tr("Colisor (subir nele)")}</span>
      <input type="checkbox" checked={wm.collider} onChange={e => set({ collider: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
  </div>
}

// a Galo dos ventos: its metal and its pinwheel; the preview has a wind of its own
function WindVaneFields({ vane, onChange, onEnd }: { vane: WindVaneParams; onChange: (vane: WindVaneParams, step?: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const set = (patch: Partial<WindVaneParams>, step?: string) => onChange({ ...vane, ...patch }, step)
  return <div className="grid gap-field">
    <div className="grid h-44 shrink-0 place-items-center rounded-md border border-white/10 bg-[#8fb4c9] p-2" aria-label={tr("Prévia")}>
      <div className="relative h-40 w-24"><WindVaneArt vane={vane} w={96} h={160} sample /></div>
    </div>
    <label className="grid gap-1">
      <span>{tr("Metal do galo")}</span>
      <StepSelect aria-label={tr("Metal do galo")} value={vane.metal} onChange={e => set({ metal: e.target.value as VaneMetal })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {VANE_METALS.map(m => <option key={m} value={m}>{tr(VANE_METAL_LABELS[m])}</option>)}
      </StepSelect>
    </label>
    <label className="flex items-center justify-between gap-3">
      <span>{tr("Exibir cata-vento")}</span>
      <input type="checkbox" checked={vane.pinwheel} onChange={e => set({ pinwheel: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
    {vane.pinwheel && <>
    <label className="grid gap-1">
      <span>{tr("Cor das pás")}</span>
      <StepSelect aria-label={tr("Cor das pás")} value={vane.wheel} onChange={e => set({ wheel: e.target.value as VaneWheel })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {VANE_WHEELS.map(m => <option key={m} value={m}>{tr(VANE_WHEEL_LABELS[m])}</option>)}
      </StepSelect>
    </label>
    <PatioRange label={tr("Pás")} min={VANE_BLADES.min} max={VANE_BLADES.max} step={VANE_BLADES.step} value={vane.blades} onChange={blades => set({ blades }, "vane-blades")} onEnd={onEnd} />
    </>}
  </div>
}

// a Farol (coastal striped lighthouse): light intensity and rotation speed
function LighthouseFields({ lighthouse: lh, onChange, onEnd }: { lighthouse: LighthouseParams; onChange: (lh: LighthouseParams, step?: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const set = (patch: Partial<LighthouseParams>, step?: string) => onChange({ ...lh, ...patch }, step)
  return <div className="grid gap-field">
    <div className="grid h-36 shrink-0 place-items-center overflow-hidden rounded-md border border-white/10 bg-gradient-to-b from-[#081326] via-[#0e1f3b] to-[#152947] p-2" aria-label={tr("Prévia")}>
      <div className="relative h-32 w-[72px]"><LighthouseArt lighthouse={lh} beamScale={0.48} /></div>
    </div>
    <PatioRange
      label={tr("Intensidade da luz")}
      min={LIGHTHOUSE_LIMITS.intensity.min}
      max={LIGHTHOUSE_LIMITS.intensity.max}
      step={LIGHTHOUSE_LIMITS.intensity.step}
      value={lh.intensity}
      display={lh.intensity === 0 ? tr("Apagado") : `${lh.intensity}%`}
      onChange={intensity => set({ intensity }, "lh-intensity")}
      onEnd={onEnd}
    />
    <PatioRange
      label={tr("Velocidade do giro")}
      min={LIGHTHOUSE_LIMITS.speed.min}
      max={LIGHTHOUSE_LIMITS.speed.max}
      step={LIGHTHOUSE_LIMITS.speed.step}
      value={lh.speed}
      display={lh.speed === 0 ? tr("Parado") : `${lh.speed > 0 ? "+" : ""}${lh.speed}°/s`}
      onChange={speed => set({ speed }, "lh-speed")}
      onEnd={onEnd}
    />
  </div>
}

// the light of a Poste de luz or of a Poste de energia's Luminária; cone: it has an opening to set
function LampLightFields({ light, cone, onChange, onEnd }: { light: LampLight; cone: boolean; onChange: (patch: Partial<LampLight>, step?: string) => void; onEnd?: () => void }) {
  const tr = useT()
  const range = (key: "intensity" | "reach" | "spread", label: string) => <PatioRange label={label} {...LAMP_LIMITS[key]} value={light[key]}
    display={key === "intensity" && light.intensity === 0 ? tr("Apagado") : `${light[key]}%`}
    changed={light[key] !== LAMP_DEFAULT[key]} onReset={() => onChange({ [key]: LAMP_DEFAULT[key] })} onChange={v => onChange({ [key]: v }, `lamp-${key}`)} onEnd={onEnd} />
  const hours = (key: "offFrom" | "offTo", label: string) => <PatioRange label={label} {...LAMP_HOUR} value={light[key]} display={hourLabel(light[key])}
    changed={light[key] !== LAMP_DEFAULT[key]} onReset={() => onChange({ [key]: LAMP_DEFAULT[key] })} onChange={v => onChange({ [key]: v }, `lamp-${key}`)} onEnd={onEnd} />
  return <>
    {range("intensity", tr("Intensidade da luz"))}
    {range("reach", tr("Alcance da luz"))}
    {cone && range("spread", tr("Abertura da luz"))}
    <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3">
      <span>{tr("Cor da luz")}</span>
      <input type="color" value={light.color} onChange={e => onChange({ color: e.target.value }, "lamp-color")} onBlur={onEnd} className="h-7 w-10 cursor-pointer rounded bg-transparent" />
    </label>
    <label className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={tr("Segue a hora do céu do Pátio.")}>
      <span>{tr("Apagar durante o dia")}</span>
      <input type="checkbox" checked={light.auto} onChange={e => onChange({ auto: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
    {light.auto && hours("offFrom", tr("Apaga às"))}
    {light.auto && hours("offTo", tr("Acende às"))}
  </>
}

// a Poste de luz: its cover (picked by its own drawing) and its light
function StreetLampFields({ lamp, onChange, onEnd }: { lamp: StreetLampParams; onChange: (lamp: StreetLampParams, step?: string) => void; onEnd?: () => void }) {
  const tr = useT()
  return <div className="grid gap-field">
    <div role="radiogroup" aria-label={tr("Cobertura")} className="grid grid-cols-4 gap-1">
      {LAMP_COVERS.map(cover => <button key={cover} type="button" role="radio" aria-checked={lamp.cover === cover} aria-label={tr(LAMP_COVER_LABELS[cover])} title={tr(LAMP_COVER_LABELS[cover])}
        onClick={() => onChange({ ...lamp, cover })}
        className={cn("relative flex h-28 items-end justify-center overflow-hidden rounded-md border bg-gradient-to-b from-[#081326] to-[#152947] pb-2", lamp.cover === cover ? "border-primary" : "border-white/10 hover:border-white/40")}>
        <span className="relative block" style={{ width: 27, height: 86 }}><StreetLampArt lamp={{ ...lamp, cover }} w={27} h={86} /></span>
      </button>)}
    </div>
    <LampLightFields light={lamp} cone={lamp.cover !== "globe"} onEnd={onEnd} onChange={(patch, step) => onChange({ ...lamp, ...patch }, step)} />
  </div>
}

// ---------- the palette: drag an element onto the Pátio ----------
// (`kit`: a lobby or a base of the match, many elements in one drag; `hint`: what the card's title says)
type Entry = { key: string; kind: ElementKind; label: string; params?: ElementParams; size?: { w: number; h: number }; fmt?: [string, Record<string, string>]; kit?: MatchKit; hint?: string }
const pf = (key: string, vars: Record<string, string>): [string, Record<string, string>] => [key, vars]
// a palette card's name in the current language: composed ones translate their parts, then the sentence
const entryLabel = (entry: Entry, tr: (key: string, vars?: Record<string, string | number>) => string) =>
  entry.fmt ? tr(entry.fmt[0], Object.fromEntries(Object.entries(entry.fmt[1]).map(([k, v]) => [k, k === "rarity" ? tr(v).toLowerCase() : tr(v)]))) : tr(entry.label)
const DOME_ENTRY: Entry = { key: "dome", kind: "dome", label: ELEMENT_DEFS.dome.label }
const ENTRIES: { group: string; items: Entry[] }[] = [
  { group: msg("Portais"), items: [{ key: "portal", kind: "portal", label: msg("Par de portais") }, { key: "portal-patio", kind: "portal", label: msg("Portal para outro Pátio"), params: { portalPairId: "", portalTarget: "" } }, { key: "spawn", kind: "spawn", label: ELEMENT_DEFS.spawn.label }] },
  { group: msg("Plataformas"), items: (["platform", "terrace", "balustrade", "pillar", "trampoline"] as const).map(k => ({ key: k, kind: k, label: ELEMENT_DEFS[k].label })) },
  { group: msg("Chãos e paredes"), items: [
    ...GROUND_BIOMES.map(style => ({ key: `ground-${style}`, kind: "ground" as ElementKind, label: `Chão · ${SURFACE_STYLE_LABELS[style]}`, fmt: pf("Chão · {style}", { style: SURFACE_STYLE_LABELS[style] }), params: { surface: defaultSurface("ground", style) }, ...(style === "island" ? { size: { ...ISLAND_DEFAULT_SIZE } } : {}) })),
    ...WALL_STYLES.map(style => ({ key: `wall-${style}`, kind: "wall" as ElementKind, label: `Parede · ${SURFACE_STYLE_LABELS[style]}`, fmt: pf("Parede · {style}", { style: SURFACE_STYLE_LABELS[style] }), params: { surface: defaultSurface("wall", style) } })),
  ] },
  { group: msg("Cenário"), items: [
    { key: "windmill", kind: "windmill", label: ELEMENT_DEFS.windmill.label },
    { key: "windvane", kind: "windvane", label: ELEMENT_DEFS.windvane.label },
    { key: "opera", kind: "opera", label: ELEMENT_DEFS.opera.label },
    { key: "factory", kind: "factory", label: ELEMENT_DEFS.factory.label },
    { key: "fretboard", kind: "fretboard", label: ELEMENT_DEFS.fretboard.label },
    { key: "lighthouse", kind: "lighthouse", label: ELEMENT_DEFS.lighthouse.label },
  ] },
  { group: msg("Iluminação"), items: LAMP_COVERS.map(cover => ({ key: `lamp-${cover}`, kind: "streetlamp" as ElementKind, label: `Poste de luz · ${LAMP_COVER_LABELS[cover]}`, fmt: pf(msg("Poste de luz · {model}"), { model: LAMP_COVER_LABELS[cover] }), params: { streetlamp: defaultStreetLamp(cover) } })) },
  { group: msg("Energia"), items: [...POLE_MODELS, ...TOWER_MODELS].map(id => {
    const m = POWER_MODELS[id]
    return { key: `power-${id}`, kind: m.kind as ElementKind, label: `${m.kind === "pole" ? "Poste" : "Torre"} · ${m.label}`, fmt: pf(m.kind === "pole" ? "Poste · {model}" : "Torre · {model}", { model: m.label }), params: { power: { ...defaultPower(m.kind), model: id, links: [] } } }
  }) },
  { group: msg("Alvos"), items: [{ key: "dummy", kind: "dummy", label: ELEMENT_DEFS.dummy.label }] },
  { group: msg("Treino"), items: [
    { key: "chalkboard", kind: "chalkboard", label: ELEMENT_DEFS.chalkboard.label },
    { key: "text", kind: "chalkboard", label: msg("Texto"), params: { chalkboard: defaultChalkboard(false) } },
  ] },
  { group: msg("Jogos musicais"), items: LESSON_IDS.map(id => ({ key: `lesson-${id}`, kind: "lesson" as ElementKind, label: LESSONS[id].label, params: { lesson: defaultLesson(id) }, size: LESSONS[id].size })) },
  { group: msg("Jogos"), items: [{ key: "chesstable", kind: "chesstable", label: ELEMENT_DEFS.chesstable.label }] },
  { group: msg("Almas"), items: [{ key: "goldbird", kind: "goldbird", label: ELEMENT_DEFS.goldbird.label }] },
  { group: msg("Personagens"), items: [{ key: "npc", kind: "npc", label: ELEMENT_DEFS.npc.label }] },
  { group: msg("Veículos"), items: [{ key: "tractor", kind: "tractor", label: ELEMENT_DEFS.tractor.label }] },
  { group: msg("Parquinho"), items: (["swing", "seesaw", "slide", "monkeybars", "starflyer", "ferriswheel", "rollercoaster"] as const).map(kind => ({ key: kind, kind, label: ELEMENT_DEFS[kind].label })) },
  { group: msg("Futebol"), items: (["court", "ball"] as const).map(kind => ({ key: kind, kind, label: ELEMENT_DEFS[kind].label })) },
  { group: msg("Sítio"), items: [
    { key: "coop", kind: "coop", label: ELEMENT_DEFS.coop.label },
    ...FARM_PROPS.map(style => ({ key: `farm-${style}`, kind: "farmprop" as ElementKind, label: FARM_PROP_LABELS[style], params: { farmProp: defaultFarmProp(style) }, size: FARM_PROP_SIZE[style] })),
  ] },
  { group: msg("Efeitos"), items: [{ key: "firework", kind: "firework", label: ELEMENT_DEFS.firework.label }, { key: "pill-red", kind: "matrixpill", label: msg("Pílula vermelha"), params: { matrixPill: defaultMatrixPill("red") } }, { key: "pill-blue", kind: "matrixpill", label: msg("Pílula azul"), params: { matrixPill: defaultMatrixPill("blue") } }] },
  { group: msg("Partida"), items: (["matchmanager", "matchbutton", "teamsign", "soulnest"] as const).map(kind => ({ key: kind, kind, label: ELEMENT_DEFS[kind].label })) },
  { group: msg("Lobbies e bases prontos"), items: [
    ...LOBBY_KITS.map(kit => ({ key: `kit-${kit}`, kind: "matchmanager" as ElementKind, label: LOBBY_KIT_DEFS[kit].label, kit, hint: LOBBY_KIT_DEFS[kit].hint })),
    ...BASE_KITS.map((kit, i) => ({ key: `kit-${kit}`, kind: "spawn" as ElementKind, label: `Base do time ${MATCH_TEAMS[i].name}`, fmt: pf(BASE_KIT_LABEL, { team: MATCH_TEAMS[i].name }), kit, hint: BASE_KIT_HINT })),
  ] },
  { group: msg("Música"), items: (["zone", "lanes", "gong", "jukebox", "vitrola", "resetstone", "miracao", "pedalharp", "drumkit", "grandpiano", "clavemusicum"] as const).map(k => ({ key: k, kind: k, label: ELEMENT_DEFS[k].label })) },
  // the Templo do Gongo's pieces: its halls and its gong
  { group: msg("Templo"), items: [
    { key: "building-hall", kind: "building", label: msg("Prédio: salão"), params: { building: defaultBuilding() } },
    { key: "building-pavilion", kind: "building", label: msg("Prédio: pavilhão"), params: { building: { ...defaultBuilding(), roof: "pyramid", columns: 5, doors: 4 } }, size: { w: 400, h: 395 } },
    { key: "gong-temple", kind: "gong", label: msg("Gongo do Templo"), params: { gong: { ...defaultGong(), temple: true } } },
  ] },
  { group: msg("Botões da horda"), items: HORDE_BUTTONS.map(a => ({ key: `btn-${a}`, kind: "button" as ElementKind, label: HORDE_BUTTON_LABELS[a], params: { action: a } })) },
  { group: msg("Grade de blocos"), items: [{ key: "mineactivator", kind: "mineactivator" as ElementKind, label: ELEMENT_DEFS.mineactivator.label }] },
  { group: msg("Baús"), items: CHEST_RARITIES.map(r => ({ key: `chest-${r.value}`, kind: "chest" as ElementKind, label: `Baú ${r.label.toLowerCase()}`, fmt: pf("Baú {rarity}", { rarity: r.label }), params: { chest: defaultChest(r.value) } })) },
]

// the Itens tab: what a player picks up, each card a suporte with the item (or, the Piks, a loose bolo), also dragged
// into a Baú; the Elementos tab keeps the rest
const rackEntry = (id: ItemId): Entry => ({ key: `rack-${id}`, kind: "rack", label: DEFAULT_ITEMS[id].name, params: { item: id } })
const ITEM_ENTRIES: { group: string; items: Entry[] }[] = [
  { group: msg("Esportivos"), items: SPORTS_IDS.map(rackEntry) },
  { group: msg("Armas"), items: WEAPON_IDS.map(rackEntry) },
  { group: msg("Instrumentos"), items: INSTRUMENT_IDS.map(rackEntry) },
  { group: msg("Habilidades especiais"), items: CONSUMABLE_IDS.map(rackEntry) },
  { group: msg("Magia"), items: MAGIC_IDS.map(rackEntry) },
  { group: msg("Chaves"), items: KEY_IDS.map(rackEntry) },
  { group: msg("Grade de blocos"), items: MINE_ITEM_IDS.map(rackEntry) },
  { group: msg("Gaiolas"), items: CAGE_IDS.map(rackEntry) },
  { group: msg("Dinheiro"), items: [{ key: "loose-piks", kind: "loose" as ElementKind, label: DEFAULT_ITEMS.piks.name, params: { item: "piks" as ItemId, piks: PIKS_REWARD.loose } }, { key: "loose-goldegg", kind: "loose" as ElementKind, label: DEFAULT_ITEMS.goldegg.name, params: { item: "goldegg" as ItemId } }] },
]

function Thumb({ entry }: { entry: Entry }) {
  const d = ELEMENT_DEFS[entry.kind]
  if (entry.kit) return <KitThumb kit={entry.kit} />
  // the item's own art (an SVG fragment in its box; the instruments are drawings placed inside it)
  const item = entry.kind === "rack" || entry.kind === "loose" ? entry.params?.item : undefined
  if (item && ITEM_SVG[item] && ITEM_BOX[item]) {
    return <svg aria-hidden="true" viewBox={ITEM_BOX[item]!.join(" ")} className="h-8 w-12" preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: ITEM_SVG[item]! }} />
  }
  if (entry.kind === "dummy") return <span className="relative block h-9 w-6"><span className="absolute inset-x-0 top-0 h-6 rounded-md bg-[#d9cfb8]" /><span className="absolute left-1/2 top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#d6453d] bg-[#f4f1e8]" /><span className="absolute bottom-0 left-1/2 h-3 w-1 -translate-x-1/2 bg-[#5b4630]" /></span>
  if (entry.kind === "zone") return <span className="flex h-7 w-10 items-center justify-center rounded-md border-2 border-dashed border-[#7b8cff] bg-[#7b8cff]/20 text-[13px] text-[#7b8cff]">♫</span>
  if (entry.kind === "gong") return <span aria-hidden="true" className="relative block h-8 w-9"><span className="absolute inset-x-0 top-0 h-1 rounded-sm bg-[#b3261e]" /><span className="absolute bottom-0 left-0.5 top-0 w-1 bg-[#8d1b14]" /><span className="absolute bottom-0 right-0.5 top-0 w-1 bg-[#8d1b14]" /><span className="absolute left-1/2 top-2 h-5 w-5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#f2c46d,#c58b2e_55%,#7a4f12)]" /></span>
  if (entry.kind === "dome") return <span className="relative block h-9" style={{ aspectRatio: `${d.w} / ${d.h}` }}><ElementArt el={{ kind: "dome", params: {}, w: d.w, h: d.h }} /></span>
  if (entry.kind === "building") { const s = entry.size ?? ELEMENT_DEFS.building; return <span className="relative block h-9" style={{ aspectRatio: `${s.w} / ${s.h}` }}><BuildingArt building={entry.params?.building ?? defaultBuilding()} w={s.w} h={s.h} /></span> }
  if (entry.kind === "factory") return <span className="relative block h-5 w-14"><FactoryArt /></span>
  if (entry.kind === "fretboard") return <FretboardThumb />
  if (entry.kind === "lesson") return <LessonThumb game={entry.params?.lesson?.game ?? "clave"} />
  if (entry.kind === "opera") return <span className="relative block h-5 w-14"><OperaArt /></span>
  if (entry.kind === "windmill") return <span className="relative block h-9 w-8"><WindmillArt windmill={entry.params?.windmill ?? defaultWindmill()} still /></span>
  if (entry.kind === "windvane") return <span className="relative block h-11 w-7"><WindVaneArt vane={entry.params?.windvane ?? defaultWindVane()} w={28} h={44} /></span>
  if (entry.kind === "lighthouse") return <span className="relative flex h-9 w-11 items-end justify-center overflow-hidden"><span className="relative block h-9 w-5"><LighthouseArt lighthouse={entry.params?.lighthouse ?? defaultLighthouse()} still beamScale={0.28} /></span></span>
  if (entry.kind === "streetlamp") return <span className="relative flex h-11 w-12 items-end justify-center overflow-hidden"><span className="relative block" style={{ width: 16, height: 42 }}><StreetLampArt lamp={entry.params?.streetlamp ?? defaultStreetLamp()} w={16} h={42} /></span></span>
  if (entry.kind === "ground" && entry.params?.surface?.style === "island") {
    const s = entry.size ?? ISLAND_DEFAULT_SIZE
    return <span className="relative block h-9" style={{ aspectRatio: `${s.w} / ${s.h}` }}><ElementArt el={{ kind: "ground", params: entry.params, w: s.w, h: s.h }} editing /></span>
  }
  if (entry.kind === "miracao") return <span aria-hidden="true" className="relative block h-9 w-7"><span className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 bg-[conic-gradient(#ff4d6d,#ffd166,#7bd88f,#4cc9f0,#c77dff,#ff4d6d)] [image-rendering:pixelated]" /><span className="absolute bottom-1 left-1/2 h-3 w-2 -translate-x-1/2 rounded-t-full bg-[#ffb347]" /><span className="absolute inset-x-0.5 bottom-0 h-1.5 rounded-full bg-[#4a3f52]" /></span>
  if (entry.kind === "resetstone") return <span aria-hidden="true" className="relative block h-9 w-7"><span className="absolute inset-x-1 bottom-1 top-0 rounded-t-full bg-[#7c8892]" /><span className="absolute left-1/2 top-2.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#7bdff2]" /><span className="absolute inset-x-0 bottom-0 h-1.5 rounded-sm bg-[#6f695f]" /></span>
  if (entry.kind === "mineactivator") return <span aria-hidden="true" className="relative mx-auto block h-8 w-8 border-2 border-b-black/40 border-l-white/60 border-r-black/40 border-t-white/60 bg-[radial-gradient(circle,#ff8a6a,#e0141c_60%,#8e0a12)] shadow-[0_0_8px_#ff2a1a]"><span className="absolute inset-[7px] rounded-full bg-[radial-gradient(circle_at_32%_30%,#f4f4f4,#34373c_45%,#16181b)]" /></span>
  if (entry.kind === "jukebox") return <span aria-hidden="true" className="relative block h-9 w-6 rounded-t-full border-2 border-[#39ff88] bg-[#0f2a1e]"><span className="absolute inset-x-1 top-2 h-2 rounded-sm bg-[#7b8cff]" /><span className="absolute inset-x-1 bottom-1 h-3 rounded-sm bg-[repeating-linear-gradient(45deg,#ff4d6d_0_2px,#ffd166_2px_4px)]" /></span>
  if (entry.kind === "vitrola") return <VitrolaThumb />
  if (entry.kind === "pedalharp") return <HarpThumb />
  if (entry.kind === "drumkit") return <DrumKitThumb />
  if (entry.kind === "grandpiano") return <GrandPianoThumb />
  if (entry.kind === "clavemusicum") return <ClavemusicumThumb />
  if (entry.kind === "chest") return <ChestThumb rarity={entry.params?.chest?.rarity ?? "simple"} />
  if (entry.kind === "spawn") return <span aria-hidden="true" className="relative mt-2 grid h-7 w-7 place-items-center"><PortalOutline look={entry.params?.portalLook} className="border-2 shadow-[0_0_6px_#408cff]" /><span className="relative h-2 w-2 rounded-full bg-[#ffd166]" /></span>
  if (entry.kind === "chalkboard" && entry.params?.chalkboard?.frame === false) return <span aria-hidden="true" className="flex h-7 w-11 items-center justify-center font-bold text-[15px] tracking-tight text-[#f4f1e6]">Aa</span>
  if (entry.kind === "chalkboard") return <span aria-hidden="true" className="block h-7 w-11 rounded-[3px] border-[3px] border-[#7a4f27] bg-[#2f5b3f]" />
  if (entry.kind === "goldbird") return <GoldBirdThumb />
  if (entry.kind === "matrixpill") return <MatrixPillThumb color={entry.params?.matrixPill?.color ?? "red"} />
  if (entry.kind === "npc") return <NpcThumb />
  if (entry.kind === "tractor") return <TractorThumb />
  if (entry.kind === "court") return <CourtThumb />
  if (entry.kind === "ball") return <BallThumb />
  if (entry.kind === "coop") return <CoopThumb />
  if (entry.kind === "farmprop") return <FarmPropThumb prop={entry.params?.farmProp ?? defaultFarmProp()} />
  if (entry.kind === "swing") return <SwingThumb />
  if (entry.kind === "seesaw") return <SeesawThumb />
  if (entry.kind === "slide") return <SlideThumb />
  if (entry.kind === "monkeybars") return <MonkeyBarsThumb />
  if (entry.kind === "starflyer") return <StarFlyerThumb />
  if (entry.kind === "ferriswheel") return <FerrisThumb />
  if (entry.kind === "rollercoaster") return <CoasterThumb />
  if (entry.kind === "firework") return <FireworkThumb />
  if (entry.kind === "matchmanager" || entry.kind === "matchbutton" || entry.kind === "teamsign" || entry.kind === "soulnest") return <MatchThumb kind={entry.kind} />
  if (entry.kind === "chesstable") return <span aria-hidden="true" className="relative block h-8 w-12">
    <span className="absolute left-[10px] right-[10px] top-[9px] h-1 bg-[repeating-linear-gradient(90deg,#e9dcc4_0_3px,#3b2b22_3px_6px)]" />
    <span className="absolute left-[8px] right-[8px] top-[13px] h-1.5 rounded-sm bg-[#8d5a36]" />
    <span className="absolute bottom-0 left-[11px] top-[18px] w-1 bg-[#43271a]" /><span className="absolute bottom-0 right-[11px] top-[18px] w-1 bg-[#43271a]" />
    <span className="absolute bottom-0 left-0 h-3 w-[7px] rounded-t-sm border-t-[3px] border-[#b8323a] bg-[#6b4226]" /><span className="absolute bottom-0 right-0 h-3 w-[7px] rounded-t-sm border-t-[3px] border-[#b8323a] bg-[#6b4226]" />
  </span>
  // the Mureta com cerca draws in its own units (posts, floor, wall): drawn at its size, scaled down into the card
  if (entry.kind === "balustrade") { const k = Math.min(48 / d.w, 34 / d.h); return <span className="relative block" style={{ width: d.w * k, height: d.h * k }}><BalustradeArt balustrade={{ courtyard: false }} w={d.w} h={d.h} /></span> }
  if (entry.kind === "button") return <HordeButtonThumb action={entry.params?.action ?? "aliens"} />
  const m = entry.params?.power ? POWER_MODELS[entry.params.power.model] : null
  const w = m?.w ?? d.w, h = m?.h ?? d.h
  const k = Math.min(48 / w, (m ? 44 : 34) / h)
  // the postes and torres take the sky's silhouette colour: light here, on the dark card
  return <span className="relative block" style={{ width: w * k, height: h * k, ...(m ? { ["--patio-sil" as string]: "#dfe8df" } : {}) }}><ElementArt el={{ kind: entry.kind, params: previewParams(entry), w: w * k, h: h * k }} editing /></span>
}

// a horde button on its card, as it stands in the Pátio (drawButton in draw/creatures.ts): the post, the dark base
// and the cap, red for the ones that call a horde, blue for the ones that set it up
function HordeButtonThumb({ action }: { action: HordeButton }) {
  const cap = action === "aliens" || action === "zombies" ? "#d6453d" : "#4cc9f0"
  return (
    <svg aria-hidden="true" viewBox="-25 -11 50 54" className="h-9 w-8">
      <rect x="-4" y="14" width="8" height="29" fill="#3a3f4a" />
      <ellipse cx="0" cy="6" rx="24" ry="12" fill="#23262d" />
      <rect x="-19" y="0" width="38" height="6" fill={cap} />
      <ellipse cx="0" cy="0" rx="19" ry="10" fill={cap} />
      <ellipse cx="0" cy="6" rx="19" ry="4" fill={cap} />
    </svg>
  )
}

// the Vitrola toca-discos on its card: the wooden case, the black record and the golden horn on its neck
function VitrolaThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className="h-9 w-9">
      <path d="M24 22 C30 17 30 11 23 9" stroke="#b9741f" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M23 9 L12 3 C5 4 2 10 6 16 Z" fill="#e9a93c" stroke="#f6cf6b" strokeWidth="0.8" />
      <path d="M21 9.5 L8 6 M21 9.5 L5 11 M21 9.5 L9 15" stroke="#8a4f14" strokeWidth="0.7" />
      <rect x="6" y="23" width="24" height="10" rx="1" fill="#8a5130" />
      <rect x="10" y="25" width="16" height="6" fill="#5e3219" />
      <ellipse cx="18" cy="23" rx="12" ry="3" fill="#4a2611" />
      <ellipse cx="17" cy="22.6" rx="8.5" ry="2" fill="#16161a" />
      <ellipse cx="17" cy="22.6" rx="2" ry="0.6" fill="#e8582f" />
      <path d="M30 28 L33 28 L33 31" stroke="#e7b94a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  )
}

// the Harpa on its card: the column, the curved neck, the soundboard and a few strings
function HarpThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 30 36" className="h-9 w-8">
      <path d="M22 4 L22 33" stroke="#d9a441" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M22 5 C14 1 9 6 5 12" stroke="#d9a441" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M5 12 L19 33" stroke="#b07d2a" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M18 6 L18 29 M14 6 L14 24 M10 8 L10 19" stroke="#f4ecd8" strokeWidth="0.8" fill="none" />
      <path d="M16 5 L16 27" stroke="#ff4d4d" strokeWidth="0.8" fill="none" /><path d="M12 6 L12 22" stroke="#3f6dff" strokeWidth="0.8" fill="none" />
      <path d="M17 33 L25 33" stroke="#b07d2a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

// the Bateria on its card: the bass drum, a tom, the snare and two cymbals
function DrumKitThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 32" className="h-8 w-10">
      <path d="M6 30 L6 9 M34 30 L34 6" stroke="#9aa0a8" strokeWidth="1.2" fill="none" />
      <ellipse cx="6" cy="9" rx="6" ry="1.6" fill="#e3b23c" /><ellipse cx="34" cy="6" rx="6" ry="1.6" fill="#e3b23c" />
      <rect x="15" y="6" width="10" height="7" rx="1.5" fill="#4f8fc0" />
      <circle cx="20" cy="22" r="9" fill="#c8553d" stroke="#e9e4d8" strokeWidth="1.6" />
      <rect x="1" y="17" width="9" height="4" rx="1" fill="#e9e4d8" /><path d="M5.5 21 L5.5 30" stroke="#9aa0a8" strokeWidth="1.2" />
    </svg>
  )
}

// the Piano de cauda on its card: the black case with its lid open, the keys and three legs
function GrandPianoThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 32" className="h-8 w-10">
      <path d="M8 17 L33 6 L34 8 L10 18 Z" fill="#2c2c33" />
      <path d="M4 18 L32 18 Q38 18 38 21 Q38 24 32 24 L4 24 Z" fill="#16161a" />
      <rect x="2" y="17" width="5" height="2" fill="#f2ecdc" />
      <path d="M7 24 L7 31 M27 24 L27 31 M35 24 L35 30" stroke="#16161a" strokeWidth="1.8" />
      <path d="M26 18 L30 9" stroke="#d4a84a" strokeWidth="0.8" />
    </svg>
  )
}

// the Clavemusicum on its card: the long wooden case with its painted lid open, the stepped keys and the turned legs
function ClavemusicumThumb() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 32" className="h-8 w-10">
      <path d="M9 17 L35 17 L34 5 L12 5 Z" fill="#7fb3c8" stroke="#e0b354" strokeWidth="1" />
      <path d="M9.5 16.5 Q18 10 24 14 Q30 10 34.5 14 L34.6 16.5 Z" fill="#6f8a56" />
      <path d="M5 17 L35 17 L38 19 L38 22 L35 23 L5 23 Z" fill="#b9854c" />
      <path d="M8 20 L33 20" stroke="#e0b354" strokeWidth="0.8" />
      <rect x="1.5" y="19" width="4" height="2" fill="#f1ead8" />
      <path d="M8 23 L8 31 M21 23 L21 31 M34 23 L34 31" stroke="#5b3a22" strokeWidth="2" />
    </svg>
  )
}

// a Baú on its card: the chest in the glow of its rarity
function ChestThumb({ rarity }: { rarity: ChestRarity }) {
  const g = CHEST_GLOW[rarity], trim = rarity === "legendary" ? "#9fd4ff" : "#e7b43a"
  return <span aria-hidden="true" className="relative block h-8 w-11" style={{ filter: `drop-shadow(0 0 ${rarity === "legendary" ? 6 : 3}px ${g.color})` }}>
    <span className="absolute inset-x-0 top-0 h-3 rounded-t-md bg-[#8a5a2b]" style={{ borderTop: `2px solid ${trim}` }} />
    <span className="absolute inset-x-0 bottom-0 top-3 bg-[#8a5a2b]" style={{ borderLeft: `3px solid ${trim}`, borderRight: `3px solid ${trim}`, borderTop: `2px solid ${trim}` }} />
    <span className="absolute left-1/2 top-2 h-2.5 w-2 -translate-x-1/2 rounded-[2px]" style={{ background: trim }} />
  </span>
}

// what a palette entry looks like before it is placed
const previewParams = (entry: Entry): ElementParams =>
  isMusicElement(entry.kind) ? defaultParams(entry.kind) : isSurfaceElement(entry.kind) || isPowerElement(entry.kind) ? { ...defaultParams(entry.kind), ...entry.params } : { seed: 4242 }

// how far around a Baú (world units) a dragged item still goes inside it
const CHEST_DROP_MARGIN = 10

// the thumbnail is where a finger drags the card from (offPaletteThumb): at least a fingertip wide, and it never scrolls
const PALETTE_THUMB = "flex min-w-11 max-w-full touch-none items-center justify-center"
const PALETTE_CARD = "flex min-h-16 cursor-grab flex-col items-center justify-center gap-1 rounded-md border border-transparent bg-transparent px-1 py-1.5 text-center text-[10px] leading-tight transition-colors hover:border-[#ffd166] hover:bg-[#0b110e] focus-visible:border-[#ffd166] focus-visible:bg-[#0b110e] active:cursor-grabbing disabled:opacity-50"

function PaletteSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return <PatioDisclosure title={title} open={open} onToggle={setOpen}>
    {open && <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,96px),1fr))] gap-1.5 px-4 pb-4">
      {children}
    </div>}
  </PatioDisclosure>
}

// docked, the panel's place: the side it is at undocks it. Floating, only the last side's button shows, and docks it there
const DOCK_SIDES: { side: DockSide; label: string; Icon: LucideIcon }[] = [
  { side: "top", label: msg("em cima"), Icon: PanelTop },
  { side: "bottom", label: msg("embaixo"), Icon: PanelBottom },
  { side: "right", label: msg("à direita"), Icon: PanelRight },
]

function Palette({ open, tab: tabState, onTab, zonesPopup, onZonesPopup, active, onActive, onAdd, onAddKit, bindHouse, bindTree, canAddScenery, hidden, draggingScenery, soundLayer, onSoundLayer, onSoundLevel, shortcuts, extraTab, floorBelow, chestAt, onInsert, onClose, undo, redo, canUndo, canRedo }: {
  /** the Modo editor's own panel is open (else only the Zonas popup is) */
  open: boolean; tab: EditorTab; onTab: SetTab; zonesPopup: boolean; onZonesPopup?: (open: boolean) => void
  active: boolean; onActive?: (on: boolean) => void
  onAdd: (el: LayoutElement) => void; onAddKit: (elements: LayoutElement[]) => void; bindHouse: (house: HouseParams) => PatioPlacementHandlers
  bindTree: (tree: TreeParams) => PatioPlacementHandlers
  canAddScenery: boolean; hidden: boolean; draggingScenery: boolean
  soundLayer: number; onSoundLayer: () => void; onSoundLevel?: (percent: number) => void
  shortcuts: PanelShortcut[]; extraTab: ExtraTab | null
  floorBelow: (x: number, y: number) => number
  chestAt: (clientX: number, clientY: number) => LayoutElement | null; onInsert: (chest: LayoutElement, item: ItemId) => void
  onClose: () => void; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean
}) {
  const tr = useT()
  const [housePreviews] = useState(() => (Object.keys(HOUSE_STYLE_LABELS) as HouseStyle[]).map(style => randomHouse(style).house))
  const [treePreviews] = useState(() => (Object.keys(TREE_STYLES) as TreeParams["style"][]).map(style => randomTree(style)))
  const [drag, setDrag] = useState<{ entry: Entry; x: number; y: number; pointer: number } | null>(null)
  // the tabs: with the editing on, the chosen one shows below them (Elementos and Itens: their cards; the others: their
  // panel in place, the floating one closed); with it off, the cards of Elementos or Itens always show and the other
  // tabs work as the header's buttons (unless a shortcut of the header asked for its tab: `held`)
  const tab = tabState.key
  const inTabs = active || !!tabState.held
  // the editing turned on: its tabs are the usual ones from here on
  useEffect(() => { if (active) onTab(t => (t.held ? { key: t.key } : t)) }, [active, onTab])
  const current = inTabs ? shortcuts.find(t => t.key === tab) : undefined
  // the header opening the floating one of the tab on show: back to Elementos, so the panel is not drawn twice
  const currentFloats = !!current?.open
  useEffect(() => { if (currentFloats) onTab(ELEMENTS_TAB) }, [currentFloats, onTab])
  // an element's panel opening comes in front as its own tab; when it closes, the tab chosen before comes back
  const extraKey = extraTab?.key ?? null
  const before = useRef("elements")
  useEffect(() => {
    onTab(t => {
      if (extraKey) { if (!t.key.startsWith("x:")) before.current = t.key; return { key: extraKey } }
      return t.key.startsWith("x:") ? { key: before.current } : t
    })
  }, [extraKey, onTab])
  // another tab chosen over it, here or by the header's shortcuts, closes that panel
  const lastTab = useRef(tab)
  useEffect(() => {
    if (extraTab && lastTab.current === extraTab.key && tab !== extraTab.key) extraTab.onClose()
    lastTab.current = tab
  }, [tab])
  // Elementos or Itens: the cards on show when no other tab is (the editing off, the last of the two chosen)
  const cards = tab === "items" ? "items" : "elements"
  const shown = inTabs ? tab : cards
  const choose = (key: string) => {
    if (inTabs || key === "elements" || key === "items") {
      shortcuts.find(t => t.key === key)?.setOpen(false)
      if (key === "zones") {
        // (closing the popup may turn the layer off: it stays on here)
        if (zonesPopup) onZonesPopup?.(false)
        if (zonesPopup || soundLayer === 0) onSoundLevel?.(Math.round(soundLayer * 100) || 33)
      }
      onTab({ key, held: !active && key !== "elements" && key !== "items" })
      return
    }
    if (key === "zones") onSoundLayer()
    const t = shortcuts.find(t => t.key === key)
    t?.setOpen(!t.open)
  }
  const tabs = [
    { key: "elements", label: msg("Elementos"), heading: msg("Elementos"), title: msg("Elementos para arrastar até o Pátio"), icon: Shapes, on: shown === "elements" },
    { key: "items", label: msg("Itens"), heading: msg("Itens"), title: msg("Itens para arrastar até o Pátio ou para dentro de um Baú"), icon: Backpack, on: shown === "items" },
    { key: "zones", label: msg("Zonas"), heading: msg("Zonas"), title: msg("Mostra as zonas, a zona de cada cena, as superfícies que rebatem notas e as notas das faixas fixas"), icon: Music, on: inTabs ? tab === "zones" : soundLayer > 0 },
    ...shortcuts.map(t => ({ key: t.key, label: t.label, heading: t.heading ?? t.label, title: t.title, icon: t.icon, on: inTabs ? tab === t.key : t.open })),
    ...(extraTab ? [{ key: extraTab.key, label: extraTab.label, heading: extraTab.label, title: extraTab.label, icon: Pencil, on: tab === extraTab.key }] : []),
  ]
  const shownTab = tabs.find(t => t.key === shown)
  const start = (entry: Entry) => (e: React.PointerEvent) => {
    if (e.button !== 0 || offPaletteThumb(e)) return
    e.preventDefault(); e.stopPropagation()
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    setDrag({ entry, x: e.clientX, y: e.clientY, pointer: e.pointerId })
  }
  // an item (a rack's card) dragged over a Baú goes inside it instead of standing on a rack
  const chestUnder = (d: { entry: Entry; x: number; y: number }) => (d.entry.kind === "rack" && d.entry.params?.item ? chestAt(d.x, d.y) : null)
  const into = drag ? chestUnder(drag) : null
  const move = (e: React.PointerEvent) => { if (drag?.pointer === e.pointerId) setDrag({ ...drag, x: e.clientX, y: e.clientY }) }
  const end = (e: React.PointerEvent) => {
    if (drag?.pointer !== e.pointerId) return
    const over = document.elementsFromPoint(e.clientX, e.clientY).some(n => n.closest?.("aside, header"))
    const chest = over ? null : chestUnder({ ...drag, x: e.clientX, y: e.clientY })
    if (chest) onInsert(chest, drag.entry.params!.item!)
    else if (!over && drag.entry.kit) {
      // a lobby or a base: on the floor right under it, or (none near) where it was dropped, its foot at the pointer
      const p = screenToWorld(e.clientX, e.clientY), floor = floorBelow(p.x, p.y)
      onAddKit(matchKit(drag.entry.kit, p.x, floor - p.y <= KIT_SNAP ? floor : p.y))
    } else if (!over) {
      const p = screenToWorld(e.clientX, e.clientY)
      const el = createElement(drag.entry.kind, p.x, p.y, drag.entry.params)
      if (drag.entry.size) { el.w = drag.entry.size.w; el.h = drag.entry.size.h; el.x = p.x - el.w / 2; el.y = p.y - el.h / 2 }
      // dummies and racks stand on the floor right under where they were dropped
      if (el.kind === "dummy" || el.kind === "rack" || el.kind === "gong" || el.kind === "jukebox" || el.kind === "vitrola" || el.kind === "resetstone" || el.kind === "miracao" || el.kind === "firework" || el.kind === "chest" || el.kind === "mineactivator" || el.kind === "chesstable" || el.kind === "goldbird" || el.kind === "npc" || el.kind === "tractor" || el.kind === "court" || el.kind === "ball" || el.kind === "coop" || el.kind === "farmprop" || isPlaygroundElement(el.kind) || isMatchElement(el.kind) || isFixedKind(el.kind)) el.y = floorBelow(p.x, p.y - el.h / 2) - el.h
      if (el.kind === "dome" || el.kind === "opera" || el.kind === "factory" || el.kind === "fretboard" || el.kind === "lesson") el.y = floorBelow(p.x, p.y) - el.h
      if (el.kind === "windmill" || el.kind === "lighthouse") el.y = floorBelow(p.x, p.y) - el.h + 4
      if (el.kind === "windvane") el.y = floorBelow(p.x, p.y) - el.h + 2
      if (el.kind === "streetlamp") el.y = floorBelow(p.x, p.y) - el.h + 2
      if (el.kind === "trampoline") el.y = Math.min(el.y, WORLD_GROUND_Y - el.h)
      // postes and torres in their model's proportions, planted on the floor under where they were dropped
      if (el.params.power) {
        const m = POWER_MODELS[el.params.power.model]
        el.w = m.w; el.h = m.h; el.x = p.x - m.w / 2
        el.y = floorBelow(p.x, p.y) - m.h + 6
      }
      // a new zone starts as the next scene's, so walking in changes the music right away
      if (el.kind === "zone") el.params = { zone: defaultSoundZone(ZONES[(sceneAt(p.x) + 1) % ZONES.length]) }
      onAdd(el)
    }
    setDrag(null)
  }
  const d = drag ? ELEMENT_DEFS[drag.entry.kind] : null
  const entryCard = (entry: Entry) => (
    <button key={entry.key} type="button" title={entry.hint ? tr(entry.hint) : tr("Arraste para o Pátio: {label}", { label: entryLabel(entry, tr) })} className={PALETTE_CARD}
      onPointerDown={start(entry)} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}>
      <span data-palette-thumb className={cn(PALETTE_THUMB, "h-9")}><Thumb entry={entry} /></span>
      <span>{entryLabel(entry, tr)}</span>
    </button>
  )
  const entryGroup = (g: (typeof ENTRIES)[number]) => (
    <PaletteSection key={g.group} title={tr(g.group)}>{g.items.map(entryCard)}</PaletteSection>
  )
  const [docked] = useEditorDocked()
  const [dockSide, setDockSide] = useEditorDockSide()
  const zones = (
    <>
      <div className="mx-4 mt-2">
        <PatioRange label={tr("Zonas")} min={0} max={100} value={Math.round(soundLayer * 100)} display={`${Math.round(soundLayer * 100)}%`} onChange={v => onSoundLevel?.(v)} />
      </div>
      {ENTRIES.filter(g => g.group === "Música").map(entryGroup)}
    </>
  )
  const body = (
    <>
        <div data-drag-handle className="flex shrink-0 items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <h2 className="whitespace-nowrap text-sm text-white">{tr("Modo editor")}</h2>
          <button type="button" role="switch" aria-checked={active} aria-label={tr("Edição ativa")} onClick={() => onActive?.(!active)}
            title={active ? tr("Desligar a edição (o painel continua aberto para arrastar elementos)") : tr("Ligar a edição: selecionar, mover e editar os elementos do Pátio")}
            className={cn("relative h-5 w-9 shrink-0 rounded-full border transition-colors", active ? "border-[#ffd166] bg-[#ffd166]/80" : "border-white/25 bg-white/10")}>
            <span aria-hidden className={cn("absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all", active ? "left-[18px] bg-[#101713]" : "left-0.5 bg-[#b9c7b9]")} />
          </button>
          <span className="flex-1" />
          {docked ? (
            <div role="group" aria-label={tr("Fixar o painel")} className="inline-flex h-8 shrink-0 items-stretch divide-x divide-white/15 overflow-hidden rounded-md border border-white/15 bg-[#101713]/95">
              {DOCK_SIDES.map(({ side, label, Icon }) => {
                const on = dockSide === side
                return (
                  <button key={side} type="button"
                    className={cn("inline-flex w-8 items-center justify-center transition-colors hover:bg-white/5 hover:text-white", on ? "bg-[#ffd166]/15 text-[#ffd166]" : "text-[#dfe8df]")}
                    onClick={() => setDockSide(side)} aria-pressed={on}
                    title={on ? tr("Soltar o painel (flutuante)") : tr("Fixar o painel {label}", { label: tr(label) })}
                    aria-label={tr("Fixar o painel {label}", { label: tr(label) })}>
                    <Icon className="h-4 w-4" />
                  </button>
                )
              })}
            </div>
          ) : DOCK_SIDES.filter(d => d.side === dockSide).map(({ side, label, Icon }) => (
            <button key={side} type="button" className={TOOL} onClick={() => setDockSide(side)} aria-pressed={false}
              title={tr("Fixar o painel {label}", { label: tr(label) })} aria-label={tr("Fixar o painel {label}", { label: tr(label) })}><Icon className="h-4 w-4" /></button>
          ))}
          <button type="button" className={TOOL} disabled={!canUndo} onClick={undo} title={tr("Desfazer (Ctrl+Z)")} aria-label={tr("Desfazer")}><Undo2 className="h-4 w-4" /></button>
          <button type="button" className={TOOL} disabled={!canRedo} onClick={redo} title={tr("Refazer (Ctrl+Shift+Z)")} aria-label={tr("Refazer")}><Redo2 className="h-4 w-4" /></button>
          <button type="button" className={TOOL} onClick={onClose} title={tr("Sair do modo editor (=)")} aria-label={tr("Sair do modo editor")}><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_*]:[scrollbar-width:none] [&_*::-webkit-scrollbar]:hidden">
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-4 pb-2.5">
            {tabs.map(({ key, label, title, icon: Icon, on }) => (
              <button key={key} type="button" className={cn(TOOL, on && "border-primary bg-primary/10 text-primary")} title={tr(title)}
                aria-label={tr(label)} aria-pressed={on} onClick={() => choose(key)}><Icon size={16} aria-hidden="true" /></button>
            ))}
          </div>
          {shownTab && <h3 className="px-4 pt-2.5 text-sm font-medium text-white">{tr(shownTab.heading)}</h3>}
          {shown === "zones" && zones}
          {current && <div className="mt-2"><PanelInline.Provider value>{current.panel}</PanelInline.Provider></div>}
          {extraTab && shown === extraTab.key && <PanelInline.Provider value="esc" key={extraTab.key}>{extraTab.panel}</PanelInline.Provider>}
          {shown === "elements" && <>
          <PaletteSection title={tr("Casas")}>
            {housePreviews.map(house => {
              const size = houseDraftSize(house)
              return <button key={house.style} type="button" title={tr("Clique para abrir no criador ou arraste para sortear uma casa")}
                {...bindHouse(house)} disabled={!canAddScenery} className={PALETTE_CARD}>
                <span data-palette-thumb className={PALETTE_THUMB}>
                  <span className="relative h-12" style={{ aspectRatio: `${size.w} / ${size.h}` }}>
                    <ElementArt el={{ kind: 'house', params: { house }, ...size }} />
                  </span>
                </span>
                <span>{tr(HOUSE_STYLE_LABELS[house.style])}</span>
              </button>
            })}
            {entryCard(DOME_ENTRY)}
          </PaletteSection>
          <PaletteSection title={tr("Árvores")}>
            {treePreviews.map(({ tree, w, h }) => (
              <button key={tree.style} type="button" title={tr("Clique para editar ou arraste para sortear uma árvore")}
                {...bindTree(tree)} disabled={!canAddScenery} className={PALETTE_CARD}>
                <span data-palette-thumb className={PALETTE_THUMB}>
                  <span className="relative h-12 max-w-full" style={{ aspectRatio: `${w} / ${h}` }}>
                    <CustomTreeArt tree={tree} animate={false} />
                  </span>
                </span>
                <span>{tr(TREE_STYLES[tree.style].label)}</span>
              </button>
            ))}
          </PaletteSection>
          {ENTRIES.map(entryGroup)}
          </>}
          {shown === "items" && ITEM_ENTRIES.map(entryGroup)}
        </div>
    </>
  )
  return (
    <>
      {zonesPopup && (
        <FloatingPanel data-pad-game id="patio-zones" aria-label={tr("Zonas")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(260, vw - 24), h: Math.min(300, vh - 80) })} minW={180} minH={140} className="rounded-xl border border-[#ffd166]/40 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
          <div data-drag-handle className="flex shrink-0 items-center gap-1.5 border-b border-white/10 px-3 py-2">
            <h2 className="flex-1 text-sm text-white">{tr("Zonas")}</h2>
            <button type="button" className={TOOL} onClick={() => onZonesPopup?.(false)} title={tr("Fechar")} aria-label={tr("Fechar")}><X className="h-4 w-4" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pb-3 pt-1">{zones}</div>
        </FloatingPanel>
      )}
      {!open ? null : docked
        ? <EditorDock aria-label={tr("Elementos do Pátio")} className="font-mono text-xs">{body}</EditorDock>
        : <FloatingPanel data-pad-game id="patio-palette" aria-label={tr("Elementos do Pátio")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(260, vw - 24), h: vw < 640 ? Math.min(300, vh * 0.38) : Math.min(560, vh - 80) })} minW={180} minH={140} className={cn("rounded-xl border border-[#ffd166]/40 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]", hidden && "hidden", draggingScenery && "pointer-events-none opacity-0")}>{body}</FloatingPanel>}
      {/* what is being dragged, at its real size in the world */}
      {drag && into && <InsertHint chest={into} entry={drag.entry} x={drag.x} y={drag.y} />}
      {drag?.entry.kit && <KitGhost kit={drag.entry.kit} x={drag.x} y={drag.y} />}
      {drag && d && !into && !drag.entry.kit && (
        <div aria-hidden="true" className="pointer-events-none fixed z-[250] outline outline-2 outline-dashed outline-[#ffd166]" style={{ left: drag.x - d.w / 2, top: stageY(drag.y) - d.h / 2, width: d.w, height: d.h, opacity: 0.75 }}>
          {d.entity ? <div className="absolute inset-0 flex items-center justify-center bg-[#ffd166]/15"><Thumb entry={drag.entry} /></div> : <ElementArt el={{ kind: drag.entry.kind, params: previewParams(drag.entry), w: d.w, h: d.h }} editing />}
        </div>
      )}
    </>
  )
}

// a lobby or a base being dragged: the room it takes in the world, its foot at the pointer
const KIT_SNAP = 160
function KitGhost({ kit, x, y }: { kit: MatchKit; x: number; y: number }) {
  const box = matchKitBox(kit), z = liveCamera.zoom
  return <div aria-hidden="true" className="pointer-events-none fixed z-[250] flex items-center justify-center bg-[#ffd166]/10 outline outline-2 outline-dashed outline-[#ffd166]" style={{ left: x - (box.w * z) / 2, top: stageY(y) - box.h * z, width: box.w * z, height: box.h * z, opacity: 0.75 }}><KitThumb kit={kit} /></div>
}

// an item dragged over a Baú: the Baú lit in its rarity's colour and, at the pointer, the item with the "insert" mark
function InsertHint({ chest, entry, x, y }: { chest: LayoutElement; entry: Entry; x: number; y: number }) {
  const at = worldToScreen(chest.x, chest.y), z = liveCamera.zoom, color = CHEST_GLOW[chest.params.chest?.rarity ?? "simple"].color
  return <>
    <div aria-hidden="true" className="pointer-events-none fixed z-[250] rounded-lg border-2" style={{ left: at.x - 6, top: at.y - 6, width: chest.w * z + 12, height: chest.h * z + 12, borderColor: color, boxShadow: `0 0 18px ${color}` }} />
    <div aria-hidden="true" data-chest-insert className="pointer-events-none fixed z-[251] flex -translate-x-1/2 -translate-y-full flex-col items-center gap-0.5" style={{ left: x, top: stageY(y) - 4 }}>
      <Thumb entry={entry} />
      <span className="flex h-6 w-6 items-center justify-center rounded-full text-[#101713]" style={{ background: color }}><PackagePlus className="h-4 w-4" strokeWidth={2.5} /></span>
    </div>
  </>
}

// a scene's own zone: the same fields as a Zona sonora of the map (it is one, stuck to the ground), for this Pátio
function SceneZonePanel({ scene, zones, onChange, onReset, onClose }: { scene: number; zones?: SceneZones; onChange: (z: SoundZoneParams, step?: string) => void; onReset: () => void; onClose: () => void }) {
  const tr = useT()
  const zone = sceneZoneParams(zones, scene), changed = !!zones?.[String(scene)]
  // the fields start over only on Voltar ao padrão (not on the first edit, which would lose what is being typed)
  const [resets, setResets] = useState(0)
  return (
    <FloatingPanel data-pad-game id="patio-scene-zone" overDock aria-label={tr("Zona da cena {v}", { v: scene + 1 })} initial={vw => ({ x: Math.max(12, vw - 352), y: 64, w: 340, h: 560 })} minW={260} minH={220} bodyClassName="gap-field p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="mb-2.5 flex items-center gap-2">
        <h2 className="flex-1 text-sm text-white">{tr("Zona da cena")} {scene + 1}</h2>
        <button type="button" className={TOOL} onClick={onClose} title={tr("Fechar")} aria-label={tr("Fechar")}><X className="h-4 w-4" /></button>
      </div>
      <SoundZoneFields key={resets} zone={zone} scene onChange={onChange} />
      <button type="button" disabled={!changed} onClick={() => { onReset(); setResets(n => n + 1) }} className="h-9 rounded-md border border-white/15 px-3 hover:border-white/40 disabled:opacity-40">{tr("Voltar ao padrão")}</button>
    </FloatingPanel>
  )
}
