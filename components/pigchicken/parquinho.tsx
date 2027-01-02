"use client"

// Parquinho: PigChicKen's creative mode, built on the Pátio. A world several screens wide with a camera
// (follow, scenes, fixed), and the aim of the items: right stick > mouse > on-screen right stick > left stick /
// arrows > facing, drawn as a reticle. Firing, hitting and throwing only flash for now; the items come next.
// The world is in fixed units (lib/pigchicken/world.ts): the same size on every screen, which only changes the crop.
import { clearHomecoming, stashHomecoming } from "@/lib/chicken/piks-wallet"
import { getCharacterPick, subscribeCharacterPick } from "@/lib/chicken/character-pick"
import type { GhostSession } from "@/lib/pigchicken/ghost-recorder"
import { GhostSessionOverlay } from "./ghost-session-overlay"
import type { GhostCatalog } from "@/lib/pigchicken/ghosts"
import { requestGameFrame, cancelGameFrame } from "@/lib/game-frame"
import { feedBaby, getBaby } from "@/lib/chicken/baby"
import { getChickenConfig } from "@/lib/chicken/config"
import { bodyBox, poseOf } from "@/lib/chicken/body-frame"
import { Search } from "lucide-react"
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react"
import { createCollisionOcclusion } from "@/lib/chicken/collision-occlusion"
import { CHICKEN_SHOULDER, type ChickenEngine, type ChickenGame } from "@/lib/chicken/engine"
import { stickAimDepth } from "@/lib/chicken/analog-walk"
import { isChickenControlsListening, readTouchMoveStick, loadChickenControls, subscribeChickenControls, type ChickenAction, type ChickenControls } from "@/lib/chicken/controls"
import { isPadDevice, padButtonValues, padIndex, padTokensFor, stickFor, type InputDeviceId } from "@/lib/chicken/input-devices"
import { registerPadGame } from "@/lib/ui-pad-nav"
import { fireDepth, grabIsSeatBind, harpHeld, movesOf, seatBindsOf, seatTokens } from "@/lib/pigchicken/instrument-binds"
import { aimFacing, aimThrough, createMouseOwner, keysAimAfterMouse, keysAimFor, magnetAngle, reticleAtAngle, resolveAim, type Aim, type AimSource, type Stick } from "@/lib/pigchicken/aim"
import { cameraBounds, cameraStep, cameraXRange, leadStep, wholeWorldZoom, zoomLimits } from "@/lib/pigchicken/camera"
import { drawLens } from "./draw/lens"
import { lensAt, leanWithin, scopeLean, scopeOn, scopeReachAt, scopeStep, scopeZoom, type ScopeParams } from "@/lib/pigchicken/scope"
import { PATIO_ZOOM, patioPiks, type PatioPiks, type PatioZoom } from "@/lib/pigchicken/patio-settings"
import { type ItemGlow } from "@/lib/pigchicken/item-glow"
import { CONSUMABLE_LIMITS } from "@/lib/pigchicken/items"
import { chessHandPose, heldItemPose } from "@/lib/pigchicken/held-pose"
import { createCombat, lookDoses, type Box, type Catchable, type Effect, type MusicOut, type Owned, type ShotRoom, type SoulPortal, type StringAim, type WorldCarry } from "@/lib/pigchicken/combat"
import { createNetWorldSync } from "@/lib/pigchicken/net-world-sync"
import { getNetState, remoteChicken } from "@/lib/chicken/online-room"
import { chickNumber, chickStyleOf } from "@/lib/chicken/net-chicks"
import { releaseChick } from "@/lib/chicken/chick-release"
import { CAGE_HOLD } from "@/lib/pigchicken/cages"
import { cageCounterWidth, cageCounts, cageHudSpot, drawCageCounters, drawHangingCages, drawPlayerTag, newCageHud, stepCageHud } from "@/components/pigchicken/draw/cages"
import { avatarAway, easeSlot, stackSlots, stepAvatar, type AvatarAt } from "@/lib/pigchicken/avatar-anchor"
import { placeAvatar, releaseAvatar } from "@/components/pigchicken/avatar-follow"
import type { NetChickMirror, NetPlayerMirror } from "@/components/chicken/online-chickens"
import { PLAYER_COLORS, type BotMode } from "@/lib/chicken/lobby"
import { botRideDelay, botStep, createBotBrain, type BotActions, type BotBrain } from "@/lib/chicken/bot-brain"
import { botParams } from "@/lib/chicken/bot-params"
import { wallBetween } from "@/lib/pigchicken/enemy-doors"
import { botFoe, botItemKind, botWants, floorUnder, roofOver, shotBlocked } from "@/lib/pigchicken/bot-sense"
import type { NetSpawn } from "@/lib/pigchicken/net-world"
import { NOTE_FORCES, type NoteForces } from "@/lib/pigchicken/note-force"
import { NOTE_LOAD } from "@/lib/pigchicken/note-fuse"
import { GROUP_SWITCHES, INVENTORY_MAX, groupSwitchStep, inventorySlotFromCode, newGroupSwitchRepeat, newQuickSwitchRepeat, quickSwitchStep, wheelSliceAt, wrapSlot, type GroupSwitchRepeat, type ItemGroup, type QuickSwitchRepeat } from "@/lib/pigchicken/inventory"
import { announceHeldItem, announcePlayerClass, bowArm, VIOLIN_BOW_X, classItem, pointClassOf, curvePower, loadItems, nextArp, saveItems, subscribeItems, type ItemId } from "@/lib/pigchicken/items"
import { CATALOG_SPECIES, loadCatalog, subscribeCatalog, variantData, variantFor, variantSize } from "@/lib/pigchicken/alien-catalog"
import type { TrainingSpawnRequest } from "@/lib/pigchicken/training-spawn"
import { playFireworkSound, playWeaponSound, preloadMutes, setLiveSweep, setWeaponVolume } from "@/lib/pigchicken/sfx"
import { createFireworkSystem, FIREWORK_PRESETS, type FireworkConfig, type FireworkLauncherParams, type FireworkTrigger } from "@/lib/pigchicken/fireworks"
import { clearFireworkBus, takeFireworkBursts, takeFireworkEvents } from "@/lib/pigchicken/firework-bus"
import { drawFireworkLauncher, drawFireworks } from "./draw/fireworks"
import { DEGREE_COLORS } from "@/lib/pigchicken/music"
import { ALIEN_PATTERNS, alienPattern } from "@/lib/pigchicken/alien-patterns"
import type { ParquinhoSettings } from "@/lib/pigchicken/settings"
import { audioTime, createDrone, playDrum, playNote, setMusicVolumes, stopZoneAmbience } from "@/lib/pigchicken/synth"
import { SILENCE, ambienceDrone, ambienceKit, legacyAmbience } from "@/lib/pigchicken/zone-ambience"
import { ZONE_MIX, createAmbienceEntry, createZoneSwitchWatch } from "@/lib/pigchicken/zone-dynamics"
import { ambience } from "@/lib/pigchicken/zone-playback"
import { previewActive } from "@/lib/pigchicken/song-preview"
import { preloadKit } from "@/lib/pigchicken/kit-player"
import { preloadDrone } from "@/lib/pigchicken/drone-play"
import { mixGain } from "@/lib/pigchicken/mixer"
import { playBirdSong } from "@/lib/pigchicken/bird-song"
import { songVolume } from "@/lib/pigchicken/soul-acts"
import { ZONES, chordName, droneOf, zoneLabel, type Zone } from "@/lib/pigchicken/music"
import { Movable, useTouchControls, useTouchLayout } from "@/components/chicken/chicken-layer"
import { ArcadeButton, ArcadeStickVisual, arcadeStickContainerClass } from "@/components/chicken/touch-arcade"
import { getTouchLayout, touchOffset } from "@/lib/chicken/touch-layout"
import { zoneFall, zoneSlam } from "@/lib/pigchicken/zone-slam"
import { SCENE_W, WORLD_GROUND_Y, WORLD_TOP, cameraYRange, cameraYStep, sceneAt, templeScene, villageScene, worldScenes } from "@/lib/pigchicken/world"
import { LIMIT_BORDER, LIMIT_BORDER_COLOR } from "@/lib/chicken/limits"
import { defaultLayout, elementsInWorld, layoutBoxes, layoutCollisionMasks, layoutMusic, type LayoutElement } from "@/lib/pigchicken/layout"
import { groundZones, placeEnvAt, soundZoneOf, zoneAt, zoneBlockSolo, type LanesBox, type SceneEdges, type SceneZones, type ZoneBox } from "@/lib/pigchicken/sound-zones"
import { setLiveZones, zoneEffectsAt } from "@/lib/pigchicken/zone-physics"
import { hitZone, liveZones, resetZoneLife, zoneWallHit } from "@/lib/pigchicken/zone-life"
import { bindMinePlay } from "./mine-grid-play"
import { mineStore } from "@/lib/pigchicken/mine-grid-store"
import { mineActivatorSlam, setMineActivators } from "@/lib/pigchicken/mine-activator-store"
import { defaultMineActivator } from "@/lib/pigchicken/mine-activator"
import { drawMineActivators } from "./draw/mine-activator"
import { chessCityOrder, drawChessTables } from "./draw/chess-table"
import { bindChessTablePlay } from "./chess-table-play"
import { bindGoldBirdPlay } from "./gold-bird-play"
import { drawGoldBirds, drawGoldFlowers } from "./draw/gold-bird"
import { drawMatrixPills } from "./draw/matrix-pill"
import { defaultMatrixPill, resetMatrixPills, setMatrixPills, stepMatrixPills } from "@/lib/pigchicken/matrix-pill"
import { defaultGoldBird, goldNest } from "@/lib/pigchicken/gold-bird"
import { setGoldNests } from "@/lib/pigchicken/gold-bird-store"
import { bindTractorPlay } from "./tractor-play"
import { CourtFronts } from "./court-art"
import { createCoopFlock } from "./coop-flock"
import { bindFootballPlay } from "./football-play"
import { bindFretboardPlay } from "./fretboard-play"
import { bindLessonPlay, playStickTap } from "./lesson-play"
import { lessonsSeen } from "@/lib/pigchicken/lesson-store"
import { fretboardsSeen } from "@/lib/pigchicken/fretboard-store"
import { ballsSeen, courtsSeen, setFootball } from "@/lib/pigchicken/football-store"
import { drawTractorsBack, drawTractorsFront, tractorsInFront } from "./draw/tractor"
import { defaultTractor } from "@/lib/pigchicken/tractor"
import { setTractors } from "@/lib/pigchicken/tractor-store"
import { bindPlaygroundPlay } from "./playground-play"
import { drawPlaygroundBack, drawPlaygroundFront, playgroundInFront } from "./draw/playground"
import { defaultMonkeyBars, defaultSeesaw, defaultSlide, defaultSwing } from "@/lib/pigchicken/playground"
import { defaultStarFlyer } from "@/lib/pigchicken/starflyer"
import { defaultFerris } from "@/lib/pigchicken/ferriswheel"
import { defaultCoaster } from "@/lib/pigchicken/rollercoaster"
import { setPlaygroundElements } from "@/lib/pigchicken/playground-store"
import { bindSoulMatchPlay } from "./soul-match-play"
import { drawMatchHud, drawSoulMatch, drawTeamMark } from "./draw/soul-match"
import { defaultMatchRules, type ElementTeam } from "@/lib/pigchicken/soul-match"
import { setMatchBoxes, soulMatchStore } from "@/lib/pigchicken/soul-match-store"
import { chessTableStore, setChessCities, setChessTables } from "@/lib/pigchicken/chess-table-store"
import { defaultChessTable } from "@/lib/pigchicken/chess-table"
import { mineZoneBoxes } from "@/lib/pigchicken/mine-zones"
import { drawScaleFan, SCALE_FAN_R, seatedFanSize } from "@/components/pigchicken/draw/scale-fan"
import { starSeatFrame } from "@/components/pigchicken/draw/star-grid"
import { claveSeatFrame } from "@/components/pigchicken/draw/clave-ring"
import { drawStanceDebug, type StanceLine } from "@/components/pigchicken/draw/stance-debug"
import { stanceModifiers } from "@/lib/pigchicken/stance-labels"
import { STANCE_LABELS } from "@/lib/pigchicken/stance-dynamics"
import { drawAmmoAround, drawAmmoDrops, drawAmmoHud } from "@/components/pigchicken/draw/ammo-hud"
import { drawNoteBits, drawNoteHud } from "@/components/pigchicken/draw/note-hud"
import { NOTE_HUD_R, newNoteView, noteLook, noteReload, slotsOf, stepNoteView, type NoteView } from "@/lib/pigchicken/note-hud"
import { AMMO_AROUND_SCALE, AMMO_HUD_R, ammoLook, aroundVisibility, newAmmoView, stepAmmoView, type AmmoView } from "@/lib/pigchicken/ammo-hud"
import { announceHeldScale, newStandby, scaleParams, standbyStep, type StandbyState } from "@/lib/pigchicken/scale-params"
import { dropScaleStage, setScaleStage } from "@/lib/pigchicken/scale-preview"
import { drawHitboxes } from "@/components/pigchicken/draw/hitboxes"
import { createLayoutSync, deviceLabel, isSequencerLabel } from "@/lib/pigchicken/layout-sync"
import { SceneryVisibilityStyles } from "./scenery-region"
import { graphicsQuality, subscribeQuality } from "@/lib/quality"
import { matrixVision } from "@/lib/pigchicken/matrix-vision"
import { RigLayer } from "./rig-layer"
import { MatrixVision } from "@/components/pigchicken/matrix-vision"
import { PaletteFilter } from "@/components/pigchicken/patio-palette"
import type { PaletteParams } from "@/lib/pigchicken/palette"
import { setPlatformWorldOcclusion, setPlatformWorldOffset } from "@/lib/chicken/platform-geometry"
import { needsTrajectory, patioPixelRatio, trajectoryVisible, zoomedView, type ViewRect } from "@/lib/pigchicken/viewport"
import { cameraGroups, frameGroup, paneCamera, paneView, type CameraPane, type CameraPlayer, type CameraPoint } from "@/lib/pigchicken/split-camera"
import { paneCanvas, projectPane, type SplitViews } from "./split-view"
import { addUseTag, clearUseTags, useTagAt } from "@/lib/pigchicken/use-tags"
import { holdLayer, liveCamera, moveLiveCamera, moveSplitCameras, paneToWorld, screenToWorld, setCameraRestY, worldToScreen, worldTransform } from "@/lib/pigchicken/live-camera"
import { FollowLayer, LayoutColliders, LayoutLayerView, LightGlowLayer, lightOf, PatioTreeStyles, WorldLayer } from "@/components/pigchicken/patio-layout"
import { houseRooms, roomShotWalls, roomWays, type RoomRect } from "@/lib/pigchicken/house-rooms"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { atPortal } from "@/lib/chicken/portal"
import { DomeFronts } from "@/components/pigchicken/dome-art"
import { boxOverlapsDomes, closedDomeRects, pointOverlapsDomes } from "@/lib/pigchicken/dome"
import { HouseDusk, HouseRoomArt, useHouseDuskFilter } from "@/components/pigchicken/house-dusk"
import { GONG_X, STAGES as TEMPLE_STAGES, createTemple, type TempleIO } from "@/lib/pigchicken/temple"
import { TEMPLE_IDLE, playNoteStageSound, playsTempleMusic, playTempleSound, templeAmbience, type TempleSound } from "@/lib/pigchicken/temple-music"
import { GOAL_DEFAULT, silentAt, type NoteStage, type NoteStageIO, type NoteStageSound, type StageBy, type StageRequest } from "@/lib/pigchicken/note-stage"
import { createNoteStages } from "@/lib/pigchicken/note-stages"
import { createEntity, entitySource, isEntityLabel, type Entity, type EntitySound } from "@/lib/pigchicken/entity"
import { PIKS_REWARD } from "@/lib/pigchicken/piks"
import { VIGIA } from "@/lib/pigchicken/entity-vigia"
import { drawEntities } from "@/components/pigchicken/draw/entity"
import { drawOperas } from "@/components/pigchicken/draw/opera"
import { createOperaPlay } from "./opera-play"
import { drawFactories, drawFactoryRooms } from "@/components/pigchicken/draw/factory"
import { createFactoryPlay } from "./factory-play"
import { drawGrowNotes } from "@/components/pigchicken/draw/grow-notes"
import { createGrowNotes } from "@/lib/pigchicken/grow-notes"
import { shareZombieRules } from "./zombie-rules"
import { lobbyFromUrl } from "@/lib/pigchicken/patio-store"
import { playgroundCity } from "@/lib/campaign-playgrounds"
import { winPhaseChallenge } from "@/lib/campaign-rewards"
import { drawEggs } from "@/components/pigchicken/draw/weather"
import { createWeatherPlay } from "@/components/pigchicken/weather-play"
import { callWeather } from "@/lib/pigchicken/weather-live"
import { BOSS_WEATHER, type WeatherEvent } from "@/lib/pigchicken/weather"
import { rollLoot } from "@/lib/pigchicken/chests"
import { areaContains, areaKey, areaPreview, areaWorld, loadArea, mapStageArea, stageBounds } from "@/lib/pigchicken/stage-area"
import { drawStageArea } from "@/components/pigchicken/draw/stage-area"
import { drawNoteShots, drawNoteStageHud, drawStageDebug, drawStageFan, drawStageTalk } from "@/components/pigchicken/note-stage-draw"
import { CAMPAIGN_ID, loadLibrary, nowPlaying, onPlayDraft, onPlaySong, onStopSong, openJukebox, pickOf, recordScore, stageLoss, subscribeLibrary, type DraftRequest } from "@/lib/pigchicken/song-library"
import { defaultPlayer, newGongRun, sequencerAt, stepGong, strikeGong, type GongParams, type GongRun, type PlayerParams } from "@/lib/pigchicken/gong"
import { drawTempleHud, drawTempleShots } from "@/components/pigchicken/temple-draw"
import type { CloseBox } from "@/components/pigchicken/draw/close-x"
import { BuildingStyles } from "@/components/pigchicken/building-art"
import { ParallaxBackdrop } from "@/components/pigchicken/parallax"
import { useBareScenery } from "@/hooks/use-reduced-graphics"
import type { MountainParams } from "@/lib/pigchicken/mountains"
import type { ForestParams } from "@/lib/pigchicken/forest"
import type { SkylineParams } from "@/lib/pigchicken/skyline"
import { patioClouds, type CloudParams } from "@/lib/pigchicken/clouds"
import type { SnowfallParams } from "@/lib/pigchicken/snowfall"
import type { SeagullParams } from "@/lib/pigchicken/seagulls"
import type { AuroraParams } from "@/lib/pigchicken/aurora"
import { SKY_DEFAULT, skyLook, type SkyLook, type SkyParams } from "@/lib/pigchicken/sky"
import { depthVars } from "@/lib/pigchicken/depth-look"
import { createPerchWorld, setPerchSpans } from "@/lib/pigchicken/bird-perch"
import { perchLines } from "@/lib/pigchicken/perch-places"
import { powerSpans } from "@/lib/pigchicken/power-lines"
import { VillageBackdrop } from "@/components/pigchicken/village-backdrop"
import { syncRiders, buttonLabels, lookTargets } from "@/components/pigchicken/draw/creatures"
import { drawBeam, drawBeamLine, drawZoneBanner, rigSwing, drawSwing, drawSwingOf, drawDrawing, swingShake } from "@/components/pigchicken/draw/effects"
import { netActStore } from "@/lib/pigchicken/net-acts"
import { campaignAct, netStageStore, stageAct } from "@/lib/pigchicken/net-stages"
import { drawRemoteStageHuds, drawRemoteStages } from "@/components/pigchicken/draw/net-stages"
import { createFlickDrag } from "@/lib/pigchicken/flick-drag"
import { sketchPath, drawnPath, flickTimes, liveTarget, type DrawnTime, type SwingPath } from "@/lib/pigchicken/swing"
import { aimReach } from "@/lib/pigchicken/aim-volume"
import { drawVolumeRing } from "@/components/pigchicken/draw/volume-ring"
import { drawHookDot, drawHookSpin } from "@/components/pigchicken/draw/hook"
import { drawReticle, pressStep, drawThrowPath, INV_SIZE, INV_TOP, INV_STACK, invRowY, BAR, invGeom, barSlotAt, offBar, showKeyHints, drawInventory, wheelGeom, drawWheel, type BarDrag } from "@/components/pigchicken/draw/hud"
import { drawAbductions, drawFreedSouls, drawPoops, drawPoopStains, drawScares } from "@/components/pigchicken/draw/souls"
import { COUNT_REVEAL, bagHudBottom, bagHudSpot, basketHudSpot, drawEggCounter, drawHangingBag, drawHangingBasket, drawPikCounter, drawPikFlights, eggCounterWidth, inHudBox, newBagHud, newBasketHud, pikCounterWidth, stepBagHud, stepBasketHud, stepReveal } from "@/components/pigchicken/draw/piks"
import { SOUL_RARITIES, collectSoul, loadSoulEntries, setSoulEntries, subscribeSoulEntries } from "@/lib/pigchicken/soul-library"
import { DirectView } from "@/components/pigchicken/draw/gl/layer"
import { templeDraw, pickupMarks, markHover, grabLabel, meleeLabel, groupBindLabels, drawWorld, drawFrontProjectiles, hasFrontProjectiles } from "@/components/pigchicken/draw/world"
import { chorusField, sayGroove } from "@/lib/pigchicken/groove"
import { drawChorusField } from "@/components/pigchicken/draw/chorus-field"
import { chestMarks } from "@/components/pigchicken/draw/chests"
import { seatMarks } from "@/components/pigchicken/draw/harp"
import { FIXED_INSTRUMENTS, HARP_BOX, seatKeepsJump, seatSpot } from "@/lib/pigchicken/fixed-instruments"
import { drumKit, type DrumDrag } from "@/lib/pigchicken/drum-kit"
import { playKit, playKnock, preloadDrumKit } from "@/lib/pigchicken/drum-synth"
import { preloadWind } from "@/lib/pigchicken/wind-play"
import { preloadStrings } from "@/lib/pigchicken/guitar-play"
import { drumFrame, setDrumScreen } from "@/components/pigchicken/draw/drum-chart"
import { drumBindLevels, drumKeyTokens } from "@/lib/pigchicken/drum-input"
import { stageHeight, stageTop, stageWidth, stageY } from "@/lib/stage-size"
import { createTrainingGhosts } from "@/components/pigchicken/training-ghosts"
import { createPatioNpcs } from "@/components/pigchicken/patio-npcs"
import { msg, t as tr, useT } from "@/lib/i18n"

// Controles → "Incluir variações / escalas / tambores / tipos": whether a switch also goes through the held item's
// variations. pick: the quick switch (Item anterior held, else Próximo item); group: the group switch pressed
const pickVariations = (c: ChickenControls, act: Partial<Record<ChickenAction, boolean>>) => act.prevItem ? c.variations.prevItem : c.variations.nextItem
const groupVariations = (c: ChickenControls, group: ItemGroup | null) => {
  const a = GROUP_SWITCHES.find(([, g]) => g === group)?.[0]
  return a ? c.variations[a] : false
}
const variationPress = (act: Partial<Record<ChickenAction, boolean>>, prev: Partial<Record<ChickenAction, boolean>>) => !!act.nextVariation && !prev.nextVariation
// how far (px) a press on the inventory bar moves before it becomes a drag instead of a click
const BAR_DRAG_START = 6
// the state the combat reads: a bird brooding on a grab (a wall, a ceiling) broods, for the spread of its shots
const bodyState = (st: { state: string; networkAnimation?: string }) => st.state === "cling" && st.networkAnimation === "brood" ? "brood" : st.state
// the keys shown left of each group on the first player's big bar (with a mouse, like the slot numbers; null: none)
const barLabels = (controls: ChickenControls | null, devices: InputDeviceId[] | null, lifted: boolean) =>
  !controls || lifted || !showKeyHints() ? null : groupBindLabels(controls, devices)

const SOURCE_LABEL: Record<AimSource, string> = {
  rightStick: "analógico direito", mouse: "mouse", touch: "analógico da tela", leftStick: "analógico esquerdo", keys: "setas", facing: "olhando pra frente",
}

// The world in fixed world units: scenes of SCENE_W, the ground at WORLD_GROUND_Y. ParquinhoPlay moves it with the
// camera (translate); nothing in it depends on the screen's size.
// the code's own Pátio, when the page gives no layout
const DEFAULT_ELEMENTS = defaultLayout().elements
const GROUND_FILL = `linear-gradient(to bottom, #6b8f3a 0, #54752c 4px, #4a3522 7px, #3a2a1b 30px, #2a1e13 100%)`
// a chicken held by the pointer keeps only Throw: every other action reads as let go
function onlyThrow(actions: Record<ChickenAction, boolean>): Record<ChickenAction, boolean> {
  const out = {} as Record<ChickenAction, boolean>
  for (const k of Object.keys(actions) as ChickenAction[]) out[k] = k === "throw" && actions[k]
  return out
}

// worldTop: the Pátio's ceiling (world y, its height limit); groundHeight: how much ground the page shows below the floor
// backdrop: how strongly the scenery far behind shows (sky, sun, mountains; the layers menu's Fundo, 0 hides it)
// sky: the Pátio's sky and light (Configurações do Pátio → Céu e luz); without it, the classic dusk
// mountains: the far ranges' shape (Configurações do Pátio → Montanhas); forest: the tree lines' (→ Mata); clouds: theirs (→ Nuvens); skyline: the buildings (→ Prédios)
// temple: false leaves out the Vila dos Telhados' fixed backdrop (the Templo do Gongo is made of layout elements)
export function ParquinhoWorld({ screens, worldRef, debug = false, elements = DEFAULT_ELEMENTS, editing = false, worldTop = WORLD_TOP, groundHeight = 30, backdrop = 1, sky, mountains, forest, skyline, clouds, snowfall, seagulls, aurora, temple = true, zoomMin = PATIO_ZOOM.min, secondary = false }: { screens: number; worldRef: React.RefObject<HTMLDivElement | null>; debug?: boolean; elements?: LayoutElement[]; editing?: boolean; worldTop?: number; groundHeight?: number; backdrop?: number; sky?: SkyParams; mountains?: MountainParams; forest?: ForestParams; skyline?: SkylineParams; clouds?: CloudParams; snowfall?: SnowfallParams; seagulls?: SeagullParams; aurora?: AuroraParams; temple?: boolean; zoomMin?: number; secondary?: boolean }) {
  // The Parquinho, the Templo do Gongo and the Vila dos Telhados share one world.
  const width = worldScenes(screens) * SCENE_W
  const villageLeft = villageScene(screens) * SCENE_W
  const shown = useMemo(() => elementsInWorld({ v: 1, elements }, screens), [elements, screens])
  const occlusion = useMemo(() => createCollisionOcclusion(layoutCollisionMasks(shown)), [shown])
  const look = useSkyLook(sky)
  const hour = (sky ?? SKY_DEFAULT).hour // what the street lamps go by (it runs with the day)
  // Baixíssima: the far scenery keeps only its sky (always whole in the Modo editor)
  const bare = useBareScenery() && !editing
  const cloudSet = useMemo(() => patioClouds(clouds, sky?.clouds), [clouds, sky?.clouds])
  // the hour's light and the contraluz on the scenery (the characters, items and shots keep their own colours)
  const lit = look.scenery === "none" ? undefined : { filter: look.scenery }
  useLayoutEffect(() => {
    const world = worldRef.current
    if (!world || secondary) return
    setPlatformWorldOcclusion(world, occlusion)
    return () => setPlatformWorldOcclusion(world, null)
  }, [worldRef, occlusion, secondary])
  return (
    <div ref={worldRef} data-chicken-world={secondary ? undefined : true} className="pointer-events-none absolute left-0 top-0" style={{ width, height: WORLD_GROUND_Y, transformOrigin: secondary ? "0 0" : undefined }}>
      {/* the undead she can ride: one thin floor on each, moved every frame (syncRiders) */}
      {!secondary && <div data-chicken-platforms data-undead-riders aria-hidden="true" className="absolute inset-0" />}
      {/* the scenery far behind: sky, sun, clouds, mountains and trees, in parallax along the whole world */}
      {backdrop > 0 && (backdrop >= 1 ? <ParallaxBackdrop worldW={width} worldTop={worldTop} look={look} mountains={mountains} forest={forest} skyline={skyline} clouds={cloudSet} snowfall={snowfall} seagulls={seagulls} aurora={aurora} zoomMin={zoomMin} bare={bare} /> : <div className="absolute inset-0" style={{ opacity: backdrop }}><ParallaxBackdrop worldW={width} worldTop={worldTop} look={look} mountains={mountains} forest={forest} skyline={skyline} clouds={cloudSet} snowfall={snowfall} seagulls={seagulls} aurora={aurora} zoomMin={zoomMin} bare={bare} /></div>)}
      {/* the ground: reaches far past the world's sides and down past any screen's bottom */}
      <div data-scenery-period="256" aria-hidden="true" className="absolute" style={{ left: -4000, width: width + 8000, top: WORLD_GROUND_Y, height: 4000, background: GROUND_FILL, boxShadow: "0 -1px 0 rgba(0,0,0,.35)", ...lit }} />
      {debug && Array.from({ length: screens }, (_, s) => (
        <div key={`m${s}`} className="absolute inset-y-0 border-l border-dashed border-white/10" style={{ left: s * SCENE_W }}>
          <span className="absolute left-2 top-28 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest text-white/25">Cena {s + 1} <span style={{ color: ZONES[s % ZONES.length].color, opacity: 0.6 }}>· {zoneLabel(ZONES[s % ZONES.length])}</span></span>
        </div>
      ))}
      {temple && <div className="absolute inset-0" style={lit}>
        <VillageBackdrop left={villageLeft} />
      </div>}
      {debug && temple && (
        <div className="absolute inset-y-0 border-l border-dashed border-white/10" style={{ left: templeScene(screens) * SCENE_W }}>
          <span className="absolute left-2 top-28 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest text-white/50">Cena {screens + 1} · Templo do Gongo</span>
        </div>
      )}
      {debug && temple && (
        <div className="absolute inset-y-0 border-l border-dashed border-white/10" style={{ left: villageLeft }}>
          <span className="absolute left-2 top-28 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest text-white/50">Cena {screens + 2} · Vila dos Telhados</span>
        </div>
      )}
      {/* the numbers of the Grade de blocos (components/pigchicken/mine-grid-layer.tsx), behind the Pátio's elements */}
      <div data-mine-numbers aria-hidden="true" className="absolute inset-0" />
      {/* the Pátio's layout (lib/pigchicken/layout.ts): the scenery behind the platforms, then the platforms' layer */}
      <PatioTreeStyles />
      <BuildingStyles />
      <SceneryVisibilityStyles />
      <WorldLayer elements={shown} layer="back" editing={editing} hour={hour} lit={lit} />
      {!secondary && <div data-chicken-platforms className="absolute inset-0" />}
      <WorldLayer elements={shown} layer="scene" editing={editing} hour={hour} lit={lit} />
      {!secondary && <LayoutColliders elements={shown} />}
      {/* someone of this screen is inside a house: the rest of the scenery goes dark */}
      <div data-scenery-over className="contents">
        <HouseDusk elements={shown} lit={lit} />
        <HouseRoomArt elements={shown} editing={editing} lit={lit} />
      </div>
      <WorldLimits width={width} top={worldTop} bottom={WORLD_GROUND_Y + Math.max(LIMIT_BORDER, groundHeight)} />
    </div>
  )
}

// the sky's look, and its silhouette and horizon colours as CSS variables for the postes, torres and wires
// (they live in several layers, so the variables sit on the page's root)
function useSkyLook(sky: SkyParams | undefined): SkyLook {
  const look = useMemo(() => skyLook(sky), [sky])
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty("--patio-sil", look.silhouette); root.setProperty("--patio-horizon", look.horizon)
    Object.entries(depthVars(look.depth)).forEach(([name, value]) => root.setProperty(name, value))
  }, [look])
  return look
}

// where no zone plays (the scenes' own zones off, or one that does not change the music): a plain major key for the instruments, and no percussion nor drone
const NO_SCENE_ZONE: Zone = { id: "sem-zona", name: msg("Sem zona"), root: 60, scale: "major", chordScale: "major", bpm: 100, feel: "straight", progression: [0], color: "#93a79a", ambience: SILENCE }

// The Pátio's limits: a black frame LIMIT_BORDER thick inside the world's sides and its ceiling, closed at the
// bottom of the ground the page shows, and all black beyond it (LIMIT_OUTSIDE on every side, more than the widest
// zoom-out reveals), so nothing of the sky or the scenery shows outside the Pátio. The chicken's walls and ceiling
// are its inner edge (ParquinhoPlay).
const LIMIT_OUTSIDE = 30000
function WorldLimits({ width, top, bottom }: { width: number; top: number; bottom: number }) {
  const b = LIMIT_BORDER, h = bottom - top, o = Math.max(LIMIT_OUTSIDE, h * 3)
  // (a hair short of solid: over a WebGL canvas, Chromium takes what a solid one covers from the wrong end of the canvas)
  const band = { position: "absolute", background: LIMIT_BORDER_COLOR, opacity: .999 } as const
  return (
    <div aria-hidden="true" data-patio-limits>
      <div style={{ ...band, left: -o, top: top - o, width: o + b, height: h + 2 * o }} />
      <div style={{ ...band, left: width - b, top: top - o, width: o + b, height: h + 2 * o }} />
      <div style={{ ...band, left: 0, top: top - o, width, height: o + b }} />
      <div style={{ ...band, left: 0, top: bottom - b, width, height: o + b }} />
    </div>
  )
}

// The layers above the game's things: "behind" (in front of the dummies, racks and shots, behind the characters),
// "front" (in front of her) and "frontGhost" (in front, half see-through, like the trees). Each is a fixed layer
// that follows the camera (lib/pigchicken/live-camera.ts).
export function ParquinhoForeground({ screens, elements = DEFAULT_ELEMENTS, editing = false, sky }: { screens: number; fgRef?: React.RefObject<HTMLDivElement | null>; elements?: LayoutElement[]; editing?: boolean; sky?: SkyParams }) {
  const width = worldScenes(screens) * SCENE_W
  const shown = useMemo(() => elementsInWorld({ v: 1, elements }, screens), [elements, screens])
  const filter = useHouseDuskFilter(useSkyLook(sky).scenery)
  const hour = (sky ?? SKY_DEFAULT).hour // what the street lamps go by (it runs with the day)
  const duskOnly = useHouseDuskFilter("none")
  const hasLight = (layer: "behind" | "front" | "frontGhost") => shown.some(el => el.layer === layer && !!lightOf(el, hour))
  return (
    <>
      {shown.some(el => el.kind === "dome") && <FollowLayer z={197} width={width} filter={filter}><DomeFronts elements={shown} editing={editing} /></FollowLayer>}
      {shown.some(el => el.kind === "court") && <FollowLayer z={197} width={width} filter={filter}><CourtFronts elements={shown} editing={editing} /></FollowLayer>}
      <FollowLayer z={197} width={width} filter={filter}><LayoutLayerView elements={shown} layer="behind" editing={editing} /></FollowLayer>
      {hasLight("behind") && <FollowLayer z={197} width={width} filter={duskOnly}><LightGlowLayer elements={shown} layer="behind" editing={editing} hour={hour} /></FollowLayer>}
      <FollowLayer z={202} width={width} filter={filter}><LayoutLayerView elements={shown} layer="front" editing={editing} /></FollowLayer>
      {hasLight("front") && <FollowLayer z={202} width={width} filter={duskOnly}><LightGlowLayer elements={shown} layer="front" editing={editing} hour={hour} /></FollowLayer>}
      <FollowLayer z={202} opacity={0.55} width={width} filter={filter}><LayoutLayerView elements={shown} layer="frontGhost" editing={editing} /></FollowLayer>
      {hasLight("frontGhost") && <FollowLayer z={202} opacity={0.55} width={width} filter={duskOnly}><LightGlowLayer elements={shown} layer="frontGhost" editing={editing} hour={hour} /></FollowLayer>}
    </>
  )
}

// devices: the input devices of the player she belongs to (null: all of them); without the mouse she ignores it
// and the aim sticks come from that player's own gamepad. extras: the other local players' chickens, which move
// with the same camera (no items yet).
export function ParquinhoPlay({ engine, settings, worldRef, groundHeight = 30, edgePad = groundHeight, lifted = false, spawnX, fgRef, devices = null, extras, bots, chicks, netChicks, netPlayers: remotePlayers, colors, names, looks, avatars, elements = DEFAULT_ELEMENTS, ghostCatalog, ghostSession = null, worldTop = WORLD_TOP, trainingSpawns, equipRequest, inventoryLimit = INVENTORY_MAX, noteLoad = NOTE_LOAD.default, noteForces = NOTE_FORCES, sceneZones, sceneEdges, sceneMusic = true, scaleFan = 0, scaleFanSize = 0.3, scaleFanFade = 0.5, scaleFanLines = 1, scaleKeep = false, hitboxes = false, stageDebug = false, splitViews, splitPlayers, onSplit, patioKey = null, zoomRange, itemGlow, piksRewards, pvp = false, palette, patioEditing = false, onMatchMove }: { palette?: PaletteParams; patioEditing?: boolean; splitViews?: SplitViews; splitPlayers?: string[]; onSplit?: (viewers: string[]) => void; piksRewards?: PatioPiks; onMatchMove?: (local: string, team: ElementTeam | "any") => void; engine: ChickenEngine | null; settings: ParquinhoSettings; worldRef: React.RefObject<HTMLDivElement | null>; groundHeight?: number; edgePad?: number; lifted?: boolean; spawnX?: number; fgRef?: React.RefObject<HTMLDivElement | null>; devices?: InputDeviceId[] | null; extras?: React.RefObject<Map<string, ChickenEngine>>; bots?: Record<string, { mode: BotMode; level: number }>; chicks?: React.RefObject<Map<string, ChickenEngine>>; netChicks?: React.RefObject<Map<string, NetChickMirror>>; netPlayers?: React.RefObject<ReadonlyMap<string, NetPlayerMirror>>; colors?: Record<string, string>; names?: Record<string, string>; looks?: Record<string, Record<string, string> | null>; avatars?: React.RefObject<Map<string, HTMLElement>>; elements?: LayoutElement[]; ghostCatalog?: GhostCatalog; ghostSession?: GhostSession | null; worldTop?: number; trainingSpawns?: React.RefObject<TrainingSpawnRequest[]>; equipRequest?: React.RefObject<ItemId | null>; inventoryLimit?: number; noteLoad?: number; noteForces?: NoteForces; sceneZones?: SceneZones; sceneEdges?: SceneEdges; sceneMusic?: boolean; scaleFan?: number; scaleFanSize?: number; scaleFanFade?: number; scaleFanLines?: number; scaleKeep?: boolean; hitboxes?: boolean; stageDebug?: boolean; patioKey?: string | null; zoomRange?: PatioZoom; itemGlow?: ItemGlow; pvp?: boolean }) {
  const t = useT()
  // the Pátio's layout: the game's things (dummies, racks, buttons) and the boxes the shots meet follow it live
  const elementsRef = useRef(elements)
  elementsRef.current = elements
  const ghostCatalogRef = useRef(ghostCatalog)
  ghostCatalogRef.current = ghostCatalog
  const ghostSessionRef = useRef(ghostSession)
  ghostSessionRef.current = ghostSession
  const ghostVignette = useRef<HTMLDivElement>(null)
  const editingRef = useRef(patioEditing)
  editingRef.current = patioEditing
  const matchMoveRef = useRef(onMatchMove)
  matchMoveRef.current = onMatchMove
  // the Pátio open (its id): another one is another world. This one closes whole (the loop below ends and starts
  // again from nothing) and only what the players take along crosses over: inventories, Bags of souls and the souls
  // flying free with them (and the camera's zoom, which is the screen's)
  const carryRef = useRef<{ carry: WorldCarry; zoom: number } | null>(null)
  // where she starts (by the entry portal): read on the first frame, so a moved portal never restarts the loop
  const spawnXRef = useRef(spawnX)
  spawnXRef.current = spawnX
  // the scenes' own music, as this Pátio changed it
  const sceneZonesRef = useRef(sceneZones)
  sceneZonesRef.current = sceneZones
  const sceneEdgesRef = useRef(sceneEdges)
  sceneEdgesRef.current = sceneEdges
  const sceneMusicRef = useRef(sceneMusic)
  sceneMusicRef.current = sceneMusic
  // the layers menu's debug layers: Escalas (each player's aim fan with the note and degree of each lane, this
  // strong; 0 off) and Hit-boxes
  const scaleFanRef = useRef(scaleFan)
  scaleFanRef.current = scaleFan
  const scaleSizeRef = useRef(scaleFanSize)
  scaleSizeRef.current = scaleFanSize
  const scaleFadeRef = useRef(scaleFanFade)
  scaleFadeRef.current = scaleFanFade
  const scaleLinesRef = useRef(scaleFanLines)
  scaleLinesRef.current = scaleFanLines
  // Camadas → "Prevenir fadeout das escalas": the scales never go into standby
  const scaleKeepRef = useRef(scaleKeep)
  scaleKeepRef.current = scaleKeep
  const hitboxesRef = useRef(hitboxes)
  hitboxesRef.current = hitboxes
  // Camadas → Debug da fase de notas
  const stageDebugRef = useRef(stageDebug)
  stageDebugRef.current = stageDebug
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const directRef = useRef<HTMLDivElement>(null)
  const splitHudRef = useRef<HTMLCanvasElement>(null)
  const aimRef = useRef<HTMLCanvasElement>(null)
  const splitRef = useRef({ views: splitViews, players: splitPlayers, change: onSplit })
  splitRef.current = { views: splitViews, players: splitPlayers, change: onSplit }

  const ghostHostRef = useRef<HTMLDivElement>(null)
  const npcHostRef = useRef<HTMLDivElement>(null)
  const npcTalkRef = useRef<HTMLDivElement>(null)
  // the inventory wheel has its own canvas, above the chicken
  const wheelCanvasRef = useRef<HTMLCanvasElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  // the Pátio's ceiling (its height limit), world y
  const topRef = useRef(worldTop)
  topRef.current = worldTop
  // the Pátio's zoom range (Configurações do Pátio → Zoom)
  const zoomRangeRef = useRef(zoomRange)
  zoomRangeRef.current = zoomRange
  // Configurações do Pátio → Brilho dos itens
  const itemGlowRef = useRef(itemGlow)
  itemGlowRef.current = itemGlow
  // Configurações do Pátio → Paleta de cores
  const paletteRef = useRef(palette)
  paletteRef.current = palette
  // what this Pátio gives in Piks (enemies beaten, the Campo minado's titles)
  const piksRef = useRef(piksRewards ?? patioPiks(undefined))
  piksRef.current = piksRewards ?? patioPiks(undefined)
  // Configurações do Pátio → Dano entre jogadores
  const pvpRef = useRef(pvp)
  pvpRef.current = pvp
  const devicesRef = useRef(devices)
  devicesRef.current = devices
  // the gamepad plays (Jogo) until a panel opens or a Select tap; only Player 1's gamepad goes to the interface
  // (components/pad-nav.tsx)
  useEffect(() => registerPadGame({ pads: () => { const d = devicesRef.current; return d ? d.filter(isPadDevice).map(padIndex) : null } }), [])
  // each local player's lobby color (p1: the first one, the others by their id): their reticle's color
  const colorsRef = useRef(colors)
  colorsRef.current = colors
  // the local players handed to the bot AI (the Players panel's Bot / Level column): their mode and level
  const botsRef = useRef(bots)
  botsRef.current = bots
  const namesRef = useRef(names)
  namesRef.current = names
  // each local player's look, for the avatar drawn at the screen's edge when the page shows none to move there
  const looksRef = useRef(looks)
  looksRef.current = looks
  // where the page keeps the ground on the screen (raised above the touch controls on a phone held upright)
  const groundHRef = useRef(groundHeight)
  groundHRef.current = groundHeight
  // configured Espaço abaixo do chão: also bounds how much black border shows at the ceiling and side limits
  const edgePadRef = useRef(edgePad)
  edgePadRef.current = edgePad
  const liftedRef = useRef(lifted)
  liftedRef.current = lifted
  const touchAim = useRef<Stick | null>(null)
  // the on-screen Throw button's aim: dragged out of it, the drag's angle; a tap, her movement or where she faces
  const throwAim = useRef<Stick | null>(null)
  // the touch Punch dragged out of its circle: how far the finger has turned around the button since it left it
  // (radians, unwrapped; null: not yet) and where the finger is from the button's middle (dx, dy px) until it lifts
  // (up), the Golpe desenhado's drawing (lib/pigchicken/swing.ts)
  const punchDraw = useRef<PunchDrawing | null>(null)
  // time of the last quick tap on the right stick: shoots the nearest enemy
  const tapShot = useRef(0)
  // the on-screen Roda dragged out of its middle: the drag's direction points at the wheel's slice (a jog)
  const wheelJog = useRef<Stick | null>(null)
  // a slot the player clicked or tapped on the inventory bar (1-based, 0 none): equips it on the next frame
  const slotTap = useRef(0)
  // the groups of the slots the inventory bar shows (her items plus the empty one while there is room), as a key
  // ("0012": two instruments, a weapon, the empty slot) so the page lays its invisible slots out like the canvas, and
  // after ":" the held slot (a bar too long for the screen slides to keep it near the centre)
  // the bar's groups, the slot held and whether she carries any item ("0": the bar hides)
  const [invKey, setInvKey] = useState("2:0:0")
  const invGroups = useMemo(() => invKey.split(":")[0].split("").map(Number), [invKey])
  const invCur = Number(invKey.split(":")[1] ?? 0), invEmpty = invKey.split(":")[2] === "0"
  // the modo chickenchess hides the first player's bar (its click layer too) while she plays a match at a table
  const chessHidesBar = useSyncExternalStore(chessTableStore.subscribe, () => chessTableStore.modeFor("p1"), () => false)
  // which of those slots hold an item (the empty one does not drag)
  const barItems = useRef<(Owned | null)[]>([null])
  // a slot dragged on the first player's bar (null: none) and a drop waiting for the next frame: on another slot, or
  // off the bar (the item and where on the screen it was let go: it is thrown that way)
  const barDrag = useRef<(BarDrag & { item: Owned | null; pointer: number; x0: number; y0: number; active: boolean }) | null>(null)
  const barMove = useRef<{ from: number; to: number; after: boolean } | null>(null)
  const barToss = useRef<{ item: Owned; x: number; y: number } | null>(null)
  const equipRequestRef = useRef(equipRequest); equipRequestRef.current = equipRequest
  const inventoryLimitRef = useRef(inventoryLimit)
  inventoryLimitRef.current = inventoryLimit
  const noteLoadRef = useRef(noteLoad)
  noteLoadRef.current = noteLoad
  const noteForcesRef = useRef(noteForces)
  noteForcesRef.current = noteForces
  // the bar's size follows the window (its slots shrink to fit): lay the invisible slots out again on a resize
  const [, setViewportW] = useState(0)
  useEffect(() => {
    const onResize = () => setViewportW(stageWidth())
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])
  // the inventory wheel: open (its layer takes the clicks and taps), where the pointer is over it, a click on it
  const [wheelOpen, setWheelOpen] = useState(false)
  const [cameraMode, setCameraMode] = useState(false)
  const wheelPtr = useRef<{ x: number; y: number } | null>(null)
  const wheelTap = useRef<{ x: number; y: number } | null>(null)
  // what the on-screen grab button offers: '' hidden, 'take' an item to pick up, 'equip' one she already carries
  const [grabOffer, setGrabOffer] = useState<GrabOffer>("")
  const [controls, setControls] = useState<ChickenControls | null>(null)
  useEffect(() => {
    setControls(loadChickenControls())
    return subscribeChickenControls(setControls)
  }, [])
  const showTouch = useTouchControls(controls?.touch ?? "auto")
  const showTouchRef = useRef(showTouch)
  showTouchRef.current = showTouch
  const { editing, offsets: touchOffsets } = useTouchLayout()

  useEffect(() => {
    if (!engine) return
    const canvas = canvasRef.current!
    const ctx = canvas.getContext("2d")!
    const direct = new DirectView(directRef.current!, canvas.className)
    const wheelCanvas = wheelCanvasRef.current!, wctx = wheelCanvas.getContext("2d")!
    let controls = loadChickenControls()
    const unsub = subscribeChickenControls(c => { controls = c })
    const owner = createMouseOwner()
    // the aim stick (gamepad right stick or the on-screen one) keeps its last direction after it is let go,
    // with the same release rule as the mouse; whichever of the two moved last holds the aim
    const stickOwner = createMouseOwner(0)
    let heldStick: { stick: Stick; touch: boolean } | null = null
    let mouse: { x: number; y: number } | null = null
    // the violin's bow: how far it has slid (0 frog .. 1 tip), which way it goes, and the mouse's travel that
    // pushes it (px since the last frame; when the mouse rests, it bows on the beat by itself)
    const bowing = { stroke: 0.5, dir: 1, travel: 0, movedAt: 0 }
    const mouseBtn = { fire: false, throw: false }
    // the main player sits at a fixed instrument (as the last frame left it)
    let p1Seated = false
    // whether P1 was a Filhote last frame (becoming one drops everything)
    let p1Baby = false
    // sitting at the Harpa, each finger on the screen is a hand on the strings (two fingers, two hands; slot 0: the
    // front hand). fresh: it landed since the last frame (its pluck); up: it lifted (it leaves after that frame)
    const fingers: { id: number; x: number; y: number; slot: number; fresh: boolean; up: boolean }[] = []
    // her hands were last moved by a gamepad's sticks: a stick at rest is then a hand off the strings
    let padHands = false
    // the Bateria (lib/pigchicken/drum-kit.ts): the main player sits at one; the mouse clicks that landed since the
    // last frame (each one a hit on the piece under it); the keyboard keys held now (the pieces' shortcuts)
    let p1Kit = false
    // the main player sits at the Piano de cauda (its Estrela fits the screen; the camera keeps the piano in sight)
    let p1Star = false
    // … at the Clavemusicum (its keyboard fits the screen too), with the hand over the keys, kept while a stick rests
    let p1Clave = false, claveHand: StringAim | null = null
    const extraClave = new Map<string, StringAim>()
    const clicks: { x: number; y: number }[] = []
    // the left button held since a click on the Bateria's chart: dragged, it hits every piece it goes into (from: where
    // it landed, until the next frame takes it)
    let kitPress: { from: { x: number; y: number } | null } | null = null
    const drumKeys = new Set<string>()
    const onFingerDown = (e: PointerEvent) => {
      if (overOtherPane(e) || e.pointerType === "mouse" || !p1Seated || cameraKey || fingers.filter(f => !f.up).length >= (p1Kit ? 6 : 2)) return
      if (isUi(e.target) || (e.target as Element | null)?.closest?.("[data-patio-editor]")) return
      e.preventDefault()
      fingers.push({ id: e.pointerId, x: e.clientX, y: stageY(e.clientY), slot: fingers.some(f => !f.up && f.slot === 0) ? 1 : 0, fresh: true, up: false })
    }
    const onFingerMove = (e: PointerEvent) => { const f = fingers.find(f => f.id === e.pointerId && !f.up); if (f) { f.x = e.clientX; f.y = stageY(e.clientY) } }
    const onFingerUp = (e: PointerEvent) => { const f = fingers.find(f => f.id === e.pointerId && !f.up); if (f) f.up = true }
    // the arpeggiator glyphs drawn over the instruments' slots this frame (screen units, like the inventory) and the
    // instrument each one belongs to
    const arpBoxes: { item: ItemId; box: { l: number; r: number; t: number; b: number } }[] = []
    // a press on a glyph turns that instrument's arpeggiator to the next option (saved like the Itens panel); it
    // neither equips, fires nor walks
    const onArpDown = (e: PointerEvent) => {
      if (e.button !== 0 || cameraKey || !arpBoxes.length) return
      const hit = arpBoxes.find(a => e.clientX >= a.box.l && e.clientX <= a.box.r && stageY(e.clientY) >= a.box.t && stageY(e.clientY) <= a.box.b)
      if (!hit) return
      e.preventDefault(); e.stopImmediatePropagation()
      const all = loadItems()
      all[hit.item].arp = nextArp(all[hit.item].arp)
      saveItems(all)
    }
    let wheel = 0, slotPick = 0, escape = false
    let cameraKey = false, panPointer: number | null = null, panDeltaX = 0, panDeltaY = 0
    let resetCamera = false, padResetHeld = false
    const resetView = () => { changeViewZoom(() => 1); resetCamera = true }
    let cameraModeShown = false
    const showCameraMode = (on: boolean) => {
      if (on !== cameraModeShown) { cameraModeShown = on; setCameraMode(on) }
      document.body.classList.toggle('pigchicken-camera-mode', cameraKey)
    }
    const overOtherPane = (e: PointerEvent) => !!firstPane && (e.clientX >= firstPane.w || stageY(e.clientY) >= firstPane.h)
    const isUi = (t: EventTarget | null) => !!(t as Element | null)?.closest?.("header, aside, button, input, select, a, [data-chicken-ignore], [role='dialog']")
    // the camera key's wheel (zoom) and press (pan, reset) also work over the Modo editor's hit areas (an element,
    // selected or not, and its corners): only panels and real controls keep them
    const blocksCamera = (t: EventTarget | null) => isUi(t) && !(t as Element | null)?.closest?.("[data-patio-hit]")
    // a press on a chicken's body picks her up (the engine drags her); it neither fires nor walks
    const onChicken = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('[data-part="root"]')
    // point-and-click with empty hands: a click or a tap on the scene sends her walking there (like on the globe)
    let walkTap: { id: number; x: number; y: number; t: number } | null = null
    const canWalkTap = (e: PointerEvent) => e.button === 0 && !cameraKey && !p1Seated && !wh.open && !isUi(e.target) && !onChicken(e.target) &&
      !(e.target as Element | null)?.closest?.("[data-patio-editor]") && !combat.held && !engine.getMotionState().held
    // Tela serve como mira (Controles → Touch, on by default): on a touch screen one finger on the scene is the mouse's
    // left button there. It aims at the finger and fires (pecks with empty hands) from the next frame on, for two frames
    // at least, following the finger while it stays down; a quick tap (the walk's rule) also sends her walking there, any
    // item in her wing. Her movement stick and keys stop that walk (the engine drops it on any movement input)
    let screenFinger: { id: number; x: number; y: number; frames: number; up: boolean; walk?: boolean } | null = null
    // a click or a tap on what Pegar offers now (the item at her feet, the one she already carries, the fixed instrument
    // or the Baú next to her) is Pegar for one frame instead of a shot or a walk; grabSpot: that thing on the screen,
    // measured by the last frame
    let grabTap = false
    let grabSpot: { l: number; r: number; t: number; b: number } | null = null
    const onGrabSpot = (x: number, y: number) => !!grabSpot && x >= grabSpot.l && x <= grabSpot.r && y >= grabSpot.t && y <= grabSpot.b
    const canScreenAim = (e: PointerEvent) => e.button === 0 && controls.touchScreenAim && !cameraKey && !p1Seated && !isUi(e.target) &&
      !(e.target as Element | null)?.closest?.("[data-patio-editor]") && !getTouchLayout().editing && !engine.getMotionState().held
    // the item at her feet is often under her own body: a press there is Pegar, not picking her up
    const takeGrabTap = (e: PointerEvent) => {
      if (!onGrabSpot(e.clientX, stageY(e.clientY))) return false
      e.preventDefault(); e.stopPropagation()
      grabTap = true
      return true
    }
    // Golpe desenhado on the screen: a finger that lands around her (within one and a half blows' reach of her shoulder,
    // ring: measured by the last frame, in client px) waits to see. Dragged more than DRAW_PX, it draws the blow from
    // where it landed and nothing fires or walks; lifted without dragging, it is the tap it always was (a shot or a
    // peck there, and the walk)
    let ring: { x: number; y: number; r: number } | null = null
    let screenDraw: { id: number; x: number; y: number; x0: number; y0: number; moved: boolean; up: boolean; spent?: boolean } | null = null
    const DRAW_PX = 10
    const isMeleeTouch = () => {
      if (!combat.held) return true
      const d = combat.def()
      return !d.consumable && !d.instrument && (d.meleeOnly || d.mag === 0)
    }
    const onTouchDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return
      walkTap = null
      if (overOtherPane(e) || !canScreenAim(e) || takeGrabTap(e) || onChicken(e.target)) return
      const pt = { x: e.clientX, y: stageY(e.clientY) }
      const inRing = !screenDraw && !!ring && Math.hypot(pt.x - ring.x, pt.y - ring.y) <= ring.r
      const meleeWalk = !inRing && !wh.open && isMeleeTouch()
      // melee point-and-click starts walking on touch down when outside the Golpe desenhado ring and keeps walking while held
      if (meleeWalk) engine.walkTo(pt)
      else walkTap = { id: e.pointerId, x: pt.x, y: pt.y, t: performance.now() }
      if (screenFinger && !screenFinger.up) return
      if (inRing) {
        screenDraw = { id: e.pointerId, x: pt.x, y: pt.y, x0: pt.x, y0: pt.y, moved: false, up: false }
        return
      }
      if (!screenDraw) screenFinger = { id: e.pointerId, x: pt.x, y: pt.y, frames: 0, up: false, walk: meleeWalk }
    }
    const onScreenMove = (e: PointerEvent) => {
      if (screenFinger && !screenFinger.up && screenFinger.id === e.pointerId) { screenFinger.x = e.clientX; screenFinger.y = stageY(e.clientY) }
      const sd = screenDraw
      if (sd && !sd.up && sd.id === e.pointerId) {
        sd.x = e.clientX; sd.y = stageY(e.clientY)
        if (!sd.moved && Math.hypot(sd.x - sd.x0, sd.y - sd.y0) > DRAW_PX) { sd.moved = true; walkTap = null }
      }
    }
    const onTapUp = (e: PointerEvent) => {
      const sd = screenDraw
      if (sd && sd.id === e.pointerId) {
        // (not dragged: the tap it always was, a shot there for two frames)
        if (sd.moved) sd.up = true
        else { screenDraw = null; screenFinger = { id: e.pointerId, x: sd.x, y: sd.y, frames: 0, up: true } }
      }
      const t = walkTap
      if (!t || t.id !== e.pointerId) return
      walkTap = null
      if (Math.hypot(e.clientX - t.x, stageY(e.clientY) - t.y) <= 8 && performance.now() - t.t <= 600) engine.walkTo({ x: e.clientX, y: stageY(e.clientY) })
    }
    // Golpe desenhado with the mouse (the right button): the press starts the drawing, the frame records the pointer's
    // angle around her while it is held, and the blow comes out when it is let go (up: where). A click that drew
    // nothing is a blow of the combo there, and with the item's point-and-click (pc) it starts walking her on mouse
    // up / release when the released point is out of the blow's reach
    let rDown: { pc: boolean; at: { x: number; y: number }; spent?: boolean } | null = null
    let rUp: { x: number; y: number } | null = null
    // empty-hand left-button point-and-click held: keeps walking toward the mouse while the peck is held
    let lWalk = false
    let fireStart: { x: number; y: number } | null = null, fireEnd: { x: number; y: number } | null = null
    // the Golpe desenhado being drawn (mouse or touch Punch): the angle around her shoulder, frame by frame (t in s),
    // and where the pointer was (x, y) from her shoulder when the drawing started, for its miniature preview
    let drawing: { t: number; a: number; x: number; y: number }[] = []
    // the aim when the touch Punch's drawing started: its turns count from there; the turn that takes the finger's
    // direction from the button to that aim (its miniature starts where she aims)
    let strongDrawing: typeof drawing = [], strongFrom = { x: 0, y: 0 }, strongStick = false
    // the strong blow's own "Arraste do golpe": its flicks waiting, and whether this hold already gave blows
    const strongFlicks = createFlickDrag()
    let strongGave = false
    let punchFrom = 0, punchRot = 0
    // her shoulder when the mouse's or the finger's drawing started; the drawing is the touch Punch's (its miniature
    // grows to the blow's reach)
    let drawFrom = { x: 0, y: 0 }, drawGrow = false
    // the live Golpe desenhado (the item's Arraste do golpe: Aplica golpes seguindo o arraste do clique): whether this
    // drag already took the blade (then letting it go is not a click)
    let liveOn = false
    // Golpe a cada flick: this drag's flicks and the pieces of the drawing waiting to be blows
    const flicks = createFlickDrag()
    const canPointClick = (e: PointerEvent) => e.button === 2 && !cameraKey && !isUi(e.target) && !onChicken(e.target) &&
      !(e.target as Element | null)?.closest?.("[data-patio-editor]") && !engine.getMotionState().held
    // the mouse is someone else's (another local player holds it)
    const noMouse = () => !!ghostSessionRef.current || !!devicesRef.current && !devicesRef.current.includes("mouse")
    // the pointer is over a UI control or panel (the same ones that keep the normal cursor): p1's mouse reticle hides
    const overUi = (t: EventTarget | null) => !!(t as Element | null)?.closest?.("header, aside, [role='dialog'], button, input, select, textarea, a, label, summary, [data-chicken-ignore]")
    let mouseOverUi = false
    // the Gaiolas drawn this frame (screen px; id: whose; i: its place, 0 in front; (cx, cy): its middle; on: a press
    // does something now) and the presses waiting for the frame. A press on the cage in front lets its last soul out
    // or, with it empty, calls that player's souls back; a press on one behind brings it to the front. It neither
    // fires nor walks. The first player's hang in the top left corner; the others' are the counters by their avatars
    type CageHit = { id: string; i: number; x: number; y: number; w: number; h: number; cx: number; cy: number; on: boolean }
    const cageBoxes: CageHit[] = []
    const cageTaps: { id: string; i: number }[] = []
    let cageHover: { id: string; i: number } | null = null
    const cageHud = newCageHud()
    // the first player's money bag, hanging under them; where each other local player's little bag is (screen px)
    const bagHud = newBagHud()
    const pikSpots = new Map<string, { x: number; y: number }>()
    // and her cesto de ovos under the bag; where each other local player's little cesto is
    const basketHud = newBasketHud()
    const eggSpots = new Map<string, { x: number; y: number }>()
    // the first player's Gaiolas, bag or cesto under the pointer (their counts show while it is there), and the ones
    // pressed (a press shows their count for a while; on a Gaiola that is a button it does what it does too)
    type Pouch = "cages" | "bag" | "basket"
    let pouchHover: Pouch | null = null
    const pouchTaps: Pouch[] = []
    const pouchAt = (x: number, y: number): Pouch | null =>
      cageBoxes.some(b => b.id === "p1" && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ? "cages" : inHudBox(bagHud.box, x, y) ? "bag" : inHudBox(basketHud.box, x, y) ? "basket" : null
    // where each local player's avatar is: in the corner, or at the screen's edge while their character is off it
    const avatarAt = new Map<string, AvatarAt>()
    // each local player's place in the corner's stack (in rows, gliding): the avatars in the corner stay together
    const slotAt = new Map<string, number>()
    let swayCamX: number | null = null
    // each player's "Soltar alma" bind: s it has been held (-1: the hold already turned the cages)
    const cageHolds = new Map<string, number>()
    const cageBoxAt = (x: number, y: number) => cageBoxes.find(b => b.on && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null
    const hoverCage = (hit: CageHit | null) => { cageHover = hit ? { id: hit.id, i: hit.i } : null; document.body.classList.toggle("pigchicken-bag-hover", !!hit) }
    const onCageDown = (e: PointerEvent) => {
      if (e.button !== 0 || cameraKey || overUi(e.target)) return
      const hit = cageBoxAt(e.clientX, stageY(e.clientY)), pouch = pouchAt(e.clientX, stageY(e.clientY))
      if (!hit && !pouch) return
      e.preventDefault(); e.stopImmediatePropagation()
      if (hit) cageTaps.push({ id: hit.id, i: hit.i })
      if (pouch) pouchTaps.push(pouch)
    }
    // the X beside each panel of the guitar hero mode drawn this frame (key: the song's source, or "campaign" for the
    // Templo's) and the presses waiting for the frame: a press ends that song; it neither fires nor walks
    const closeBoxes: { key: string; box: CloseBox }[] = []
    const closeTaps: string[] = []
    let closeHover: string | null = null
    const closeBoxAt = (x: number, y: number) => closeBoxes.find(({ box: b }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)?.key ?? null
    const onCloseDown = (e: PointerEvent) => {
      if (e.button !== 0 || cameraKey || overUi(e.target)) return
      const key = closeBoxAt(e.clientX, stageY(e.clientY))
      if (!key) return
      e.preventDefault(); e.stopImmediatePropagation()
      closeTaps.push(key)
    }
    // the labels that say what Usar does (lib/pigchicken/use-tags.ts) are buttons: a press on one holds that player's
    // Usar until it is let go (and for two frames at least), and neither fires nor walks
    const plates = new Map<ChickenEngine, { pointer: number; up: boolean; frames: number }>()
    let tagHover: { clientX: number; clientY: number } | null = null
    const tagAt = (e: { clientX: number; clientY: number }, finger: boolean) => {
      if (wh.open || ghostSessionRef.current) return null
      const p = paneToWorld(e.clientX, e.clientY)
      return useTagAt(p.x, p.y, p.zoom, finger)
    }
    const onTagDown = (e: PointerEvent) => {
      if (e.button !== 0 || cameraKey || overUi(e.target) || (e.target as Element | null)?.closest?.("[data-patio-editor]")) return
      const tag = tagAt(e, e.pointerType !== "mouse"), eng = !tag ? null : tag.by === "p1" ? engine : extras?.current?.get(tag.by)
      if (!tag || !eng || eng.getMotionState().held) return
      // (drawn over another note or target, or near one for a finger: that one is what is pressed, in onFretDown)
      const p = overOtherPane(e) ? null : screenToWorld(e.clientX, e.clientY)
      if (p && (fretboardPlay?.over(p.x, p.y) || lessonPlay?.over(p.x, p.y))) return
      e.preventDefault(); e.stopImmediatePropagation()
      eng.setPlate(tag.action)
      plates.set(eng, { pointer: e.pointerId, up: false, frames: 0 })
    }
    const onTagUp = (e: PointerEvent) => plates.forEach(p => { if (p.pointer === e.pointerId) p.up = true })
    const dropPlates = () => { plates.forEach((_, eng) => eng.setPlate(null)); plates.clear() }
    // what an NPC hands over and is still lying this near it (px) is not handed over again
    const GIFT_NEAR = 700
    // a note (or the button) of a Braço do violão: a press plays it, and neither fires nor walks
    let fretboardPlay: ReturnType<typeof bindFretboardPlay> | null = null, fretHover = false
    let lessonPlay: ReturnType<typeof bindLessonPlay> | null = null
    const onFretDown = (e: PointerEvent) => {
      if (e.button !== 0 || cameraKey || overUi(e.target)) return
      const p = screenToWorld(e.clientX, e.clientY)
      if (fretboardPlay?.press(p.x, p.y) || lessonPlay?.press(p.x, p.y, e.pointerId, e.pointerType === "mouse")) { e.preventDefault(); e.stopImmediatePropagation() }
    }
    // (a target of a Jogo musical may be held: its slide follows the pointer that took it)
    const onLessonMove = (e: PointerEvent) => lessonPlay?.drag(screenToWorld(e.clientX, e.clientY).x, e.pointerId)
    const onLessonUp = (e: PointerEvent) => lessonPlay?.release(e.pointerId)
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || noMouse()) return
      mouseOverUi = overUi(e.target) || overOtherPane(e)
      // a Gaiola that can be pressed is a button too: the normal cursor, no reticle (and so is the X of a song)
      hoverCage(mouseOverUi || cameraKey ? null : cageBoxAt(e.clientX, stageY(e.clientY)))
      pouchHover = mouseOverUi || cameraKey ? null : pouchAt(e.clientX, stageY(e.clientY))
      if (pouchHover && !cageHover) { document.body.classList.add("pigchicken-bag-hover"); mouseOverUi = true }
      closeHover = mouseOverUi || cameraKey || cageHover ? null : closeBoxAt(e.clientX, stageY(e.clientY))
      if (closeHover) document.body.classList.add("pigchicken-bag-hover")
      if (cageHover || closeHover) mouseOverUi = true
      const under = mouseOverUi || cameraKey ? null : screenToWorld(e.clientX, e.clientY)
      const overNeck = !!fretboardPlay?.hover(under), overLesson = !!lessonPlay?.hover(under)
      fretHover = overNeck || overLesson
      if (fretHover) { document.body.classList.add("pigchicken-bag-hover"); mouseOverUi = true }
      // (in the other panes too)
      tagHover = !cageHover && !closeHover && !fretHover && !pouchHover && !cameraKey && !overUi(e.target) && tagAt(e, false) ? { clientX: e.clientX, clientY: e.clientY } : null
      if (tagHover) { document.body.classList.add("pigchicken-bag-hover"); mouseOverUi = true }
      if (cameraKey) {
        if (e.button === 1 && (e.buttons & 4)) resetView()
        if (panPointer === e.pointerId && (e.buttons & 1) && mouse) {
          panDeltaX += e.clientX - mouse.x; panDeltaY += stageY(e.clientY) - mouse.y
        }
        mouse = { x: e.clientX, y: stageY(e.clientY) }
        return
      }
      // a button pressed or let go while another one is held arrives as a pointermove (chorded buttons), not as
      // pointerdown/up: e.g. the right button (Golpe) or middle button (Arremessar) while the left one (Atirar) is held
      if (e.button === 0 || e.button === 1 || e.button === 2) {
        const bit = e.button === 0 ? 1 : e.button === 1 ? 4 : 2
        if (e.buttons & bit) onDown(e); else onUp(e)
      }
      if (mouseBtn.throw && !(e.buttons & 4)) mouseBtn.throw = false
      if (mouse) {
        const moved = Math.hypot(e.clientX - mouse.x, stageY(e.clientY) - mouse.y)
        owner.moved(moved, performance.now())
        bowing.travel += moved
        if (moved > 0) bowing.movedAt = performance.now()
        if (owner.owns) stickOwner.release()
      }
      mouse = { x: e.clientX, y: stageY(e.clientY) }
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || noMouse()) return
      if (cameraKey && !blocksCamera(e.target)) {
        e.preventDefault(); e.stopPropagation()
        if (e.button === 0) {
          panPointer = e.pointerId; mouse = { x: e.clientX, y: stageY(e.clientY) }
          document.body.classList.add('pigchicken-camera-dragging')
        }
        if (e.button === 1) resetView()
        return
      }
      if (isUi(e.target)) return
      if (overOtherPane(e)) { e.preventDefault(); e.stopPropagation(); return }
      // (sitting at the Harpa she is not picked up: a press on her plucks the strings there)
      // a click on what Pegar offers does it (nothing fires, nobody walks, she is not picked up)
      if (e.button === 0 && !p1Seated && !engine.getMotionState().held && takeGrabTap(e)) return
      if (e.button === 0 && onChicken(e.target) && !p1Seated) return
      // empty hands: the left button pecks as always and walks toward the pointer from mouse down while held
      if (e.button === 0 && canWalkTap(e)) { lWalk = true; engine.walkTo({ x: e.clientX, y: stageY(e.clientY) }) }
      if (e.button === 0) {
        mouseBtn.fire = true
        fireStart = { x: e.clientX, y: stageY(e.clientY) }
        fireEnd = null
      }
      if (e.button === 1) { e.preventDefault(); mouseBtn.throw = true }
      if (e.button === 2) { rDown = { pc: canPointClick(e), at: { x: e.clientX, y: stageY(e.clientY) } }; rUp = null }
      if (e.button === 0 && p1Kit) { clicks.push({ x: e.clientX, y: stageY(e.clientY) }); kitPress = { from: { x: e.clientX, y: stageY(e.clientY) } } }
    }
    const onUp = (e: PointerEvent) => {
      if (e.button === 0 && mouseBtn.fire) fireEnd = { x: e.clientX, y: stageY(e.clientY) }
      onTapUp(e)
      if (screenFinger?.id === e.pointerId) screenFinger.up = true
      if (panPointer === e.pointerId && e.button === 0) {
        panPointer = null
        document.body.classList.remove('pigchicken-camera-dragging')
        e.preventDefault(); e.stopPropagation()
      }
      if (e.button === 0) { mouseBtn.fire = false; lWalk = false; kitPress = null }
      if (e.button === 1) mouseBtn.throw = false
      if (e.button === 2 && rDown) rUp = { x: e.clientX, y: stageY(e.clientY) }
    }
    // middle click (scroll button) throws items (or resets the camera with cameraKey): suppress browser autoscroll and
    // middle-click auxclick over the game area, while keeping normal behavior over UI controls
    const onMiddleMouse = (e: MouseEvent) => {
      if (e.button !== 1 || noMouse()) return
      if (cameraKey ? !blocksCamera(e.target) : !isUi(e.target)) e.preventDefault()
    }
    const onMenu = (e: MouseEvent) => { if (!isUi(e.target)) e.preventDefault() }
    const onCameraClick = (e: MouseEvent) => {
      if (cameraKey && !blocksCamera(e.target)) { e.preventDefault(); e.stopPropagation() }
    }
    const onWheel = (e: WheelEvent) => {
      if (noMouse()) return
      if (cameraKey) { if (!blocksCamera(e.target)) changeViewZoom(z => z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); return }
      if (isUi(e.target) || !e.deltaY) return
      // the open inventory wheel: rolled up, the next slice; down, the one before
      if (wh.open) { wheel -= Math.sign(e.deltaY); return }
      // otherwise each direction does the action it is bound to in Controles (by default up: Próximo item, down: Item
      // anterior); the item steps count every notch, any other action is one press of it
      const action = controls.wheel[e.deltaY < 0 ? "up" : "down"]
      if (action === "nextItem") wheel++
      else if (action === "prevItem") wheel--
      else if (action) engine.tapAction(action)
    }
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      // the Bateria's shortcuts (a key of the kit never scrolls the page while someone sits at one)
      if (e.isTrusted && !isChickenControlsListening() && !t?.closest?.('[role="dialog"], [role="alertdialog"]')) {
        drumKeys.add("Key:" + e.code)
        if ((p1Kit || extraKit.size > 0) && drumKeyTokens(drumKit(), controls, null).has("Key:" + e.code)) e.preventDefault()
      }
      if (e.code === "Backquote") {
        e.preventDefault(); cameraKey = true; mouseBtn.fire = false; mouseBtn.throw = false; lWalk = false; rDown = null; rUp = null
        showCameraMode(true)
      }
      const slot = inventorySlotFromCode(e.code)
      if (slot !== null && !e.repeat) slotPick = slot
      if (e.code === "Escape") escape = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      drumKeys.delete("Key:" + e.code)
      if (e.code === "Backquote") {
        cameraKey = false; panPointer = null; panDeltaX = 0; panDeltaY = 0
        document.body.classList.remove('pigchicken-camera-dragging')
        showCameraMode(false)
      }
    }
    window.addEventListener("pointerdown", onArpDown, true)
    window.addEventListener("pointerdown", onCloseDown, true)
    window.addEventListener("pointerdown", onCageDown, true)
    window.addEventListener("pointerdown", onTagDown, true)
    window.addEventListener("pointerdown", onFretDown, true)
    window.addEventListener("pointerup", onTagUp, true)
    window.addEventListener("pointercancel", onTagUp, true)
    window.addEventListener("blur", dropPlates)
    window.addEventListener("pointermove", onLessonMove)
    window.addEventListener("pointerup", onLessonUp, true)
    window.addEventListener("pointercancel", onLessonUp, true)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerdown", onDown, true)
    window.addEventListener("pointerdown", onTouchDown, true)
    window.addEventListener("pointerdown", onFingerDown, true)
    window.addEventListener("pointermove", onFingerMove)
    window.addEventListener("pointermove", onScreenMove)
    window.addEventListener("pointerup", onFingerUp, true)
    window.addEventListener("pointercancel", onFingerUp, true)
    window.addEventListener("pointerup", onUp, true)
    window.addEventListener("mousedown", onMiddleMouse, true)
    window.addEventListener("auxclick", onMiddleMouse, true)
    window.addEventListener("contextmenu", onMenu)
    window.addEventListener("click", onCameraClick, true)
    window.addEventListener("wheel", onWheel, { passive: true })
    window.addEventListener("keydown", onKey)
    window.addEventListener("keyup", onKeyUp)
    engine.setGame({ gameMode: true })
    // only the reticle: the mouse arrow hides over the game (panels and buttons keep it)
    document.body.classList.add("pigchicken-play")

    // camX: world x at the screen's left edge; oy: screen y of world y = 0 (null until the first frame)
    // One simulation in the primary camera coordinates. Every other camera is a projection of it.
    let viewers: string[] = [], secondary: CameraPane[] = []
    let firstPane: ViewRect | null = null
    const cameraMembership = new Map<string, string>()
    const changeSplit = (next: string[]) => {
      if (viewers.length === next.length && viewers.every((id, i) => id === next[i])) return
      viewers = next
      splitRef.current.change?.(next)
      if (!next.length) {
        splitRef.current.views?.hide()
        const hud = splitHudRef.current
        if (hud) { hud.style.display = "none"; hud.width = 1; hud.height = 1 }
      }
    }
    let camX = 0, oy: number | null = null, last = performance.now(), raf = 0
    // sucked into a portal, or coming out of the other one of a pair: where the camera was when it began and where it
    // ends, with the portal in view
    let portalCam: { mode: 'enter' | 'arrive'; x0: number; y0: number; x1: number; y1: number } | null = null
    const extraSeated = new Set<string>()
    // the other local players sitting at a Bateria
    const extraKit = new Set<string>()
    // viewZoom belongs to the exterior and travels to the next Pátio. A dome visit keeps its own view.
    let viewZoom = carryRef.current?.zoom ?? 1, zoom = viewZoom, flyerZoom = 1, flyerLookDown = 0, forceFollow = false, panParked = false, panInterrupted = false, wasPanHeld = false, lastPlayer = { x: 0, y: 0 }, playerSeen = false
    let reloadPendingAt = 0, reloadPending = false, reloadFired = false
    // the zoom's limits this frame: the Pátio's range, never farther out than the whole Pátio on this screen
    let domeOffset = 0
    let domeView: { id: string; zoom: number; locked: boolean } | null = null
    let zoomLo: number = PATIO_ZOOM.min, zoomHi: number = PATIO_ZOOM.max
    const clampZoom = (z: number) => Math.max(zoomLo, Math.min(zoomHi, z))
    const currentViewZoom = () => clampZoom((domeView?.zoom ?? viewZoom) + domeOffset)
    const changeViewZoom = (change: (z: number) => number) => {
      if (domeView?.locked) return
      const next = clampZoom(change(currentViewZoom()))
      if (domeView) domeView.zoom = next
      else viewZoom = next
      domeOffset = 0
    }
    const scopedViewZoom = () => domeView?.locked
      ? currentViewZoom()
      : Math.max(zoomWhole, Math.min(zoomHi, scopeZoom(currentViewZoom(), scopeDef, scopeK.get("p1") ?? 0, zoomWhole) * flyerZoom))
    let prev: Partial<Record<ChickenAction, boolean>> = {}
    const quickSwitch = newQuickSwitchRepeat(), groupSwitch = newGroupSwitchRepeat()
    // the other local players' actions in the last frame (presses are edges)
    const extraPrev = new Map<string, Partial<Record<ChickenAction, boolean>>>()
    const extraQuickSwitch = new Map<string, QuickSwitchRepeat>(), extraGroupSwitch = new Map<string, GroupSwitchRepeat>()
    const extraAim = new Map<string, { muzzle: { x: number; y: number }; angle: number; reach: number }>()
    // the local players the bot AI drives (lib/chicken/bot-brain.ts): each one's brain, the actions it holds (its
    // engine reads them in the place of the devices) and where it aims
    // ride: following its owner onto a toy (the toy it waits to get on, the time left before it goes, and the time left
    // before it gets off once its owner is off)
    type BotRide = { toy: string | null; wait: number | null; leave: number | null }
    const botRun = new Map<string, { brain: BotBrain; actions: BotActions; aim: number | null; ride: BotRide }>()
    if (process.env.NODE_ENV !== "production") Object.assign(window as unknown as Record<string, unknown>, { __pigchickenBots: botRun })
    // the Escalas layer's standby, per player: whether they played this frame and how far their scale has faded
    const scalePlaying = new Map<string, boolean>()
    const scaleStandby = new Map<string, StandbyState>()
    // the weapons' tambor / pente, per player: what they saw last frame, Próxima variação pressed, where the reticle is
    const ammoViews = new Map<string, AmmoView>()
    const noteViews = new Map<string, NoteView>()
    const ammoWake = new Map<string, boolean>()
    const ammoAt = new Map<string, { x: number; y: number }>()
    // the luneta, per player: how far in each one aims (0..1); the first player's item and aim also move the camera
    const scopeK = new Map<string, number>()
    // a Golpe held, per player: how far their reticle has closed (0..1)
    const pressK = new Map<string, number>()
    let scopeDef: ScopeParams | null = null, scopeAngle = 0, zoomWhole = 0
    let aim: Aim | null = null
    let wasLocked = false, autoUntil = 0
    // the camera's look-ahead (px toward the side she faces) and the aim's shake after a jump (degrees, fading)
    let lead = 0, shake = 0, shakeT = 0, prevVy = 0
    const shakePhase = [Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3]
    // the inventory wheel: open (only while its button is held), when it opened, the slice under the pointer / stick
    // (-1 none); slotsShown: the bar's slot count the page knows; fireBlock: the fire press that confirmed an item
    // does not shoot until it is let go; prevFire: fire held last frame (raw, the wheel does not mask it)
    const wh = { open: false, at: 0, hover: -1 }
    let cancelPecks = false
    const cancelPeckInput = () => {
      drumKeys.clear()
      cancelPecks = true; mouseBtn.fire = false; mouseBtn.throw = false; lWalk = false; kitPress = null; cameraKey = false; panPointer = null
      screenFinger = null; walkTap = null; grabTap = false; screenDraw = null
      panInterrupted = false; wasPanHeld = false; panDeltaX = 0; panDeltaY = 0
      document.body.classList.remove('pigchicken-camera-dragging'); showCameraMode(false)
    }
    window.addEventListener("blur", cancelPeckInput)
    window.addEventListener("pointercancel", cancelPeckInput)
    let slotsShown = "2:0:0", wheelDrawn = false, fireBlock = false, prevFire = false
    // the canvas over the characters, sized like the main one and empty, for this frame
    const clearFront = () => {
      if (wheelCanvas.width !== canvas.width || wheelCanvas.height !== canvas.height) {
        wheelCanvas.width = canvas.width; wheelCanvas.height = canvas.height
        const dpr = canvas.width / stageWidth()
        wctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        wheelCanvas.style.display = ""
      }
      wctx.clearRect(0, 0, stageWidth(), stageHeight())
      wheelDrawn = true
    }
    // horde settings, changed by shooting their buttons
    const horde = { zombies: 6, pattern: 0 }
    const ZOMBIE_COUNTS = [3, 6, 10, 20]
    const combat = createCombat()
    // Player 1's Destreza in the instruments, chosen at the globe's portal (lib/chicken/character-pick.ts)
    const applyDex = () => combat.setInstrumentDex("p1", getCharacterPick()?.dex.instruments ?? null)
    applyDex()
    const offDex = subscribeCharacterPick(applyDex)
    if (carryRef.current) combat.importCarry(carryRef.current.carry)
    carryRef.current = null
    // (the bags came along: nothing of them is on its way home to the globe's Cofre)
    clearHomecoming()
    // online, the other browsers' chicks the Passaguá could reach last frame, and where they were
    let netChicksSeen = new Map<string, { x: number; y: number }>()
    // the wires the birds rest on (Postes and Torres), with the camera and the players each frame
    const perches = createPerchWorld()
    combat.setPerchWorld(perches)
    combat.setItems(loadItems())
    // online: the lobby's owner moves the enemies, the others mirror them; everyone's shots fly on every screen
    // the rooms of the houses (lib/pigchicken/house-rooms.ts): what is fired inside one stays in it
    let shotRooms = new Map<string, ShotRoom & { rect: RoomRect; dome?: { zoom: number; lockZoom: boolean } }>()
    // the Templo do Gongo's campaign while it plays here: its scene's zone and where player 1 is
    let campaignNet: { zone: string; at: { x: number; y: number } } | null = null
    const localIds = () => ["p1", ...(extras?.current?.keys() ?? [])]
    const net = createNetWorldSync(combat, localIds, {
      // the fases de notas this browser's players play, as the other browsers draw them
      // (and the Templo do Gongo's campaign, played by player 1)
      stageActs: () => [
        ...stages.playing.flatMap(st => { const slot = localIds().indexOf(st.owner); return slot >= 0 && slot < 4 ? [stageAct(st, slot, combat.targets, combat.noteShots)] : [] }),
        ...(campaignNet ? [campaignAct(temple.state, 0, campaignNet.zone, TEMPLE_STAGES[temple.state.stage]?.name ?? "", 3, campaignNet.at, combat.targets)] : []),
      ],
      // another browser's shot that begins in the room one of its players is in: seen only when that house is open here
      shotRoom: (pid, x, y) => {
        for (let slot = 0; slot < 4; slot++) {
          const house = houseRoomsStore.netRoom(pid, slot), room = house ? shotRooms.get(house) : undefined
          if (room && x >= room.rect.l - 40 && x <= room.rect.r + 40 && y >= room.rect.t - 40 && y <= room.rect.b + 40) return houseRoomsStore.visible.has(room.id) ? room : "hidden"
        }
        return null
      },
    })
    const soulPortals = new Map<string, SoulPortal>()
    // instruments, the enemies' answers and the zone's ambience play on PigChicKen's own synth
    const musicOut: MusicOut = {
      note: (voice, midi, at, dur, vel, fade, vib) => playNote(voice, midi, { at, dur, vel, fade, vib }),
      hold: (voice, midi, vib, vel, legato, fade) => playNote(voice, midi, { sustain: true, vel: vel ?? 0.8, vib, legato, fade }),
      pluck: (voice, midi, at, dur, vel, vib) => playNote(voice, midi, { at, dur, vel, vib }),
      drum: (kind, at, vel) => playDrum(kind, at, vel ?? 1),
      kit: (piece, at, vel, open, light) => playKit(piece, { at, vel, open, light }),
      knock: (kind, vel) => playKnock(kind, vel),
    }
    combat.setMusicOut(musicOut)
    // the temple's mini-game (its state is plain data, stepped with the beats: ready to be shared in multiplayer)
    const temple = createTemple(Math.floor(Math.random() * 2 ** 31))
    // the Entities (lib/pigchicken/entity.ts): one over each Fogueira da Miração of the layout, by its target's label
    const entities = new Map<string, Entity>()
    const entitySounds: EntitySound[] = []
    // every note of an Entity's own, whichever voice fired it
    const clearEntityShots = (src: string) => { for (const n of [...combat.noteShots]) if (n.source.startsWith(src)) combat.takeNoteShot(n.id) }
    const playEntitySound = (e: EntitySound, volume: number) => {
      if (e.kind === "fire") playNoteStageSound({ kind: "fire", midi: e.midi, voice: e.voice, vel: 0.07 }, volume)
      else if (e.kind === "hit") playNoteStageSound({ kind: "fire", midi: e.midi, voice: "bells", vel: 0.35 }, volume)
      else if (e.kind === "tuned") { playNoteStageSound({ kind: "fire", midi: e.midi, voice: "bells", vel: 0.5 }, volume); playNoteStageSound({ kind: "bird" }, volume) }
      else if (e.kind === "wake" || e.kind === "done") playNoteStageSound({ kind: "start", root: e.root }, volume)
      else if (e.kind === "knock" || e.kind === "sleep") playNoteStageSound({ kind: "dull" }, volume)
      else if (e.kind === "pop") playNoteStageSound({ kind: "contact" }, volume)
      else playNoteStageSound({ kind: "miss" }, volume)
    }
    templeDraw.temple = temple
    // the fases de notas (the guitar hero mode): each one asked for by a Jukebox or a Vitrola (its Tocar, or the Gongo
    // of its zone), the song editor or a bomb, bound to the zone where it began; several play at once in different
    // zones, each on its zone's own clock (lib/pigchicken/note-stages.ts)
    const stages = createNoteStages()
    // the aliens' catalogue (saved in this browser): the song's aliens take their variations from it
    let catalog = loadCatalog()
    stages.setCatalog(catalog)
    templeDraw.catalog = catalog
    const unsubCatalog = subscribeCatalog(c => { catalog = c; templeDraw.catalog = c; stages.setCatalog(c) })
    // the songs' library: the songs and each sequencer's pick (the campaign's disc, or a song)
    let library = loadLibrary()
    const useLibrary = (l: typeof library) => { library = l; templeDraw.library = l }
    useLibrary(library)
    const unsubLibrary = subscribeLibrary(useLibrary)
    // "Tocar" in a sequencer's panel (device: whose panel it is): its song starts now
    let playRequest: { id: string; device: string | null } | null = null, jukeRing = 9
    const unsubPlay = onPlaySong((id, device) => { playRequest = { id, device } })
    // a sequencer's Parar: its song stops; the campaign is put back at rest (as the reset stone does)
    let stopRequest: { device: string | null } | null = null, campaignStop = 0
    const unsubStop = onStopSong(device => { stopRequest = { device } })
    // the Gongos of the layout (by element id): their settings and their strikes so far
    const gongSet = new Map<string, GongParams>(), gongRuns = new Map<string, GongRun>()
    // the Jukeboxes and Vitrolas of the layout (by their button's label): the goal of the songs they play
    const playerSet = new Map<string, PlayerParams>()
    // the Fogueiras da Miração (by their target's label): the Piks and fireworks its Entidade gives when tuned
    const entityPiks = new Map<string, number>()
    const entityFireworks = new Map<string, FireworkConfig>()
    // the natural event each one brings while awake, and the weather over everything here (weather-play.ts)
    const entityWeather = new Map<string, WeatherEvent | "none">()
    const weather = createWeatherPlay(combat)
    // realistic fireworks engine + Lançadores de fogos placed in the layout
    const fireworks = createFireworkSystem()
    // a phase's challenge done: its prizes, and the Chave that opens something else there (the table's ChickenChess, a Baú)
    const zombieRules = shareZombieRules(combat), phaseWon = (clean: boolean) => {
      const city = playgroundCity(lobbyFromUrl())
      if (!city) return
      winPhaseChallenge(city, clean)
      const st = engine.getMotionState()
      combat.popPrize(st.x + liveCamera.x, st.y - liveCamera.y - 170, ["key"])
    }
    const operaPlay = createOperaPlay(combat, fireworks, zombieRules, phaseWon)
    const factoryPlay = createFactoryPlay(combat, fireworks, zombieRules, () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])], phaseWon)
    const growNotes = createGrowNotes()
    fireworks.setQuality(graphicsQuality())
    type LiveLauncher = { id: string; x: number; y: number; w: number; h: number; params: FireworkLauncherParams; firedUntil: number }
    const fireworkLaunchers: LiveLauncher[] = []
    let fwOpened = false, fwWasEditing = editingRef.current, lastTemplePhase = ""
    const launchFromLauncher = (l: LiveLauncher, accent?: string | readonly string[], extraDelay = 0) => {
      fireworks.launchShow(l.x + l.w / 2, l.y, l.params, { accent, delay: l.params.delay + extraDelay })
      l.firedUntil = Math.max(l.firedUntil, performance.now() / 1000 + l.params.delay + extraDelay + l.params.duration + 0.35)
    }
    const triggerLaunchers = (trigger: FireworkTrigger, accent?: string | readonly string[]) => {
      for (const l of fireworkLaunchers) if (l.params.trigger === trigger) launchFromLauncher(l, accent)
    }
    // the song editor's "Tocar daqui" and "Parar"; the Gongo do Templo asking for the song of its zone
    let draftRequest: DraftRequest | null = null, templeSongAsked = false
    const unsubDraft = onPlayDraft(r => { draftRequest = r })
    templeDraw.stages = stages
    combat.setNoteEnv(shot => stages.noteEnv(shot))
    const templeSounds: TempleSound[] = []
    const stageSounds: NoteStageSound[] = []
    let templeShown = ""
    // dev only: lets the test scripts reach the combat and the temple
    if (process.env.NODE_ENV !== "production") Object.assign(window as unknown as Record<string, unknown>, { __pigchicken: combat, __pigchickenTemple: temple, __pigchickenStages: stages, __chickenEngine: engine, __netActs: netActStore, __netStages: netStageStore })
    const drone = createDrone()
    // how long the zone's ambience has been sounding: after a silence its layers come in one by one
    const ambEntry = createAmbienceEntry()
    // the zone's music switched off in its panel: what still plays of it until the bar line (null: nothing cut)
    const zoneSwitch = createZoneSwitchWatch()
    let cutFamily: Zone | null = null
    let zoneShown: Zone | null = null, zoneBanner = 0
    // (a phase of the campaign says nothing about itself: no zone is announced in it)
    const inPhase = !!playgroundCity(lobbyFromUrl())
    let clockOff: number | null = null
    const unsubItems = subscribeItems(next => combat.setItems(next))
    // the souls' catalogue in use: the game's, or the draft an admin edits in the library (the souls flying follow it)
    setSoulEntries(loadSoulEntries())
    const unsubSouls = subscribeSoulEntries(next => { setSoulEntries(next); combat.refreshSouls() })
    // creative mode: a rack that keeps a pistol to pick up, and target dummies in the first two scenes
    let placed = false, offerShown: GrabOffer = "", wasPortalArrival = false
    let sequencerForTouch = false
    let sequencerOpener: { device: string; player: string } | null = null
    const G = WORLD_GROUND_Y
    // the Pátio's own things (dummies, racks, horde buttons) come from its layout and follow its edits
    const layoutSync = createLayoutSync(combat)
    let syncedElements: LayoutElement[] | null = null, syncedScreens = -1
    // the Quadros de lousa's ghosts (training-ghosts.ts), in world units like the layout they come from
    let cameraBeforeGhost: { x: number; y: number } | null = null
    const ghosts = ghostHostRef.current ? createTrainingGhosts(ghostHostRef.current, musicOut) : null
    // the layout's NPCs (patio-npcs.ts), in the same camera
    const npcs = npcHostRef.current ? createPatioNpcs(npcHostRef.current, npcTalkRef.current, { has: id => chessPlay.keys.has(id), hand: (id, table) => chessPlay.keys.hand(id, table), clicked: () => chessPlay.keys.clicked() }, { has: (id, item, x) => { combat.use(id); const mine = combat.inventory.some(q => q?.item === item); combat.use("p1"); return mine || combat.pickups.some(p => p.owned.item === item && Math.abs(p.x - x) < GIFT_NEAR) }, drop: (item, x, y, side) => combat.handItem(item, x, y, side) }) : null
    // the birds of the layout's Galinheiros (coop-flock.ts), beside them
    const flock = npcHostRef.current ? createCoopFlock(npcHostRef.current) : null
    if (process.env.NODE_ENV !== "production") Object.assign(window as unknown as Record<string, unknown>, { __pigchickenNpcs: npcs, __pigchickenFootball: { balls: ballsSeen, courts: courtsSeen }, __pigchickenFretboards: fretboardsSeen, __pigchickenLessons: lessonsSeen, __worldToScreen: worldToScreen })
    let ghostElements: LayoutElement[] = []
    // the Templo do Gongo's gong, stone, jukebox and racks are elements of the layout (layout-sync.ts)
    const place = () => { placed = true }
    // the platforms the shots hit, in world units (the same boxes the world draws)
    let worldBoxes: Box[] = []
    // the layout's Zonas sonoras and Faixas fixas: what each point of the map plays
    let worldMusic: { zones: ZoneBox[]; lanes: LanesBox[] } = { zones: [], lanes: [] }
    // the zones as they play now (the ones with walls change when their life runs out: zone-life.ts)
    let playZones: ZoneBox[] = []
    // the scenes' own zones: Zonas sonoras stuck to the ground, under the map's (made again when the Pátio changes
    // them, their limits or its width)
    let ground: ZoneBox[] = [], groundOf: unknown[] = []
    // the Grade de blocos' blocks as Zonas sonoras (mine-zones.ts), between the scenes' zones and the map's: made
    // again when the grid's shape, its settings or the scenes' zones change
    let blockZones: ZoneBox[] = [], blockZonesOf: unknown[] = []
    const allZones = () => liveZones([...ground, ...blockZones, ...worldMusic.zones])
    combat.setPlaceEnv((x, y) => placeEnvAt(playZones, worldMusic.lanes, x, y))
    combat.setZoneEffects((x, y) => zoneEffectsAt(playZones, x, y))
    combat.setZoneWalls((px, py, x, y, count) => {
      const hit = zoneWallHit(playZones, px, py, x, y)
      if (!hit) return null
      const died = count ? hitZone(hit.box.id) : null
      if (died) playZones = allZones()
      return { flipX: hit.flipX, color: (died ?? hit.box.zone).color, died: !!died }
    })
    // the Grade de blocos: what the combat does to its blocks, the bombs and the Filhotes (mine-grid-play.ts)
    // where each local player's feet were last frame (world): a fall holding Chocar goes through the floating zones'
    // tags on its way (zone-slam.ts)
    const fellFrom = new WeakMap<ChickenEngine, { x: number; y: number }>()
    const dive = (e: ChickenEngine) => {
      const st = e.getMotionState(), x = st.x + liveCamera.x, y = st.y - liveCamera.y, was = fellFrom.get(e)
      fellFrom.set(e, { x, y })
      if (was && e.diving()) zoneFall(was.x, was.y, x, y)
    }
    const minePlay = bindMinePlay(combat, { engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])], color: who => colorsRef.current?.[who], titlePiks: () => piksRef.current.mineTitle })
    // the Mesas de chickenchess: their queues, slams, seats and Chaves de ouro (chess-table-play.ts)
    const chessPlay = bindChessTablePlay(combat, {
      engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])],
      // the browsers still in the online lobby (the owner frees the stools of the ones that left)
      present: pid => { const info = getNetState().info; return !info || info.players.some(p => p.pid === pid) },
    })
    setChessCities(chessCityOrder())
    // the players of this screen held on a stool of a match (the way each one faces; 0: not seated there): they hold
    // the hand of power cards, and in the modo chickenchess their inventories are hidden
    const chessSeats = new Map<string, number>()
    // the Pátio's match (soul-match-play.ts): online, the lobby's owner decides it
    const matchPlay = bindSoulMatchPlay(combat, {
      engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])],
      present: pid => { const info = getNetState().info; return !info || info.players.some(p => p.pid === pid) },
      move: (local, team) => matchMoveRef.current?.(local, team),
    })
    // a player of the match by her name: here, or the name of her browser (with her number when it has more than one)
    const matchName = (who: string) => {
      const local = soulMatchStore.local(who)
      if (local !== null) return namesRef.current?.[local] ?? local
      const i = who.indexOf(":"), q = getNetState().info?.players.find(o => o.pid === Number(who.slice(0, i))), n = /^p(\d+)$/.exec(who.slice(i + 1))?.[1]
      return !q ? "…" : q.chickens > 1 && n ? `${q.name} ${n}` : q.name
    }
    // the Beija-flores-dourados (gold-bird-play.ts): online, the lobby's owner flies them
    const goldPlay = bindGoldBirdPlay(combat, { ownerPid: () => getNetState().info?.ownerPid ?? null })
    // the Tratores com caçamba (tractor-play.ts): online, the lobby's owner moves them (the driver's browser the one
    // its player drives)
    const tractorPlay = bindTractorPlay({
      engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])],
      others: () => combat.netBodies,
      present: pid => { const info = getNetState().info; return !info || info.players.some(p => p.pid === pid) },
      editing: () => editingRef.current,
      match: () => (soulMatchStore.on ? { phase: soulMatchStore.state.phase, round: soulMatchStore.state.round } : null),
      inMatch: local => soulMatchStore.teamOf(local) !== undefined,
    })
    // the Bolas de futebol and the Quadras' scoreboards (football-play.ts): online, the lobby's owner decides
    const footballPlay = bindFootballPlay(combat, { engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])], editing: () => editingRef.current })
    // the Braços do violão (fretboard-play.ts): online, the lobby's owner decides
    fretboardPlay = bindFretboardPlay(combat, { engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])], editing: () => editingRef.current, width: () => SCENE_W * worldScenes(settingsRef.current.screens) })
    // the Jogos musicais (lesson-play.ts), the same way
    lessonPlay = bindLessonPlay(combat, { engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])], editing: () => editingRef.current, width: () => SCENE_W * worldScenes(settingsRef.current.screens) })
    // the Parquinho toys (playground-play.ts): swings, seesaws, slides and monkeybars
    const playgroundPlay = bindPlaygroundPlay({
      engines: () => [["p1", engine], ...(extras?.current ? [...extras.current.entries()] : [])],
      chicks: () => [...(chicks?.current?.values() ?? [])],
      others: () => combat.netBodies,
      present: pid => { const info = getNetState().info; return !info || info.players.some(p => p.pid === pid) },
    })
    const header = document.querySelector("main header")
    let drawnCamX = NaN, drawnCamY = NaN, drawnZoom = NaN, drawnW = NaN, drawnH = NaN
    // the header's foot on the stage (0 with the Modo editor docked at the top: the header is above the stage)
    const headerFoot = () => Math.max(0, (header?.getBoundingClientRect().bottom ?? 0) - stageTop())
    let viewTop = headerFoot()
    const measureHeader = () => { viewTop = headerFoot() }
    const headerObserver = new ResizeObserver(measureHeader)
    if (header) headerObserver.observe(header)
    const fit = () => {
      const dpr = patioPixelRatio(window.devicePixelRatio, graphicsQuality() !== "high")
      canvas.width = Math.round(stageWidth() * dpr); canvas.height = Math.round(stageHeight() * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Allocate the wheel's full buffer only while it is open.
      wheelCanvas.width = 1; wheelCanvas.height = 1
      wheelCanvas.style.display = "none"
      wheelDrawn = false
      measureHeader()
    }
    fit()
    window.addEventListener("resize", fit)
    // a new graphics level changes the canvases' pixel ratio
    const unsubscribeQuality = subscribeQuality(() => { fit(); fireworks.setQuality(graphicsQuality()) })

    const frame = (now: number) => {
      // never below 0: the first frame's time can come before the moment this loop was set up (a slow load), and a
      // step back in time brought every dummy's tip back for that long
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now
      const S = settingsRef.current
      let st = engine.getMotionState()
      const viewW = st.width, worldW = SCENE_W * worldScenes(S.screens)
      const groundScreen = st.height - groundHRef.current
      const sidePad = Math.min(edgePadRef.current, viewW * 0.35)
      const topPad = Math.min(edgePadRef.current, Math.max(LIMIT_BORDER, groundScreen * 0.4))
      const flyerCam = playgroundPlay.camera("p1") ?? operaPlay.camera(camX + st.x, st.y - (oy ?? 0), viewW, groundScreen - topPad) ?? factoryPlay.camera(camX + st.x, st.y - (oy ?? 0), viewW, groundScreen - topPad) ?? fretboardPlay!.camera(camX + st.x, st.y - (oy ?? 0), viewW, groundScreen) ?? lessonPlay!.camera(camX + st.x, st.y - (oy ?? 0), viewW, groundScreen)
      {
        const kFlyer = 1 - Math.exp(-dt / Math.max(0.1, flyerCam?.smooth ?? 1.2))
        flyerZoom += ((flyerCam?.zoomMult ?? 1) - flyerZoom) * kFlyer
        if (!flyerCam && Math.abs(flyerZoom - 1) < 0.001) flyerZoom = 1
        flyerLookDown += ((flyerCam?.lookDown ?? 0) - flyerLookDown) * kFlyer
        if (!flyerCam && Math.abs(flyerLookDown) < 0.5) flyerLookDown = 0
      }
      {
        const range = zoomRangeRef.current ?? { min: PATIO_ZOOM.min, max: PATIO_ZOOM.max }
        const whole = wholeWorldZoom(Math.max(100, viewW - 2 * sidePad), Math.max(1, worldW - 2 * LIMIT_BORDER), Math.max(100, groundScreen - topPad), Math.max(1, WORLD_GROUND_Y - (topRef.current + LIMIT_BORDER)))
        const z = zoomLimits(range, whole)
        zoomLo = z.lo; zoomHi = z.hi; zoomWhole = whole
        viewZoom = clampZoom(viewZoom)
        if (domeView) domeView.zoom = clampZoom(domeView.zoom)
        zoom = scopedViewZoom()
      }
      if (!placed) {
        place()
        // she starts by the entrance portal (world x), not in the middle of the screen
        // (coming through a portal from another Pátio, she is put at this one's entry portal as she arrives)
        const spawnX = spawnXRef.current
        if (spawnX !== undefined && !engine.getPortalTransit()) { engine.shift(spawnX - camX - st.x); st = engine.getMotionState() }
      }
      if (syncedElements !== elementsRef.current || syncedScreens !== S.screens) {
        syncedElements = elementsRef.current; syncedScreens = S.screens
        const shown = elementsInWorld({ v: 1, elements: syncedElements }, S.screens)
        layoutSync.sync(syncedElements, S.screens)
        // the Ativadores de grid de campo minado (mine-activator-store.ts)
        setMineActivators(shown.filter(el => el.kind === "mineactivator").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.mineActivator ?? defaultMineActivator() })))
        // the Mesas de chickenchess (chess-table-store.ts)
        setChessTables(shown.filter(el => el.kind === "chesstable").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.chessTable ?? defaultChessTable() })))
        // the flowers of the Beija-flores-dourados (gold-bird-store.ts)
        setGoldNests(shown.filter(el => el.kind === "goldbird").map(el => ({ id: el.id, ...goldNest(el), params: el.params.goldBird ?? defaultGoldBird() })))
        // the Pílulas da Visão Matrix (matrix-pill.ts)
        setMatrixPills(shown.filter(el => el.kind === "matrixpill").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.matrixPill ?? defaultMatrixPill() })))
        // the Tratores com caçamba (tractor-store.ts)
        setTractors(shown.filter(el => el.kind === "tractor").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.tractor ?? defaultTractor() })))
        operaPlay.set(shown)
        factoryPlay.set(shown)
        // the Parquinho toys (playground-store.ts)
        setPlaygroundElements({
          swings: shown.filter(el => el.kind === "swing").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.swing ?? defaultSwing() })),
          seesaws: shown.filter(el => el.kind === "seesaw").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.seesaw ?? defaultSeesaw() })),
          slides: shown.filter(el => el.kind === "slide").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.slide ?? defaultSlide() })),
          monkeys: shown.filter(el => el.kind === "monkeybars").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.monkeybars ?? defaultMonkeyBars() })),
          flyers: shown.filter(el => el.kind === "starflyer").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.starflyer ?? defaultStarFlyer() })),
          ferris: shown.filter(el => el.kind === "ferriswheel").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.ferriswheel ?? defaultFerris() })),
          coasters: shown.filter(el => el.kind === "rollercoaster").map(el => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.rollercoaster ?? defaultCoaster() })),
        })
        // the Pátio's match (soul-match-store.ts): the first Gerenciador is the one that counts
        { const box = (el: LayoutElement) => ({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h }), manager = shown.find(el => el.kind === "matchmanager")
          setMatchBoxes({
            manager: manager ? { ...box(manager), rules: manager.params.match ?? defaultMatchRules() } : null,
            buttons: shown.filter(el => el.kind === "matchbutton").map(el => ({ ...box(el), action: el.params.matchAction ?? "start" })),
            signs: shown.filter(el => el.kind === "teamsign").map(el => ({ ...box(el), team: el.params.team === undefined || el.params.team === -1 ? 0 : el.params.team })),
            nests: shown.filter(el => el.kind === "soulnest").map(el => ({ ...box(el), team: el.params.team ?? 0 })),
            spare: shown.filter(el => el.kind === "matchmanager" && el !== manager).map(box),
          }) }
        gongSet.clear()
        for (const el of syncedElements) if (el.kind === "gong" && el.params.gong && !el.params.gong.temple) gongSet.set(el.id, el.params.gong)
        playerSet.clear()
        for (const el of syncedElements) if (el.kind === "jukebox" || el.kind === "vitrola") playerSet.set(deviceLabel(el.kind, el.id), el.params.player ?? defaultPlayer())
        entityPiks.clear()
        entityFireworks.clear()
        entityWeather.clear()
        for (const el of syncedElements) if (el.kind === "miracao") {
          entityPiks.set(entitySource(el.id), el.params.piks ?? PIKS_REWARD.entity)
          entityFireworks.set(entitySource(el.id), el.params.fireworks ?? FIREWORK_PRESETS.boss())
          entityWeather.set(entitySource(el.id), el.params.weather ?? BOSS_WEATHER)
        }
        const prevFired = new Map(fireworkLaunchers.map(l => [l.id, l.firedUntil]))
        fireworkLaunchers.length = 0
        for (const el of shown) if (el.kind === "firework") {
          fireworkLaunchers.push({ id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, params: el.params.firework ?? FIREWORK_PRESETS.launcher(), firedUntil: prevFired.get(el.id) ?? 0 })
        }
        for (const id of [...gongRuns.keys()]) if (!gongSet.has(id)) { gongRuns.delete(id); templeDraw.gongs.delete(`gong:${id}`) }
        const nextBoxes = layoutBoxes(shown), rooms = houseRooms(shown)
        footballPlay.set(shown, rooms)
        fretboardPlay!.set(shown)
        lessonPlay!.set(shown)
        shotRooms = new Map(rooms.map(room => [room.id, { id: room.id, ...roomShotWalls(room), ...roomWays(room), dome: room.dome }]))
        // (a dome's own platforms and walls stop what is fired in there)
        for (const room of shotRooms.values()) if (room.dome) room.boxes.push(...layoutBoxes(shown, room.id))
        combat.setHouseRooms(shotRooms)
        for (const pickup of combat.pickups) {
          if (!pickup.resting || pickup.y >= G) continue
          const supports = (box: Box) => box.solid !== false && pickup.y === box.t && pickup.x >= box.l && pickup.x <= box.r
          if (nextBoxes.some(box => supports(box) && box.occludedAt?.(pickup.x, pickup.y)) &&
              !nextBoxes.some(box => supports(box) && !box.occludedAt?.(pickup.x, pickup.y))) pickup.resting = false
        }
        worldBoxes = nextBoxes
        worldMusic = layoutMusic(shown)
        ghostElements = shown
        setPerchSpans(perches, powerSpans(shown.filter(e => !e.hidden)), perchLines(shown))
        playZones = allZones()
      }
      // the button stays while Pegar is held, so holding it while walking keeps taking items
      // (next to a free Harpa it sits her at it; sitting, it gets her up; in a portal or at a house's door, Usar is the
      // same command: it takes her through)
      const offer: GrabOffer = p1Seated ? "stand" : combat.hover ? "take" : combat.hoverOwned ? "equip" : combat.seatNear ? "sit" : atPortal(engine) ? "portal" : houseRoomsStore.doorOf("p1") ? "door" : sequencerForTouch ? "sequencer" : offerShown && offerShown !== "stand" && engine.peekActions().grab ? offerShown : ""
      if (offer !== offerShown) { offerShown = offer; setGrabOffer(offer) }
      // where what Pegar offers sits on the screen (a click or a tap on it is Pegar): the item at her feet (or the one she
      // carries), else the fixed instrument next to her, else the Baú in reach. World px around its foot, like the camera
      // draws it (scaled around the screen's middle by the zoom)
      {
        const W = stageWidth(), H = stageHeight()
        const box = (x: number, y: number, half: number, up: number) => {
          const sx = (v: number) => W / 2 + (v - camX - W / 2) * zoom, sy = (v: number) => H / 2 + (v + (oy ?? 0) - H / 2) * zoom
          return { l: sx(x - half), r: sx(x + half), t: sy(y - up), b: sy(y + 16) }
        }
        const item = combat.hover ?? combat.hoverOwned, seat = combat.seatNear, chest = combat.chestNear?.chest
        grabSpot = p1Seated || st.held || oy === null ? null : item ? box(item.x, item.y, 36, 64) : seat ? box(seat.x, seat.y, 60, 150) : chest ? box(chest.x, chest.y, 50, 90) : null
      }

      // ---------- camera: only the crop changes with the screen, never the size of things ----------
      const worldX = camX + st.x
      // the look-ahead: the view leans toward the side she faces (and slides over when she turns around)
      if (!st.held) lead = leadStep(lead, st.face, S.camera === "follow" && !p1Seated ? S.lookAhead : 0, S.lookAheadSpeed, dt)
      const portalArrival = st.state === 'portalArrival'
      const snapToPortal = portalArrival && !wasPortalArrival
      wasPortalArrival = portalArrival
      const activeDevices = ghostSessionRef.current ? [] : devicesRef.current
      const padButtons = padTokensFor(activeDevices)
      const rightStick = stickFor(activeDevices, 1, controls.analog.deadzoneR)
      const padZoom = padButtons.has("Pad:b8")
      const padPan = padButtons.has("Pad:b9") && !!rightStick
      showCameraMode(cameraKey || padZoom || padButtons.has("Pad:b9"))
      const roomId = houseRoomsStore.roomOf("p1")
      const dome = roomId ? shotRooms.get(roomId)?.dome : undefined
      const domeId = dome ? roomId : null
      const domeChanged = domeId !== (domeView?.id ?? null)
      if (domeChanged) {
        const previousZoom = currentViewZoom()
        domeView = dome && domeId ? { id: domeId, zoom: clampZoom(dome.zoom / 100), locked: dome.lockZoom } : null
        domeOffset = previousZoom - (domeView?.zoom ?? viewZoom)
      } else if (dome && domeView) {
        if (dome.lockZoom) {
          const configuredZoom = clampZoom(dome.zoom / 100)
          domeOffset += domeView.zoom - configuredZoom
          domeView.zoom = configuredZoom
        }
        domeView.locked = dome.lockZoom
      }
      const padReset = padZoom && padButtons.has("Pad:b11")
      if (padReset) { if (!padResetHeld) resetView() }
      else if (padZoom && rightStick && rightStick.y !== 0) changeViewZoom(z => z * Math.exp(-rightStick.y * rightStick.mag * dt * 0.8))
      domeOffset *= Math.exp(-dt * 12)
      if (Math.abs(domeOffset) < 0.001) domeOffset = 0
      zoom = scopedViewZoom()
      padResetHeld = padReset
      const mousePan = cameraKey && (panPointer !== null || panDeltaX !== 0 || panDeltaY !== 0)
      const panHeld = mousePan || padPan
      const worldY = st.y - (oy ?? 0)
      // Camera shifts rebase the engine's screen coordinates; only world motion ends a parked panorama.
      const movingPlayer = playerSeen && !st.held && Math.hypot(worldX - lastPlayer.x, worldY - lastPlayer.y) > 0.1
      if (panHeld && !wasPanHeld) { panInterrupted = false; forceFollow = false }
      if (!panHeld) panInterrupted = false
      if ((panParked || panHeld) && movingPlayer) { forceFollow = true; panParked = false; if (panHeld) panInterrupted = true }
      if (domeChanged) { forceFollow = true; lead = 0 }
      if (snapToPortal || domeChanged) { panParked = false; panInterrupted = panHeld }
      const recenter = resetCamera
      resetCamera = false
      if (recenter) {
        panParked = false; panInterrupted = panHeld; forceFollow = true; lead = 0
        panPointer = null; panDeltaX = 0; panDeltaY = 0
        document.body.classList.remove('pigchicken-camera-dragging')
      }
      const panActive = panHeld && !panInterrupted
      if (panActive) panParked = true
      const manualView = panActive || panParked
      wasPanHeld = panHeld
      // (sitting at a fixed instrument, the camera follows her with her in the middle)
      const cameraMode = manualView ? 'fixed' : forceFollow || snapToPortal || zoom > 1 || p1Seated ? 'follow' : S.camera
      // aiming through a luneta, the view leans toward the aim, never so far that she leaves the screen
      const lean = p1Seated || snapToPortal || recenter ? { x: 0, y: 0 } : scopeLean(scopeDef, scopeK.get("p1") ?? 0, scopeAngle)
      const leanHalf = viewW / (2 * zoom) - 90
      const camLead = (snapToPortal || forceFollow) && !lean.x ? 0 : lean.x ? leanWithin(lead / zoom + lean.x + Math.sign(lean.x) * S.deadband / zoom, leanHalf, leanHalf) : lead / zoom
      let next = manualView || (st.held && !recenter) ? camX : cameraStep(camX, { mode: lean.x ? 'follow' : cameraMode, worldX, viewW, worldW, zoom, edgePad: sidePad, dt: snapToPortal || recenter ? 1 : dt, deadband: (snapToPortal || forceFollow || p1Seated) ? 0 : S.deadband / zoom, lag: snapToPortal || recenter ? 1 : forceFollow ? 12 : S.lag, lead: camLead })
      // at a Mesa de chickenchess with its board open: the table in the middle of the screen
      const chessFocus = manualView ? null : chessPlay.focus()
      if (chessFocus !== null) next = cameraStep(camX, { mode: 'follow', worldX: chessFocus, viewW, worldW, zoom, edgePad: sidePad, dt, deadband: 0, lag: 6, lead: 0 })
      else if (!manualView && flyerCam) next = cameraStep(camX, { mode: 'follow', worldX: flyerCam.focusX, viewW, worldW, zoom, edgePad: sidePad, dt, deadband: 0, lag: 8, lead: 0 })
      const worldTop = topRef.current
      const viewCentreY = st.height / 2
      const zoomGround = viewCentreY + (groundScreen - viewCentreY) / zoom
      const zoomTop = viewCentreY + (viewTop - viewCentreY) / zoom
      const zoomCeiling = viewCentreY + (topPad - viewCentreY) / zoom
      const yr = cameraYRange(zoomGround, worldTop, zoomTop, zoomCeiling)
      if (oy === null) oy = yr.lo
      // (sitting at a fixed instrument, it and its strings around her have to fit under the header)
      const seatAbove = p1Star || p1Clave ? FIXED_INSTRUMENTS.grandpiano.box.h + 20 : p1Seated && !p1Kit ? Math.max(HARP_BOX.h + 20, st.y - engine.getState().shoulder.y + SCALE_FAN_R * seatedFanSize(scaleSizeRef.current) * st.scale * 1.12 + 16) : 0
      // (up or down too, as far as her feet and her head stay on the screen where the camera would be without it)
      let lift = manualView ? 0 : -flyerLookDown
      if (lean.y && !manualView && !st.held) {
        const still = cameraYStep(oy, { worldY: st.y - oy, groundScreen: zoomGround, viewTop: zoomTop, ceilingScreen: zoomCeiling, dt: 1, lag: 1, top: worldTop, above: seatAbove })
        const feet = st.y - oy + still, bottom = viewCentreY + (st.height - viewCentreY) / zoom
        lift += leanWithin(-lean.y, feet - 220 * st.scale - zoomTop - 24, bottom - 24 - feet)
      }
      let nextOy = manualView || (st.held && !recenter) ? oy : cameraYStep(oy, { worldY: st.y - oy, groundScreen: zoomGround, viewTop: zoomTop, ceilingScreen: zoomCeiling, dt: snapToPortal || recenter ? 1 : dt, lag: snapToPortal || recenter ? 1 : forceFollow ? 12 : S.lag, top: worldTop, above: seatAbove, lift })
      if (zoom > 1 && !manualView && !st.held) {
        const feetY = st.y - oy
        const minY = zoomTop + 240 * st.scale - feetY, maxY = zoomGround - feetY
        const visibleY = minY <= maxY ? Math.max(minY, Math.min(maxY, nextOy)) : (minY + maxY) / 2
        nextOy = yr.fits ? yr.lo : Math.max(yr.lo, Math.min(yr.hi, visibleY))
      }
      const panRange = cameraXRange(viewW, worldW, zoom, sidePad)
      if (manualView) {
        next = Math.max(panRange.lo, Math.min(panRange.hi, next))
        nextOy = Math.max(yr.lo, Math.min(yr.hi, nextOy))
      }
      if (panActive) {
        const dx = mousePan ? -panDeltaX / zoom : 0, dy = mousePan ? panDeltaY / zoom : 0
        const speed = 720 * dt * (rightStick?.mag ?? 0)
        next = Math.max(panRange.lo, Math.min(panRange.hi, camX + dx - (padPan && rightStick ? rightStick.x * speed : 0)))
        nextOy = Math.max(yr.lo, Math.min(yr.hi, (oy ?? yr.lo) + dy + (padPan && rightStick ? rightStick.y * speed : 0)))
        panDeltaX = 0; panDeltaY = 0
      }
      // sucked into a portal far from the view (switching Pátio by the entry portal, say): the camera goes with her to
      // it on the same curve, ending where the follow camera would keep her there; a portal already in view stays put
      // coming out of the other portal of a pair in this Pátio: instead of jumping there, the camera runs from the first
      // portal to it while she comes out, so the way from one to the other shows
      const into = engine.getPortalTransit()
      if (portalCam && portalCam.mode !== into?.mode) portalCam = null
      if (into?.mode === 'enter' && (portalCam || into.k < 1)) {
        if (!portalCam) {
          const x1 = cameraStep(camX, { mode: 'follow', worldX: into.x + camX, viewW, worldW, zoom, edgePad: sidePad, dt: 1, deadband: S.deadband / zoom, lag: 1, lead: 0 })
          const y1 = cameraYStep(oy, { worldY: into.y + 80 * st.scale - oy, groundScreen: zoomGround, viewTop: zoomTop, ceilingScreen: zoomCeiling, dt: 1, lag: 1, top: worldTop })
          portalCam = { mode: 'enter', x0: camX, y0: oy, x1, y1 }
        }
      } else if (into?.mode === 'arrive' && into.glide && (portalCam || snapToPortal)) {
        // (this frame's camera is the jump to her: where the run ends)
        if (!portalCam) portalCam = { mode: 'arrive', x0: camX, y0: oy, x1: next, y1: nextOy }
      } else portalCam = null
      if (portalCam && into) {
        const u = into.k * into.k * (3 - 2 * into.k)
        next = portalCam.x0 + (portalCam.x1 - portalCam.x0) * u
        nextOy = portalCam.y0 + (portalCam.y1 - portalCam.y0) * u
      }
      firstPane = null
      secondary = []
      let groupFollow = false
      const take = ghostSessionRef.current
      if (take && !cameraBeforeGhost) cameraBeforeGhost = { x: camX, y: oy }
      if (!take && cameraBeforeGhost) {
        next = cameraBeforeGhost.x
        nextOy = cameraBeforeGhost.y
        cameraBeforeGhost = null
      }
      const recordingFocus = take?.engine?.getMotionState()
      if (recordingFocus) {
        next = cameraStep(camX, { mode: "follow", worldX: recordingFocus.x + camX, viewW, worldW, zoom, edgePad: sidePad, dt, deadband: 0, lag: 12, lead: 0 })
        nextOy = cameraYStep(oy, { worldY: recordingFocus.y - oy, groundScreen: zoomGround, viewTop: zoomTop, ceilingScreen: zoomCeiling, dt, lag: 12, top: worldTop })
      }
      if (!take && splitRef.current.players?.length && S.splitScreen && !editingRef.current && !portalCam && !snapToPortal) {
        const stage = { width: viewW, height: st.height, header: viewTop, edge: edgePadRef.current, worldWidth: worldW, worldTop }
        const environmentOf = (id: string) => `${mineStore.round ? mineStore.side(id) : ""}/${houseRoomsStore.shutRoomOf(id) ?? ""}`
        const players: CameraPlayer[] = [{ ...st, id: "p1", x: worldX, y: st.y - oy, zoom, environment: environmentOf("p1") }]
        for (const id of splitRef.current.players) {
          const partner = extras?.current?.get(id)?.getMotionState()
          if (!partner) continue
          const room = houseRoomsStore.roomOf(id)
          const otherDome = room ? shotRooms.get(room)?.dome : undefined
          combat.use(id)
          const base = otherDome ? clampZoom(otherDome.zoom / 100) : viewZoom
          const ownZoom = otherDome?.lockZoom ? base : scopeZoom(base, combat.def(), scopeK.get(id) ?? 0, zoomWhole)
          players.push({ ...partner, id, x: partner.x + camX, y: partner.y - oy, zoom: ownZoom, environment: environmentOf(id) })
        }
        combat.use("p1")
        const ownView = manualView || chessFocus !== null
        groupFollow = players.length > 1 && (!ownView || players.some(p => p.environment !== players[0].environment))
        if (groupFollow) {
          const groups = cameraGroups(players, stage, cameraMembership)
          cameraMembership.clear()
          for (const group of groups) for (const p of group.players) cameraMembership.set(p.id, group.players[0].id)
          const [first, ...rest] = groups
          if (first && rest.length) {
            firstPane = first.pane
            secondary = rest.map(group => ({ viewer: group.players[0].id, pane: group.pane, camera: paneCamera(group, stage) }))
            if (!ownView) {
              const own = paneCamera(first, stage)
              next = own.x
              nextOy = own.y
            }
          } else if (first) {
            const group = frameGroup({ x: next, y: nextOy, zoom }, first.bounds, stage)
            next = Math.max(panRange.lo, Math.min(panRange.hi, group.x))
            nextOy = Math.max(yr.lo, Math.min(yr.hi, group.y))
          }
        }
      }
      if (!groupFollow) cameraMembership.clear()
      changeSplit(secondary.map(v => v.viewer))
      for (const id of ["p1", ...(extras?.current?.keys() ?? [])]) combat.setPlayerRoom(id, shotRooms.get(houseRoomsStore.roomOf(id) ?? "") ?? null)
      // the other local players' chickens and the chicks that follow her live in the same camera
      const others = [...(extras?.current?.values() ?? []), ...(chicks?.current?.values() ?? []), ...(ghosts?.engines() ?? []), ...(npcs?.engines() ?? []), ...(flock?.engines() ?? [])]
      if (next !== camX || nextOy !== oy) {
        engine.shift(camX - next, nextOy - oy)
        others.forEach(o => o.shift(camX - next, nextOy - (oy as number)))
        camX = next; oy = nextOy
      }
      // her ground is the world's, wherever the camera puts it on the screen
      if (Math.abs(st.groundY - (G + oy)) > 0.01) engine.setGroundHeight(st.height - G - oy)
      st = engine.getMotionState()
      const camY = oy
      // the player in use lets the last soul of their cage in front out, where that cage is on the screen (in world
      // px), or, with it empty, calls their souls back
      const letSoulOut = (id: string) => {
        if (!combat.bagOfSouls.length) { combat.callSouls(); return }
        const at = cageBoxes.find(b => b.id === id && b.i === 0), scx = stageWidth() / 2, scy = stageHeight() / 2
        const eng = id === "p1" ? engine : extras?.current?.get(id), es = eng?.getMotionState()
        combat.releaseSoul(at ? { x: (at.cx - scx) / zoom + scx + camX, y: (at.cy - scy) / zoom + scy - camY } : { x: (es?.x ?? 0) + camX, y: (es?.y ?? 0) - camY - 200 * (es?.scale ?? 1) })
      }
      // the Gaiolas' binds of the player in use: "Trocar de gaiola" brings the next one to the front; "Soltar alma"
      // lets a soul out when it is let go, or, held for CAGE_HOLD with more than one cage, turns them instead
      const cageBinds = (id: string, a: Partial<Record<ChickenAction, boolean>>, p: Partial<Record<ChickenAction, boolean>>) => {
        if (a.cageSwap && !p.cageSwap) combat.rotateCages()
        let held = cageHolds.get(id) ?? 0
        if (a.cageRelease) {
          if (!p.cageRelease && combat.cages.length < 2) { letSoulOut(id); held = -1 }
          else if (held >= 0 && (held += dt) >= CAGE_HOLD) { combat.rotateCages(); held = -1 }
        } else { if (held > 0) letSoulOut(id); held = 0 }
        cageHolds.set(id, held)
      }
      // the resting height the parallax depths slide from (the floor near the screen's bottom)
      setCameraRestY(yr.lo)
      lastPlayer = { x: st.x + camX, y: st.y - camY }; playerSeen = true
      // the limits: walls and ceiling at the inner edge of the black frame (WorldLimits)
      const edges = cameraBounds(camX, { mode: take || groupFollow || manualView || forceFollow || zoom > 1 ? 'follow' : S.camera, viewW, worldW })
      const walls = { lo: edges.lo + LIMIT_BORDER, hi: edges.hi - LIMIT_BORDER, top: worldTop + LIMIT_BORDER + camY }
      // inside a house, its walls and its ceiling are hers
      const wallsOf = (id: string) => {
        const room = shotRooms.get(houseRoomsStore.roomOf(id) ?? "")
        return room && !room.dome ? { lo: room.rect.l - camX, hi: room.rect.r - camX, top: room.rect.t + camY } : walls
      }
      engine.setBounds(wallsOf("p1"))
      others.forEach(o => {
        const os = o.getMotionState()
        if (Math.abs(os.groundY - (G + camY)) > 0.01) o.setGroundHeight(os.height - G - camY)
        o.setBounds(walls)
      })
      extras?.current?.forEach((o, id) => { if (houseRoomsStore.roomOf(id)) o.setBounds(wallsOf(id)) })
      ghosts?.frame({
        elements: ghostElements, catalog: ghostCatalogRef.current, camX, camY, zoom, dt, walls,
        session: take, devices: devicesRef.current, aimDeadzone: controls.analog.deadzoneR, vignette: ghostVignette.current, boxes: worldBoxes,
        zone: (x, y) => {
          const spot = zoneAt(playZones, x, y, true)
          return spot ? soundZoneOf(spot.id, spot.zone, zoneBlockSolo()) : NO_SCENE_ZONE
        },
        players: [
          { id: "p1", os: st },
          ...[...(extras?.current?.entries() ?? [])].map(([id, o]) => ({ id, os: o.getMotionState() })),
        ].map(({ id, os }) => ({ x: os.x + camX, y: os.y - camY, room: houseRoomsStore.roomOf(id) })),
      })
      { const room = shotRooms.get(houseRoomsStore.roomOf("p1") ?? ""), door = room?.doors?.[0]
        flock?.frame({
          elements: ghostElements, camX, camY, zoom, dt, walls, editing: editingRef.current,
          view: { l: camX + viewW / 2 - viewW / 2 / zoom, r: camX + viewW / 2 + viewW / 2 / zoom },
          leader: door ? { x: (door.l + door.r) / 2, y: door.b, vx: 0, grounded: true, scale: st.scale } : { x: st.x + camX, y: st.y - camY, vx: st.vx, grounded: st.grounded, scale: st.scale },
        }) }
      clearUseTags()
      npcs?.frame({
        elements: ghostElements, camX, camY, zoom, dt, walls, boxes: worldBoxes, editing: editingRef.current, first: engine,
        seat: (id, from) => chessPlay.npcSeat(id, from, now),
        players: [["p1", engine] as const, ...(extras?.current?.entries() ?? [])].map(([id, eng]) => ({ id, eng, os: eng.getMotionState() })).map(({ id, eng, os }) => ({ id, eng, x: os.x + camX, y: os.y - camY, vx: os.vx, vy: os.vy, grounded: os.grounded })),
      })
      // the zoom pivots on the stage's centre, so a new stage size (the editor's dock) also redraws it
      if (worldRef.current && (camX !== drawnCamX || camY !== drawnCamY || zoom !== drawnZoom || stageWidth() !== drawnW || stageHeight() !== drawnH)) {
        const world = worldRef.current
        world.style.transform = worldTransform(camX, camY, zoom)
        holdLayer(world, zoom)
        world.style.transformOrigin = "0 0"
        setPlatformWorldOffset(world, -camX, camY)
        drawnCamX = camX; drawnCamY = camY; drawnZoom = zoom; drawnW = stageWidth(); drawnH = stageHeight()
      }
      if (fgRef?.current) {
        fgRef.current.style.transform = worldTransform(camX, camY, zoom)
        holdLayer(fgRef.current, zoom)
        fgRef.current.style.transformOrigin = "0 0"
      }
      // the layers above the chicken and the editor's handles follow the same camera
      moveLiveCamera(camX, camY, zoom)
      moveSplitCameras(firstPane, secondary)
      if (secondary.length) splitRef.current.views?.paint(secondary, liveCamera, worldRef.current)
      engine.setCameraZoom(zoom)
      others.forEach(o => o.setCameraZoom(zoom))
      // the Zona where each chicken stands: its gravity and the x-ray look (zone-physics.ts); the online players'
      // chickens ask the same zones (setLiveZones)
      setLiveZones(playZones)
      const zoneFxOf = (o: ChickenEngine) => { const os = o.getMotionState(); const fx = zoneEffectsAt(playZones, os.x + camX, os.y - camY - 60 * os.scale); const held = combat.stopTime; o.setZoneEffects({ ...fx, ...(held < 1 ? { time: (fx.time ?? 1) * held } : {}), ...(weather.zapped(o) ? { xray: true } : {}) }) }
      zoneFxOf(engine); others.forEach(zoneFxOf)

      // ---------- aim ----------
      // picked up by the pointer: every action but Throw waits until she is let go
      const dragged = st.held
      plates.forEach((p, eng) => { if (p.up && p.frames >= 2) { eng.setPlate(null); plates.delete(eng) } else p.frames++ })
      const actNow = dragged ? onlyThrow(engine.getActions()) : engine.getActions()
      // a click or a tap on what Pegar offers: Pegar pressed for this frame (let go on the next)
      const act = grabTap && !dragged ? { ...actNow, grab: true } : actNow
      grabTap = false
      if (dragged) { mouseBtn.fire = false; lWalk = false; rDown = null; rUp = null; slotPick = 0; slotTap.current = 0; barMove.current = null; barToss.current = null; wheel = 0 }
      const an = controls.analog
      const devs = activeDevices
      if (noMouse() && (mouse || mouseBtn.fire || mouseBtn.throw || rDown)) { mouse = null; mouseBtn.fire = false; mouseBtn.throw = false; lWalk = false; rDown = null; rUp = null }
      const rightStickForAim = stickFor(devs, 1, an.deadzoneR), leftStick = stickFor(devs, 0, an.deadzoneL) ?? (take ? null : readTouchMoveStick(an.deadzoneL))

      // ---------- the inventory wheel: open while its button is held; point at an item (mouse, right stick, touch) ----------
      // letting go of the button closes it and equips the item pointed at; fire, jump or run pressed with an item
      // pointed at equips it and closes the wheel too
      combat.setInventoryLimit(inventoryLimitRef.current)
      combat.setNoteLoad(noteLoadRef.current)
      combat.setNoteForces(noteForcesRef.current)
      combat.setEnemyPiks(piksRef.current)
      const slots = combat.inventory, nSlots = slots.length
      const slotsKey = `${combat.inventoryGroups.join("")}:${combat.current}:${slots.some(Boolean) ? 1 : 0}`
      if (slotsKey !== slotsShown) { slotsShown = slotsKey; setInvKey(slotsKey) }
      barItems.current = slots
      let wheelPick = 0
      const showWheel = (on: boolean) => {
        if (wh.open === on) return
        wh.open = on; wh.at = now; wh.hover = -1
        wheelPtr.current = null; wheelTap.current = null
        setWheelOpen(on)
      }
      const confirmWheel = () => { if (wh.hover >= 0 && wh.hover < nSlots) wheelPick = wh.hover + 1; showWheel(false) }
      if ((act.deselectItem && !prev.deselectItem) || dragged) showWheel(false)
      else if (act.itemWheel && !prev.itemWheel && !wh.open) showWheel(true)
      else if (!act.itemWheel && wh.open) confirmWheel()
      else if (wh.open && wh.hover >= 0) {
        const firePressed = act.fire && !prevFire
        if (firePressed || (act.jump && !prev.jump) || (act.run && !prev.run)) { if (firePressed) fireBlock = true; confirmWheel() }
      }
      if (wh.open) {
        const g = wheelGeom()
        let hov = wh.hover >= nSlots ? -1 : wh.hover
        // the right stick (or the on-screen one) pushed far enough points at a slice; at rest it keeps the last one
        const stick = rightStickForAim ?? wheelJog.current ?? (touchAim.current && touchAim.current.mag > 0.4 ? touchAim.current : null)
        const ptr = wheelPtr.current
        if (stick && (stick.mag ?? 1) > 0.5) hov = wheelSliceAt(Math.atan2(stick.y, stick.x), nSlots)
        else if (ptr && Math.hypot(ptr.x - g.cx, ptr.y - g.cy) > g.rIn * 0.35) hov = wheelSliceAt(Math.atan2(ptr.y - g.cy, ptr.x - g.cx), nSlots)
        if (wheel) { hov = wrapSlot((hov < 0 ? combat.current : hov) + Math.sign(wheel), nSlots); wheel = 0 }
        if (hov !== wh.hover) { wh.hover = hov; if (hov >= 0) playWeaponSound("tick", null) }
        // a click or a tap: on the ring equips that slice, anywhere else just closes
        const tap = wheelTap.current
        wheelTap.current = null
        if (tap) {
          const r = Math.hypot(tap.x - g.cx, tap.y - g.cy)
          if (r >= g.rIn * 0.6 && r <= g.rOut * 1.12) wheelPick = wheelSliceAt(Math.atan2(tap.y - g.cy, tap.x - g.cx), nSlots) + 1
          showWheel(false)
        }
        if (escape || slotPick) showWheel(false)
      }
      escape = false
      // brooding with an item in the wing is aiming: she stays put and the aim is locked while brood is held
      const armed = !!combat.held
      const aimLock = act.down && armed && st.grounded
      // the movement keys aim in the 8 directions (brood is not a direction, crouch is down): without the mouse always;
      // with the mouse only once it has been still for `keysAimRelease` (0 = never)
      const keysOwn = keysAimFor(devs), keysAfterMouse = keysAimAfterMouse(devs, S.keysAimRelease)
      const keyDir = { x: (act.right ? 1 : 0) - (act.left ? 1 : 0), y: (act.crouch ? 1 : 0) - (act.up ? 1 : 0) }
      const keysPressed = (keysOwn || keysAfterMouse) && (keyDir.x !== 0 || keyDir.y !== 0)
      // the wheel's stick choices are not aim: while it is open the aim stick is not held
      const liveStick = wh.open ? null : rightStickForAim ?? touchAim.current
      if (liveStick) { heldStick = { stick: liveStick, touch: !rightStick }; stickOwner.moved(1, now); owner.release() }
      // the left stick or the movement keys take the aim back from a mouse / aim stick still for `aimRelease`
      if (leftStick || (keysOwn && keysPressed)) { owner.otherAim(now, S.aimRelease); stickOwner.otherAim(now, S.aimRelease) }
      // with the mouse, the keys wait for it to be still for `keysAimRelease`
      if (keysAfterMouse && keysPressed) { owner.otherAim(now, S.keysAimRelease); stickOwner.otherAim(now, S.keysAimRelease) }
      const keys = keysOwn || (keysAfterMouse && !owner.owns) ? keyDir : { x: 0, y: 0 }
      const held = !liveStick && stickOwner.owns ? heldStick : null
      // her shoulder as drawn (it turns with her body on walls)
      const origin = engine.getState().shoulder
      // a quick tap on the on-screen right stick: aim at the nearest enemy (dummies when none is left) and fire for a moment
      if (tapShot.current) { if (!wh.open) autoUntil = now + 260; tapShot.current = 0 }
      let autoAt: { x: number; y: number } | null = null
      if (now < autoUntil) {
        let best = Infinity
        const pick = (kinds: string[]) => combat.targets.forEach(t => {
          if (!kinds.includes(t.kind) || t.deadT > 0 || t.state === "dead" || t.state === "converted") return
          const cx = t.x - camX, cy = t.y - t.h / 2 + camY, dd = Math.hypot(cx - origin.x, cy - origin.y)
          if (dd < best) { best = dd; autoAt = { x: cx, y: cy } }
        })
        pick(["alien", "zombie"])
        if (!autoAt) pick(["dummy"])
      }
      const unzoom = (p: { x: number; y: number }) => zoom !== 1 ? {
        x: (p.x - stageWidth() / 2) / zoom + stageWidth() / 2,
        y: (p.y - stageHeight() / 2) / zoom + stageHeight() / 2,
      } : p
      const aimMouse = mouse && unzoom(mouse)
      // Tela serve como mira: the finger on the scene aims and fires; after it lifts (and two frames held at least)
      // the aim stays on it for one more frame, the one that lets go
      let screenAt: { x: number; y: number } | null = null, screenFire = false
      if (screenFinger) {
        const f = screenFinger
        if (wh.open || dragged || p1Seated || !controls.touchScreenAim) screenFinger = null
        else {
          screenAt = unzoom(f)
          if (f.up && f.frames >= 2) screenFinger = null
          else { f.frames++; screenFire = true }
        }
      }
      // while the wheel is open the mouse and the right stick choose items, not the aim
      aim = resolveAim({
        rightStick: wh.open ? null : rightStickForAim ?? (held && !held.touch ? held.stick : null), mouse: autoAt ?? screenAt ?? (owner.owns && !wh.open && !panActive ? aimMouse : null),
        touch: wh.open ? null : throwAim.current ?? touchAim.current ?? (held?.touch ? held.stick : null), leftStick, keys, origin,
        face: st.face, aimMagnetDeg: an.aimMagnetDeg,
      })
      const d = combat.def()
      // the aim starts at the muzzle: with the cursor, turn the item until the line through its muzzle
      // (not her shoulder) passes over the cursor
      const tgt = aim.target
      // (the scale's drawing is round her shoulder: its cells go by the shoulder → reticle angle, not the muzzle's)
      const fanAngle = aim.angle
      // (every item: one held at the mouth is off her shoulder even with its muzzle straight ahead of its pivot)
      if (armed && tgt) {
        const pd = classItem(d, pointClassOf(engine.speciesNow()))
        const a = aimThrough(tgt, aim.angle, (angle, muzzle) => muzzle ? engine.heldPoint(angle, d.muzzleX, d.muzzleY) : engine.heldPoint(angle, pd.pivotX, pd.pivotY))
        aim = { ...aim, angle: a, dx: Math.cos(a), dy: Math.sin(a) }
      }
      // a jump shakes the aim for a moment (a super jump, crouch + jump, more): a wobble that fades out
      if (!st.grounded && st.vy < -250 && st.vy < prevVy - 250) {
        const amp = act.crouch ? S.superJumpShake : S.jumpShake
        if (amp > 0 && amp >= shake) { shake = amp; shakeT = 0 }
      }
      prevVy = st.vy
      if (shake > 0) {
        shakeT += dt
        const k = Math.max(0, 1 - shakeT / 0.45), t = shakeT * 2 * Math.PI
        if (k <= 0) shake = 0
        else {
          const w = Math.sin(t * 13 + shakePhase[0]) * 0.55 + Math.sin(t * 21 + shakePhase[1]) * 0.3 + Math.sin(t * 34 + shakePhase[2]) * 0.15
          const a = aim.angle + (shake * k * k * w * Math.PI) / 180
          aim = { ...aim, angle: a, dx: Math.cos(a), dy: Math.sin(a) }
        }
      }
      // a soul that shakes her aim (lib/pigchicken/soul-acts.ts): it sways for a moment
      const skew = combat.aimSkew
      if (skew) { const a = aim.angle + skew; aim = { ...aim, angle: a, dx: Math.cos(a), dy: Math.sin(a) } }
      // Golpe desenhado (the right button, a finger dragged on the screen around her, or the touch Punch dragged out
      // of its circle): while held, each frame records the angle around her shoulder (the pointer's or the finger's;
      // the Punch's turns from where she aims); let go, the drawing becomes the blow's move. A click that drew less
      // than DRAWN_MIN_SWEEP is a blow of the combo right away, aimed at the clicked point; with the item's
      // point-and-click it also walks her toward that point when it is out of the blow's reach (the blow does not wait)
      let meleePath: SwingPath | null = null, heavyPath: SwingPath | null = null, clickStrike = false, meleeHeld: 'press' | 'draw' | null = null
      let heavyLive: { a: number; r: number } | null = null, heavyOut = false
      const strongMode = d.heavyDrawnMode
      const chargeFraction = combat.heavyCharge
      const strongReach = d.heavyRange * (1 + chargeFraction * (d.heavyReachMax - 1)) + (combat.held ? d.length * st.scale * (1 + chargeFraction * (d.heavySizeMax - 1)) : 0)
      // live: while it is held the blade follows the pointer (meleeLive, every frame); let go, nothing more comes out
      const live = d.drawnMode === "live"
      let meleeLive: { a: number; r: number } | null = null, meleeOut = false
      const flick = d.drawnMode === "flick", flickTime = flickTimes(d)
      const playDrawing = (samples: typeof drawing, time?: DrawnTime) => {
        const p = d.drawnFollow ? sketchPath(samples, combat.drawnReach(st.scale), drawGrow, d.drawnMinArc, time) : drawnPath(samples, undefined, d.drawnMinArc, time)
        return p && flick ? { ...p, flick: true } : p
      }
      // (flick: with no flick in the drag, the whole drawing, as replay; after one, what is left since the last flick's
      // blow, in line after the ones still to play)
      const finishDrawing = () => {
        if (live) return null
        if (!flick) return playDrawing(drawing)
        if (!flicks.gave) return playDrawing(drawing, flickTime.rest)
        flicks.finish(drawing, flickTime.rest)
        return null
      }
      {
        const toStage = (p: { x: number; y: number }) => zoom !== 1
          ? { x: (p.x - stageWidth() / 2) / zoom + stageWidth() / 2, y: (p.y - stageHeight() / 2) / zoom + stageHeight() / 2 }
          : p
        const around = (p: { x: number; y: number }) => { const m = toStage(p); return Math.atan2(m.y - origin.y, m.x - origin.x) }
        // where a finger on the screen draws a blow instead of aiming: around her shoulder (client px)
        ring = { x: (origin.x - stageWidth() / 2) * zoom + stageWidth() / 2, y: (origin.y - stageHeight() / 2) * zoom + stageHeight() / 2, r: combat.drawnReach(st.scale) * 1.5 * zoom }
        // Atirar goes first (combat's fireFirst): what was drawn is dropped, and with the button or the finger still
        // down the drawing starts over from where it is. Let go meanwhile, nothing comes out
        if (combat.fireFirst) {
          drawing = []; flicks.clear()
          if (rDown) { rDown = rUp ? null : { ...rDown, at: mouse ?? rDown.at, spent: true }; rUp = null }
          if (screenDraw?.moved) screenDraw = screenDraw.up ? null : { ...screenDraw, x0: screenDraw.x, y0: screenDraw.y, spent: true }
          const p = punchDraw.current
          if (p) punchDraw.current = p.up ? null : { ...p, base: p.turn ?? 0, spent: true }
        }
        const pd = punchDraw.current, sd = screenDraw
        meleeHeld = rDown && !rUp || sd?.moved && !sd.up || pd && !pd.up ? 'draw' : act.melee ? 'press' : null
        if (!drawing.length) { liveOn = false; flicks.start() }
        const record = (p: { x: number; y: number }) => {
          const m = toStage(p)
          if (!drawing.length) { drawFrom = { x: origin.x, y: origin.y }; drawGrow = false }
          drawing.push({ t: now / 1000, a: around(p), x: m.x - drawFrom.x, y: m.y - drawFrom.y })
        }
        if (rDown && mouse) {
          if (!drawing.length) record(rDown.at)
          record(rUp ?? mouse)
        }
        else if (sd?.moved) {
          if (!drawing.length) record({ x: sd.x0, y: sd.y0 })
          record(sd)
        }
        else if (pd && pd.turn !== null) {
          if (!drawing.length) { punchFrom = aim.angle; punchRot = punchFrom - Math.atan2(pd.dy, pd.dx); drawGrow = true }
          const c = Math.cos(punchRot), s = Math.sin(punchRot)
          drawing.push({ t: now / 1000, a: punchFrom + pd.turn - (pd.base ?? 0), x: pd.dx * c - pd.dy * s, y: pd.dx * s + pd.dy * c })
        }
        const blocked = p1Seated || wh.open || st.held
        const playStrong = (samples: typeof drawing, time?: DrawnTime) => {
          const p = d.drawnFollow ? sketchPath(samples, strongReach, strongStick, d.drawnMinArc, time) : drawnPath(samples, undefined, d.drawnMinArc, time)
          return p && strongMode === "flick" ? { ...p, flick: true } : p
        }
        const canDrawStrong = (d.drawnFollow || strongMode !== "replay") && !blocked && !cancelPecks && !fireBlock &&
          (d.meleeOnly || d.id === "chainBlow" || d.id === "tailBlow" || d.id === "punchBlow") && !d.deck && !d.grapple && !d.returnThrow && !d.fencing
        if (!canDrawStrong || !combat.heavyCharging) { strongDrawing = []; strongGave = false; strongFlicks.clear() }
        else if (combat.swing?.live?.held && combat.swing.heavy) strongGave = true
        if (canDrawStrong) {
          const stick = act.fire ? touchAim.current : null
          const pointer = screenFire ? screenAt : mouseBtn.fire && mouse ? toStage(mouse) : null
          const addPoint = (p: { x: number; y: number }) => {
            const x = p.x - strongFrom.x, y = p.y - strongFrom.y
            // (the pointer's angle is around where her shoulder is now, as in the quick drawing)
            strongDrawing.push({ t: now / 1000, a: strongStick ? Math.atan2(y, x) : Math.atan2(p.y - origin.y, p.x - origin.x), x, y })
          }
          if (pointer || stick) {
            if (!strongDrawing.length) { strongFrom = { x: origin.x, y: origin.y }; strongStick = !pointer; strongGave = false; strongFlicks.start() }
            if (fireStart && mouseBtn.fire) addPoint(toStage(fireStart))
            if (pointer) addPoint(pointer)
            else if (stick) addPoint({ x: strongFrom.x + stick.x * stick.mag * 100, y: strongFrom.y + stick.y * stick.mag * 100 })
          } else if (strongDrawing.length && !act.fire) {
            if (fireEnd) addPoint(toStage(fireEnd))
            else if (screenAt) addPoint(screenAt)
            // (after a flick, what is left since the last one waits in line; the blade that followed the drag just goes back)
            if (strongMode === "flick" && strongGave) strongFlicks.finish(strongDrawing, flickTime.rest)
            else if (!strongGave) heavyPath = playStrong(strongDrawing, strongMode === "flick" ? flickTime.rest : undefined)
            strongDrawing = []
          }
          if (combat.heavyCharging && strongDrawing.length > 1) {
            if (strongMode === "live") heavyLive = liveTarget(strongDrawing, strongReach, strongStick, d.drawnFollow)
            else if (strongMode === "flick") { strongFlicks.hold(strongDrawing, flickTime.flick); strongGave = strongFlicks.gave }
          }
          if (strongMode === "flick") {
            heavyOut = strongFlicks.out(strongDrawing.length > 0)
            const next = heavyPath ? null : strongFlicks.next(combat.drawnReady)
            if (next) heavyPath = playStrong(next.samples, next.time)
          }
        }
        fireStart = null; fireEnd = null
        const manualWalk = act.left || act.right || act.up || act.jump
        if (lWalk && mouse && !blocked && !combat.held && !manualWalk) engine.walkTo(mouse)
        if (screenFinger && !screenFinger.up && screenFinger.walk && !blocked && isMeleeTouch() && !manualWalk) {
          engine.walkTo({ x: screenFinger.x, y: screenFinger.y })
        }
        if (rDown && rUp) {
          const press = rDown, up = rUp, gave = !!rDown.spent || (live && liveOn) || (flick && flicks.gave), path = blocked ? null : finishDrawing()
          rDown = null; rUp = null; drawing = []
          if (path) meleePath = path
          // (a live drawing that already gave blows is not a click when it is let go)
          else if (!blocked && !gave) {
            clickStrike = true
            const at = toStage(up), wo = { x: origin.x + camX, y: origin.y - camY }, goal = { x: at.x + camX, y: at.y - camY }
            const a = Math.atan2(goal.y - wo.y, goal.x - wo.x)
            aim = { ...aim, angle: a, dx: Math.cos(a), dy: Math.sin(a) }
            const reach = press.pc && !manualWalk ? combat.pointClickReach(st.scale) : null
            if (reach !== null && Math.hypot(goal.x - wo.x, goal.y - wo.y) > reach) engine.walkTo(up)
          }
        } else if (sd?.up || pd?.up) {
          // (a drag too short to be a move is a blow of the combo, like a tap)
          if (sd?.up) screenDraw = null; else punchDraw.current = null
          meleePath = blocked ? null : finishDrawing()
          clickStrike = !blocked && !meleePath && !sd?.spent && !pd?.spent && !(live && liveOn) && !(flick && flicks.gave)
          drawing = []
        } else if (!rDown && !pd && !sd?.moved) drawing = []
        else if (live && !blocked && drawing.length > 1) {
          meleeLive = liveTarget(drawing, combat.drawnReach(st.scale), drawGrow, d.drawnFollow)
          if (meleeLive) liveOn = true
        }
        // a flick: the drawing since the last one, up to this one's end, is a blow; held on, it records from there
        else if (flick && !blocked && drawing.length > 1) flicks.hold(drawing, flickTime.flick)
        // the pieces waiting play one by one, each when the move before it is over (not one that would wait forever)
        if (blocked || !flick) flicks.clear()
        else {
          meleeOut = flicks.out(drawing.length > 0)
          const next = meleePath ? null : flicks.next(combat.drawnReady)
          if (next) meleePath = playDrawing(next.samples, next.time)
        }
      }
      const chorusSpeed = (id: string) => combat.groove(id).chorus ? getChickenConfig().params.grooveSpeed : 1
      const muzzleAt = (a: number) => armed ? engine.heldPoint(a, d.muzzleX, d.muzzleY) : origin
      const throwDown = (act.throw || mouseBtn.throw) && engine.canThrow()
      engine.setGame({
        // brooding does not freeze her: "frente + chocar" walks at its own speed (0 keeps her still), aiming with the item;
        // a held Throw uses the bird's ground/air slowdown (switching items cancels it)
        throwHeld: !wh.open && throwDown && armed && !combat.throwVoid,
        aimFace: aimFacing(aim, { x: st.x, y: st.y + CHICKEN_SHOULDER.y * st.scale }, st.scale),
        lookAngle: aim.source === 'rightStick' || aim.source === 'leftStick' || aim.source === 'touch' || aim.source === 'keys' ? aim.angle : null,
        ...effectGame(combat.effect, d.weight * combat.footwork * chorusSpeed("p1"), combat.effects),
      })

      // ---------- combat (world coordinates) ----------
      if (fireBlock && !act.fire) fireBlock = false
      prevFire = act.fire
      const fire = !wh.open && !fireBlock && (act.fire || mouseBtn.fire || screenFire || fingers.length > 0 || (!!autoAt && now < autoUntil) || strongFlicks.out(false)), melee = !wh.open && (act.melee || clickStrike || !!meleePath)
      // Próximo item / Item anterior and the group switches repeat while held (Controles → Inventário)
      let pick = quickSwitchStep(act, prev, engine.isShiftHeld(), quickSwitch, dt, controls.inventory.repeatDelay, controls.inventory.repeatInterval)
      const groupPick = groupSwitchStep(act, prev, groupSwitch, dt, controls.inventory.repeatDelay, controls.inventory.repeatInterval)
      let pickVar = pickVariations(controls, act)
      if (wheel) { pick = wheel > 0 ? 1 : -1; pickVar = controls.variations[wheel > 0 ? "nextItem" : "prevItem"]; wheel = 0 }
      const group = wh.open ? null : groupPick
      const move = barMove.current
      barMove.current = null
      const tossAt = barToss.current && engine.canThrow() ? unzoom(barToss.current) : null
      const toss = tossAt ? { item: barToss.current!.item, x: tossAt.x + camX, y: tossAt.y - camY } : null
      barToss.current = null
      const input = {
        deselect: act.deselectItem && !prev.deselectItem,
        cancelFire: cancelPecks || wh.open || fireBlock || document.hidden || st.held || st.state.startsWith('portal'),
        fire, firePressed: fire && !prev.fire, melee: melee && !prev.melee, meleePath, meleeLive, meleeOut, meleeHeld: wh.open ? null : meleeHeld, heavyPath, heavyLive, heavyOut, heavyDrawn: strongGave,
        throwHeld: throwDown && !wh.open, throwReleased: !throwDown && !!prev.throw && !wh.open,
        reload: (() => {
          const menuReload = padButtons.has("Pad:b9")
          let pressed = act.reload && !prev.reload
          if (menuReload && act.reload) {
            if (!prev.reload) { reloadPending = true; reloadPendingAt = now; reloadFired = false }
            if (padPan && reloadPending) { reloadPending = false; reloadFired = true }
            else if (reloadPending && now - reloadPendingAt >= 180) { pressed = true; reloadPending = false; reloadFired = true }
          } else if (reloadPending && prev.reload && !act.reload) {
            if (!reloadFired) pressed = true
            reloadPending = false; reloadFired = false
          }
          return pressed
        })(), pick: wh.open ? 0 : pick, slot: wheelPick || slotPick || slotTap.current, grab: act.grab && !prev.grab, grabHeld: act.grab, grabReleased: !act.grab && !!prev.grab, grabRun: engine.grabIsRun(), runPressed: act.run && !prev.run && engine.runStores(),
        grabKeep: !!combat.seated && grabIsSeatBind(controls, devs, drumKeys, padButtonValues(devs), seatTokens(seatBindsOf(combat.seated.kind), controls, devs, drumKit())) || (p1Clave && engine.grabIsRun()),
        fireDepth: wh.open || fireBlock ? 0 : fireDepth(controls, devs, padButtonValues(devs)), moves: movesOf(act),
        groupPick: group, move, toss, pickVariations: pickVar, groupVariations: groupVariations(controls, group),
        variation: !wh.open && variationPress(act, prev),
      }
      slotPick = 0; slotTap.current = 0
      // (sitting at a fixed instrument its own binds come first: L3 is the Harpa's sustenido and the Bateria's Ataque
      // there, not Soltar alma)
      cageBinds("p1", p1Seated ? {} : act, p1Seated ? {} : prev)
      prev = { ...act, fire, melee, throw: throwDown }
      const boxes = worldBoxes
      const body = { x: st.x + camX, y: st.y - camY, face: st.face, scale: st.scale, grounded: st.grounded, state: bodyState(st), vx: st.vx, vy: st.vy, angle: st.angle, species: st.species, invLimits: engine.inventoryLimits() }
      const worldOrigin = { x: origin.x + camX, y: origin.y - camY }
      // the enemies move inside the scene she is in: the same for every screen size (and every player)
      const sceneL = Math.min(sceneAt(body.x), worldScenes(S.screens) - 1) * SCENE_W
      combat.setView(sceneL, sceneL + SCENE_W)
      combat.setBirdSky(0, worldW, topRef.current)
      // enemies are made by the lobby's owner (online): here, or asked of it
      const spawnEnemies = (s: NetSpawn) => {
        if (net.follower) { net.requestSpawn(s); return }
        const bounds = { l: s.l, r: s.r }
        if (s.what === "aliens") combat.spawnAliens(G, s.x, bounds, alienPattern(s.p), s.n, s.cfg, s.y, s.b)
        else if (s.what === "zombies") combat.spawnZombies(G, s.x, s.n ?? horde.zombies, bounds, s.b)
        else if (s.what === "alien") {
          // a card of the Catálogo dragged here: that variation (its species' base when this browser lacks it)
          const asked = s.v ? catalog.find(v => v.id === s.v) : undefined
          const species = asked?.species ?? CATALOG_SPECIES[Math.floor(Math.random() * CATALOG_SPECIES.length)]
          const variant = asked ?? variantFor(catalog, undefined, species)
          combat.addTrainingAlien(s.x, s.y, { ...variantSize(variant), hp: variant.hp, data: variantData(variant) })
        } else combat.addTrainingZombie(s.x, s.y)
      }
      const scene = { l: sceneL, r: sceneL + SCENE_W }
      for (const asked of net.frame(now)) spawnEnemies(asked)
      for (const request of trainingSpawns?.current.splice(0) ?? []) spawnEnemies({ what: request.kind === "alien" ? "alien" : "zombie", x: request.x, y: request.y, ...scene, ...(request.variant ? { v: request.variant } : {}) })
      let gongHit = false, resetHit = false
      const gongStrikes: string[] = []
      const entityKnocks = new Map<string, number>()
      combat.pressed.splice(0).forEach(id => {
        if (id === "gong") gongHit = true
        else if (id === "reset") resetHit = true
        else if (isEntityLabel(id)) entityKnocks.set(id, (entityKnocks.get(id) ?? 0) + 1)
        else if (id.startsWith("firework:")) {
          const lid = id.slice(9), l = fireworkLaunchers.find(o => o.id === lid)
          if (l && l.params.trigger === "hit") launchFromLauncher(l)
        }
        else if (id.startsWith("gong:")) gongStrikes.push(id.slice(5))
        else if (id === "aliens") {
          const press = combat.pressedAliens.shift()
          spawnEnemies({ what: "aliens", x: body.x, y: press?.y ?? body.y, p: horde.pattern, ...(press?.cfg ? { cfg: press.cfg } : {}), ...(press?.b ? { b: press.b } : {}), ...scene })
        }
        else if (id === "zombies") spawnEnemies({ what: "zombies", x: body.x, y: body.y, n: horde.zombies, ...combat.pressedZombies.shift(), ...scene })
        else if (id === "zcount") horde.zombies = ZOMBIE_COUNTS[(ZOMBIE_COUNTS.indexOf(horde.zombies) + 1) % ZOMBIE_COUNTS.length]
        else if (id === "pattern") horde.pattern = (horde.pattern + 1) % ALIEN_PATTERNS.length
      })
      combat.pressedAliens.length = 0; combat.pressedZombies.length = 0
      // the horde buttons in Modo switch: what they call by themselves while on, where she is (like a press)
      combat.autoSpawns.splice(0).forEach(a => spawnEnemies(a.what === "aliens" ? { what: "aliens", x: body.x, y: a.y ?? body.y, n: a.n, p: horde.pattern, ...(a.cfg ? { cfg: a.cfg } : {}), ...(a.b ? { b: a.b } : {}), ...scene } : { what: "zombies", x: body.x, y: body.y, n: a.n, ...(a.b ? { b: a.b } : {}), ...scene }))
      buttonLabels.aliens = tr("ALIENS"); buttonLabels.pattern = tr("PADRÃO: {name}", { name: tr(alienPattern(horde.pattern).label).toUpperCase() })
      buttonLabels.zombies = tr("ZUMBIS"); buttonLabels.zcount = tr("ZUMBIS: {n}", { n: horde.zombies })
      // Register every local player before the shared projectile update, including its owner.
      // (id: the local player each one is, for what their souls flying free do to them; the chicks have none)
      const playerOf = new Map([[engine, "p1"] as const, ...Array.from(extras?.current?.entries() ?? [], ([id, e]) => [e, id] as const)])
      // each one's barra de música (lib/pigchicken/groove.ts), over her head
      {
        const gp = getChickenConfig().params
        combat.setGrooveRules({ hit: gp.grooveHit, rebate: gp.grooveRebate, cancel: gp.grooveCancel, play: gp.groovePlay, time: gp.grooveTime, speed: gp.grooveSpeed })
        playerOf.forEach((id, e) => { const g = combat.groove(id); e.setGroove(g.bar, g.chorus); sayGroove(id, g) })
      }
      // a zombie biting this browser's chicken takes some of her health and pushes her a little (grabbed on a wall she
      // only flinches; at a fixed instrument she keeps her seat)
      combat.setHurt((amount, fromX, push) => {
        engine.hurt(amount, fromX - camX)
        if (engine.getMotionState().state !== "seat") engine.impulse(push.x, push.y, true, amount, false)
      })
      // the players' shots, blows and throws hurt each other in this Pátio (Configurações do Pátio)
      combat.setPvp(matchPlay.pvp(pvpRef.current))
      // each class's hit-area (lib/chicken/body-frame.ts, edited in the Vestiário)
      const { frames, enemyVisuals, headGear } = getChickenConfig()
      combat.enemyEffects.settings = enemyVisuals; combat.headgear.settings = headGear
      combat.setBlastActors([engine, ...Array.from(extras?.current?.values() ?? []), ...Array.from(chicks?.current?.values() ?? [])].map(eng => {
        const st = eng.getMotionState(), x = st.x + camX, y = st.y - camY
        return { id: playerOf.get(eng), box: bodyBox(frames, st.species, x, y, st.scale, st.face, poseOf(st.state, st.grounded, st.angle), st.angle), v: { x: st.vx, y: st.vy }, push: (vx: number, vy: number, damage?: number) => eng.impulse(vx, vy, true, damage), head: () => { const h = eng.getHead(); return h && { x: h.x + camX, y: h.y - camY, r: h.r } }, face: st.face, hp: eng.getHp, gear: eng.getHeadGear, setWear: eng.setHeadWear, snap: eng.snapHead, wound: eng.takeHurt }
      }))
      // the weather, before the shots move: the wind on everyone, the lightning, what the rain does
      weather.step(dt, {
        // (the Quadros de lousa's ghosts are left alone: they repeat a lesson)
        bodies: [engine, ...others].filter(eng => !ghosts?.engines().includes(eng)).map(eng => { const id = playerOf.get(eng) ?? null; return { eng, id, room: id === null ? null : houseRoomsStore.roomOf(id) } }),
        camX, camY, boxes, groundY: G, worldW, view: { l: camX, r: camX + viewW }, follower: net.follower,
      })
      combat.setNetHead((pid, slot) => {
        const r = [...remotePlayers?.current.values() ?? []].find(o => o.pid === pid && o.slot === slot), h = r?.seen ? r.engine.getHead() : null
        return h && { x: h.x + camX, y: h.y - camY, r: h.r }
      })
      const noteRemoteBoxes: { l: number; r: number; t: number; b: number }[] = []
      if (combat.noteShots.length) remotePlayers?.current.forEach(r => {
        if (!r.seen || r.portal || houseRoomsStore.netHidden(r.pid, r.slot)) return
        const c = remoteChicken(r.pid, r.slot, now)
        if (!c) return
        const st = r.engine.getMotionState()
        noteRemoteBoxes.push(bodyBox(frames, st.species, c.x, c.y, st.scale, c.face, poseOf(st.state, st.grounded, st.angle), st.angle))
      })
      combat.setNoteRemoteBoxes(noteRemoteBoxes)
      if (perches.spans.length) {
        perches.camX = camX; perches.camY = camY - yr.lo; perches.restY = yr.lo; perches.time += dt
        perches.players = [{ x: body.x, y: body.y - 90 * st.scale }, ...[...(extras?.current?.values() ?? [])].map(e => { const s = e.getMotionState(); return { x: s.x + camX, y: s.y - camY - 90 * s.scale } })]
      }
      // the chicks are caught by any player's Passaguá, like the birds (and count as souls); online, the other
      // browsers' chicks too: those are asked of their browser, and one that is no longer there (caught over there,
      // or its browser left) goes in a little cloud
      const catchables: Catchable[] = [...(chicks?.current?.entries() ?? [])].map(([id, eng]) => {
        const cs = eng.getMotionState()
        return { x: cs.x + camX, y: cs.y - camY - 100 * cs.scale, r: 100 * cs.scale, id: chickNumber(eng), style: chickStyleOf(eng), push: (vx: number, vy: number) => eng.impulse(vx, vy, true), catch: () => { eng.destroy(); chicks?.current?.delete(id) } }
      })
      const netSeen = new Map<string, { x: number; y: number }>()
      netChicks?.current?.forEach((m, key) => {
        if (m.hidden) return
        const cs = m.engine.getMotionState(), x = cs.x + camX, y = cs.y - camY - 100 * cs.scale
        netSeen.set(key, { x, y })
        catchables.push({ x, y, r: 100 * cs.scale, net: { pid: m.pid, id: m.id }, catch: m.hide })
      })
      netChicksSeen.forEach((p, key) => { if (!netSeen.has(key) && !netChicks?.current?.has(key)) combat.puff(p.x, p.y) })
      netChicksSeen = netSeen
      // the Beija-flores-dourados loose in the Pátio run from every chicken (this screen's and the other browsers')
      // and are caught like the chicks
      catchables.push(...goldPlay.step(dt, { l: LIMIT_BORDER, r: worldW - LIMIT_BORDER, t: topRef.current + LIMIT_BORDER, b: G }, [{ x: body.x, y: body.y - 90 * st.scale }, ...[...(extras?.current?.values() ?? [])].map(e => { const s = e.getMotionState(); return { x: s.x + camX, y: s.y - camY - 90 * s.scale } }), ...combat.netBodies.map(b => ({ x: b.x, y: b.y - 90 }))]))
      combat.setCatchables(catchables)
      // the air the souls flying free keep inside: the world's walls and the top of what the camera shows
      combat.setSoulAir({ l: walls.lo + camX, r: walls.hi + camX, top: Math.max(walls.top, zoomedView(viewW, st.height, zoom, viewTop).y) - camY })
      // the players in a portal: their souls flying free are sucked in and come out with them
      soulPortals.clear()
      const inPortal = (id: string, eng: ChickenEngine) => { const t = eng.getPortalTransit(); if (t) soulPortals.set(id, { mode: t.mode, x: t.x + camX, y: t.y - camY, k: t.k }) }
      inPortal("p1", engine)
      extras?.current?.forEach((eng, id) => inPortal(id, eng))
      combat.setSoulPortals(soulPortals)
      // presses on the Gaiolas: the one in front lets a soul out, one behind comes to the front
      if (cageTaps.length) {
        for (const tap of cageTaps.splice(0)) {
          if (!cageBoxes.some(b => b.id === tap.id && b.i === tap.i) || (tap.id !== "p1" && !extras?.current?.has(tap.id))) continue
          combat.use(tap.id)
          if (tap.i > 0) combat.rotateCages(tap.i); else letSoulOut(tap.id)
          if (tap.id === "p1") cageHud.reveal = COUNT_REVEAL
        }
        combat.use("p1")
      }
      const m0 = muzzleAt(d.turnRate > 0 ? combat.aimAngle : aim.angle)
      // the aim's distance from her sets the instrument's loudness (lib/pigchicken/aim-volume.ts)
      // (mouse: full at the scale fan's circle; sticks: their value, which already starts at 0 at the dead zone's edge)
      // (and where her scale's drawing is in the world: the Aim Assist's cells)
      const scaleR = SCALE_FAN_R * (combat.seated ? seatedFanSize(scaleSizeRef.current) : scaleSizeRef.current) * st.scale
      combat.setScaleFan({ x: origin.x + camX, y: origin.y - camY, r: scaleR })
      combat.setScaleAimOffset(fanAngle - aim.angle)
      combat.setAimReach(aimReach({ px: aim.target ? Math.hypot(aim.target.x - origin.x, aim.target.y - origin.y) : null, radius: scaleR, stick: aim.source === "rightStick" || aim.source === "touch" || aim.source === "leftStick" ? aim.strength : null }), aim.target ? "point" : aim.source === "rightStick" || aim.source === "touch" || aim.source === "leftStick" ? "stick" : "none")
      // where the reticle is (the cursor; with a stick or the keys, at the reticle's distance): a deck's card flies there
      // (a stick that owns the aim sets how far by how far it is pushed: the aim stick first, else the movement stick)
      { const sd = S.reticleDist * stickAimDepth(aim.source, aim.strength); combat.setAimPoint(aim.target ? { x: aim.target.x + camX, y: aim.target.y - camY } : { x: m0.x + Math.cos(aim.angle) * sd + camX, y: m0.y + Math.sin(aim.angle) * sd - camY }) }
      // sitting at a fixed instrument (the Harpa): Pular or a blast got her up
      if (engine.takeSeatLeft()) combat.standUp()
      // she fell onto the ground holding Chocar: the zone strip's tag under her steps to its next value (zone-slam.ts)
      if (engine.takeSlam()) zoneSlam(engine.getMotionState().x + camX)
      dive(engine)
      // she landed holding Chocar on something else: a Mesa de chickenchess's top steps its option there
      { const ls = engine.takeLandSlam(); if (ls) { chessPlay.slam(ls.x + camX, ls.y - camY); mineActivatorSlam(ls.x + camX, ls.y - camY) } }
      // (the part of the screen the Bateria's chart may use, whatever the camera's zoom: under the header's buttons)
      { const hw = stageWidth() / 2, hh = stageHeight() / 2; setDrumScreen({ l: hw - (hw - 8) / zoom, r: hw + (hw - 8) / zoom, t: hh - (hh - 60) / zoom, b: hh + (hh - 8) / zoom }) }
      // her hands over its strings: the fingers on the screen (each one a hand, its touch the pluck); else a gamepad's
      // sticks (right: the front hand, left: the back one; a stick at rest is a hand off the strings; the Harpa's
      // Sustenido bind, L3 or Shift by default); else the aim itself (the mouse's own place; the keys' direction, a plain note)
      if (combat.seated) {
        const fanR = SCALE_FAN_R * seatedFanSize(scaleSizeRef.current) * st.scale
        const padR = wh.open ? null : rightStickForAim, padL = wh.open ? null : stickFor(devs, 0, an.deadzoneL)
        const sharp = harpHeld(controls, "sharp", devs, drumKeys, padButtonValues(devs))
        const stickHand = (s: Stick): StringAim => ({ angle: Math.atan2(s.y, s.x), reach: s.mag, kind: "stick", sharp })
        if (padR || padL) padHands = true
        else if (aim.source === "mouse" || aim.source === "keys") padHands = false
        let hands: (StringAim | null)[] = [null, null]
        if (fingers.length) {
          fingers.forEach(f => {
            const fx = zoom !== 1 ? (f.x - stageWidth() / 2) / zoom + stageWidth() / 2 : f.x, fy = zoom !== 1 ? (f.y - stageHeight() / 2) / zoom + stageHeight() / 2 : f.y
            hands[f.slot] = { angle: Math.atan2(fy - origin.y, fx - origin.x), reach: aimReach({ px: Math.hypot(fx - origin.x, fy - origin.y), radius: fanR }), kind: "point", fire: true, pressed: f.fresh }
          })
        } else if (padR || padL) hands = [padR ? stickHand(padR) : null, padL ? stickHand(padL) : null]
        else if (aim.target) hands = [{ angle: Math.atan2(aim.target.y - origin.y, aim.target.x - origin.x), reach: aimReach({ px: Math.hypot(aim.target.x - origin.x, aim.target.y - origin.y), radius: fanR }), kind: "point" }, null]
        else if (!padHands && (aim.source === "keys" || aim.source === "facing")) hands = [{ angle: aim.angle, reach: 1, kind: "none", sharp }, null]
        // at the Piano de cauda: its Estrela fits the screen, so a pointer's place is taken from the star's middle;
        // only the right stick is a hand (the left one is Agachar, Chocar and walking: the dynamics)
        p1Star = combat.scale.id === "star"
        if (p1Star) {
          const frame = starSeatFrame(origin.x, origin.y, fanR)
          const on = (px: number, py: number) => ({ angle: Math.atan2(py - frame.y, px - frame.x), reach: Math.hypot(px - frame.x, py - frame.y) / frame.r })
          hands = [null, null]
          if (fingers.length) fingers.forEach(f => {
            const fx = zoom !== 1 ? (f.x - stageWidth() / 2) / zoom + stageWidth() / 2 : f.x, fy = zoom !== 1 ? (f.y - stageHeight() / 2) / zoom + stageHeight() / 2 : f.y
            hands[f.slot] = { ...on(fx, fy), kind: "point", fire: true, pressed: f.fresh }
          })
          else if (padR) hands = [{ angle: Math.atan2(padR.y, padR.x), reach: padR.mag, kind: "stick" }, null]
          else if (aim.target) hands = [{ ...on(aim.target.x, aim.target.y), kind: "point" }, null]
          else if (!padHands && (aim.source === "keys" || aim.source === "facing")) hands = [{ angle: aim.angle, reach: 0.6, kind: "none" }, null]
        }
        combat.setStringHands(hands)
        // at the Bateria: each stick is a drumstick on the chart, each click or finger that landed a hit, and
        // every piece's shortcuts as her keys and gamepad say them
        p1Kit = combat.scale.id === "drums"
        if (p1Kit) {
          // (the recorded kit's files, fetched once: its first hits sound recorded already)
          preloadDrumKit()
          const mid = drumFrame(drumKit(), origin.x, origin.y, SCALE_FAN_R * st.scale)
          const onChart = (px: number, py: number) => {
            const fx = zoom !== 1 ? (px - stageWidth() / 2) / zoom + stageWidth() / 2 : px, fy = zoom !== 1 ? (py - stageHeight() / 2) / zoom + stageHeight() / 2 : py
            return { x: (fx - mid.x) / mid.r, y: (fy - mid.y) / mid.r }
          }
          const stickAt = (s: Stick | null) => (s ? { x: s.x * s.mag, y: s.y * s.mag } : null)
          // the held left button and the fingers on the screen, dragged over the pieces
          const drags: DrumDrag[] = []
          if (kitPress && mouseBtn.fire && mouse) { drags.push({ id: -1, ...onChart(mouse.x, mouse.y), ...(kitPress.from ? { from: onChart(kitPress.from.x, kitPress.from.y) } : {}) }); kitPress.from = null }
          fingers.forEach(f => { if (!f.up) { const at = onChart(f.x, f.y); drags.push({ id: f.id, ...at, ...(f.fresh ? { from: at } : {}) }) } })
          combat.setDrumInput({
            sticks: [stickAt(padR), stickAt(padL)],
            taps: wh.open ? [] : [...clicks.map(c => onChart(c.x, c.y)), ...fingers.filter(f => f.fresh).map(f => onChart(f.x, f.y))],
            drags: wh.open ? [] : drags,
            binds: wh.open ? {} : drumBindLevels(drumKit(), controls, devs, drumKeys, padButtonValues(devs)),
          })
        }
        // at the Clavemusicum: one hand, the pointer's place taken from its middle (with two fingers, the last one to
        // land); a gamepad's is only the right stick, the left one says her stance. Each finger that lands plays
        p1Clave = combat.scale.id === "clave"
        if (p1Clave) {
          const frame = claveSeatFrame(origin.x, origin.y, fanR), finger = fingers[fingers.length - 1]
          const on = (px: number, py: number): StringAim => ({ angle: Math.atan2(py - frame.y, px - frame.x), reach: Math.hypot(px - frame.x, py - frame.y) / frame.r, kind: "point" })
          if (finger) claveHand = on(zoom !== 1 ? (finger.x - stageWidth() / 2) / zoom + stageWidth() / 2 : finger.x, zoom !== 1 ? (finger.y - stageHeight() / 2) / zoom + stageHeight() / 2 : finger.y)
          else if (padR) claveHand = { angle: Math.atan2(padR.y, padR.x), reach: padR.mag, kind: "stick" }
          else if (aim.target) claveHand = on(aim.target.x, aim.target.y)
          else if (!claveHand || (!padHands && aim.source === "keys")) claveHand = { angle: aim.angle, reach: 1, kind: "none" }
          combat.setAimReach(Math.min(1, claveHand.reach), claveHand.kind)
          combat.setScaleAimOffset(0)
          if (finger?.fresh && input.fire) input.firePressed = true
        }
      } else { p1Kit = false; p1Star = false; p1Clave = false; claveHand = null }
      clicks.length = 0
      for (let i = fingers.length - 1; i >= 0; i--) { if (fingers[i].up || !combat.seated) fingers.splice(i, 1); else fingers[i].fresh = false }
      minePlay.step(dt)
      chessPlay.step(now)
      matchPlay.step(dt)
      footballPlay.step(dt, { l: LIMIT_BORDER, r: worldW - LIMIT_BORDER, t: topRef.current + LIMIT_BORDER, b: G, boxes: worldBoxes })
      fretboardPlay!.step(dt)
      lessonPlay!.step(dt)
      tractorPlay.step(dt, { l: LIMIT_BORDER, r: worldW - LIMIT_BORDER })
      playgroundPlay.step(dt)
      const sequencerPresses = new Set<string>()
      const canUseSequencer = (id: string, eng: ChickenEngine) => {
        const state = eng.getMotionState()
        return !state.held && !state.state.startsWith("portal") && !combat.seated && !chessPlay.seat(id) &&
          !tractorPlay.seat(id) && !playgroundPlay.seat(id) && !combat.hover && !combat.hoverOwned &&
          !combat.chestNear && !combat.seatNear && !atPortal(eng) && !houseRoomsStore.doorOf(id) &&
          (id !== "p1" || !wh.open)
      }
      // on a Mesa de chickenchess's stool Usar is the stool's (its queue), not Pegar's
      // (with an NPC's talk open Usar goes on with it, on a stool too)
      const talking = !!npcs?.talking("p1")
      if (talking) npcs!.player("p1", engine, input, "")
      else chessPlay.player("p1", engine, input, grabLabel(controls, devs))
      matchPlay.player("p1", engine, input, grabLabel(controls, devs))
      tractorPlay.player("p1", engine, input, grabLabel(controls, devs))
      playgroundPlay.player("p1", engine, input, grabLabel(controls, devs))
      fretboardPlay!.player(engine, input, grabLabel(controls, devs), "p1")
      lessonPlay!.player("p1", engine, input, grabLabel(controls, devs), meleeLabel(controls, devs))
      minePlay.activator("p1", engine, input, grabLabel(controls, devs))
      minePlay.player("p1", engine, input)
      // (near an NPC with something to say, Usar is its talk's)
      if (!talking) npcs?.player("p1", engine, input, grabLabel(controls, devs), !!combat.seated || !!chessPlay.seat("p1") || !!tractorPlay.seat("p1") || !!playgroundPlay.seat("p1") || !!wh.open)
      if (input.grab && canUseSequencer("p1", engine)) sequencerPresses.add("p1")
      // a Filhote (lib/chicken/baby.ts): with its limits on (Personagem → Filhote), becoming one every item and Gaiola
      // falls around her, it carries one of each category and one Gaiola, never throws, and its empty hand peeps
      // (combat.ts); the notes that reach it fill its music bar
      const babyOn = getBaby().on, bp = getChickenConfig().params
      combat.setBaby("p1", babyOn)
      combat.setBabyRules({ noStaffs: bp.babyNoStaffs, oneCage: bp.babyOneCage, noMelee: bp.babyNoMelee, piu: bp.babyPiu })
      // (falling with a trombone in her wing: it plays the sad “uá-uá-uá-uáaa” before anything falls)
      if (babyOn && !p1Baby) combat.sadTrombone()
      if (babyOn && !p1Baby && bp.babyDropItems) combat.dropAll(bp.babyDropSpread)
      p1Baby = babyOn
      if (!engine.canThrow()) { input.throwHeld = false; input.throwReleased = false }
      if (babyOn) {
        combat.setBabies([{ by: "p1", box: bodyBox(getChickenConfig().frames, "chick", body.x, body.y, st.scale, st.face, poseOf(st.state, st.grounded, st.angle), st.angle), fill: () => { feedBaby(getChickenConfig().params.babyNotes) } }])
      } else combat.setBabies([])
      // what is left of its music bar floats around it, to be taken back (lib/pigchicken/grow-notes.ts)
      const reach = wallsOf("p1")
      growNotes.step(dt, {
        on: babyOn, missing: Math.round((1 - getBaby().bar) * bp.babyNotes), x: body.x, y: body.y, scale: st.scale, l: reach.lo + camX, r: reach.hi + camX, color: i => DEGREE_COLORS[(i * 2) % DEGREE_COLORS.length],
        take: n => {
          const chord = combat.music.chord(true), grown = feedBaby(getChickenConfig().params.babyNotes), k = Math.round(bp.babyNotes) - growNotes.notes.length - 1, vel = 0.5 * mixGain("effects")
          combat.burst(n.x, n.y, grown ? 26 : 10, n.color, grown ? 260 : 170, 3)
          if (vel > 0) for (const i of grown ? [0, 1, 2, 3] : [0]) playNote("bells", chord[(grown ? i : Math.max(0, k)) % chord.length] + 12, { at: i * 0.07, dur: 0.5, vel })
        },
      })
      // the strong blow charged with an empty hand (Correntada, Rabada): the arm or the tail winds up
      engine.setBareCharge(!combat.held && combat.heavyCharging ? combat.heavyCharge : null)
      combat.step(dt, body, worldOrigin, { x: m0.x + camX, y: m0.y - camY }, p1Clave && claveHand ? claveHand.angle : aim.angle, input, boxes, G, (vx, vy) => engine.impulse(vx, vy), { lunge: (vx, vy) => engine.lunge(vx, vy), peckOrigin: (() => { const p = engine.rigPoint("neck"); return { x: p.x + camX, y: p.y - camY } })(), hand: (() => { const p = engine.rigPoint("hand"); return { x: p.x + camX, y: p.y - camY } })(), throwOrigin: (() => { const p = engine.heldPoint(aim.angle, 0, 0); return { x: p.x + camX, y: p.y - camY } })() })
      const configItem = equipRequestRef.current?.current
      if (configItem && equipRequestRef.current) {
        equipRequestRef.current.current = null
        combat.equipFromConfig(configItem)
      }
      // (she stays where its stool is, in the seated pose, until she gets up)
      { const seat = combat.seated, at = seat && seatSpot(seat); if (p1Seated !== !!seat) { document.body.classList.toggle("pigchicken-seated", !!seat); document.body.classList.toggle("pigchicken-seated-moves", seat?.kind === "clavemusicum") } p1Seated = !!seat; const cs = at ? null : chessPlay.seat("p1"); chessSeats.set("p1", cs?.cards ? cs.face : 0); const ts = at || cs ? null : tractorPlay.seat("p1"); const ps = at || cs || ts ? null : playgroundPlay.seat("p1"); engine.setGame({ seat: at ? { x: at.x - camX, y: at.y + camY, face: seat!.face, keepJump: seatKeepsJump(seat!.kind) } : cs ? { ...cs, x: cs.x - camX, y: cs.y + camY } : ts ? { ...ts, x: ts.x - camX, y: ts.y + camY } : ps ? { ...ps, x: ps.x - camX, y: ps.y + camY } : null }) }
      engine.setGame({ throwCharging: !!combat.held && !wh.open && (combat.throwCharge > 0 || (d.reticle === 'grenade' && d.fireMode === 'charge' && combat.fireCharge > 0)) })
      // the Itens panel follows the item the main player holds
      // (empty-handed, Pig and Ken hit with the chain and the tail: the panel opens on them)
      announceHeldItem(combat.held?.item ?? (babyOn ? 'piu' : body.species === 'pig' ? 'chainBlow' : body.species === 'fox' ? 'tailBlow' : body.species === 'human' ? 'punchBlow' : null))
      announcePlayerClass(pointClassOf(body.species))
      announceHeldScale(combat.held && combat.def().instrument ? combat.scale.id : null)
      // (and its preview is in this Pátio's key)
      setScaleStage(combat.music)
      // (a recorded wind, the Trompa's horn, fetched once it is in the hand: its first notes sound recorded already)
      if (combat.held) preloadWind(combat.def().voice)
      // (the Violão and the Harpejji: their recorded strings; the Violão's muted strokes too, the reload)
      if (combat.held) preloadStrings(combat.def().voice)
      if (combat.held && (combat.def().voice === "guitar" || combat.def().voice === "ebass")) preloadMutes()
      scalePlaying.set("p1", input.fire || input.melee)
      if (input.variation) ammoWake.set("p1", true)
      // the items each local player stands on: a blue (take / swap) or grey (equip) outline with that player's grab key
      pickupMarks.clear(); chestMarks.clear(); seatMarks.clear()
      markHover(combat, grabLabel(controls, devs), "p1")

      // ---------- the other local players: their own items (a loadout each), in the same world ----------
      const extraList = extras?.current ? [...extras.current.entries()] : []
      // the ones in sight: while the screen looks into a house (the first player is inside one), whoever is outside
      // is not drawn, nor what is drawn round her (lib/pigchicken/house-rooms-store.ts)
      const seenExtras = houseRoomsStore.indoors ? extraList.filter(([id]) => !houseRoomsStore.localHidden(id)) : extraList
      extraList.forEach(([id, eng]) => {
        const xs = eng.getMotionState(), xa = xs.held ? onlyThrow(eng.getActions()) : eng.getActions(), xp = extraPrev.get(id) ?? {}
        combat.use(id)
        // a bot: its brain sees the Pátio and holds its actions for the next step; it aims where the brain says
        // and equips the item of its mode that it carries
        const botSetup = botsRef.current?.[id]
        let botNow = botRun.get(id), botSlot = 0
        const botP = botParams()
        if (botSetup && !botNow) { const run = { brain: createBotBrain(Math.random, botP.follow), actions: {} as BotActions, aim: null as number | null, ride: { toy: null, wait: null, leave: null } as BotRide }; botNow = run; botRun.set(id, run); eng.setBot(() => run.actions) }
        else if (!botSetup && botNow) { botRun.delete(id); eng.setBot(null); botNow = undefined }
        if (botNow && botSetup) {
          // (its owner on a toy: it gets on too after its random time; on one, it sits still, and gets off a moment
          // after its owner is off that toy)
          const myToy = playgroundPlay.ride(id), ownerToy = playgroundPlay.ride("p1"), rd = botNow.ride
          let boardAt: { x: number; y: number; near: boolean } | null = null
          if (myToy) {
            rd.toy = null; rd.wait = null
            if (ownerToy?.id === myToy.id) rd.leave = null
            else {
              if (rd.leave === null) { const [a, b] = botP.follow.rideLeave; rd.leave = a + Math.random() * (b - a) }
              rd.leave -= dt
              if (rd.leave < -0.12) rd.leave = 0.5
            }
          } else {
            rd.leave = null
            if (!ownerToy) { rd.toy = null; rd.wait = null }
            else if (rd.toy !== ownerToy.id) { rd.toy = ownerToy.id; rd.wait = botRideDelay(botP.follow) }
            else if (rd.wait !== null) rd.wait -= dt
            if (ownerToy && rd.wait !== null && rd.wait <= 0) boardAt = playgroundPlay.boardSpot(ownerToy, eng)
          }
          if (xs.held || xs.state.startsWith("portal")) { botNow.actions = {}; botNow.aim = null }
          else if (myToy) { botNow.actions = rd.leave !== null && rd.leave <= 0 ? { grab: true } : {}; botNow.aim = null }
          else {
            const kind = botWants(botSetup.mode), bd = combat.def(), bh = combat.held
            const armed = !!kind && !!bh && botItemKind(bh.item, bd) === kind
            if (kind && !armed) botSlot = combat.inventory.findIndex(o => !!o && botItemKind(o.item, combat.item(o.item)) === kind) + 1
            const mx = xs.x + camX, my = xs.y - camY
            const bo = eng.getState().shoulder, bx = bo.x + camX, by = bo.y - camY
            const offered = combat.hover
            const items = kind && !armed && !botSlot ? combat.pickups.filter(p => combat.takeable(p) && botItemKind(p.owned.item, combat.item(p.owned.item)) === kind).map(p => ({ x: p.x, y: p.y, offered: p === offered })) : []
            // (the nearest enemies; whether a shot reaches them is asked only of the first few)
            const foes = botSetup.mode === "follow" ? [] : combat.targets.filter(t => botFoe(t) && !wallBetween(t, houseRoomsStore.roomOf(id))).map(t => ({ id: t.id, x: t.x, y: t.y - t.h / 2, d: Math.hypot(t.x - mx, t.y - t.h / 2 - my) })).filter(f => f.d < 1400).sort((a, b) => a.d - b.d)
              .map((f, i) => ({ id: f.id, x: f.x, y: f.y, clear: i < 5 && !shotBlocked(boxes, bx, by, f.x, f.y, kind === "instrument") }))
            const out = botStep(botNow.brain, {
              me: { x: mx, y: my, vx: xs.vx, vy: xs.vy, grounded: xs.grounded }, leader: { x: body.x, y: body.y, vx: body.vx, grounded: body.grounded }, ground: G,
              items, foes, armed, empty: armed && bd.mag > 0 && bh!.ammo <= 0, origin: { x: bx, y: by }, range: bd.range,
              minHold: bd.fireMode === "charge" ? bd.chargeTime * Math.max(0.5, bd.chargeMin) + 0.05 : 0,
              auto: bd.fireMode === "auto",
              roofOver: (x, from, to) => roofOver(boxes, x, from, to), floorUnder: (x, y) => floorUnder(boxes, x, y), ride: boardAt,
            }, botSetup.mode, botSetup.level, dt, Math.random, botP)
            botNow.actions = out.actions; botNow.aim = out.aim
            if (out.lost) eng.dropAt(engine.getMotionState().x + (Math.random() * 2 - 1) * 120)
          }
        }
        const botAim = botNow?.aim ?? null
        const xd = combat.def(), xArmed = !!combat.held
        // aim: their gamepad's right stick; else the left stick (every way, up and down included); else, without the mouse, their movement keys (8 directions); else ahead
        const devs = eng.getDevices()
        const rs = stickFor(devs, 1, an.deadzoneR), ls = rs ? null : stickFor(devs, 0, an.deadzoneL)
        const ahead = xs.face >= 0 ? 0 : Math.PI
        const aimStick = rs ?? ls
        const xkb = keysAimFor(devs)
        const xkx = xkb ? (xa.right ? 1 : 0) - (xa.left ? 1 : 0) : 0, xky = xkb ? (xa.crouch ? 1 : 0) - (xa.up ? 1 : 0) : 0
        const xKeys = xkx !== 0 || xky !== 0
        const angle = (botAim !== null ? botAim : aimStick ? magnetAngle(Math.atan2(aimStick.y, aimStick.x), an.aimMagnetDeg) : xKeys ? Math.atan2(xky, xkx) : ahead) + combat.aimSkew
        const xo = eng.getState().shoulder
        const xm = xArmed ? eng.heldPoint(xd.turnRate > 0 ? combat.aimAngle : angle, xd.muzzleX, xd.muzzleY) : xo
        const xrepeat = extraQuickSwitch.get(id) ?? newQuickSwitchRepeat()
        extraQuickSwitch.set(id, xrepeat)
        const xpick = quickSwitchStep(xa, xp, eng.isShiftHeld(), xrepeat, dt, controls.inventory.repeatDelay, controls.inventory.repeatInterval)
        const xgroupRepeat = extraGroupSwitch.get(id) ?? newGroupSwitchRepeat()
        extraGroupSwitch.set(id, xgroupRepeat)
        const xgroup = groupSwitchStep(xa, xp, xgroupRepeat, dt, controls.inventory.repeatDelay, controls.inventory.repeatInterval)
        const xin = {
          deselect: xa.deselectItem && !xp.deselectItem,
          cancelFire: cancelPecks || document.hidden || xs.held || xs.state.startsWith('portal'),
          fire: xa.fire, firePressed: xa.fire && !xp.fire, melee: xa.melee && !xp.melee, meleeHeld: xa.melee ? 'press' as const : null,
          throwHeld: xa.throw && eng.canThrow(), throwReleased: !xa.throw && !!xp.throw && eng.canThrow(), reload: xa.reload && !xp.reload, pick: xpick, slot: botSlot, grab: xa.grab && !xp.grab, grabReleased: !xa.grab && !!xp.grab, grabRun: eng.grabIsRun(), runPressed: xa.run && !xp.run && eng.runStores(),
          grabKeep: !!combat.seated && grabIsSeatBind(controls, devs, drumKeys, padButtonValues(devs), seatTokens(seatBindsOf(combat.seated.kind), controls, devs, drumKit())),
          fireDepth: fireDepth(controls, devs, padButtonValues(devs)), moves: movesOf(xa),
          groupPick: xgroup, pickVariations: pickVariations(controls, xa), groupVariations: groupVariations(controls, xgroup),
          variation: variationPress(xa, xp),
        }
        cageBinds(id, extraSeated.has(id) ? {} : xa, extraSeated.has(id) ? {} : xp)
        extraPrev.set(id, xa)
        extraAim.set(id, { muzzle: xm, angle: xd.turnRate > 0 ? combat.aimAngle : angle, reach: aimStick ? stickAimDepth("rightStick", aimStick.mag) : 1 })
        const xbody = { x: xs.x + camX, y: xs.y - camY, face: xs.face, scale: xs.scale, grounded: xs.grounded, state: bodyState(xs), vx: xs.vx, vy: xs.vy, angle: xs.angle, species: xs.species, invLimits: eng.inventoryLimits() }
        combat.setAimReach((rs ?? ls)?.mag ?? 1, rs ?? ls ? "stick" : "none")
        combat.setScaleFan({ x: xo.x + camX, y: xo.y - camY, r: SCALE_FAN_R * (combat.seated ? seatedFanSize(scaleSizeRef.current) : scaleSizeRef.current) * xs.scale })
        { const xdist = S.reticleDist * (aimStick ? stickAimDepth("rightStick", aimStick.mag) : 1); combat.setAimPoint({ x: xm.x + Math.cos(angle) * xdist + camX, y: xm.y + Math.sin(angle) * xdist - camY }) }
        if (eng.takeSeatLeft()) combat.standUp()
        if (eng.takeSlam()) zoneSlam(xs.x + camX)
        dive(eng)
        { const ls = eng.takeLandSlam(); if (ls) { chessPlay.slam(ls.x + camX, ls.y - camY); mineActivatorSlam(ls.x + camX, ls.y - camY) } }
        // (her hands over the Harpa's strings: the two sticks; with the keys, the direction they aim)
        if (combat.seated) {
          const padL = stickFor(devs, 0, an.deadzoneL), pad = !!devs?.some(isPadDevice)
          const sharp = harpHeld(controls, "sharp", devs, drumKeys, padButtonValues(devs))
          const stickHand = (s: Stick): StringAim => ({ angle: Math.atan2(s.y, s.x), reach: s.mag, kind: "stick", sharp })
          // (at the Piano de cauda only the right stick is a hand: the left one is the dynamics)
          if (combat.scale.id === "star") combat.setStringHands(rs ? [{ angle: Math.atan2(rs.y, rs.x), reach: rs.mag, kind: "stick" }, null] : pad ? [null, null] : [{ angle, reach: 0.6, kind: "none" }, null])
          else combat.setStringHands(rs || padL ? [rs ? stickHand(rs) : null, padL ? stickHand(padL) : null] : pad ? [null, null] : [{ angle, reach: 1, kind: "none", sharp }, null])
          // (at the Clavemusicum: the right stick is the hand over the keys, the left one her stance)
          if (combat.scale.id === "clave") {
            const hand: StringAim = rs ? { angle: Math.atan2(rs.y, rs.x), reach: rs.mag, kind: "stick" } : pad || botAim !== null ? extraClave.get(id) ?? { angle, reach: 1, kind: "none" } : { angle: xKeys ? angle : extraClave.get(id)?.angle ?? angle, reach: 1, kind: "none" }
            extraClave.set(id, hand)
            combat.setAimReach(hand.reach, hand.kind)
          } else extraClave.delete(id)
          // (at the Bateria: their sticks are the drumsticks, their keys and buttons the pieces' shortcuts)
          if (combat.scale.id === "drums") {
            extraKit.add(id); preloadDrumKit()
            const stickAt = (s: Stick | null) => (s ? { x: s.x * s.mag, y: s.y * s.mag } : null)
            combat.setDrumInput({ sticks: [stickAt(rs), stickAt(padL)], taps: [], binds: drumBindLevels(drumKit(), controls, devs, drumKeys, padButtonValues(devs)) })
          } else extraKit.delete(id)
        } else { extraKit.delete(id); extraClave.delete(id) }
        const xTalking = !!npcs?.talking(id)
        if (xTalking) npcs!.player(id, eng, xin, "")
        else chessPlay.player(id, eng, xin, grabLabel(controls, devs))
        matchPlay.player(id, eng, xin, grabLabel(controls, devs))
        tractorPlay.player(id, eng, xin, grabLabel(controls, devs))
        playgroundPlay.player(id, eng, xin, grabLabel(controls, devs))
        fretboardPlay!.player(eng, xin, grabLabel(controls, devs), id)
        lessonPlay!.player(id, eng, xin, grabLabel(controls, devs), meleeLabel(controls, devs))
        minePlay.activator(id, eng, xin, grabLabel(controls, devs))
        minePlay.player(id, eng, xin)
        if (!xTalking) npcs?.player(id, eng, xin, grabLabel(controls, devs), !!combat.seated || !!chessPlay.seat(id) || !!tractorPlay.seat(id) || !!playgroundPlay.seat(id))
        if (xin.grab && canUseSequencer(id, eng)) sequencerPresses.add(id)
        combat.step(dt, xbody, { x: xo.x + camX, y: xo.y - camY }, { x: xm.x + camX, y: xm.y - camY }, extraClave.get(id)?.angle ?? angle, xin, boxes, G, (vx, vy) => eng.impulse(vx, vy), { world: false, lunge: (vx, vy) => eng.lunge(vx, vy), peckOrigin: (() => { const p = eng.rigPoint("neck"); return { x: p.x + camX, y: p.y - camY } })(), hand: (() => { const p = eng.rigPoint("hand"); return { x: p.x + camX, y: p.y - camY } })(), throwOrigin: (() => { const p = eng.heldPoint(angle, 0, 0); return { x: p.x + camX, y: p.y - camY } })() })
        markHover(combat, grabLabel(controls, devs), id)
        scalePlaying.set(id, xin.fire || xin.melee)
        if (xin.variation) ammoWake.set(id, true)
        { const seat = combat.seated, at = seat && seatSpot(seat); if (seat) extraSeated.add(id); else extraSeated.delete(id); const cs = at ? null : chessPlay.seat(id); chessSeats.set(id, cs?.cards ? cs.face : 0); const ts = at || cs ? null : tractorPlay.seat(id); const ps = at || cs || ts ? null : playgroundPlay.seat(id); eng.setGame({ seat: at ? { x: at.x - camX, y: at.y + camY, face: seat!.face, keepJump: seatKeepsJump(seat!.kind) } : cs ? { ...cs, x: cs.x - camX, y: cs.y + camY } : ts ? { ...ts, x: ts.x - camX, y: ts.y + camY } : ps ? { ...ps, x: ps.x - camX, y: ps.y + camY } : null }) }
        eng.setGame({ speedMult: chorusSpeed(id), throwCharging: !!combat.held && (combat.throwCharge > 0 || (xd.reticle === 'grenade' && xd.fireMode === 'charge' && combat.fireCharge > 0)), throwHeld: xa.throw && eng.canThrow() && !!combat.held && !combat.throwVoid, aimFace: xa.throw && eng.canThrow() && rs && Math.abs(rs.x) > 0.2 ? Math.sign(rs.x) : null, lookAngle: aimStick || xKeys || botAim !== null ? angle : null, ...effectGame(combat.effect, xd.weight * combat.footwork, combat.effects) })
        const xsw = combat.swing
        eng.setPeck(combat.peck)
        eng.setSwing(rigSwing(xsw))
        eng.setHeld(chessSeats.get(id) ? chessHandPose(chessSeats.get(id)!) : heldItemPose(combat, now, null, xbody.face))
      })
      extraPrev.forEach((_, id) => { if (!extras?.current?.has(id)) { extraPrev.delete(id); extraQuickSwitch.delete(id); extraGroupSwitch.delete(id); extraAim.delete(id); cageHolds.delete(id); extraKit.delete(id); botRun.delete(id); combat.drop(id) } })
      combat.use("p1")

      // ---------- the temple's mini-game ----------
      // the Templo plays in the scene around its Gongo do Templo (the first one in the world), the gong where the
      // temple always had it (GONG_X from the scene's left edge, the scene kept inside the world); without one there
      // is no Templo
      const templeGong = combat.targets.find(t => t.label === "gong" && t.x > -1e5)
      const hasTemple = !!templeGong
      const tL = templeGong ? Math.max(0, Math.min(SCENE_W * (worldScenes(S.screens) - 1), templeGong.x - GONG_X)) : templeScene(S.screens) * SCENE_W
      const inTemple = hasTemple && body.x >= tL && body.x < tL + SCENE_W
      // the Recomeçar stone she struck: the one nearest to her
      const resetStone = resetHit ? combat.targets.filter(t => t.label === "reset" && t.x > -1e5).sort((a, b) => Math.abs(a.x - body.x) - Math.abs(b.x - body.x))[0] : undefined
      const events = combat.music.events.splice(0)
      jukeRing += dt; templeDraw.jukeRing = jukeRing
      for (const [k, v] of templeDraw.refused) { if (v > 1) templeDraw.refused.delete(k); else templeDraw.refused.set(k, v + dt) }
      // ---------- the fases de notas ----------
      // the zone of a point: the Zona sonora of the map that plays there (the blocks of the Grade de blocos are some),
      // else its scene's own (the scene's whole stretch, even with the scenes' zones off)
      const zoneOf = (x: number, y: number) => {
        const z = zoneAt(playZones, x, y, true)
        if (z) return { key: z.id, name: z.zone.name }
        const sc = Math.max(0, Math.min(sceneAt(x), worldScenes(S.screens) - 1))
        return { key: `cena${sc}`, name: tr("Cena {n}", { n: sc + 1 }) }
      }
      // the local players' bodies (whose fan a song is) and engines (an alien that touches one nudges it)
      const bodies = new Map<string, { x: number; y: number; scale: number }>([["p1", body]])
      extras?.current?.forEach((eng, id) => { const xs = eng.getMotionState(); bodies.set(id, { x: xs.x + camX, y: xs.y - camY, scale: xs.scale }) })
      const bodyOf = (pid: string) => bodies.get(pid) ?? body
      // the Pílulas da Visão Matrix this screen's players touch (lib/pigchicken/matrix-pill.ts)
      if (!editingRef.current) stepMatrixPills(bodies.values(), now)
      const engineOf = (pid: string) => (pid === "p1" ? engine : extras?.current?.get(pid) ?? engine)
      const nearestPlayer = (x: number) => [...bodies].sort((a, b) => Math.abs(a[1].x - x) - Math.abs(b[1].x - x))[0][0]
      const p1Zone = zoneOf(body.x, body.y - 90 * body.scale)
      const stageWorld = areaWorld(worldW, worldTop)
      // the sequencers (Jukebox, Vitrola) and the zone each one stands in
      const sequencers = combat.targets.filter(t => t.kind === "button" && isSequencerLabel(t.label) && t.x > -1e5)
      const zoneOfTarget = (t: { x: number; y: number; h: number }) => zoneOf(t.x, t.y - t.h / 2)
      // the sequencer of a zone for a Gongo: the one in its zone (the nearest), else one in its scene's own zone
      const sequencerFor = (g: { x: number; y: number; h: number }) => {
        const near = (list: typeof sequencers) => list.sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0] ?? null
        const z = zoneOfTarget(g).key, sc = `cena${Math.max(0, Math.min(sceneAt(g.x), worldScenes(S.screens) - 1))}`
        return near(sequencers.filter(t => zoneOfTarget(t).key === z)) ?? near(sequencers.filter(t => zoneOfTarget(t).key === sc))
      }
      const goalOf = (label: string | undefined) => { const p = (label && playerSet.get(label)) || defaultPlayer(); return { minAccuracy: p.minAccuracy / 100, hearts: p.hearts, loss: stageLoss() } }
      // the Templo's campaign keeps the zone of its scene for itself while it plays
      const campaignOn = temple.state.phase === "intro" || temple.state.phase === "playing"
      const templeKey = templeGong ? zoneOfTarget(templeGong).key : null
      campaignNet = campaignOn && templeKey ? { zone: templeKey, at: { x: body.x, y: body.y - 70 * body.scale } } : null
      let startCampaign = false
      // online: a zone where another browser's player plays a song takes no other
      const elsewhere = (zone: string | null) => !!zone && netStageStore.busy(zone, performance.now())
      const refuse = (label: string | undefined) => { if (label) templeDraw.refused.set(label, 0); playNoteStageSound({ kind: "dull" }, mixGain("effects")) }
      // a sequencer plays a song (its own pick, or the one asked): the campaign's disc starts the campaign
      const playOn = (dev: (typeof sequencers)[number], songId: string, owner: string, by: StageBy, gongX?: number) => {
        const z = zoneOfTarget(dev)
        if (songId === CAMPAIGN_ID) { if (templeKey && (stages.busy(templeKey) || elsewhere(templeKey))) refuse(dev.label); else startCampaign = true; return }
        const song = library.songs.find(x => x.id === songId)
        if (!song) return
        const vitrola = dev.label?.startsWith("vitrola:")
        const again = by === "gongo" ? tr("Bata no gongo para tocar de novo.") : tr("Use o aparelho para tocar de novo.")
        const bounds = dev.label ? stageBounds(mapStageArea(playZones, z.key, stageWorld), stageWorld, dev.x, dev.y - dev.h / 2, loadArea(areaKey(patioKey, dev.label))) : undefined
        const req: StageRequest = { song, owner, bounds, zone: z.key, zoneName: z.name, by: vitrola && by === "jukebox" ? "vitrola" : by, device: dev.label, goal: goalOf(dev.label), record: true, again, gongX }
        if (stages.request(req, (campaignOn && z.key === templeKey) || elsewhere(z.key)) === "busy") refuse(dev.label)
      }
      const useHints: { player: string; x: number; y: number; text: string }[] = []
      const availableSequencer = (dev: (typeof sequencers)[number]) => {
        const { key } = zoneOfTarget(dev)
        return !stages.busy(key) && !elsewhere(key) && !(campaignOn && key === templeKey)
      }
      sequencerForTouch = false
      for (const [id, at] of bodies) {
        if (!viewers.length && houseRoomsStore.localHidden(id)) continue
        const eng = engineOf(id)
        combat.use(id)
        const door = houseRoomsStore.doorOf(id)
        const room = houseRoomsStore.roomOf(id)
        const dev = !door && canUseSequencer(id, eng)
          ? sequencerAt(sequencers, { ...at, room, grounded: eng.getMotionState().grounded }, availableSequencer)
          : undefined
        if (id === "p1") sequencerForTouch = !!dev
        const label = door ? room ? tr("Sair") : tr("Entrar pela porta")
          : dev ? dev.label?.startsWith("vitrola:") ? tr("Vitrola toca-discos") : tr("Jukebox") : null
        if (label) useHints.push({ player: id, x: at.x - camX, y: at.y + camY, text: `${grabLabel(controls, eng.getDevices()) || tr("Usar")} · ${label}` })
        if (dev?.label && sequencerPresses.has(id)) {
          templeDraw.jukeLast = dev.label; jukeRing = 0
          sequencerOpener = { device: dev.label, player: id }
          const z = zoneOfTarget(dev)
          openJukebox(dev.label, {
            key: areaKey(patioKey, dev.label), device: dev.label, name: z.name, world: stageWorld,
            map: mapStageArea(playZones, z.key, stageWorld), x: dev.x, y: dev.y - dev.h / 2,
            player: { x: at.x, y: at.y - 90 * at.scale },
          })
          sequencerPresses.clear()
        }
      }
      combat.use("p1")
      // Tocar, in a sequencer's panel (with no sequencer known: the nearest to her)
      if (playRequest !== null) {
        const r = playRequest
        playRequest = null
        const dev = sequencers.find(t => t.label === r.device) ?? [...sequencers].sort((a, b) => Math.abs(a.x - body.x) - Math.abs(b.x - body.x))[0]
        if (dev) playOn(dev, r.id, sequencerOpener && sequencerOpener.device === dev.label && bodies.has(sequencerOpener.player) ? sequencerOpener.player : "p1", "jukebox")
        else if (r.id === CAMPAIGN_ID) startCampaign = !(templeKey && (stages.busy(templeKey) || elsewhere(templeKey)))
      }
      // the X beside a song's panel ends it (beside the campaign's, the campaign)
      for (const key of closeTaps.splice(0)) {
        if (key === "campaign") { if (campaignOn) campaignStop = 3; continue }
        const s = stages.playing.find(x => x.source === key)
        if (s && s.request?.by !== "bomba") s.halt()
      }
      // Parar, in a sequencer's panel: its song, else the campaign
      if (stopRequest) {
        const r = stopRequest
        stopRequest = null
        if (stages.playing.some(x => x.request?.device === r.device)) stages.halt({ device: r.device ?? undefined })
        else if (campaignOn) campaignStop = 3
      }
      // the song editor: its draft from a beat, in the zone she is in (over its own draft), or stop it
      if (draftRequest) {
        const r = draftRequest
        draftRequest = null
        if (r === "stop") stages.halt({ draft: true })
        else if (stages.request({ song: r.song, owner: "p1", zone: p1Zone.key, zoneName: p1Zone.name, by: "editor", goal: { ...GOAL_DEFAULT, loss: stageLoss() }, record: false, again: "", from: r.from, draft: true }, (campaignOn && p1Zone.key === templeKey) || elsewhere(p1Zone.key)) === "busy") refuse(undefined)
      }
      // the Gongo do Templo asked for the song of its zone's sequencer (its strikes counted in the Templo)
      const templeSeq = templeGong ? sequencerFor(templeGong) : null
      const templePick = templeSeq ? pickOf(library, templeSeq.label) : CAMPAIGN_ID
      if (templeSongAsked) { templeSongAsked = false; if (templeSeq && templeGong) playOn(templeSeq, templePick, nearestPlayer(templeGong.x), "gongo", templeGong.x) }
      // the Gongos of the layout: their strikes press Tocar on the sequencer of their zone; while a song plays in it
      // they are dull
      for (const id of gongStrikes) {
        const p = gongSet.get(id), g = combat.targets.find(t => t.label === `gong:${id}`)
        if (!p || !g) continue
        const run = gongRuns.get(id) ?? newGongRun()
        gongRuns.set(id, run)
        const gz = zoneOfTarget(g).key
        if ((campaignOn && gz === templeKey) || elsewhere(gz)) { run.ring = 0; templeSounds.push({ kind: "gongDull" }); continue }
        const out = strikeGong(run, p, stages.busy(gz))
        if (out === "dull") { templeSounds.push({ kind: "gongDull" }); continue }
        templeSounds.push({ kind: "gong", hit: out === "start" ? p.hits : run.hits, need: p.hits })
        if (out === "start") {
          const dev = sequencerFor(g)
          if (dev) playOn(dev, pickOf(library, dev.label), nearestPlayer(g.x), "gongo", g.x)
          else playNoteStageSound({ kind: "dull" }, mixGain("effects"))
        }
      }
      for (const [id, p] of gongSet) {
        const run = gongRuns.get(id) ?? newGongRun()
        gongRuns.set(id, run)
        stepGong(run, p, dt)
        const g = combat.targets.find(t => t.label === `gong:${id}`)
        const busy = g ? stages.busy(zoneOfTarget(g).key) || (campaignOn && zoneOfTarget(g).key === templeKey) || elsewhere(zoneOfTarget(g).key) : false
        templeDraw.gongs.set(`gong:${id}`, { ring: run.ring, waiting: !busy, hits: run.hits, need: p.hits, lamps: p.lamps })
      }
      // the stone struck stops the song of its zone (not a bomb's)
      const resetZone = resetStone ? zoneOfTarget(resetStone).key : null
      const resetTaken = !!resetZone && !!stages.at(resetZone) && stages.at(resetZone)?.request?.by !== "bomba"
      // what each stage needs: its owner's fan, whether its owner is in its zone, its own shots
      const noteEvents = combat.noteEvents.splice(0)
      const gongNear = (x: number) => combat.targets.filter(t => t.label === "gong" || t.label?.startsWith("gong:")).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]?.x
      const stageIo = (st: NoteStage | null, r?: StageRequest): NoteStageIO => {
        const req = r ?? st?.request ?? null, owner = req?.owner ?? "p1", b = bodyOf(owner)
        const fan = (r?.song ?? st?.song)?.fan
        const center = { x: b.x, y: b.y - (fan?.centerY ?? 0) * b.scale }
        const src = st?.source
        return {
          targets: combat.targets, music: combat.music, sceneL: tL, sceneW: SCENE_W, groundY: G,
          inside: !!req && (req.bounds ? areaContains(req.bounds, b.x, b.y - 90 * b.scale) : zoneOf(b.x, b.y - 90 * b.scale).key === req.zone),
          gongX: req?.gongX ?? gongNear(center.x),
          center, resetHit: resetTaken && !!st && st.zone === resetZone, events: noteEvents,
          fire: n => { combat.fireNoteShot(n) }, clearShots: src => combat.clearNoteShots(src),
          incoming: src ? combat.noteShots.filter(n => n.state === "incoming" && n.source === src).length : 0,
          fx: { burst: combat.burst, text: combat.addText },
          push: dir => engineOf(owner).impulse(dir * 260, -200),
          sound: e => stageSounds.push(e),
        }
      }
      stages.step(dt, stageIo)
      stageSounds.splice(0).forEach(e => playNoteStageSound(e, mixGain("effects")))
      // online: the notes another browser's player rebates in a song, heard softer while it plays in this scene
      for (const h of netStageStore.takeHeard()) if (h.x >= sceneL - 200 && h.x <= sceneL + SCENE_W + 200) playNoteStageSound({ kind: "fire", midi: h.midi - 12, voice: "bells", vel: 0.3 }, mixGain("effects"))
      // a new record: the song's best score is kept (and the banner says so)
      for (const r of stages.takeResults()) {
        // a won song of a Jukebox or a Vitrola with a prize: its items jump out of it (in this browser, like a Baú's)
        // and its Piks with them
        const won = r.ok && r.request.device ? playerSet.get(r.request.device) : undefined
        const dev = won ? combat.targets.find(t => t.label === r.request.device) : undefined
        if (won && dev && (won.prize.length || won.piks)) combat.popPrize(dev.x, dev.y - dev.h, rollLoot(won.prize), won.piks)
        if (won && dev && won.fireworks.style !== "off") fireworks.launchShow(dev.x, dev.y - dev.h, won.fireworks, { accent: DEGREE_COLORS })
        if (r.ok) triggerLaunchers("songWin", DEGREE_COLORS)
        if (!r.ok || !r.request.record) continue
        const st = stages.all.find(x => x.request === r.request)
        if (recordScore(r.request.song.id, r.score, r.accuracy) && st?.state.banner) st.state.banner.title += ` · ${tr("novo recorde!")}`
      }
      // the Gongo do Templo is dull while a song plays in its zone
      if (gongHit && templeKey && stages.busy(templeKey)) { gongHit = false; playNoteStageSound({ kind: "dull" }, mixGain("effects")) }
      if (resetTaken) resetHit = false
      const forcedReset = campaignStop > 0
      if (forcedReset) campaignStop--
      // the editor's playhead (its draft, else her song), the sequencers playing
      const here = stages.audibleAt("p1", p1Zone.key, body.x, body.y - 90 * body.scale)
      const mine = stages.playing.find(x => x.request?.draft) ?? stages.ownedBy("p1") ?? here
      nowPlaying.id = mine ? mine.song.id : null
      nowPlaying.beat = mine?.clock ? mine.beatAt(mine.clock.time, mine.clock.secondsPerBeat()) : NaN
      nowPlaying.draft = !!mine?.request?.draft
      nowPlaying.devices = stages.playing.flatMap(x => (x.request?.device ? [x.request.device] : []))
      const songPicked = templePick !== CAMPAIGN_ID && library.songs.some(x => x.id === templePick)
      const io: TempleIO = {
        targets: combat.targets, music: combat.music, sceneL: tL, gongX: templeGong?.x, resetX: resetStone?.x, groundY: G, inside: inTemple, body: { x: body.x, y: body.y, scale: body.scale }, boxes,
        gongHit, resetHit: resetHit || forcedReset, firePressed: input.firePressed,
        // a song picked: the gong's strikes start it (on the next frame, through the stage)
        song: songPicked ? () => { templeSongAsked = true } : undefined, start: startCampaign, beats: events.filter(e => e.kind === "beat").map(e => e.n),
        fx: { burst: combat.burst, text: combat.addText },
        hurt: dir => { engine.impulse(dir * 420, -380); combat.grooveHit("p1") },
        sound: e => templeSounds.push(e),
        parry: (x, y, r, color) => combat.parry(x, y, r, color),
      }
      temple.step(dt, io)
      // ---------- the Entities: one over each Fogueira da Miração in the world ----------
      const fires = combat.targets.filter(t => t.kind === "button" && isEntityLabel(t.label) && t.x > -1e5)
      for (const [label, ent] of entities) if (!fires.some(t => t.label === label)) { ent.stop({ clear: clearEntityShots }); entities.delete(label); callWeather(label, null) }
      for (const f of fires) {
        let ent = entities.get(f.label!)
        if (!ent) { ent = createEntity(VIGIA, f.label!.slice(f.label!.indexOf(":") + 1), f.x, f.y); entities.set(f.label!, ent) }
        ent.place(f.x, f.y)
        const brings = entityWeather.get(f.label!) ?? BOSS_WEATHER, awake = ent.state.phase === "expanding" || ent.state.phase === "battle" || ent.state.phase === "tuned"
        callWeather(f.label!, awake && brings !== "none" ? brings : null, { x: f.x })
        ent.step(dt, {
          music: combat.music, bodies: [...bodies.values()], knocks: entityKnocks.get(f.label!) ?? 0, events: noteEvents, shots: combat.noteShots,
          fire: n => { combat.fireNoteShot(n) }, take: id => combat.takeNoteShot(id),
          clear: clearEntityShots,
          fx: { burst: combat.burst, text: combat.addText },
          // every voice tuned: its Piks jump out of the Fogueira and fireworks celebrate
          sound: e => {
            entitySounds.push(e)
            if (e.kind === "done") {
              combat.payPiks(f.x, f.y - f.h, entityPiks.get(f.label!) ?? 0)
              const fw = entityFireworks.get(f.label!) ?? FIREWORK_PRESETS.boss()
              if (fw.style !== "off") fireworks.launchShow(f.x, f.y - f.h, fw, { accent: DEGREE_COLORS })
              triggerLaunchers("bossDone", DEGREE_COLORS)
            }
          },
        })
      }
      operaPlay.step(dt, [...bodies].map(([id, b]) => ({ id, ...b, up: !combat.isBaby(id) })), noteEvents, mixGain("effects"))
      factoryPlay.step(dt, [...bodies].map(([id, b]) => ({ id, ...b, up: !combat.isBaby(id) })), mixGain("effects"))
      entitySounds.splice(0).forEach(e => playEntitySound(e, mixGain("effects")))
      templeSounds.splice(0).forEach(e => playTempleSound(e, mixGain("effects")))
      const tp = temple.state.phase
      nowPlaying.campaign = tp === "intro" || tp === "playing"
      if (tp !== templeShown) { templeShown = tp; if (worldRef.current) worldRef.current.dataset.temple = tp }
      // the undead wait for the song (or the gong's campaign) to end before leaving; she rides the ones standing
      combat.setPlaying(stages.any || tp === "intro" || tp === "playing")
      const riders = worldRef.current?.querySelector<HTMLElement>("[data-undead-riders]")
      if (riders) syncRiders(riders, combat.undead)
      // a cleared stage or campaign victory: realistic fireworks over the temple
      if (tp !== lastTemplePhase) {
        if (tp === "cleared") fireworks.launchShow(tL + SCENE_W / 2, G - 40, FIREWORK_PRESETS.templeStage(), { spreadX: SCENE_W * 0.36 })
        else if (tp === "victory") fireworks.launchShow(tL + SCENE_W / 2, G - 40, FIREWORK_PRESETS.templeVictory(), { spreadX: SCENE_W * 0.42 })
        lastTemplePhase = tp
      }
      // patioOpen launchers fire once when the Pátio opens (and again when leaving Modo editor)
      if (!editingRef.current && (!fwOpened || fwWasEditing)) {
        fwOpened = true
        triggerLaunchers("patioOpen")
      }
      fwWasEditing = editingRef.current
      for (const req of takeFireworkBursts()) fireworks.launchShow(req.x, req.y, req.config, { accent: req.accent, delay: req.delay, spreadX: req.spreadX })
      for (const ev of takeFireworkEvents()) triggerLaunchers(ev.trigger, ev.accent)
      {
        const fxGain = mixGain("effects"), halfW = Math.max(300, stageWidth() / 2), camMid = camX + halfW
        for (const ev of fireworks.step(dt)) {
          const dx = ev.x - camMid
          const dist = Math.abs(dx)
          const att = dist <= 750 ? 1 : Math.max(0, 1 - (dist - 750) / 1600)
          const pan = Math.max(-0.85, Math.min(0.85, dx / (halfW * 1.1)))
          if (att > 0.02 && fxGain > 0.01) playFireworkSound(ev.kind, fxGain * att, ev.power, { pan, whistle: ev.whistle, heavy: ev.heavy })
        }
      }
      templeDraw.charges.clear()
      temple.state.aliens.forEach(a => { if (a.charge > 0) templeDraw.charges.set(a.id, a.charge) })

      // ---------- music: the zone of the scene she is in sets key, scale and tempo; ambience on its beat ----------
      // (in the temple: the stage's music, or the temple at rest)
      // (her zone's song, or the temple: its campaign or at rest)
      const templeMusic = here?.music ?? temple.music
      const groundNow = [sceneZonesRef.current, sceneEdgesRef.current, sceneMusicRef.current, S.screens]
      if (groundNow.some((v, i) => v !== groundOf[i])) {
        groundOf = groundNow
        ground = sceneMusicRef.current ? groundZones(sceneZonesRef.current, sceneEdgesRef.current, S.screens) : []
        playZones = allZones()
      }
      const mineGeo = mineStore.round?.grid.geo, mineZones = mineStore.params?.zones
      const blocksNow = [mineGeo, mineZones, sceneZonesRef.current, sceneEdgesRef.current, S.screens]
      if (blocksNow.some((v, i) => v !== blockZonesOf[i])) {
        blockZonesOf = blocksNow
        blockZones = mineGeo && mineZones ? mineZoneBoxes(mineGeo, mineZones, { zones: sceneZonesRef.current, edges: sceneEdgesRef.current, screens: S.screens }) : []
        playZones = allZones()
      }
      // the zone she is in: a Zona sonora of the map wins over the scene's (not over a song playing in the temple)
      // a song a Gongo or a Jukebox of the layout started plays wherever she goes, like the temple's inside it
      const musicHere = inTemple || !!here
      const inZone = templeMusic && musicHere ? null : zoneAt(playZones, body.x, body.y - 90 * body.scale, true)
      combat.setZoneBirds(inZone?.zone.birds ?? null)
      // with the scenes' zones off (Configurações do Pátio), outside a Zona sonora there is no ambience at all
      const zone = inZone ? soundZoneOf(inZone.id, inZone.zone, zoneBlockSolo()) : musicHere ? templeMusic?.zone ?? TEMPLE_IDLE : NO_SCENE_ZONE
      combat.music.setZone(zone)
      // the music of the zone she is in switched off: its background stops at once, like a record when the
      // turntable is switched off, and the zone that would play on until the bar line stays silent
      if (zoneSwitch.off(inZone?.id ?? null, !!inZone?.zone.ambienceOn)) { cutFamily = combat.music.family; drone.set(null); stopZoneAmbience() }
      if (cutFamily && combat.music.family !== cutFamily) cutFamily = null
      // back in the zone of a song playing: the Pátio's clock follows that song's own (its bars and beats)
      if (here?.clock && here.clock.family.id === here.song.music.zone.id && combat.music.family.id === here.clock.family.id &&
          (combat.music.family !== here.clock.family || Math.abs(combat.music.beat - here.clock.beat) > 1e-3)) combat.music.restore(here.clock.snapshot())
      combat.setQuantize(S.quantize)
      setMusicVolumes(mixGain("notes"), mixGain("ambience"))
      // (the Pátio's clock starts in a zone of its own, until the first bar line: only the one she is in is announced)
      if (combat.music.family !== zoneShown) { zoneShown = combat.music.family; if (zoneShown.id === zone.id && !inPhase) zoneBanner = 2.5 }
      zoneBanner = Math.max(0, zoneBanner - dt)
      const templeZone = playsTempleMusic(combat.music.zone)
      // the conductor's clock runs on frames and the sound on the audio clock: how far apart they are is kept
      // smoothed, so what is scheduled ahead lands on the audio clock without the jitter of a frame
      const clockGap = audioTime() - combat.music.time
      clockOff = clockOff === null || Math.abs(clockGap - clockOff) > 0.03 ? clockGap : clockOff + (clockGap - clockOff) * 0.02
      const clockFix = clockOff - clockGap
      events.forEach(e => {
        if (previewActive() || mixGain("ambience") <= 0) return
        if (e.kind === "bar" && !here?.silent) {
          // the temple keeps its drone; a zone plays the sustained voice it chose, if any (none with its music off:
          // the drone fades out)
          const z = combat.music.zone, voice = templeZone ? { tone: "saw" as const, vol: 1, oct: 0 } : z.quiet || cutFamily ? null : ambienceDrone(z.ambience ?? legacyAmbience(z.feel))
          if (voice) { const d = droneOf(z, combat.music.chord()); drone.set(d.root + 12 * voice.oct, d.fifth, d.third, voice.tone, voice.vol * (templeZone ? 1 : ZONE_MIX.drone)) }
          else drone.set(null)
        }
        // the recordings of the zone that takes over on the next bar (and of its variation blocks) load ahead
        if (e.kind === "beat") { const p = combat.music.pending; if (p) for (const z of p.blocks?.map(b => b.zone) ?? [p]) if (!z.quiet) { const a = z.ambience ?? legacyAmbience(z.feel); preloadKit(ambienceKit(a)); preloadDrone(a) } }
        if (e.kind === "step") {
          // a pause in total silence: no background
          if (templeZone) { if (!here?.silent) templeAmbience(templeMusic && combat.music.zone.id === templeMusic.zone.id ? templeMusic : null, e.n % 16, combat.music.bar, combat.music.chord(), combat.music.secondsPerBeat()) }
          // a zone's ambience is scheduled one sixteenth ahead (the Templo's own music plays on the sixteenth)
          const up = combat.music.ahead()
          // a zone about to fall quiet (its music switched off, or a quiet zone taking over) fades over the bar
          const p = combat.music.pending, fade = p?.quiet && !up.zone.quiet ? 1 - 0.8 * up.step / 16 : 1
          // Check the scheduled beat, so a silent bar ends exactly on the returning downbeat.
          const pause = here?.song.pauses?.length && silentAt(here.song, here.beatAt(combat.music.time + up.wait, up.spb) + 1e-6)
          if (cutFamily) ambEntry.at(false, up.step)
          else if (!playsTempleMusic(up.zone) && !pause) ambience(up.zone, up.step, up.bar, up.chord, up.spb, up.wait + clockFix, ambEntry, fade)
          else ambEntry.at(false, up.step)
        }
      })
      if (previewActive() || mixGain("ambience") <= 0 || here?.silent) drone.set(null)

      // ---------- sound ----------
      setWeaponVolume(mixGain("weapons"))
      combat.sounds.splice(0).forEach(e => { if (e.kind === "sticks") playStickTap(); else playWeaponSound(e.kind, e.item) })
      // the live Golpe desenhado's air (and a blade of light's hum) while the drag is held
      { const ls = combat.liveSweep; setLiveSweep(ls ? ls.level : null, !!ls?.glow, ls?.gain) }
      // Recarregar with an instrument in the wing: its arpeggiator's next option, saved like a click on its glyph
      const turned = combat.arpTurns.splice(0)
      if (turned.length) { const all = loadItems(); for (const id of turned) all[id].arp = nextArp(all[id].arp); saveItems(all) }
      // the real songs of the souls flying free: louder the nearer the middle of the screen
      combat.songs.splice(0).forEach(e => playBirdSong(e.bird, songVolume(Math.hypot(e.x - (camX + viewW / 2), e.y - (st.height / 2 - camY)))))
      // the souls just caught go into the library: a new one says its name where it was caught, a new note or
      // weapon of one already there shows a star
      for (const n of combat.soulNews.splice(0)) {
        const got = collectSoul(n.soul)
        if (got.first || got.trait) combat.addText(n.x, n.y - 44, got.first ? got.entry.name : "★", SOUL_RARITIES[got.entry.rarity].color, 15)
      }
      // the chicks let out of a Gaiola are chicks again: each one falls from where its cage is and joins the flock
      for (const r of combat.chickReleases.splice(0)) releaseChick({ style: r.soul.chick ?? 0, x: r.x - camX, y: r.y + camY })
      // aiming in (brood with an item): a soft sound on the weapons that have one
      if (aimLock && !wasLocked) playWeaponSound("aim", combat.held?.item ?? null)
      wasLocked = aimLock

      // ---------- draw ----------
      const fullPane = { x: 0, y: 0, w: viewW, h: st.height }
      const main = { x: camX, y: camY, zoom }
      const dpr = canvas.width / viewW
      const secondaryCanvases = secondary.map(view => ({ ...view, back: paneCanvas(splitRef.current.views?.canvas(view.viewer, "back"), view.pane, dpr) }))
      const splitDrawn = !!firstPane && secondaryCanvases.some(view => !!view.back)
      const tints = colorsRef.current
      const netSwings = netActStore.size ? netActStore.swings() : []
      const netPlayers = combat.netSouls.length ? getNetState().info?.players : null
      let jolt = swingShake(combat.swing)
      extraList.forEach(([id]) => {
        combat.use(id)
        jolt = Math.max(jolt, swingShake(combat.swing))
        const def = combat.def(), on = !extraSeated.has(id) && scopeOn(def, !!combat.held, !!extraPrev.get(id)?.fire)
        scopeK.set(id, scopeStep(scopeK.get(id) ?? 0, on, def.scopeTime, dt))
        pressK.set(id, pressStep(pressK.get(id) ?? 0, !extraSeated.has(id) && (!!extraPrev.get(id)?.melee || combat.heavyCharging), dt))
      })
      combat.use("p1")
      const jx = jolt ? (Math.random() * 2 - 1) * jolt : 0, jy = jolt ? (Math.random() * 2 - 1) * jolt : 0
      lookTargets.length = 0
      lookTargets.push({ x: body.x, y: body.y - 170 * st.scale })
      const ang = combat.aimAngle, adx = Math.cos(ang), ady = Math.sin(ang)
      // (the right button, the finger or the Punch drawing a blow, Golpe held on the keys or a gamepad, the golpe forte charging)
      pressK.set("p1", pressStep(pressK.get("p1") ?? 0, !p1Seated && !wh.open && !st.held && (!!rDown || !!screenDraw || !!punchDraw.current || act.melee || combat.heavyCharging), dt))
      // the luneta (Atirar held with an item that has one): it eases in and out; the camera follows it next frame
      {
        const sd = combat.def(), on = !p1Seated && scopeOn(sd, !!combat.held, fire), was = scopeK.get("p1") ?? 0
        if (on) scopeDef = sd
        const k = scopeDef ? scopeStep(was, on, scopeDef.scopeTime, dt) : 0
        if (on && !was && !aimLock) playWeaponSound("aim", combat.held?.item ?? null)
        scopeK.set("p1", k); scopeAngle = ang
        if (!k) scopeDef = null
      }
      // the item itself is drawn inside her rig, in front of her body and of the wing; in a swing the wing
      // turns with the blow and stretches to its reach, and the item rides on the wing tip
      const h = combat.held, sw = combat.swing
      const charge = h && !sw ? combat.throwCharge : 0
      // the violin: while it plays, the bow goes back and forth across the strings with the mouse's movement
      // (a full stroke every BOW_STROKE_PX), or once a beat when the mouse rests or another control aims
      if (combat.beam) {
        const push = now - bowing.movedAt < 150 ? bowing.travel / BOW_STROKE_PX : dt / combat.music.secondsPerBeat()
        bowing.stroke += bowing.dir * push
        while (bowing.stroke > 1 || bowing.stroke < 0) {
          if (bowing.stroke > 1) { bowing.stroke = 2 - bowing.stroke; bowing.dir = -1 } else { bowing.stroke = -bowing.stroke; bowing.dir = 1 }
        }
      }
      bowing.travel = 0
      engine.setPeck(combat.peck)
      engine.setSwing(rigSwing(sw))
      engine.setHeld(chessSeats.get("p1") ? chessHandPose(chessSeats.get("p1")!) : heldItemPose(combat, now, h && bowArm(d) ? { x: VIOLIN_BOW_X, stroke: bowing.stroke } : null, body.face))
      const drawnAmmo = new Set<string>()
      const drawnStandby = new Map<string, ReturnType<typeof standbyStep>>()
      const extrasInView = (viewer: string | null) => viewer ? extraList.filter(([id]) => houseRoomsStore.sameRoom(viewer, id)) : seenExtras
      const frameAim = aim
      // Brilho dos itens by distance: where each local boneco stands (a split pane's items glow by its own player)
      const glowAt = new Map<string, { x: number; y: number }>([["p1", { x: body.x, y: body.y }]])
      for (const [id, eng] of extraList) { const s = eng.getMotionState(); glowAt.set(id, { x: s.x + camX, y: s.y - camY }) }
      const glowFromAll = [...glowAt.values()]
      // the world's WebGL shows by itself, and the rest of the frame on a canvas over it, where the page is one view
      // and nothing magnifies or repeats the world after it (components/pigchicken/draw/gl/layer.ts)
      const lensOn = (scopeK.get("p1") ?? 0) > 0 || extraList.some(([id]) => (scopeK.get(id) ?? 0) > 0)
      direct.start(!splitDrawn && !secondaryCanvases.length && !lensOn && !ghosts?.armed().length)
      // a closed dome's front (ParquinhoForeground) goes over the view's canvas: with one in view, the reticles and
      // the interface go on a canvas of their own over it, still behind the characters
      const aimCanvas = (canvas: HTMLCanvasElement | null | undefined, camera: CameraPoint, pane: ViewRect, viewer: string | null) => {
        if (!canvas) return null
        const v = paneView(pane, camera, viewW, st.height)
        const on = boxOverlapsDomes(v.x, v.y, v.x + v.w, v.y + v.h, closedDomeRects(elementsRef.current, editingRef.current, id => (viewer ? houseRoomsStore.roomOf(viewer) === id : houseRoomsStore.open.has(id))))
        const shown = on ? "" : "none"
        if (canvas.style.display !== shown) { canvas.style.display = shown; if (!on) canvas.width = canvas.height = 1 }
        return on ? paneCanvas(canvas, pane, dpr) : null
      }
      const drawScene = (ctx: CanvasRenderingContext2D, camera: CameraPoint, pane: ViewRect, viewer: string | null, aimCtx: CanvasRenderingContext2D | null) => {
        ctx.save()
        projectPane(ctx, camera, main, pane)
        const view = paneView(pane, camera, viewW, st.height)
        const screenView = { ...view, x: view.x - camX, y: view.y + camY }
        const seenExtras = extrasInView(viewer)
        const seePrimary = !viewer || houseRoomsStore.sameRoom(viewer, "p1")
        const showsRoom = viewer ? (room: string | null | undefined) => houseRoomsStore.showsFrom(viewer, room) : undefined
        const closedDomes = closedDomeRects(elementsRef.current, editingRef.current, id => (viewer ? houseRoomsStore.roomOf(viewer) === id : houseRoomsStore.open.has(id)))
        const showsFoe = (room: string | null | undefined) => houseRoomsStore.showsFoe(viewer, room)
        const own = viewer ? glowAt.get(viewer) : undefined, glowFrom = own ? [own] : glowFromAll
        const inWorld = () => { ctx.save(); ctx.translate(jx, camY + jy) }
        inWorld()
        drawOperas(ctx, operaPlay.operas.values(), camX, view, glowFrom, now / 1000)
        const begun = drawFactories(ctx, factoryPlay.factories.values(), camX, view, factoryPlay.shots, now / 1000, direct)
        if (seePrimary && growNotes.notes.length) begun?.paint()
        if (seePrimary) drawGrowNotes(ctx, growNotes.notes, camX, view, combat.music.beat, now / 1000)
        direct.raise = over => { over.setTransform(dpr, 0, 0, dpr, 0, 0); over.save(); projectPane(over, camera, main, pane); over.save(); over.translate(jx, camY + jy) }
        const after = drawWorld(ctx, combat, camX, view, itemGlowRef.current, showsRoom, glowFrom, closedDomes, direct, showsFoe, begun)
        if (after !== ctx) { ctx.restore(); ctx.restore(); ctx = after }
        drawFactoryRooms(ctx, factoryPlay.factories.values(), camX, view)
        for (const ghost of ghosts?.armed() ?? []) {
          if (viewer && !houseRoomsStore.inRoom(viewer, ghost.room)) continue
          const demo = ghost.item!.combat
          ctx.save()
          ctx.globalAlpha *= Number(ghost.div.style.opacity)
          drawWorld(ctx, demo, camX, view)
          drawBeam(ctx, demo, camX, view)
          ctx.restore()
        }
        drawMineActivators(ctx, camX, view, { blue: mineStore.params?.blue ?? "#4d9bff", red: mineStore.params?.red ?? "#ff5a5a" })
        drawChessTables(ctx, camX, view, { names: namesRef.current, colors: colorsRef.current })
        drawGoldFlowers(ctx, camX, view)
        drawMatrixPills(ctx, camX, view)
        for (const l of fireworkLaunchers) {
          if (l.x + l.w < view.x - 40 || l.x > view.x + view.w + 40) continue
          drawFireworkLauncher(ctx, l.x - camX, l.y, l.w, l.h, now / 1000 < l.firedUntil, now / 1000)
        }
        drawTractorsBack(ctx, camX, view)
        drawPlaygroundBack(ctx, camX, view)
        drawSoulMatch(ctx, camX, view, editingRef.current)
        // the pennant of her team over each player, here and of the other browsers
        if (soulMatchStore.on) {
          if (seePrimary) drawTeamMark(ctx, body.x - camX, body.y - 215 * st.scale, soulMatchStore.markOf(soulMatchStore.who("p1")), st.scale)
          for (const [id, eng] of seenExtras) { const es = eng.getMotionState(); drawTeamMark(ctx, es.x, es.y - camY - 215 * es.scale, soulMatchStore.markOf(soulMatchStore.who(id)), es.scale) }
          for (const nb of combat.netBodies) if (nb.pid !== undefined && nb.slot !== undefined && (viewer ? houseRoomsStore.sameNetRoom(viewer, nb.pid, nb.slot) : !houseRoomsStore.netHidden(nb.pid, nb.slot))) drawTeamMark(ctx, nb.x - camX, nb.y - 215, soulMatchStore.markOf(`${nb.pid}:p${nb.slot + 1}`))
        }
        // online, the other browsers' souls wear a ring in their browser's colour
        drawFreedSouls(ctx, combat, camX, view, extraList.length ? colorsRef.current : null, netPlayers ? pid => { const p = netPlayers.find(q => q.pid === pid); return p ? PLAYER_COLORS[p.color % PLAYER_COLORS.length] : undefined } : undefined)
        drawGoldBirds(ctx, camX, view)
        drawPoops(ctx, combat, camX, view)
        drawEggs(ctx, weather, camX, view)
        drawTempleShots(ctx, temple, camX, view)
        drawEntities(ctx, entities.values(), camX, view)
        if (areaPreview.current || stages.any) {
          ctx.save(); ctx.translate(-camX, 0)
          if (areaPreview.current) drawStageArea(ctx, areaPreview.current, "#39ff88", true)
          for (const st of stages.all) {
            if (!st.active || st.request?.by === "bomba") continue
            const bounds = st.request?.bounds
            if (bounds === "infinite") continue
            const area = bounds ? { bounds, holes: [] } : mapStageArea(playZones, st.zone, stageWorld)
            drawStageArea(ctx, area, st.state.outsideT > 0 ? "#ff7259" : st.song.music.zone.color)
          }
          ctx.restore()
        }
        for (const st of stages.all) drawStageFan(ctx, st, combat.noteShots, camX, combat.music.time, st.clock?.beatPhase ?? combat.music.beatPhase)
        // the field round each player in the Refrão, here and of the other browsers, under the notes it sends back
        for (const f of combat.chorusFields()) drawChorusField(ctx, f, camX, now, combat.music.beatPhase)
        remotePlayers?.current.forEach(r => {
          const left = r.engine.chorusLeft()
          if (left === null || !r.seen || r.portal || (viewer ? !houseRoomsStore.sameNetRoom(viewer, r.pid, r.slot) : houseRoomsStore.netHidden(r.pid, r.slot))) return
          const c = remoteChicken(r.pid, r.slot, now)
          if (!c) return
          const rs = r.engine.getMotionState()
          drawChorusField(ctx, chorusField(left, bodyBox(getChickenConfig().frames, rs.species, c.x, c.y, rs.scale, c.face, poseOf(rs.state, rs.grounded, rs.angle), rs.angle)), camX, now, combat.music.beatPhase)
        })
        drawNoteShots(ctx, closedDomes.length ? combat.noteShots.filter(n => !pointOverlapsDomes(n.x, n.y, closedDomes, n.size + 24)) : combat.noteShots, camX, view)
        const remoteStages = netStageStore.size ? netStageStore.list(performance.now()) : []
        if (remoteStages.length) drawRemoteStages(ctx, remoteStages, camX, view, combat.music.beatPhase, combat.music.beat, performance.now())
        for (const st of stages.all) drawStageTalk(ctx, st, camX)
        drawFireworks(ctx, fireworks, camX, view, now / 1000)
        ctx.restore()
        if (seePrimary) drawSwing(ctx, combat, origin, "back", screenView)
        // (live, the blade itself shows the drawing: no line)
        // (flick, only the piece since the last flick's blow)
        const flicking = d.drawnMode === "flick", drawn = flicking ? flicks.rest(drawing) : drawing
        if (seePrimary && drawn.length > 1 && d.drawnMode !== "live") drawDrawing(ctx, origin, drawn, combat.drawnReach(st.scale), d.drawnSimple, drawGrow, d.drawnFollow, d.drawnMinArc, flicking)
        else if (seePrimary && strongDrawing.length > 1 && strongMode !== "live") {
          const flicked = strongMode === "flick", line = flicked ? strongFlicks.rest(strongDrawing) : strongDrawing
          if (line.length > 1) drawDrawing(ctx, origin, line, strongReach, d.drawnSimple, strongStick, d.drawnFollow, d.drawnMinArc, flicked)
        }
        const muzzle = muzzleAt(ang)
        // Keep the delayed reticle on the cursor's radius around the grip, not a
        // distance measured from a muzzle that is still pointing the other way.
        const free = d.turnRate > 0 || !frameAim.target || shake > 0
        const stickDistance = S.reticleDist * stickAimDepth(frameAim.source, frameAim.strength)
        const reticle = frameAim.target
          ? free ? reticleAtAngle(frameAim.target, engine.heldPoint(ang, 0, 0), muzzle, ang) : frameAim.target
          : { x: muzzle.x + adx * stickDistance, y: muzzle.y + ady * stickDistance }
        // (aiming through the luneta, a stick's or the keys' reticle goes farther along the aim; the mouse's stays on the cursor)
        const reach = !frameAim.target && scopeDef ? scopeReachAt(scopeDef, scopeK.get("p1") ?? 0) : 1
        const rx = muzzle.x + (reticle.x - muzzle.x) * reach, ry = muzzle.y + (reticle.y - muzzle.y) * reach
        const dist = frameAim.target ? Math.hypot(rx - muzzle.x, ry - muzzle.y) : stickDistance * reach
        // weapons whose reticle shows where the shot lands: the path a shot fired now would take
        const showPath = armed && trajectoryVisible(d.pathShow, fire, aimLock)
        const showLand = armed && trajectoryVisible(d.landShow, fire, aimLock)
        let path: { x: number; y: number }[] | null = null
        if (armed && needsTrajectory(d.reticle, showPath, showLand)) {
          const power = d.fireMode === "charge" ? d.chargeMin + (1 - d.chargeMin) * combat.fireCharge : 1
          path = combat.predict({ x: muzzle.x + camX, y: muzzle.y - camY }, ang, power, { boxes, groundY: G }).points.map(p => ({ x: p.x - camX, y: p.y + camY }))
        }
        inWorld()
        if (seePrimary && (!closedDomes.length || houseRoomsStore.roomOf("p1"))) drawBeam(ctx, combat, camX, view)
        for (const [id] of viewer ? seenExtras : extraList) { if (!closedDomes.length || houseRoomsStore.roomOf(id)) { combat.use(id); drawBeam(ctx, combat, camX, view) } }
        combat.use("p1")
        // online: the other browsers' violins and blows
        if (!closedDomes.length) for (const b of combat.remoteBeams) drawBeamLine(ctx, b, camX, view)
        ctx.restore()
        seenExtras.forEach(([id, eng]) => { combat.use(id); drawSwing(ctx, combat, eng.getState().shoulder, "back", screenView) })
        combat.use("p1")
        for (const n of netSwings) drawSwingOf(ctx, n.swing, n.origin, "back", screenView)
        // the projectile's path shows per item: hidden, with the fire button held, held or aim locked, always
        // over a button or panel the mouse shows its normal cursor instead of the reticle and its volume ring
        // the luneta's lupa on a reticle: the world drawn again, magnified around it (each player's own beam)
        const lensWorld = (x: number, y: number) => ({ x: x + camX, y: y - camY })
        const lensPaint = (lv: ViewRect) => {
          ctx.translate(0, camY)
          drawWorld(ctx, combat, camX, lv, itemGlowRef.current, showsRoom, glowFrom, undefined, undefined, showsFoe)
          drawPoops(ctx, combat, camX, lv)
          drawNoteShots(ctx, combat.noteShots, camX, lv)
          drawBeam(ctx, combat, camX, lv)
        }
        if (aimCtx) { ctx.restore(); ctx = aimCtx; ctx.save(); projectPane(ctx, camera, main, pane) }
        if (seePrimary && !(mouseOverUi && frameAim.source === "mouse")) {
          const lens = scopeDef ? lensAt(scopeDef, scopeK.get("p1") ?? 0) : null
          if (lens) drawLens(ctx, rx, ry, { ...lens, r: lens.r / camera.zoom }, lensWorld, lensPaint)
          drawVolumeRing(ctx, combat, rx, ry, tints?.p1 ?? "#ffffff")
          drawReticle(ctx, combat, muzzle, rx, ry, dist, combat.spread(body), aimLock, path, showPath, showLand, tints?.p1 ?? "#ffffff", pressK.get("p1"))
          ammoAt.set("p1", { x: rx, y: ry })
        }
        if (hitboxesRef.current) {
          drawHitboxes(ctx, combat, camX, camY, [...(seePrimary ? [["p1", engine] as const] : []), ...seenExtras].map(([id, eng]) => {
            const ms = eng.getMotionState(), es = eng.getState()
            return { id, shoulder: es.shoulder, neck: eng.rigPoint("neck"), head: eng.getHead(), feet: { x: es.x, y: es.y }, scale: es.scale, angle: ms.angle, box: bodyBox(getChickenConfig().frames, ms.species, ms.x, ms.y, ms.scale, ms.face, poseOf(ms.state, ms.grounded, ms.angle), ms.angle) }
          }))
        }
        // the scale layer hides while a chicken is being dragged by the mouse/touch
        // each player's scale goes into standby a while after they stop playing it (the Escalas editor's numbers)
        // (sitting at a fixed instrument, its strings always show, whole and at a size she can play on: they are the
        // instrument itself, not a hint)
        if (scaleFanRef.current > 0 || p1Seated || extraList.some(([id]) => extraSeated.has(id))) {
          const fan = (id: string, x: number, y: number, angle: number) => {
            const sc = combat.scale, held = combat.held
            if (combat.seated) { drawScaleFan(ctx, combat, x, y, angle, st.scale, 1, seatedFanSize(scaleSizeRef.current), scaleFadeRef.current, scaleLinesRef.current, 1); return }
            if (!(scaleFanRef.current > 0)) return
            let sb = scaleStandby.get(id)
            if (!sb) scaleStandby.set(id, sb = newStandby())
            let v = drawnStandby.get(id)
            if (!v) {
              v = standbyStep(sb, scaleParams()[sc.id], dt, !!scalePlaying.get(id) || combat.ringFlashes.length > 0, `${held?.item ?? ""}:${sc.id}`, scaleKeepRef.current)
              drawnStandby.set(id, v)
            }
            const a = scaleFanRef.current
            drawScaleFan(ctx, combat, x, y, angle, st.scale, a * v.all, scaleSizeRef.current, scaleFadeRef.current, scaleLinesRef.current, a * v.aimed)
          }
          const o = engine.getState().shoulder
          if (seePrimary && !st.held) fan("p1", o.x, o.y, combat.noteAngle)
          seenExtras.forEach(([id, eng]) => {
            const at = extraAim.get(id)
            if (!at || eng.getMotionState().held) return
            combat.use(id)
            const xo = eng.getState().shoulder
            fan(id, xo.x, xo.y, at.angle)
          })
          combat.use("p1")
        }
        // the weapons' tambor / pente: round her shoulder (fading like the Escalas) and next to her reticle
        const drawAmmo = (id: string, eng: typeof engine) => {
          const advance = !drawnAmmo.has(id)
          drawnAmmo.add(id)
          let v = ammoViews.get(id)
          if (!v) ammoViews.set(id, v = newAmmoView())
          const h = combat.held, d = combat.def(), look = h ? ammoLook(h.item, d) : null
          const at = ammoAt.get(id); ammoAt.delete(id)
          const es = eng.getState(), o = es.shoulder, sp = scaleParams().primary, reload = combat.reloading
          const around = S.ammoAround && !eng.getMotionState().held ? { x: o.x, y: o.y, scale: es.scale * AMMO_AROUND_SCALE, alpha: 1, after: sp.standbyAfter, fade: sp.fadeTime } : null
          const hud = S.ammoHud && at ? { x: at.x, y: at.y, R: AMMO_HUD_R, alpha: 1 } : null
          if (advance) stepAmmoView(v, { owned: h ?? null, look, ammo: h?.ammo ?? 0, reload, draw: combat.fireCharge, wake: !!ammoWake.get(id), hud, around }, dt)
          // the instruments and the throwing items: their neon ring at the reticle (lib/pigchicken/note-hud.ts)
          let nv = noteViews.get(id)
          if (!nv) noteViews.set(id, nv = newNoteView())
          const nl = h && !look && S.ammoHud ? noteLook(h.item, d) : null
          const tone = nl?.deg ? combat.aimTone : null
          if (advance) stepNoteView(nv, {
            owned: h ?? null, look: nl, ammo: nl && h ? slotsOf(nl, h.ammo, d.mag) : h?.ammo ?? 0, ...noteReload(nl, h?.ammo ?? 0, d, reload, h?.refill ?? 0),
            charge: Math.max(combat.fireCharge, combat.heavyCharge), firing: combat.firing, color: tone?.color ?? null, slap: !!tone?.slap, aim: combat.aimAngle,
            spin: combat.hookSpin, cadence: combat.cadence, away: h && nl?.style === "cards" ? combat.cards.filter(c => c.owned === h).map(c => c.rank) : [],
            out: h ? h.out ?? 0 : 0, special: h ? combat.special(h) : null, wake: !!ammoWake.get(id), gliss: h ? combat.gliss : null,
          }, dt)
          if (advance) ammoWake.delete(id)
          if (around) drawAmmoAround(ctx, v, o.x, o.y, around.scale, aroundVisibility(v, sp.standbyAfter, sp.fadeTime), reload, d.shellReload)
          if (hud) drawAmmoHud(ctx, v, hud.x, hud.y, hud.R, 1, reload, d.shellReload)
          drawAmmoDrops(ctx, v)
          if (at && nl) { drawNoteHud(ctx, nv, at.x, at.y, NOTE_HUD_R); drawNoteBits(ctx, nv, at.x, at.y, NOTE_HUD_R) }
        }
        if (seePrimary) drawAmmo("p1", engine)
        if (seePrimary && charge > 0) { const from = engine.heldPoint(combat.throwAngle, 0, 0); drawThrowPath(ctx, combat.predictThrow({ x: from.x + camX, y: from.y - camY }, { boxes, groundY: G }).map(p => ({ x: p.x - camX, y: p.y + camY }))) }
        // a staff that comes back being charged (the Martelo de Thor): the straight line it would fly, each local player's
        const returnPath = (eng: typeof engine) => {
          const from = eng.heldPoint(combat.aimAngle, 0, 0), pts = combat.predictReturn({ x: from.x + camX, y: from.y - camY }, { boxes, groundY: G })
          if (pts) drawThrowPath(ctx, pts.map(p => ({ x: p.x - camX, y: p.y + camY })))
        }
        if (seePrimary) returnPath(engine)
        seenExtras.forEach(([id, eng]) => { combat.use(id); returnPath(eng) })
        combat.use("p1")
        // the Corrente-gancho in each local player's wing: the chain spinning in her hand while Atirar charges, and the
        // orange dot where the hook would latch if thrown now
        const hookAim = (eng: typeof engine) => {
          if (!combat.held || !combat.def().grapple) return
          const ms = eng.getMotionState()
          if (combat.hookSpinning) drawHookSpin(ctx, eng.rigPoint("hand"), combat.hookSpin, ms.scale, ms.face)
          const from = eng.heldPoint(combat.aimAngle, 0, 0), at = combat.predictHook({ x: from.x + camX, y: from.y - camY }, { boxes, groundY: G })
          if (at) drawHookDot(ctx, { x: at.x - camX, y: at.y + camY })
        }
        if (seePrimary) hookAim(engine)
        seenExtras.forEach(([id, eng]) => { combat.use(id); hookAim(eng) })
        combat.use("p1")
        // the other local players' reticles, each in their own color, where their item points (a bot's only if the
        // Bots editor shows them: Mostrar a mira; its tambor round the shoulder stays)
        const botAimShown = botParams().showAim
        seenExtras.forEach(([id, eng]) => {
          const at = extraAim.get(id)
          if (!at) return
          combat.use(id)
          if (!botAimShown && botsRef.current?.[id]) { drawAmmo(id, eng); return }
          const xd = combat.def(), xs = eng.getMotionState()
          const xArmed = !!combat.held
          const xk = scopeK.get(id) ?? 0
          const xdist = S.reticleDist * at.reach * scopeReachAt(xd, xk)
          const xrx = at.muzzle.x + Math.cos(at.angle) * xdist, xry = at.muzzle.y + Math.sin(at.angle) * xdist
          const xFire = !!extraPrev.get(id)?.fire
          const xShow = xArmed && trajectoryVisible(xd.pathShow, xFire, false)
          const xLand = xArmed && trajectoryVisible(xd.landShow, xFire, false)
          let xpath: { x: number; y: number }[] | null = null
          if (xArmed && needsTrajectory(xd.reticle, xShow, xLand)) {
            const power = xd.fireMode === "charge" ? xd.chargeMin + (1 - xd.chargeMin) * combat.fireCharge : 1
            xpath = combat.predict({ x: at.muzzle.x + camX, y: at.muzzle.y - camY }, at.angle, power, { boxes, groundY: G }).points.map(p => ({ x: p.x - camX, y: p.y + camY }))
          }
          const xbody = { x: xs.x + camX, y: xs.y - camY, face: xs.face, scale: xs.scale, grounded: xs.grounded, state: bodyState(xs), vx: xs.vx, species: xs.species }
          const xLens = lensAt(xd, xk)
          if (xLens) drawLens(ctx, xrx, xry, { ...xLens, r: xLens.r / camera.zoom }, lensWorld, lensPaint)
          drawVolumeRing(ctx, combat, xrx, xry, tints?.[id] ?? "#ffffff")
          drawReticle(ctx, combat, at.muzzle, xrx, xry, xdist, combat.spread(xbody), false, xpath, xShow, xLand, tints?.[id] ?? "#ffffff", pressK.get(id))
          ammoAt.set(id, { x: xrx, y: xry })
          drawAmmo(id, eng)
          if (combat.throwCharge > 0 && combat.held) {
            const from = eng.heldPoint(combat.throwAngle, 0, 0)
            drawThrowPath(ctx, combat.predictThrow({ x: from.x + camX, y: from.y - camY }, { boxes, groundY: G }).map(p => ({ x: p.x - camX, y: p.y + camY })))
          }
        })
        combat.use("p1")
        if (!viewer && zoneBanner > 0 && !musicHere) drawZoneBanner(ctx, combat.music.zone, zoneBanner)
        ctx.restore()
      }
      ctx.clearRect(0, 0, stageWidth(), stageHeight())
      const mainPane = splitDrawn ? firstPane! : fullPane, mainViewer = splitDrawn ? "p1" : null
      const aimCtx = aimCanvas(aimRef.current, main, mainPane, mainViewer)
      drawScene(ctx, main, mainPane, mainViewer, aimCtx)
      for (const view of secondaryCanvases) if (view.back) drawScene(view.back, view.camera, view.pane, view.viewer, aimCanvas(splitRef.current.views?.canvas(view.viewer, "aim"), view.camera, view.pane, view.viewer))
      direct.end()
      // with the Visão Matrix or a Paleta de cores over the scene, the interface goes on its own canvas above them
      // (components/pigchicken/matrix-vision.tsx, patio-palette.tsx)
      const filterUp = !!paletteRef.current || matrixVision.covering(now)
      const splitHud = splitDrawn || filterUp ? paneCanvas(splitHudRef.current, fullPane, dpr) : null
      if (splitHudRef.current) {
        splitHudRef.current.style.display = splitHud ? "" : "none"
        splitHudRef.current.style.zIndex = filterUp ? "206" : ""
      }
      const overlay = splitHud ?? aimCtx ?? direct.over ?? ctx
      if (splitHud && zoneBanner > 0 && !musicHere) drawZoneBanner(splitHud, combat.music.zone, zoneBanner)
      // one inventory per local player: a small row to the left of each player's avatar (top right); on desktop and
      // tablet the first player's is the big bar at the bottom right instead
      const barBottom = !liftedRef.current
      // with the Grade de blocos on, the inventories and the Gaiolas go on the canvas over the characters: the faces
      // of its blocks cover everything under them
      const hudFront = !!mineStore.round && !splitHud, hud = hudFront ? wctx : overlay
      if (hudFront) clearFront()
      const offsets = getTouchLayout().offsets
      const drag = barDrag.current?.active ? barDrag.current : null
      arpBoxes.length = 0
      // (in the modo chickenchess the inventories of the match's players are hidden: lib/pigchicken/chess-table.ts)
      if (!chessTableStore.modeFor("p1")) arpBoxes.push(...drawInventory(hud, combat, 0, barBottom, null, now, offsets[barBottom ? "inventoryBar" : "inventory"], drag, barLabels(controls, devicesRef.current, !barBottom), controls.inventory.align))
      // (where her Gaiolas hung last frame: the money bag hangs under them, drawn first so its string passes behind)
      const hung = cageBoxes.filter(b => b.id === "p1"), hungFront = hung.find(b => b.i === 0)
      const underCages = hungFront ? { x: hungFront.x + hungFront.w / 2, bottom: Math.max(...hung.map(b => b.y + b.h)) } : null
      // (and where the bag hung last frame: the cesto hangs under it, drawn first so its rope passes behind)
      const underBag = bagHudBottom(bagHud) ?? underCages
      for (const t of pouchTaps.splice(0)) (t === "cages" ? cageHud : t === "bag" ? bagHud : basketHud).reveal = COUNT_REVEAL
      cageBoxes.length = 0
      const cam = { x: camX, y: camY, zoom }
      // the first player's Gaiolas hang in the top left corner, under the header, and swing with the camera
      combat.use("p1")
      { const camV = swayCamX === null || dt <= 0 ? 0 : (camX - swayCamX) / dt; stepBasketHud(basketHud, camV, dt); drawHangingBasket(hud, basketHud, combat.purse, { top: viewTop, under: underBag, dt, hover: pouchHover === "basket" }); stepBagHud(bagHud, camV, dt); drawHangingBag(hud, bagHud, combat.purse, { top: viewTop, under: underCages, dt, hover: pouchHover === "bag" }) }
      stepCageHud(cageHud, swayCamX === null || dt <= 0 ? 0 : (camX - swayCamX) / dt, dt); swayCamX = camX
      stepReveal(cageHud, dt, pouchHover === "cages")
      const callback = !combat.bagOfSouls.length && combat.looseSouls > 0, front = combat.bagOfSouls.length > 0 || callback
      for (const b of drawHangingCages(hud, cageHud, combat.cages, { top: viewTop, color: tints?.p1 ?? "#7bd88f", deny: combat.cageDeny, now, dt, callback, hover: cageHover?.id === "p1" ? cageHover.i : null, reveal: changed => { if (changed) cageHud.reveal = COUNT_REVEAL; return cageHud.vis } })) cageBoxes.push({ id: "p1", ...b, on: b.i > 0 || front })
      // the other local players' are counters left of their avatars (the one in front lit), and their inventory row
      // starts left of those. With the on-screen controls (phones) the avatars and counters stay in the top right
      // corner, wherever the inventory row was moved to
      const soulsAt = showTouchRef.current ? undefined : offsets.inventory
      // where the local players are. Each one has one avatar: the page's, in the corner while any part of their
      // character shows on the screen (behind the header too); with the whole character off the screen it goes to
      // the screen's edge on their side, and comes back when the character returns. The avatars in the corner stay
      // together: each player's row of the stack (avatar, cages' counters, inventory) moves up into the place of one
      // whose avatar left, whose own row goes under the others
      const screenBox = { l: 0, r: stageWidth(), t: 0, b: stageHeight() }
      const tagBox = { l: 0, r: stageWidth(), t: viewTop, b: stageHeight() }
      const scx = stageWidth() / 2, scy = stageHeight() / 2
      const bodyFrames = getChickenConfig().frames
      const locals = [["p1", engine] as const, ...extraList].map(([id, eng]) => {
        // (her comb and tail stick out of the body's box)
        const s = eng.getMotionState(), b = bodyBox(bodyFrames, s.species, s.x, s.y, s.scale, s.face, poseOf(s.state, s.grounded, s.angle), s.angle), pad = 16 * s.scale
        const camera = secondary.find(view => view.viewer === cameraMembership.get(id))?.camera ?? main, z = camera.zoom
        const x = scx + (camX - camera.x - scx) * z, y = scy + (camera.y - camY - scy) * z
        const body = { l: x + (b.l - pad) * z, r: x + (b.r + pad) * z, t: y + (b.t - pad) * z, b: y + (b.b + pad) * z }
        const el = avatars?.current?.get(id)
        return { id, body, el, away: !!el && avatarAway(avatarAt.get(id), body, screenBox) }
      })
      const stackOrder = stackSlots(locals.map(p => p.away), !barBottom)
      const slotOf = locals.map((p, i) => { const v = easeSlot(slotAt.get(p.id), stackOrder[i], dt); slotAt.set(p.id, v); return v })
      extraList.forEach(([id], i) => {
        combat.use(id)
        const counts = cageCounts(combat.cages), h = 24, color = tints?.[id] ?? "#7bd88f"
        // (her Piks: a little bag with the amount, left of the cages' counters)
        const purse = combat.purse, piksW = pikCounterWidth(hud, purse, h), eggsW = eggCounterWidth(hud, purse, h), cagesW = counts.reduce((n, c) => n + cageCounterWidth(c.item, h) + 3, 0)
        const rowW = cagesW + (piksW ? piksW + 6 : 0) + (eggsW ? eggsW + 6 : 0)
        if (!chessTableStore.modeFor(id)) arpBoxes.push(...drawInventory(hud, combat, i + 1, false, tints?.[id] ?? null, now, { x: (offsets.inventory?.x ?? 0) - Math.max(0, rowW - INV_SIZE), y: (offsets.inventory?.y ?? 0) + invRowY(slotOf[i + 1]) - invRowY(i + 1) }))
        const on = (counts[0]?.n ?? 0) > 0 || combat.looseSouls > 0
        const right = stageWidth() - INV_STACK.right - INV_SIZE - INV_STACK.avatarGap + (soulsAt?.x ?? 0), top = invRowY(slotOf[i + 1]) + (soulsAt?.y ?? 0) + (INV_SIZE - h) / 2
        for (const b of drawCageCounters(hud, counts, right, top, h, color, "right", 0)) cageBoxes.push({ id, ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2, on: b.i > 0 || on })
        const spot = drawPikCounter(hud, purse, right - cagesW - (cagesW ? 3 : 0), top, h)
        if (spot) pikSpots.set(id, spot); else pikSpots.delete(id)
        // (her ovos de ouro: a little cesto with how many, left of her Piks)
        const eggSpot = drawEggCounter(hud, purse, right - cagesW - (cagesW ? 3 : 0) - (piksW ? piksW + 6 : 0), top, h)
        if (eggSpot) eggSpots.set(id, eggSpot); else eggSpots.delete(id)
      })
      // the Gaiola under the pointer stopped being a button (its last soul left): the reticle comes back
      if (cageHover && !cageBoxes.some(b => b.id === cageHover!.id && b.i === cageHover!.i && b.on)) { hoverCage(null); mouseOverUi = false }
      if (pouchHover && !(pouchHover === "cages" ? cageBoxes.some(b => b.id === "p1") : (pouchHover === "bag" ? bagHud : basketHud).box)) { pouchHover = null; if (!cageHover) { document.body.classList.remove("pigchicken-bag-hover"); mouseOverUi = false } }
      const avatarHomeX = stageWidth() - INV_STACK.right - INV_SIZE / 2 + (soulsAt?.x ?? 0), avatarY = (row: number) => invRowY(row) + (soulsAt?.y ?? 0) + INV_SIZE / 2
      locals.forEach(({ id, body, el }, row) => {
        if (el) {
          const next = stepAvatar(avatarAt.get(id), { x: avatarHomeX, y: avatarY(slotOf[row]) }, body, screenBox, tagBox, INV_SIZE / 2, dt)
          avatarAt.set(id, next)
          placeAvatar(el, next, { x: avatarHomeX, y: avatarY(row) })
        } else if (row > 0 && avatarAway(undefined, body, screenBox)) drawPlayerTag(overlay, (body.l + body.r) / 2, (body.t + body.b) / 2, tagBox, tints?.[id] ?? "#7bd88f", looksRef.current?.[id], cageCounts(combat.cagesOf(id)))
      })
      if (avatarAt.size > locals.length || slotAt.size > locals.length) for (const id of [...slotAt.keys()]) if (id !== "p1" && !extras?.current?.has(id)) { avatarAt.delete(id); slotAt.delete(id) }
      // the players of other browsers have their avatar drawn here, with their cages' counters: over them or, off the
      // screen, at its edge on their side
      const lobby = getNetState()
      if (lobby.status === "online" && lobby.info) for (const p of lobby.info.players) {
        if (p.pid === lobby.myPid) continue
        for (let slot = 0; slot < p.chickens; slot++) {
          const c = remoteChicken(p.pid, slot, now)
          if (c && (viewers.length ? houseRoomsStore.sameNetRoom("p1", p.pid, slot) : !houseRoomsStore.netHidden(p.pid, slot))) drawPlayerTag(overlay, scx + (c.x - camX - scx) * zoom, scy + (c.y + camY - 244 - scy) * zoom, tagBox, PLAYER_COLORS[p.color % PLAYER_COLORS.length], p.looks[slot], net.cagesOf(p.pid, slot))
        }
      }
      // the souls just caught, flying to the cage of whoever caught them that takes each one; and the scared birds
      if (combat.abductions.length) drawAbductions(overlay, combat, a => {
        const mine = combat.cagesOf(a.owner)
        if (a.owner === "p1") return cageHudSpot(cageHud, a.cage) ?? cageHudSpot(cageHud, mine[0]?.cage) ?? { x: 70, y: viewTop + 80 }
        const at = cageBoxes.find(b => b.id === a.owner && mine[b.i]?.cage === a.cage) ?? cageBoxes.find(b => b.id === a.owner)
        return at ? { x: at.cx, y: at.cy } : { x: stageWidth() - 60, y: viewTop + 40 }
      }, cam)
      if (combat.scares.length) drawScares(overlay, combat, cam)
      // the Piks just picked, flying to the bag of whoever picked them
      // (and the ovos de ouro, to her cesto)
      if (combat.pikFlights.length) drawPikFlights(hud, combat.pikFlights, f => (f.egg ? (f.owner === "p1" ? basketHudSpot(basketHud) ?? { x: 60, y: viewTop + 200 } : eggSpots.get(f.owner) ?? { x: stageWidth() - 60, y: viewTop + 40 }) : f.owner === "p1" ? bagHudSpot(bagHud) ?? { x: 60, y: viewTop + 120 } : pikSpots.get(f.owner) ?? { x: stageWidth() - 60, y: viewTop + 40 }), cam)
      combat.use("p1")
      // over her: the front half of a horizontal blow, stains, near scenery, and contextual hints
      const netFronts = netSwings.filter(n => n.swing.kind === "flat")
      const stained = combat.poopStains.length > 0
      const paintFront = (ctx: CanvasRenderingContext2D, camera: CameraPoint, pane: ViewRect, viewer: string | null, clear?: () => void) => {
        const fronts: [string, { x: number; y: number }][] = []
        if (combat.swing?.kind === "flat" && (!viewer || houseRoomsStore.sameRoom(viewer, "p1"))) fronts.push(["p1", origin])
        extrasInView(viewer).forEach(([id, eng]) => { combat.use(id); if (combat.swing?.kind === "flat") fronts.push([id, eng.getState().shoulder]) })
        combat.use("p1")
        const view = paneView(pane, camera, viewW, st.height), screenView = { ...view, x: view.x - camX, y: view.y + camY }
        const tractors = tractorsInFront(camX, view)
        const playground = playgroundInFront(camX, view)
        const closedDomes = closedDomeRects(elementsRef.current, editingRef.current, id => (viewer ? houseRoomsStore.roomOf(viewer) === id : houseRoomsStore.open.has(id)))
        const showsRoom = viewer ? (room: string | null | undefined) => houseRoomsStore.showsFrom(viewer, room) : undefined
        const seePrimary = !viewer || houseRoomsStore.sameRoom(viewer, "p1")
        const seenExtras = extrasInView(viewer)
        const frontNoteShots = closedDomes.length ? combat.noteShots.filter(n => pointOverlapsDomes(n.x, n.y, closedDomes, n.size + 24)) : []
        const hasOutsideBeams = closedDomes.length > 0 && (
          (seePrimary && !houseRoomsStore.roomOf("p1") && !!combat.beam) ||
          (viewer ? seenExtras : extraList).some(([id]) => { combat.use(id); const ok = !houseRoomsStore.roomOf(id) && !!combat.beam; combat.use("p1"); return ok }) ||
          combat.remoteBeams.length > 0
        )
        const frontShots = closedDomes.length > 0 && (hasFrontProjectiles(combat, view, closedDomes) || frontNoteShots.length > 0 || hasOutsideBeams)
        if (!wh.open && !useHints.length && !fronts.length && !netFronts.length && !stained && !tractors && !playground && !frontShots) return false
        clear?.()
        ctx.save()
        projectPane(ctx, camera, main, pane)
        fronts.forEach(([id, at]) => { combat.use(id); drawSwing(ctx, combat, at, "front", screenView) })
        combat.use("p1")
        for (const n of netFronts) drawSwingOf(ctx, n.swing, n.origin, "front", screenView)
        ctx.save()
        ctx.translate(jx, camY + jy)
        if (tractors) drawTractorsFront(ctx, camX, view)
        if (playground) drawPlaygroundFront(ctx, camX, view)
        if (frontShots) {
          drawFrontProjectiles(ctx, combat, camX, view, closedDomes, showsRoom)
          if (frontNoteShots.length) drawNoteShots(ctx, frontNoteShots, camX, view)
          if (hasOutsideBeams) {
            if (seePrimary && !houseRoomsStore.roomOf("p1")) drawBeam(ctx, combat, camX, view)
            for (const [id] of viewer ? seenExtras : extraList) { if (!houseRoomsStore.roomOf(id)) { combat.use(id); drawBeam(ctx, combat, camX, view) } }
            combat.use("p1")
            for (const b of combat.remoteBeams) drawBeamLine(ctx, b, camX, view)
          }
        }
        if (stained) drawPoopStains(ctx, combat, camX, view)
        ctx.restore()
        ctx.restore()
        if (!wh.open && useHints.length) {
          const cx = viewW / 2, cy = st.height / 2, z = camera.zoom
          ctx.save()
          ctx.beginPath(); ctx.rect(pane.x, pane.y, pane.w, pane.h); ctx.clip()
          ctx.font = "600 12px monospace"
          ctx.textAlign = "center"; ctx.textBaseline = "top"
          ctx.fillStyle = "#fff5d9"; ctx.strokeStyle = "#101713"; ctx.lineWidth = 3
          ctx.lineJoin = "round"
          for (const hint of useHints) {
            if (viewer && !houseRoomsStore.sameRoom(viewer, hint.player)) continue
            const x = cx + (hint.x + camX - camera.x - cx) * z
            const y = cy + (hint.y + camera.y - camY - cy) * z + 7
            ctx.strokeText(hint.text, x, y); ctx.fillText(hint.text, x, y)
            addUseTag(hint.player, hint.x + camX, hint.y - camY + 13 / z, ctx.measureText(hint.text).width / z, 16 / z)
          }
          ctx.restore()
        }
        return true
      }
      const frontDrawn = paintFront(wctx, main, splitDrawn ? firstPane! : fullPane, splitDrawn ? "p1" : null, hudFront ? undefined : clearFront)
      for (const view of secondaryCanvases) {
        const front = paneCanvas(splitRef.current.views?.canvas(view.viewer, "front"), view.pane, dpr)
        if (front) paintFront(front, view.camera, view.pane, view.viewer)
      }
      if (wh.open) drawWheel(splitHud ?? wctx, combat, wh.hover, Math.min(1, (now - wh.at) / 110))
      if (!frontDrawn && wheelDrawn && !hudFront) {
        wheelCanvas.width = 1; wheelCanvas.height = 1
        wheelCanvas.style.display = "none"; wheelDrawn = false
      }
      // the Templo's HUD at the top, below the small inventories' rows when other local players show theirs there
      const hudTop = barBottom && !extraList.length ? INV_STACK.top : INV_TOP + INV_SIZE + 12
      closeBoxes.length = 0
      const campaignClose = drawTempleHud(overlay, temple, combat.music, inTemple && !stages.any, hudTop, closeHover === "campaign")
      if (campaignClose) closeBoxes.push({ key: "campaign", box: campaignClose })
      // one panel for each song playing (the ended ones keep their banner a moment), each with its X
      let stageTop = hudTop + drawMatchHud(overlay, hudTop, matchName)
      for (const st of stages.all) {
        const close = drawNoteStageHud(overlay, st, stageTop, closeHover === st.source)
        if (close) closeBoxes.push({ key: st.source, box: close })
        if (st.active) stageTop += 66
      }
      // the X under the mouse went away (its song ended): the reticle comes back
      // (the label under a still mouse is gone: she walked away, or it did what it said)
      if (tagHover && !tagAt(tagHover, false)) { tagHover = null; if (!cageHover && !closeHover) { document.body.classList.remove("pigchicken-bag-hover"); mouseOverUi = false } }
      if (closeHover && !closeBoxes.some(b => b.key === closeHover)) { closeHover = null; if (!cageHover) { document.body.classList.remove("pigchicken-bag-hover"); mouseOverUi = false } }
      // the other browsers' songs, each under a small panel with whose it is
      if (netStageStore.size) {
        const people = getNetState().info?.players
        drawRemoteStageHuds(overlay, netStageStore.list(performance.now()), stageTop, pid => people?.find(p => p.pid === pid)?.name ?? "?")
      }
      // Debug: what each player's body is changing on the instrument they hold, under the panels at the top
      if (S.debug) {
        const lines: StanceLine[] = []
        for (const id of ["p1", ...extraList.map(([id]) => id).filter(id => !botsRef.current?.[id])]) {
          combat.use(id)
          const now = combat.stanceNow
          if (now) lines.push({ stance: tr(STANCE_LABELS[now.stance]), modifiers: stanceModifiers(now.item, now.stance, now, tr), tint: extraList.length ? tints?.[id] ?? "#ffffff" : "#ffffff" })
        }
        combat.use("p1")
        drawStanceDebug(overlay, lines, stageTop + 52 * netStageStore.size + (inTemple && !stages.any ? 66 : 0))
      }
      if (stageDebugRef.current) drawStageDebug(overlay, stages.all, st.height - groundHRef.current)
      if (hudRef.current) hudRef.current.style.display = S.debug ? "" : "none"
      if (hudRef.current && S.debug) {
        const h = combat.held
        const item = h ? `${d.name}${d.mag > 0 && !d.infiniteAmmo ? ` ${h.ammo}/${d.consumable ? CONSUMABLE_LIMITS[h.item] : d.mag}` : ""}${d.durability > 0 ? ` · ${h.durability} golpes` : ""}${combat.reloading ? " · recarregando" : ""}` : "mãos vazias (asa)"
        const k = combat.kills, cv = combat.converted
        const shown = h && d.mag > 0 ? Math.ceil(h.ammo) : 0
        const item2 = h ? item.replace(`${h.ammo}/`, `${shown}/`) : item
        const m = combat.music
        hudRef.current.textContent = `${item2} · ${m.zone.name} ${chordName(m.chord())} ${[0, 1, 2, 3].map(i => (Math.floor(m.beat) % 4 === i ? "●" : "·")).join("")}${combat.enemies || k.aliens || k.zombies || cv.birds || cv.people ? ` · inimigos: ${combat.enemies} · aliens ${k.aliens} · zumbis ${k.zombies} · passarinhos ${cv.birds} · curados ${cv.people} · mordidas ${k.bites}` : ""} · mira: ${SOURCE_LABEL[aim.source]}${aimLock ? " (travada)" : ""} · ${S.camera === "follow" ? "câmera seguindo" : S.camera === "scenes" ? `cena ${sceneAt(worldX) + 1}` : "câmera fixa"}`
      }
      cancelPecks = false
      raf = requestGameFrame(frame)
    }
    raf = requestGameFrame(frame)
    return () => {
      direct.dispose()
      offDex()
      operaPlay.stop()
      factoryPlay.stop()
      weather.stop()
      entityWeather.forEach((_, label) => callWeather(label, null))
      changeSplit([])
      moveSplitCameras(null, [])
      // what crosses to the next world, if this one closes for another Pátio
      carryRef.current = { carry: combat.exportCarry(), zoom: viewZoom }
      // and, if it closes for the globe, the Piks in the local players' bags and the eggs in their cestos go home to the Cofre (lib/chicken/piks-wallet.ts)
      stashHomecoming(Object.values(carryRef.current.carry).reduce((n, c) => n + (c.piks ?? 0), 0), Object.values(carryRef.current.carry).reduce((n, c) => n + (c.eggs ?? 0), 0))
      resetZoneLife()
      minePlay.dispose()
      setMineActivators([])
      setChessTables([])
      setGoldNests([])
      resetMatrixPills()
      setTractors([])
      setFootball([], [])
      fretboardPlay?.stop()
      lessonPlay?.stop()
      setMatchBoxes({ manager: null, buttons: [], signs: [], nests: [] })
      dropScaleStage(combat.music)
      templeDraw.gongs.clear()
      headerObserver.disconnect()
      avatars?.current?.forEach(releaseAvatar)
      cancelGameFrame(raf)
      // the bots' chickens go back to their devices (their brains stop with this loop)
      botRun.forEach((_, id) => extras?.current?.get(id)?.setBot(null))
      ghosts?.dispose()
      npcs?.dispose()
      flock?.dispose()
      net.dispose()
      unsub()
      unsubItems()
      unsubSouls()
      unsubCatalog()
      unsubLibrary()
      unsubPlay()
      unsubStop()
      unsubDraft()
      window.removeEventListener("blur", cancelPeckInput)
      window.removeEventListener("pointercancel", cancelPeckInput)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onArpDown, true)
      window.removeEventListener("pointerdown", onCloseDown, true)
      window.removeEventListener("pointerdown", onCageDown, true)
      window.removeEventListener("pointerdown", onTagDown, true)
      window.removeEventListener("pointerdown", onFretDown, true)
      window.removeEventListener("pointerup", onTagUp, true)
      window.removeEventListener("pointercancel", onTagUp, true)
      window.removeEventListener("blur", dropPlates)
      dropPlates()
      window.removeEventListener("pointermove", onLessonMove)
      window.removeEventListener("pointerup", onLessonUp, true)
      window.removeEventListener("pointercancel", onLessonUp, true)
      window.removeEventListener("pointerdown", onDown, true)
      window.removeEventListener("pointerdown", onTouchDown, true)
      window.removeEventListener("pointerdown", onFingerDown, true)
      window.removeEventListener("pointermove", onFingerMove)
      window.removeEventListener("pointermove", onScreenMove)
      window.removeEventListener("pointerup", onFingerUp, true)
      window.removeEventListener("pointercancel", onFingerUp, true)
      window.removeEventListener("pointerup", onUp, true)
      window.removeEventListener("mousedown", onMiddleMouse, true)
      window.removeEventListener("auxclick", onMiddleMouse, true)
      window.removeEventListener("contextmenu", onMenu)
      window.removeEventListener("click", onCameraClick, true)
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("resize", fit)
      unsubscribeQuality()
      fireworks.clear()
      clearFireworkBus()
      if (equipRequestRef.current) equipRequestRef.current.current = null
      engine.setGame({ gameMode: false, throwCharging: false, throwHeld: false, aimFace: null, lookAngle: null, ...effectGame(null, 1) })
      engine.setHeld(null)
      engine.setSwing(null)
      engine.setPeck(null)
      engine.setBounds(null)
      drone.set(null)
      templeDraw.temple = null
      templeDraw.stages = null
      // (leaving the Pátio, or going to another one, ends the Visão Matrix)
      matrixVision.off()
      if (worldRef.current) delete worldRef.current.dataset.temple
      document.body.classList.remove("pigchicken-play", "pigchicken-bag-hover", "pigchicken-seated", "pigchicken-seated-moves")
      document.body.classList.remove('pigchicken-camera-mode', 'pigchicken-camera-dragging')
      setCameraMode(false)
      if (camX || oy !== null) engine.shift(camX, oy === null ? 0 : cameraYRange(stageHeight() - groundHRef.current).lo - oy)
      engine.setGroundHeight(groundHRef.current)
      engine.setCameraZoom(1)
      extras?.current?.forEach(o => o.setCameraZoom(1))
      if (worldRef.current) { worldRef.current.style.transform = ""; worldRef.current.style.willChange = ""; setPlatformWorldOffset(worldRef.current, 0, 0) }
      moveLiveCamera(0, 0, 1)
    }
  }, [engine, worldRef, fgRef, patioKey])

  return (
    <>
      <style>{`body.pigchicken-play { cursor: none; } body.pigchicken-play.pigchicken-camera-mode { cursor: grab; } body.pigchicken-play.pigchicken-camera-dragging { cursor: grabbing; } body.pigchicken-play.pigchicken-bag-hover { cursor: pointer; } body.pigchicken-play :is(header, aside, [role="dialog"], button, input, select, textarea, a, label, summary, [data-chicken-ignore]) { cursor: auto; } body.pigchicken-play :is(button, a, select, summary, label) { cursor: pointer; } body.pigchicken-seated:not(.pigchicken-seated-moves) :is([data-touch-control="move"], [data-touch-control="run"], [data-touch-control="down"], [data-touch-control="jump"]), body.pigchicken-seated :is([data-touch-control="aim"], [data-touch-control="melee"], [data-touch-control="throw"], [data-touch-control="itemWheel"]) { visibility: hidden; } @media (orientation: portrait) { body.pigchicken-seated-moves [data-touch-control="grab"] { translate: 116px 32px; } }`}</style>
      {cameraMode && <div role="img" aria-label={t("Modo zoom e panorama")} className="pointer-events-none fixed left-4 top-16 z-[209] text-white opacity-40"><Search className="h-8 w-8" aria-hidden="true" /></div>}
      <canvas ref={splitHudRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[205] h-full w-full" style={{ display: "none" }} width={1} height={1} />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[195] h-full w-full" />
      <div ref={directRef} className="contents" />
      <canvas ref={aimRef} data-patio-aim aria-hidden="true" className="pointer-events-none fixed z-[198]" style={{ display: "none" }} width={1} height={1} />
      {ghostSession && <GhostSessionOverlay request={ghostSession} vignette={ghostVignette} touch={showTouch} />}
      {/* the Quadros de lousa's ghosts, behind the players and the chicks */}
      <div ref={ghostHostRef} data-patio-actors aria-hidden="true" className="pointer-events-none fixed inset-0 z-[198] [&_*]:!pointer-events-none" />
      {/* the layout's NPCs, beside the chicks */}
      <div ref={npcHostRef} data-patio-actors aria-hidden="true" className="pointer-events-none fixed inset-0 z-[198] [&_*]:!pointer-events-none" />
      <RigLayer />
      {/* the NPCs' talk balloons (their answers take clicks) */}
      <div ref={npcTalkRef} className="pointer-events-none fixed inset-0 z-[206]" />
      <canvas ref={wheelCanvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[205] h-full w-full" />
      {palette && <PaletteFilter palette={palette} className="fixed z-[205]" />}
      <MatrixVision />
      <div ref={hudRef} className="pointer-events-none absolute left-3 z-[120] font-mono text-[11px] text-[#93a79a]" style={{ bottom: groundHeight + 10 }} />
      {/* the inventory bar is drawn on the canvas; this invisible layer sits on top of it: a click or a tap equips the
          slot under it, pressing and dragging moves the item to another place (it joins the group it is dropped in);
          let go off the bar, the item is thrown that way with the least force.
          In edit mode the Movable's drag handle covers it, so moving the bar never equips. */}
      {engine && (() => {
        const labels = barLabels(controls, devices, lifted)
        // the same place as the drawing: where the player dragged the bar to, kept on the screen (invGeom). The Movable
        // adds the saved offset itself, so its own place goes without it
        const barId = lifted ? "inventory" : "inventoryBar", moved = touchOffset(touchOffsets, barId)
        const g = invGeom(0, invGroups, !lifted, moved, undefined, undefined, !!labels?.some(Boolean), invCur, controls?.inventory.align)
        const left = g.x - (moved?.x ?? 0)
        // the pointer's place along the bar (px from its left end), from any slot's button
        const slotAt = (e: ReactPointerEvent<HTMLButtonElement>) => barSlotAt(g.xs, g.size, e.clientX - (e.currentTarget.parentElement?.getBoundingClientRect().left ?? 0))
        const isOff = (e: ReactPointerEvent<HTMLButtonElement>) => {
          const box = e.currentTarget.parentElement?.getBoundingClientRect()
          return !!box && offBar(g.xs, g.size, e.clientX - box.left, e.clientY - box.top)
        }
        const end = (e: ReactPointerEvent<HTMLButtonElement>, drop: boolean) => {
          const d = barDrag.current
          if (!d || d.pointer !== e.pointerId) return
          barDrag.current = null
          if (!drop) return
          if (!d.active) { slotTap.current = d.from + 1; return }
          if (d.out) { if (d.item) barToss.current = { item: d.item, x: d.x, y: d.y }; return }
          if (d.to !== d.from) barMove.current = { from: d.from, to: d.to, after: d.after }
        }
        return (
          <Movable
            id={barId}
            className="pointer-events-none fixed z-[190]"
            style={lifted ? { left, top: invRowY(0), width: g.w, height: g.size } : { left, bottom: BAR.bottom + BAR.tab, width: g.w, height: g.size }}
          >
            {!editing && !invEmpty && !chessHidesBar && (
              <div data-chicken-ignore role="toolbar" aria-label={t("Inventário: clique para equipar, arraste para mudar a ordem ou largue fora para arremessar")} className="relative h-full w-full">
                {g.xs.map((x, i) => (
                  <button
                    key={i}
                    type="button"
                    tabIndex={-1}
                    aria-label={t("Item {n} do inventário", { n: i + 1 })}
                    className="pointer-events-auto absolute top-0 h-full rounded-md bg-transparent"
                    style={{ left: x, width: g.size, touchAction: "none" }}
                    // pointerdown keeps focus off the button so Space stays a game key; the click equips on release
                    onPointerDown={e => {
                      e.preventDefault(); e.stopPropagation()
                      e.currentTarget.setPointerCapture?.(e.pointerId)
                      barDrag.current = { from: i, to: i, after: false, out: false, item: barItems.current[i] ?? null, x: e.clientX, y: stageY(e.clientY), x0: e.clientX, y0: stageY(e.clientY), pointer: e.pointerId, active: false }
                    }}
                    onPointerMove={e => {
                      const d = barDrag.current
                      if (!d || d.pointer !== e.pointerId) return
                      d.x = e.clientX; d.y = stageY(e.clientY)
                      if (!d.active && barItems.current[d.from] && Math.hypot(d.x - d.x0, d.y - d.y0) > BAR_DRAG_START) d.active = true
                      if (d.active) { const at = slotAt(e); d.to = at.slot; d.after = at.after; d.out = isOff(e) }
                    }}
                    onPointerUp={e => end(e, true)}
                    onPointerCancel={e => end(e, false)}
                    onLostPointerCapture={e => end(e, !barDrag.current?.out)}
                    onContextMenu={e => e.preventDefault()}
                  />
                ))}
              </div>
            )}
          </Movable>
        )
      })()}
      {/* the inventory wheel (drawn on the canvas): this layer, under the touch controls, takes the pointer while it is open */}
      {engine && wheelOpen && (
        <div
          data-chicken-ignore
          aria-label={t("Roda do inventário")}
          className="pointer-events-auto fixed inset-0 z-[189]"
          style={{ touchAction: "none" }}
          onPointerMove={e => { wheelPtr.current = { x: e.clientX, y: stageY(e.clientY) } }}
          onPointerDown={e => { e.preventDefault(); wheelPtr.current = { x: e.clientX, y: stageY(e.clientY) }; wheelTap.current = { x: e.clientX, y: stageY(e.clientY) } }}
          onContextMenu={e => e.preventDefault()}
        />
      )}
      {showTouch && engine && !ghostSession && <TouchAimStick engine={engine} aimRef={touchAim} throwAimRef={throwAim} punchRef={punchDraw} tapRef={tapShot} jogRef={wheelJog} bottom={lifted ? 16 + STICK + 12 : STICK_BOTTOM} grabOffer={grabOffer} showStick={controls?.touchAimStick ?? true} translucent={controls?.touchTranslucent ?? false} />}
    </>
  )
}

// ---------- on-screen right stick (twin-stick): pushing aims, pushing to the edge fires, letting go inside the edge
// fires once where it pointed (Controles → Touch → Exibir analógico touch de mira; hidden, its place stays empty) ----------
const STICK = 112, KNOB = 48, STICK_BOTTOM = 64 + 112 + 24, FIRE_AT = 0.85

// what the on-screen Pegar button offers now: take the item at her feet, equip the one she already carries, sit at
// the Harpa next to her, or get up from it
type GrabOffer = "" | "take" | "equip" | "sit" | "stand" | "portal" | "door" | "sequencer"
const GRAB_LABELS: Record<Exclude<GrabOffer, "">, string> = { take: msg("Pegar"), equip: msg("Equipar"), sit: msg("Tocar"), stand: msg("Sair"), portal: msg("Portal"), door: msg("Porta"), sequencer: msg("Usar") }

function TouchAimStick({ engine, aimRef, throwAimRef, punchRef, tapRef, jogRef, bottom, grabOffer, showStick, translucent }: { engine: ChickenEngine; aimRef: React.MutableRefObject<Stick | null>; throwAimRef: React.MutableRefObject<Stick | null>; punchRef: PunchDraw; tapRef: React.MutableRefObject<number>; jogRef: React.MutableRefObject<Stick | null>; bottom: number; grabOffer: GrabOffer; showStick: boolean; translucent: boolean }) {
  const t = useT()
  const { editing } = useTouchLayout()
  const [grabDown, setGrabDown] = useState(false)
  useEffect(() => {
    if (editing) { setGrabDown(false); ["melee", "throw", "itemWheel", "grab", "fire"].forEach(a => engine.setVirtual(a as ChickenAction, false)) }
    return () => { ["melee", "throw", "itemWheel", "grab", "fire"].forEach(a => engine.setVirtual(a as ChickenAction, false)) }
  }, [editing, engine])
  const press = useRef<{ t: number; x: number; y: number; far: boolean } | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const ref = useRef<HTMLDivElement>(null)
  const pid = useRef<number | null>(null)
  const firing = useRef(false)
  // the direction the knob last pointed during this press (any push off the middle), and a turn that a new press or
  // the release shot's end bumps, so a late frame never lets go of a newer shot
  const lastDir = useRef<{ x: number; y: number } | null>(null)
  const shotTurn = useRef(0)
  const setFire = (on: boolean) => { if (firing.current !== on) { firing.current = on; engine.setVirtual("fire", on) } }
  const move = (e: ReactPointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
    const max = (STICK - KNOB) / 2 + 8, len = Math.hypot(dx, dy)
    if (len > max) { dx *= max / len; dy *= max / len }
    setKnob({ x: dx, y: dy })
    const mag = Math.min(1, len / max)
    if (len > 4) lastDir.current = { x: dx / len, y: dy / len }
    if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) press.current.far = true
    aimRef.current = mag > 0.15 ? { x: dx / (len || 1), y: dy / (len || 1), mag } : null
    setFire(mag >= FIRE_AT)
  }
  const release = (e?: ReactPointerEvent) => {
    const p = press.current
    // (the capture's loss right after the pointerup comes too: that press is over already)
    if (!p) return
    press.current = null
    const lifted = !!e && e.type === "pointerup"
    // a quick touch that did not drag is a tap: shoot the nearest enemy
    const tap = lifted && !p.far && performance.now() - p.t < 250
    if (tap) tapRef.current = performance.now()
    // let go inside the edge (it was not firing): one shot where the knob pointed, held two game frames so the combat
    // sees the press and the release, with the aim kept until then
    const dir = lastDir.current
    lastDir.current = null
    const shot = lifted && !tap && !firing.current && !!dir
    pid.current = null; setKnob({ x: 0, y: 0 }); setFire(false)
    if (!shot) { aimRef.current = null; return }
    aimRef.current = { x: dir!.x, y: dir!.y, mag: 1 }
    const t = ++shotTurn.current
    engine.setVirtual("fire", true)
    afterFrames(2, () => {
      if (shotTurn.current !== t) return
      if (!firing.current) engine.setVirtual("fire", false)
      afterFrames(2, () => { if (shotTurn.current === t && pid.current === null) aimRef.current = null })
    })
  }
  useEffect(() => { if (editing) release() }, [editing])
  useEffect(() => () => { aimRef.current = null; if (firing.current) engine.setVirtual("fire", false) }, [engine, aimRef])
  const grabUp = () => { setGrabDown(false); engine.setVirtual("grab", false) }
  return (
    <div data-chicken-ignore className="pointer-events-none fixed inset-0 z-[206] select-none" style={{ touchAction: "none" }}>
      <div className="absolute flex items-center gap-3" style={{ right: 20, bottom, height: STICK }}>
        {/* standing on an item: grab it (cyan) or equip the one she already carries (steel grey); in a portal or at a
            house's door: go through it */}
        {(grabOffer || editing) && (
          <Movable id="grab" className="absolute" style={{ right: 184, top: (STICK - 48) / 2 }}>
            <ArcadeButton
              label={t(GRAB_LABELS[grabOffer || "take"])}
              size={48}
              tone={grabOffer === "equip" ? "equip" : "grab"}
              down={grabDown}
              translucent={translucent}
              textButton
              onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setGrabDown(true); engine.setVirtual("grab", true) }}
              onPointerUp={grabUp}
              onPointerCancel={grabUp}
              onLostPointerCapture={grabUp}
            >
              {t(GRAB_LABELS[grabOffer || "take"])}
            </ArcadeButton>
          </Movable>
        )}
        <div className="relative flex flex-col gap-2">
          <Movable id="melee" className="relative"><TouchPunchButton engine={engine} drawRef={punchRef} translucent={translucent} /></Movable>
          <Movable id="throw" className="relative"><TouchThrowButton engine={engine} aimRef={throwAimRef} translucent={translucent} /></Movable>
          <Movable id="itemWheel" className="relative"><TouchWheelButton engine={engine} jogRef={jogRef} translucent={translucent} /></Movable>
        </div>
        {showStick ? <Movable id="aim" className="relative">
        <div
          ref={ref}
          aria-label={t("Analógico de mira")}
          className={`relative ${arcadeStickContainerClass("aim", translucent)}`}
          style={{ width: STICK, height: STICK, touchAction: "none" }}
          onPointerDown={e => { shotTurn.current++; lastDir.current = null; pid.current = e.pointerId; press.current = { t: performance.now(), x: e.clientX, y: e.clientY, far: false }; e.currentTarget.setPointerCapture(e.pointerId); move(e) }}
          onPointerMove={e => { if (pid.current === e.pointerId) move(e) }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        >
          <ArcadeStickVisual knob={knob} tone="aim" translucent={translucent} size={STICK} knobSize={KNOB} fireAt={FIRE_AT} />
        </div>
        </Movable> : <div aria-hidden="true" style={{ width: STICK, height: STICK }} />}
      </div>
    </div>
  )
}

// ---------- on-screen Roda: held, the inventory wheel is open; dragged, it is a jog ----------
// Pressing opens the wheel (as before). Dragging the finger more than JOG_PX from the button's middle points at the
// slice in that direction, like the aim stick pushed past half; back near the middle the last slice stays. Lifting
// equips the slice pointed at and closes the wheel; the button stays held two game frames more, so a quick flick
// is still seen by the frame that picks the slice.
const JOG_PX = 14
function TouchWheelButton({ engine, jogRef, translucent }: { engine: ChickenEngine; jogRef: React.MutableRefObject<Stick | null>; translucent: boolean }) {
  const t = useT()
  const { editing } = useTouchLayout()
  const press = useRef<{ pid: number; cx: number; cy: number } | null>(null)
  const turn = useRef(0)
  const [down, setDown] = useState(false)
  const cancel = () => { press.current = null; setDown(false); turn.current++; jogRef.current = null; engine.setVirtual("itemWheel", false) }
  useEffect(() => { if (editing) cancel() }, [editing])
  useEffect(() => () => { jogRef.current = null }, [jogRef])
  const move = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    const dx = e.clientX - p.cx, dy = e.clientY - p.cy, len = Math.hypot(dx, dy)
    if (len > JOG_PX) jogRef.current = { x: dx / len, y: dy / len, mag: 1 }
  }
  const lift = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    press.current = null; setDown(false)
    const t = ++turn.current
    afterFrames(2, () => { if (turn.current !== t) return; engine.setVirtual("itemWheel", false); afterFrames(1, () => { if (turn.current === t) jogRef.current = null }) })
  }
  return (
    <ArcadeButton
      label={t("Roda")}
      size={48}
      tone="wheel"
      down={down}
      translucent={translucent}
      textButton
      onPointerDown={e => {
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
        const r = e.currentTarget.getBoundingClientRect()
        turn.current++; jogRef.current = null
        press.current = { pid: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
        setDown(true); engine.setVirtual("itemWheel", true)
      }}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={lift}
      onLostPointerCapture={lift}
    >
      {t("Roda")}
    </ArcadeButton>
  )
}

// ---------- on-screen Punch: the Golpe acts when the finger lifts ----------
// Lifted inside the button: a tap, a blow of the combo. Dragged out of the button: the Golpe desenhado, starting where
// she aims, each turn of the finger around the button's middle turning the move around her as much (back near the
// middle, it holds); it comes out when the finger lifts, wherever it is.
// base: the turn its drawing counts from; spent: it was held while Atirar went first (a drag too short is no tap then)
type PunchDrawing = { turn: number | null; up: boolean; dx: number; dy: number; base?: number; spent?: boolean }
type PunchDraw = React.MutableRefObject<PunchDrawing | null>
function TouchPunchButton({ engine, drawRef, translucent }: { engine: ChickenEngine; drawRef: PunchDraw; translucent: boolean }) {
  const t = useT()
  const { editing } = useTouchLayout()
  const press = useRef<{ pid: number; cx: number; cy: number; r: number; out: boolean; last: number | null; turn: number } | null>(null)
  const turn = useRef(0)
  const [down, setDown] = useState(false)
  const cancel = () => { press.current = null; setDown(false); turn.current++; drawRef.current = null }
  useEffect(() => { if (editing) cancel() }, [editing])
  useEffect(() => () => { drawRef.current = null }, [drawRef])
  const move = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    const dx = e.clientX - p.cx, dy = e.clientY - p.cy, len = Math.hypot(dx, dy)
    if (!p.out && len > p.r) p.out = true
    if (!p.out || len <= p.r * 0.5) return
    const a = Math.atan2(dy, dx)
    if (p.last !== null) p.turn += Math.atan2(Math.sin(a - p.last), Math.cos(a - p.last))
    p.last = a
    drawRef.current = { ...drawRef.current, turn: p.turn, up: false, dx, dy }
  }
  const lift = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    press.current = null; setDown(false)
    if (p.out) { drawRef.current = { ...drawRef.current, turn: null, up: true, dx: 0, dy: 0 }; return }
    if (e.type !== "pointerup") return
    const t = ++turn.current
    // held for two frames: the combat needs one with the button down before the one that lets go
    engine.setVirtual("melee", true)
    afterFrames(2, () => { if (turn.current === t) engine.setVirtual("melee", false) })
  }
  return (
    <ArcadeButton
      label={t("Punch")}
      size={48}
      tone="melee"
      down={down}
      translucent={translucent}
      textButton
      onPointerDown={e => {
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
        const r = e.currentTarget.getBoundingClientRect()
        press.current = { pid: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2, out: false, last: null, turn: 0 }
        setDown(true)
      }}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={lift}
      onLostPointerCapture={lift}
    >
      {t("Punch")}
    </ArcadeButton>
  )
}

// ---------- on-screen Throw: it acts when the finger lifts ----------
// Lifted inside the button: a tap, thrown at once (no charge) where her movement stick points, or where she faces.
// Dragged out of the button: the charge starts, the aim follows the drag's angle (from the button's middle) and the
// throw leaves when the finger lifts, wherever it is.
const afterFrames = (n: number, fn: () => void) => { if (n <= 0) fn(); else requestGameFrame(() => afterFrames(n - 1, fn)) }

function TouchThrowButton({ engine, aimRef, translucent }: { engine: ChickenEngine; aimRef: React.MutableRefObject<Stick | null>; translucent: boolean }) {
  const t = useT()
  const { editing } = useTouchLayout()
  const press = useRef<{ pid: number; cx: number; cy: number; r: number; out: boolean } | null>(null)
  const turn = useRef(0)
  const [down, setDown] = useState(false)
  // the aim is let go a few frames after the throw, so the frame that throws still reads it
  const clearAim = (frames: number) => { const t = ++turn.current; afterFrames(frames, () => { if (turn.current === t) aimRef.current = null }) }
  const cancel = () => {
    if (press.current?.out) engine.setVirtual("throw", false)
    press.current = null; setDown(false); turn.current++; aimRef.current = null
  }
  useEffect(() => { if (editing) cancel() }, [editing])
  useEffect(() => () => { aimRef.current = null }, [aimRef])
  const move = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    const dx = e.clientX - p.cx, dy = e.clientY - p.cy, len = Math.hypot(dx, dy)
    if (!p.out && len > p.r) { p.out = true; turn.current++; engine.setVirtual("throw", true) }
    // back over the button, the last angle stays
    if (p.out && len > p.r * 0.5) aimRef.current = { x: dx / len, y: dy / len, mag: 1 }
  }
  const lift = (e: ReactPointerEvent) => {
    const p = press.current
    if (!p || p.pid !== e.pointerId) return
    press.current = null; setDown(false)
    if (p.out) { engine.setVirtual("throw", false); clearAim(2); return }
    if (e.type !== "pointerup") return
    const deadzone = loadChickenControls().analog.deadzoneL
    const stick = readTouchMoveStick(deadzone)
    aimRef.current = stick ? { x: stick.x, y: stick.y, mag: 1 } : { x: engine.getMotionState().face || 1, y: 0, mag: 1 }
    const t = ++turn.current
    // held for two frames: the combat needs one with the button down before the one that lets go
    engine.setVirtual("throw", true)
    afterFrames(2, () => { if (turn.current !== t) return; engine.setVirtual("throw", false); clearAim(2) })
  }
  return (
    <ArcadeButton
      label={t("Throw")}
      size={48}
      tone="throw"
      down={down}
      translucent={translucent}
      textButton
      onPointerDown={e => {
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
        const r = e.currentTarget.getBoundingClientRect()
        press.current = { pid: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2, out: false }
        setDown(true)
      }}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={lift}
      onLostPointerCapture={lift}
    >
      {t("Throw")}
    </ArcadeButton>
  )
}

// the violin's bow crosses the strings between the bridge and the fingerboard: rig units along the violin from
// her shoulder (the drawing's grip), and the mouse travel (px) for one full stroke of the bow
const BOW_STROKE_PX = 260

// flat item art, pointing right with the grip at (0, 0)
// an item's art fitted into maxW x maxH around the current origin (centred), or with its grip at the origin
// a consumable's effect on her movement and look (none: her own)
function effectGame(e: Effect | null, weight: number, doses: readonly Effect[] = []): ChickenGame {
  return { speedMult: weight * (e?.speed ?? 1), accelMult: e?.accel ?? 1, accelPower: e ? curvePower(e.curve) : 1, accelRamp: e?.ramp ?? 0.5, ...lookDoses(doses) }
}

export { BAR, BAR_GROUND_H, INV_STACK } from "@/components/pigchicken/draw/hud"
