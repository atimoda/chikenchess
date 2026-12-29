"use client"

// Pátio da Galinha: the game's playground where the player chicken is tuned. The panel edits a draft of
// the central configuration (lib/chicken/config.ts) that the chicken here follows live; "Salvar no game"
// (admin account only) saves it for every screen that draws the chicken.
import { createGhostRecorder, type GhostSession, type StartGhostSession } from "@/lib/pigchicken/ghost-recorder"
import { StepSelect } from "@/components/ui/step-select"
import { PatioDisclosure } from "@/components/ui/patio-disclosure"
import { PatioRange } from "@/components/ui/patio-range"
import { useGamePageScrollLock } from "@/hooks/use-game-page-scroll-lock"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { getBaby, subscribeBaby } from "@/lib/chicken/baby"
import { withNetBaby } from "@/lib/chicken/net-baby"
import { grooveSaid, subscribeGroove, withNetGroove } from "@/lib/pigchicken/groove"
import { withNetRoles } from "@/lib/chicken/roles"
import { pickRoles, subscribeCharacterPick, takePickedLook } from "@/lib/chicken/character-pick"
import { variantClass } from "@/lib/chicken/beast-art"
import Link from "next/link"
import dynamic from "next/dynamic"
import { BookOpen, Crosshair, Eye, FolderOpen, Gamepad2, Grid3x3, Maximize, Minimize, Music, Pencil, Piano, Save, SignalHigh, SlidersHorizontal, Sun, Swords, Undo2, User, X } from "lucide-react"
import { GlobeGridIcon } from "@/components/game-presentation"
import { useOnline } from "@/components/online/online-provider"
import { isAdminUser } from "@/lib/admin/access"
import {
  chickenConfigVersion, chickenConfigVersions, defaultChickenConfig, getSavedChickenConfig, normalizeChickenConfig, partialChickenConfig, refreshChickenConfig, sameChickenConfig, saveChickenConfig,
  setChickenConfigPreview, subscribeChickenConfig, type ChickenConfig, type SavedChickenConfig,
} from "@/lib/chicken/config"
import { ENEMY_VISUALS } from "@/lib/chicken/enemy-visuals"
import { GEAR_KIND_LABEL, HEAD_GEAR, type HeadGearSettings } from "@/lib/chicken/head-gear"
import { CHICKEN_PARAM_GROUPS, CHICKEN_PARAM_META, CHICKEN_SOUND_TYPES, type ChickenParamKey, type ChickenParamMeta } from "@/lib/chicken/param-meta"
import { CLASS_COUNT_MAX, CLASS_FACTOR_KEYS, CLASS_FACTOR_MAX, CLASS_IDS, defaultClasses, isClassBool, isClassCount, type ClassId } from "@/lib/chicken/species"
import { Knob } from "@/components/knob"
import { useSaveConfirm } from "@/components/admin/save-confirm"
import { useGameDefaults, useTuningVersion } from "@/hooks/use-game-defaults"
import { ResetArrow } from "@/components/ui/reset-arrow"
import { deepOver, localTuning, keepLocalTuning, patioSaveOf, setLocalTuning, setPatioTuning, tuningLocked } from "@/lib/pigchicken/patio-tuning"
import { LockedFieldset } from "@/components/pigchicken/tuning-lock"
import { diffValues } from "@/lib/admin/save-diff"
import { ChickenControlsPanel } from "./chicken-controls-panel"
import { CombinationLabel } from "./combination-label"
import { ChickenChat, ChickenChatButton } from "./chicken-chat"
import { LOCAL_CHAT_PLAYER } from "@/lib/chicken/chat"
import { OnlineChickens, netColor, useNet, type NetChickMirror, type NetPlayerMirror } from "./online-chickens"
import { clearNetNotice, gameServerAvailable, getNetState, joinPatioOnline, kickNetPlayer, leavePatioOnline, netCan, onNetLayout, onNetSaved, sendNetLayout, sendNetProfile, sendNetSaved, setNetEditor, setNetPublic, subscribeNet, type NetRoomInfo } from "@/lib/chicken/online-room"
import { elementsInWorld, normalizeLayout, spawnPortalsIn, type LayoutElement, type PatioLayout } from "@/lib/pigchicken/layout"
import { birthPortals, pickSpawn, portalTeam, spawnChances, teamPortals } from "@/lib/pigchicken/spawn-portals"
import { SceneryLayer } from "@/components/pigchicken/scenery-layer"
import { MineGridLayer, useMineGrid, useMineItems } from "@/components/pigchicken/mine-grid-layer"
import { MineRoundEnd } from "@/components/pigchicken/mine-round-end"
import type { TrainingSpawnRequest } from "@/lib/pigchicken/training-spawn"
import { getOnlineClient } from "@/lib/online/client"
import { patioInviteLink, sendInvite } from "@/lib/online/invites"
import type { OnlineFriend } from "@/lib/online/types"
import { ChickenLayer, STICK, useChickenTouch, useLowTouchScreen, usePortrait, useTouchLayout } from "./chicken-layer"
import { ChickenPortal, playPortalSound, type ChickenPortalWorld } from "./chicken-portal"
import { portalGate, PORTAL_TRANSITION_MS } from "@/lib/chicken/portal"
import { PatioPortals, ROOM_PORTAL_Z, roomActors, useRoomShown, type PatioPortalTravel } from "@/components/pigchicken/patio-portals"
import { elementRoom, houseRooms } from "@/lib/pigchicken/house-rooms"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { HouseDoors } from "@/components/pigchicken/house-doors"
import { checkPatioTarget, MISSING_PATIO_TEXT, OFFLINE_PATIO_TEXT, targetLobbyId } from "@/lib/pigchicken/portal-links"
import { ChickenHeadIcon } from "./chicken-vestiario"
import type { BodyEdit } from "./body-editor"
import { HUMAN_CUE_LABEL, HUMAN_FEEL_KEYS, HUMAN_GAIT_KEYS, HUMAN_GAIT_LABEL, HUMAN_SKEL_KEYS, HUMAN_SKEL_LABEL, type HumanCue, type HumanGaitId, type HumanSkelId } from "@/lib/chicken/humanoid"
import { FRAME_KEYS, FRAME_LABEL, POSE_LABEL, effectiveFrames, type FrameClass, type FramePose } from "@/lib/chicken/body-frame"
import { cn } from "@/lib/utils"
import { msg, t as tr, useT } from "@/lib/i18n"
import { stageDockSnapshot, subscribeStageInset } from "@/lib/stage-size"
import { screenToWorld, worldPointOnStage } from "@/lib/pigchicken/live-camera"
import { isChickenControlsListening, loadChickenControls } from "@/lib/chicken/controls"
import { FpsCounter } from "@/components/fps-preferences"
import { RecordButton } from "@/components/record-button"
import { RecordingFields } from "@/components/recording-preferences"
import { resetRecordingPreferences } from "@/lib/screen-recorder"
import { clearSceneryWind } from "@/lib/pigchicken/scenery-wind"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { INV_STACK, ParquinhoForeground, ParquinhoPlay, ParquinhoWorld } from "@/components/pigchicken/parquinho"
import { RoomCamera } from "@/components/pigchicken/room-camera"
import { PatioSplitView, SplitViews } from "@/components/pigchicken/split-view"
import type { ItemId } from "@/lib/pigchicken/items"
import { ItemsPanel } from "@/components/pigchicken/items-panel"
import { ScalesPanel } from "@/components/pigchicken/scales-panel"
import { CatalogPanel } from "@/components/pigchicken/catalog-panel"
import { BotsPanel } from "@/components/pigchicken/bots-panel"
import { SkillsPanel } from "@/components/pigchicken/skills-panel"
import { variantSize } from "@/lib/pigchicken/alien-catalog"
import { JukeboxPanel } from "@/components/pigchicken/jukebox-panel"
import { SongEditorPanel } from "@/components/pigchicken/song-editor-panel"
import { MidiPanel } from "@/components/pigchicken/midi-panel"
import { onOpenJukebox, onOpenMidiGenerator, onOpenSongEditor } from "@/lib/pigchicken/song-library"
import { songsOnlineAvailable, startSongSync } from "@/lib/pigchicken/song-online"
import { startSoulSync } from "@/lib/pigchicken/soul-online"
import { VolumeButton } from "@/components/pigchicken/volume-panel"
import { FloatingPanel } from "@/components/ui/floating-panel"
import { CAMERA_MODES } from "@/lib/pigchicken/camera"
import { ELEMENTS_TAB, PatioEditor, type EditorTab, type PanelShortcut } from "@/components/pigchicken/patio-editor"
import { DrawingField } from "@/components/quality-preferences"
import { LayersPanel, usePatioLayers } from "@/components/pigchicken/layer-eyes"
import type { PatioLayers } from "@/lib/pigchicken/patio-layers"
import { MusicZonesLayer } from "@/components/pigchicken/music-zones-layer"
import { withSceneZone } from "@/lib/pigchicken/sound-zones"
import { PatioLookDialog } from "@/components/pigchicken/patio-palette"
import { loadLookAsk } from "@/lib/pigchicken/palette"
import { PatioSettingsPanel } from "@/components/pigchicken/patio-settings-panel"
import { Fireflies } from "@/components/pigchicken/fireflies"
import { WeatherFront, useDaySky } from "@/components/pigchicken/weather-layers"
import { setWeatherWorld } from "@/lib/pigchicken/weather-live"
import { weatherSeed } from "@/lib/pigchicken/weather"
import { MineGridPanel } from "@/components/pigchicken/mine-grid-panel"
import { activatedMineGrid, defaultMineActivator, nextMineActivatorOption } from "@/lib/pigchicken/mine-activator"
import { mineActivatorStore, onMineActivatorSlam, resetMineActivators, setMineActivatorSaved } from "@/lib/pigchicken/mine-activator-store"
import { MineActivatorOverlay } from "@/components/pigchicken/mine-activator-overlay"
import { resetChessTables } from "@/lib/pigchicken/chess-table-store"
import { resetGoldBirds } from "@/lib/pigchicken/gold-bird-store"
import { resetFootball } from "@/lib/pigchicken/football-store"
import { resetFretboards } from "@/lib/pigchicken/fretboard-store"
import { resetLessons } from "@/lib/pigchicken/lesson-store"
import { resetTractors } from "@/lib/pigchicken/tractor-store"
import { resetPlayground } from "@/lib/pigchicken/playground-store"
import { resetSoulMatch, setMatchBirthTeam, soulMatchStore } from "@/lib/pigchicken/soul-match-store"
import type { ElementTeam } from "@/lib/pigchicken/soul-match"
import { PatioChess } from "@/components/pigchicken/patio-chess"
import { PhasePrizes } from "@/components/pigchicken/phase-prizes"
import { mineStore } from "@/lib/pigchicken/mine-grid-store"
import { defaultMineGrid } from "@/lib/pigchicken/mine-grid"
import { PATIO_GROUND, patioFireflies, patioGroundOnScreen, patioItemGlow, patioInventoryLimit, patioNoteForces, patioNoteLoad, patioPiks, patioPvp, patioMineGrid, patioSceneMusic, patioScreens, patioTemple, patioWorldTop, patioZoom } from "@/lib/pigchicken/patio-settings"
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from "@/lib/pigchicken/world"
import { saveDefaultCamera, saveDefaultTuning } from "@/lib/admin/game-defaults-client"
import { RevertToDefaultButton, SaveToGameButton, SaveToPatioButton, VersionsButton } from "@/components/admin/save-to-game-button"
import { CurtainCall } from "@/components/cutscene/curtain-call"
import { phaseOpening } from "@/lib/cutscene/phases"
import { deviceId, forgetPatio, isPatioId, lobbyFromUrl, onPatioOpenRequest, openPatioLobby, roomFitsPatio, roomFromUrl, setRoomInUrl, type NewPatioKind } from "@/lib/pigchicken/patio-store"
import { setPatioEditAccess, setPatioInfo, usePatioEditAccess } from "@/lib/pigchicken/edit-access"
import { usePatioLobby } from "@/components/pigchicken/use-patio-lobby"
import { setPatioLiveCounts } from "@/lib/pigchicken/patio-live"
import { PatioOpenPanel, PatioPersonPanel, PatioSavePanel, type PatioPersonCard } from "@/components/pigchicken/patio-lobby-panels"
import { AIM_RELEASE_MAX, DEFAULT_PARQUINHO, KEYS_AIM_RELEASE_MAX, loadParquinho, parquinhoDefaultsFile, saveParquinho, type ParquinhoSettings } from "@/lib/pigchicken/settings"
import {
  LOBBY_MAX, PLAYER_COLORS, activeBot, addBotPlayer, addLocalPlayer, cycleBot, cycleBotLevel, adoptDevices, assignDevice, createLobby, firstLocal, loadEntryMode, loadLobby, localPlayers, removePlayer,
  renameLocalPlayer, saveLobby, setEditor, setPlayerLook, type BotMode, type LobbyMode, type LobbyPlayer, type LobbyResult, type LobbyState,
} from "@/lib/chicken/lobby"
import { ACCESSORY_LABEL, ACCESSORY_SLOTS, accessoriesOf } from "@/lib/chicken/accessories"
import type { ChickenLook } from "@/lib/chicken/look-art"
import { LobbySwitcher, LocalChickens, PlayersPanel, lookForNewPlayer, useInputDevices, type LobbyPanelTab } from "./players-panel"

const DRAFT = "chickenchess:chicken-patio-draft:v1"
// while the open Pátio is still coming from the database: an empty world, never the code's old default one
const NO_ELEMENTS: LayoutElement[] = []
// The globe portal is the layout's entry portal (moved in the editor, never deleted); she starts just to its right,
// clear of the ring. Born at a Portal de nascimento instead, she comes out of its ring.
const SPAWN_OFFSET = 110
// the Modo editor turns itself off after this long with no edit to the map
const EDITOR_IDLE_MS = 5 * 60_000
// how long after a Pátio opens the permission to edit it may still arrive and ask its palette and hour
const LOOK_ASK_MS = 10_000


// Personagem's values are in three levels (lib/pigchicken/patio-tuning.ts): the version saved in the game, the open
// Pátio's over it and this browser's changes over those. A draft kept whole before 25/11 becomes those changes once.
function migrateDraft(saved: ChickenConfig) {
  try {
    const raw = window.localStorage.getItem(DRAFT)
    if (!raw) return
    keepLocalTuning("chicken", normalizeChickenConfig(saved), normalizeChickenConfig(JSON.parse(raw)))
    window.localStorage.removeItem(DRAFT)
  } catch { /* storage unavailable */ }
}

const fmt = (v: number, step: number) => (step >= 1 ? String(Math.round(v)) : v.toFixed(Math.min(3, String(step).split(".")[1]?.length ?? 2)))

// the unified Lobby panel's Perfil and Amigos tabs: the globe's Profile tab and Friends list,
// loaded only when the tab opens
const PatioProfile = dynamic(() => import("./patio-profile-panel").then(m => m.PatioProfile), { ssr: false })
const FriendsPane = dynamic(() => import("@/components/online/online-hub").then(m => m.FriendsPane), { ssr: false })

export function ChickenPatio() {
  const t = useT()
  useGamePageScrollLock()
  const online = useOnline()
  const isAdmin = isAdminUser(online.user)
  // same first render on the server and in the browser; the cached and saved versions come in the effect
  const [saved, setSaved] = useState<SavedChickenConfig>(() => ({ config: defaultChickenConfig(), revision: 0, updatedAt: null }))
  const [draft, setDraft] = useState<ChickenConfig>(defaultChickenConfig)
  // Personagem (the characters' tuning, by class) and Ajustes (the universal ones)
  const [panelOpen, setPanelOpen] = useState(false)
  const [tuningOpen, setTuningOpen] = useState(false)
  // the character your boneco is now (its column is lit in Personagem): a Kid, or the class of its look
  const babyOn = useSyncExternalStore(subscribeBaby, () => getBaby().on, () => false)
  const myClass = babyOn ? "chick" : ({ porco: "pig", raposa: "fox", humano: "human" } as const)[variantClass(draft.look.torso) as "porco" | "raposa" | "humano"] ?? "chi"
  const [controlsOpen, setControlsOpen] = useState(false)
  // the Camadas panel: the header's eye and the Modo editor palette's button
  const [layersOpen, setLayersOpen] = useState(false)
  // a phone held upright: the whole scene moves up and the touch controls get the ground below it to themselves
  const showTouch = useChickenTouch(), portrait = usePortrait(), lowScreen = useLowTouchScreen(PATIO_GROUND.phoneH)
  const lifted = showTouch && portrait
  const controlsBottom = lifted ? 16 : undefined
  // tela cheia: segue o estado real do navegador (Esc também sai)
  const [fullscreen, setFullscreen] = useState(false)
  useEffect(() => {
    const on = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", on)
    return () => document.removeEventListener("fullscreenchange", on)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void document.documentElement.requestFullscreen?.().catch(() => {})
  }
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [engine, setEngine] = useState<ChickenEngine | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  // chat bubbles follow these chickens; with several local players, Player 1 speaks for this screen
  // online: the other browsers' first chickens speak too
  const [speakers, setSpeakers] = useState<Record<string, ChickenEngine>>({})
  const chatPlayers = useMemo(() => ({ ...speakers, [LOCAL_CHAT_PLAYER]: engine }), [engine, speakers])
  const worldRef = useRef<HTMLDivElement>(null)
  const fgRef = useRef<HTMLDivElement>(null)
  const equipRequest = useRef<ItemId | null>(null)
  const equipSelected = isAdmin && engine ? (item: ItemId) => { equipRequest.current = item } : undefined
  const trainingSpawns = useRef<TrainingSpawnRequest[]>([])
  const [pq, setPq] = useState<ParquinhoSettings>(DEFAULT_PARQUINHO)
  const [pqOpen, setPqOpen] = useState(false)
  // the Sun button: the current Pátio's settings (its limits)
  const [settingsOpen, setSettingsOpen] = useState(false)
  // the grid button: the Grade de blocos' own panel
  const [gridOpen, setGridOpen] = useState(false)
  const [itemsOpen, setItemsOpen] = useState(false)
  const [skillsOpen, setSkillsOpen] = useState(false)
  const [scalesOpen, setScalesOpen] = useState(false)
  // the Catálogo (aliens, almas and pássaros, in tabs)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [botsOpen, setBotsOpen] = useState(false)
  // the jukebox in the temple opens the songs' panel when she strikes it
  const [jukeboxOpen, setJukeboxOpen] = useState(false)
  const [editingSong, setEditingSong] = useState<string | null>(null)
  useEffect(() => onOpenJukebox(() => setJukeboxOpen(true)), [])
  const [midiOpen, setMidiOpen] = useState(false)
  useEffect(() => onOpenSongEditor(id => { setEditingSong(id); setJukeboxOpen(false); setMidiOpen(false) }), [])
  useEffect(() => onOpenMidiGenerator(() => { setMidiOpen(true); setJukeboxOpen(false) }), [])
  // the jukebox's songs go to the account of whoever is signed in (guests keep them in this browser)
  const songUser = online.user && !online.user.is_anonymous && songsOnlineAvailable() ? online.user.id : null
  useEffect(() => startSongSync(songUser), [songUser])
  // and so does the soul collection of the Biblioteca de almas
  useEffect(() => startSoulSync(songUser), [songUser])
  // the game's defaults (lib/game-defaults.ts): read on entering, and the Câmera de Mira follows a new one
  const defaultsVersion = useGameDefaults()
  // ...and the open Pátio's own values (Salvar no Pátio) under this browser's
  const tuningVersion = useTuningVersion()
  useEffect(() => { setPq(loadParquinho()) }, [defaultsVersion, tuningVersion])
  const setPqValue = <K extends keyof ParquinhoSettings>(key: K, value: ParquinhoSettings[K]) => tuningLocked() && !["debug", "ammoAround", "ammoHud", "screens"].includes(key) ? undefined : setPq(prev => { const next = { ...prev, [key]: value }; saveParquinho(next); return next })
  // a Câmera de Mira value off the game's default: amber, with the small reset in front (Reverter para o padrão: all)
  const pqReset = <K extends keyof ParquinhoSettings>(key: K) => ({ changed: pq[key] !== DEFAULT_PARQUINHO[key], onReset: () => setPqValue(key, DEFAULT_PARQUINHO[key]) })
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ Visual: true, Movimento: true })

  // ---------- players and lobby ----------
  const devices = useInputDevices()
  const [lobby, setLobby] = useState<LobbyState | null>(null)
  // the unified Lobby / Amigos / Perfil / Vestiário panel: null when closed, else the open tab
  const [hubTab, setHubTab] = useState<LobbyPanelTab | null>(null)
  // whose look the Vestiário tab edits: null the first player (the central configuration's draft), else a local player
  const [vestFor, setVestFor] = useState<string | null>(null)
  const extraEngines = useRef(new Map<string, ChickenEngine>())
  const [splitViews] = useState(() => new SplitViews())
  const [splitViewers, setSplitViewers] = useState<string[]>([])
  const split = splitViewers.length > 0
  // the chicks that follow the first player's chicken (bots)
  const chickEngines = useRef(new Map<string, ChickenEngine>())
  // online, the other browsers' chicks (OnlineChickens draws them, the Parquinho's Passaguá asks for them)
  const netPlayers = useRef<ReadonlyMap<string, NetPlayerMirror>>(new Map())
  const netChicks = useRef(new Map<string, NetChickMirror>())
  // with the on-screen controls (phones) the avatars stay in the top right corner, apart from the inventory row
  const touchInvOffset = useTouchLayout().offsets.inventory
  const invOffset = showTouch ? undefined : touchInvOffset
  // a short notice under the header (lobby rules, online unavailable)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(t)
  }, [toast])
  const meName = online.profile?.display_name?.trim() || null
  const changeLobby = (fn: (s: LobbyState) => LobbyState | LobbyResult) => setLobby(prev => {
    if (!prev) return prev
    const out = fn(prev)
    if ("ok" in out) {
      if (!out.ok) setToast(out.reason)
      return out.state
    }
    return out
  })
  // this browser's lobby (its local players and their devices), or a new one; the globe's portal says local or online
  // (online while nothing was chosen there, with a game server to join)
  useEffect(() => {
    // an invite into a live room (?room=) enters online
    const entry = new URLSearchParams(window.location.search).get("room") ? "online" : loadEntryMode()
    const saved = loadLobby()
    const base = saved ? { ...saved, mode: entry } : createLobby({ name: "Player 1" }, [], Date.now(), entry)
    // the Pátio's id in the address (an invite link or the editor's saved Pátio) is this lobby's id
    const fromUrl = new URLSearchParams(window.location.search).get("lobby")
    setLobby(fromUrl ? { ...base, id: fromUrl } : base)
  }, [])
  useEffect(() => { if (lobby) saveLobby(lobby) }, [lobby])
  // devices found later (a gamepad's first press) go to the first player, or to one standing still
  useEffect(() => { if (devices.length) setLobby(prev => (prev ? adoptDevices(prev, devices) : prev)) }, [devices])
  const me = lobby ? firstLocal(lobby) : null
  const others = useMemo(() => (lobby ? localPlayers(lobby).slice(1) : []), [lobby])
  const splitPlayers = useMemo(() => others.filter(p => !activeBot(p)).map(p => p.id), [others])
  // each local player's lobby color: their avatar's border and their reticle
  const colors = useMemo(() => {
    const out: Record<string, string> = { p1: me?.color ?? PLAYER_COLORS[0] }
    others.forEach(p => { if (p.color) out[p.id] = p.color })
    return out
  }, [me, others])
  // each local player's name: over a Mesa de chickenchess's stool while in its queue
  const playerNames = useMemo(() => {
    const out: Record<string, string> = { p1: meName ?? me?.name ?? "Player 1" }
    others.forEach(p => { out[p.id] = p.name })
    return out
  }, [meName, me, others])
  // each local player's avatar on the page ("p1" the first player's): the Parquinho takes it to the screen's edge
  // while that player's character is off the screen (lib/pigchicken/avatar-anchor.ts)
  const avatarEls = useRef(new Map<string, HTMLElement>())
  // each local player's look
  const playerLooks = useMemo(() => {
    const out: Record<string, Record<string, string> | null> = { p1: draft.look }
    others.forEach(p => { out[p.id] = p.look ?? draft.look })
    return out
  }, [draft.look, others])
  // the local players the bot AI drives (the Bot / Level column): their mode and level, for the Parquinho
  const playerBots = useMemo(() => {
    const out: Record<string, { mode: BotMode; level: number }> = {}
    others.forEach(p => { const b = activeBot(p); if (b) out[p.id] = b })
    return out
  }, [others])
  // alone, she listens to everything (as on the globe); with more local players, only to her own devices (bots hold
  // none: with only bots beside her she is still alone at this computer)
  const myDevices = useMemo(() => {
    const first = lobby ? firstLocal(lobby) : null
    return lobby && first && localPlayers(lobby).some(p => p !== first && !activeBot(p)) ? first.inputs : null
  }, [lobby])
  const [ghostSession, setGhostSession] = useState<GhostSession | null>(null)
  const ghostSessionRef = useRef(ghostSession)
  ghostSessionRef.current = ghostSession
  useEffect(() => { engine?.setDevices(ghostSession ? [] : myDevices) }, [engine, myDevices, ghostSession])
  const setMode = (mode: LobbyMode) => changeLobby(s => ({ ...s, mode }))
  const addPlayer = () => changeLobby(s => addLocalPlayer(s, Date.now(), lookForNewPlayer([draft.look, ...localPlayers(s).flatMap(p => (p.look ? [p.look] : []))])))
  const addBot = () => changeLobby(s => addBotPlayer(s, Date.now(), lookForNewPlayer([draft.look, ...localPlayers(s).flatMap(p => (p.look ? [p.look] : []))])))
  const vestPlayer = lobby && vestFor ? lobby.players.find(p => p.id === vestFor) ?? null : null
  const closeHub = () => { setHubTab(null); setVestFor(null) }
  const openVestiario = (playerId: string | null) => { setVestFor(playerId && playerId !== me?.id ? playerId : null); setHubTab("vestiario") }

  // ---------- the Pátio open here (a lobby: its layout, who created it, its saving) and the editor mode ----------
  const [editorOn, setEditorOn] = useState(false)
  // the editing switch (in the editor panel's title, or the Edição bind): opening the panel turns it on and closing
  // it turns it off; off, the panel stays open (its cards still place elements) and the Pátio plays as outside the
  // editor; the bind also turns it on with the panel closed
  const [editActive, setEditActive] = useState(false)
  // holding the bind shows or hides the panel and keeps the switch as it is
  const keepEditing = useRef(false)
  // the tab on show in the editor's panel (Elementos each time it opens), and Zonas in a popup of its own
  const [editorTab, setEditorTab] = useState<EditorTab>(ELEMENTS_TAB)
  const [zonesOpen, setZonesOpen] = useState(false)
  // the popup turned the Zonas layer on: closing it turns the layer off again, unless its level was changed there
  const zonesLit = useRef(false)
  useEffect(() => { if (!editorOn) setEditorTab(ELEMENTS_TAB) }, [editorOn])
  useEffect(() => {
    if (keepEditing.current) { keepEditing.current = false; return }
    setEditActive(editorOn)
  }, [editorOn])
  const [editHint, setEditHint] = useState(false)
  // the Globe button asks "Voltar ao globo?" before leaving the Pátio
  const [globeAsk, setGlobeAsk] = useState(false)
  useEffect(() => {
    if (!globeAsk) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setGlobeAsk(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [globeAsk])
  const [saveOpen, setSaveOpen] = useState(false)
  const [openOpen, setOpenOpen] = useState(false)
  const [person, setPerson] = useState<PatioPersonCard | null>(null)
  const meId = online.user?.id ?? null
  const isAccount = !!online.user && !online.user.is_anonymous
  const access = usePatioEditAccess()
  const editing = editActive && access.canEdit
  // online, only the lobby owner's browser saves the Pátio to the database (the others edit live through it)
  const net = useNet()
  const netLive = lobby?.mode === "online" && net.status === "online" && !!net.info
  const amOwner = netLive && net.info!.ownerPid === net.myPid
  const amEditor = netLive && (amOwner || net.info!.editors.includes(net.myPid ?? -1))
  const pl = usePatioLobby({ userId: meId, isAccount, isAdmin, canEdit: access.canEdit, saver: !netLive || amOwner, onSaved: rev => { if (getNetState().status === "online") sendNetSaved(rev) } })
  const patio = pl.patio
  // the header's eye (Camadas): each Pátio starts from its own saved layers
  const patioLayers = usePatioLayers(patio?.id ?? "default", patio?.layout.settings?.layers)
  useEffect(() => () => clearSceneryWind(), [patio?.id])
  // the open Pátio's weather (lib/pigchicken/weather-live.ts): the same draws for everyone in it, from its id
  const weatherSet = patio?.layout.settings?.weather, weatherId = patio ? patio.id ?? "default" : null
  const daySky = useDaySky(patio?.layout.settings?.sky, weatherSet)
  useEffect(() => { void pl.load(lobbyFromUrl()) }, [])
  // the Playgrounds lists read again when the open Pátio is saved to the database for the first time or named (only
  // the open panel reads them; the minute's autosave changes neither, so it asks nothing)
  const [listRefresh, setListRefresh] = useState(0)
  const listSeen = useRef<{ id: string | null; saved: boolean; name: string | null } | null>(null)
  useEffect(() => {
    const now = patio ? { id: patio.id, saved: patio.revision > 0, name: patio.name } : null
    const was = listSeen.current
    listSeen.current = now
    if (now && was && was.id === now.id && (was.saved !== now.saved || was.name !== now.name)) setListRefresh(n => n + 1)
  }, [patio?.id, patio?.revision, patio?.name])
  // a Pátio made here before signing in (its creator is this browser) is mine once I sign in, until it is saved
  const creator = patio && patio.revision === 0 && patio.creatorId === (typeof window === "undefined" ? null : deviceId()) ? (meId ?? patio.creatorId) : patio?.creatorId ?? null
  const editors = pl.remote?.editors
  // the default Pátio is the admin's alone, whoever made it
  const isDefaultLobby = !patio?.id || !!pl.remote?.isDefault
  useEffect(() => {
    setPatioInfo({ lobbyId: patio?.id ?? null, isDefault: isDefaultLobby, creatorId: creator, me: meId ?? (patio ? deviceId() : null), isAdmin, editors })
  }, [patio?.id, creator, meId, isAdmin, editors, isDefaultLobby])
  // the Playgrounds lists count who is here: the local players for now (the online presence feeds it when it is on)
  // ---------- online (the game server, server/) ----------
  const mode = lobby?.mode ?? "local"
  const localCount = lobby ? localPlayers(lobby).length : 1
  // (Player 1 a Filhote: the others see her as one, with her skin and her music bar; lib/chicken/net-baby.ts)
  const babyKey = useSyncExternalStore(subscribeBaby, () => { const b = getBaby(); return b.on ? `${b.skin ?? ""}|${Math.round(b.bar * 100)}` : "" }, () => "")
  // (with the abilities chosen at the globe's portal, so the others see her size and health)
  const myRoles = useSyncExternalStore(subscribeCharacterPick, () => pickRoles(), () => null)
  // (and each one's barra de música, only while online: here the engine draws it)
  const grooveKey = useSyncExternalStore(subscribeGroove, () => mode === "online" ? grooveSaid() : "", () => "")
  const myLooks = useMemo(() => {
    const mine = withNetRoles(withNetBaby(draft.look, babyKey ? getBaby() : null), myRoles)
    return (grooveKey ? [withNetGroove(mine, "p1"), ...others.map(p => withNetGroove(p.look ?? {}, p.id))] : [mine, ...others.map(p => p.look ?? null)]) as (Record<string, string> | null)[]
  }, [draft.look, others, babyKey, myRoles, grooveKey])
  const myName = meName ?? "Player 1"
  const netJoin = useRef({ name: myName, chickens: localCount, looks: myLooks, patio })
  netJoin.current = { name: myName, chickens: localCount, looks: myLooks, patio }
  // online on: join the oldest public lobby of this Pátio with a seat (or the room of an invite); off: leave
  const patioKey = patio ? patio.id ?? "default" : null
  const patioKeyRef = useRef(patioKey)
  patioKeyRef.current = patioKey
  // a switch of Pátio that ended in the same one (it left the lobby on the way out): join it again
  const [rejoin, setRejoin] = useState(0)
  // the Pátio the address's ?room= belongs to (undefined: not known yet, the link's own)
  const roomFor = useRef<string | null | undefined>(undefined)
  // the rooms this browser has been in (one of them gone when Online is turned on again is no news)
  const roomsSeen = useRef(new Set<string>())
  if (net.info?.roomId) roomsSeen.current.add(net.info.roomId)
  useEffect(() => {
    if (mode !== "online" || !patioKey) { void leavePatioOnline(); return }
    let alive = true
    void (async () => {
      const session = (await getOnlineClient()?.auth.getSession())?.data.session ?? null
      const token = session && !session.user.is_anonymous ? session.access_token : null
      const j = netJoin.current
      // the room in the address is only for the Pátio it was opened for (the link's or the lobby switcher's); any
      // other Pátio opened since (a portal, Playgrounds) leaves it behind and joins its own lobby
      const urlRoom = roomFromUrl()
      if (urlRoom && roomFor.current === undefined) roomFor.current = lobbyFromUrl() ?? "default"
      const roomId = urlRoom && roomFitsPatio(roomFor.current, patioKey) ? urlRoom : null
      if (urlRoom && !roomId) { setRoomInUrl(null); roomFor.current = null }
      // the default Pátio goes as "default", never left out: a join without patioId is matched by the game server
      // (filterBy patioId) to the oldest public room of any Pátio, and that room's live map came into this one
      const join = (room: string | null) => joinPatioOnline({
        patioId: j.patio?.id ?? "default", roomId: room, token, name: j.name, chickens: j.chickens, looks: j.looks,
        claimed: { name: j.patio?.name ?? null, creatorId: j.patio?.creatorId ?? null, godparentId: j.patio?.godparentId ?? null },
      })
      let r = await join(roomId)
      if (!alive) return
      // the address's room closed (everyone left: this browser went Local, or the link is old): it leaves the address
      // and Online joins this Pátio's own lobby, a new one when there is none. Only a room never entered is news.
      if (!r.ok && r.missing && roomId) {
        setRoomInUrl(null); roomFor.current = null
        r = await join(null)
        if (!alive) return
        if (r.ok && !roomsSeen.current.has(roomId)) setToast(t("Esse lobby não existe mais. Você entrou em outro lobby deste Pátio."))
        if (r.ok) return
      }
      if (!r.ok) { setToast(r.reason); changeLobby(s => ({ ...s, mode: "local" })) }
      if (!r.ok || !roomId) return
      // a room link of another Pátio: once the room says which, that Pátio opens (and joins this room again)
      const info = await new Promise<NetRoomInfo | null>(resolve => {
        const check = () => {
          const s = getNetState()
          if (!alive || s.status === "off") { off(); resolve(null) }
          else if (s.status === "online" && s.info) { off(); resolve(s.info) }
        }
        const off = subscribeNet(check)
        check()
      })
      if (!alive || !info || roomFitsPatio(info.patioId, patioKey)) return
      roomFor.current = info.patioId
      openPatioLobby(info.patioId === "default" ? null : info.patioId)
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, patioKey, rejoin])
  useEffect(() => () => { void leavePatioOnline() }, [])
  // Friends → Invite: the friend is called into this lobby. A local lobby goes online first, and the invite waits for
  // the room (up to 8 s) so it leads to it; without the game server, it leads to this Pátio only.
  const patioLinkId = patio && isPatioId(patio.id) ? patio.id : null
  const inviteFriend = async (friend: OnlineFriend) => {
    if (getNetState().status !== "online" && gameServerAvailable()) {
      if (mode !== "online") setMode("online")
      await new Promise<void>(resolve => {
        let connecting = getNetState().status === "connecting"
        const stop = () => { off(); window.clearTimeout(timer); resolve() }
        const off = subscribeNet(() => {
          const status = getNetState().status
          if (status === "connecting") connecting = true
          else if (status === "online" || connecting) stop()
        })
        const timer = window.setTimeout(stop, 8000)
      })
    }
    const live = getNetState().status === "online" ? getNetState().info : null
    await sendInvite(friend.profile.id, { kind: "patio", patioId: patioLinkId, roomId: live?.roomId ?? null })
    return live ? t("Convite enviado para {name}.", { name: friend.profile.display_name }) : t("Convite enviado para {name}. O modo online não conectou: o convite leva só a este Pátio.", { name: friend.profile.display_name })
  }
  // the unified Lobby panel's Perfil and Amigos tabs (Sign in closes the panel before the login opens)
  const vestProfile = () => <PatioProfile onSignIn={closeHub} />
  const vestFriends = () => <FriendsPane friendAction={{ label: t("Invite"), run: inviteFriend }} />
  // name, chickens and looks reach the others as they change
  useEffect(() => { if (net.status === "online") sendNetProfile({ name: myName, chickens: localCount, looks: myLooks }) }, [net.status, myName, localCount, myLooks])
  // a notice from the server (removed by the owner, an action refused); removed: back to local
  useEffect(() => {
    if (!net.notice) return
    setToast(net.notice)
    clearNetNotice()
    if (getNetState().status === "off") changeLobby(s => ({ ...s, mode: "local" }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net.notice])
  // the Players panel online: this browser's players plus one row per other browser, owner and editors as the server says
  const myPid = net.myPid
  const shownLobby = useMemo<LobbyState | null>(() => {
    if (!lobby || mode !== "online" || net.status !== "online" || !net.info) return lobby
    const info = net.info
    const mine = info.players.find(p => p.pid === myPid)
    const myColor = mine ? netColor(mine.color) : PLAYER_COLORS[0]
    const locals = localPlayers(lobby).map(p => ({ ...p, color: myColor }))
    const remote: LobbyPlayer[] = info.players.filter(p => p.pid !== myPid).map(p => ({
      id: `net:${p.pid}`, kind: "online", name: p.chickens > 1 ? `${p.name} (${p.chickens})` : p.name, joinedAt: p.joinedAt, inputs: [],
      inputLabel: p.inputLabel || undefined, look: (p.looks[0] as ChickenLook | null) ?? undefined, userId: p.userId ?? undefined, color: netColor(p.color),
    }))
    const idOf = (pid: number | null) => (pid === null ? null : pid === myPid ? locals[0]?.id ?? null : `net:${pid}`)
    const editors = info.editors.map(idOf).filter((x): x is string => !!x)
    const ownerId = idOf(info.ownerPid)
    return { ...lobby, players: [...locals, ...remote], ownerId, editors: ownerId ? [...new Set([ownerId, ...editors])] : editors, creatorId: patio?.creatorId ?? null, godparentId: patio?.godparentId ?? null, visibility: info.public ? "public" : "private", status: "online" }
  }, [lobby, mode, net, myPid, patio?.creatorId, patio?.godparentId])
  const netPid = (id: string) => (id.startsWith("net:") ? Number(id.slice(4)) : null)
  const removeFromLobby = (id: string) => {
    const pid = netPid(id)
    if (pid !== null) kickNetPlayer(pid)
    else changeLobby(s => removePlayer(s, me?.id ?? "", id))
  }
  const editorInLobby = (id: string, on: boolean) => {
    const pid = netPid(id)
    if (pid !== null) setNetEditor(pid, on)
    else if (net.status === "online" && id !== me?.id) { /* this browser's other players edit with Player 1 */ }
    else changeLobby(s => setEditor(s, me?.id ?? "", id, on))
  }
  const playersHere = net.status === "online" && net.info ? net.info.players.length : lobby?.players.length ?? 0
  useEffect(() => { setPatioLiveCounts({ [patio?.id ?? "default"]: playersHere }) }, [patio?.id, playersHere])
  // losing the permission (another Pátio, the owner changed it) closes the editor
  useEffect(() => { if (!access.canEdit) setEditorOn(false) }, [access.canEdit])
  // when this browser last changed the map (the Modo editor's idle switch-off, below)
  const lastEditAt = useRef(0)
  const startGhostSession: StartGhostSession = (sourceId, definition, mode, done) => {
    if (!engine || ghostSessionRef.current) return false
    const recorder = mode === "record" ? createGhostRecorder() : undefined
    const request: GhostSession = {
      sourceId, definition, mode, recorder, pointerButtons: {}, pointerTaps: {},
      finish(keep) {
        if (ghostSessionRef.current !== request) return
        ghostSessionRef.current = null
        lastEditAt.current = Date.now()
        setGhostSession(null)
        done(keep && recorder ? recorder.finish() : [])
      },
    }
    engine.setDevices([])
    lastEditAt.current = Date.now()
    ghostSessionRef.current = request
    setGhostSession(request)
    return true
  }
  useEffect(() => {
    if (!editActive || !access.canEdit) ghostSessionRef.current?.finish(false)
    return () => ghostSessionRef.current?.finish(false)
  }, [patio?.id, editActive, access.canEdit])
  // Edit mode live: whoever may edit sends the layout to the lobby a moment after each change; the others' edits
  // arrive here (and the owner's saves move everyone's revision along)
  const sendTimer = useRef<number | null>(null)
  const lastSent = useRef("")
  const changeLayout = (layout: PatioLayout) => {
    lastEditAt.current = Date.now()
    pl.changeLayout(layout)
    if (!netLive || !access.canEdit) return
    if (sendTimer.current) window.clearTimeout(sendTimer.current)
    sendTimer.current = window.setTimeout(() => {
      sendTimer.current = null
      // a change undone before it left: nothing new to send
      const json = JSON.stringify(layout)
      if (json === lastSent.current) return
      lastSent.current = json
      sendNetLayout(layout)
    }, 300)
  }
  // the open Pátio's personalized values (Câmera de Mira, Volume, Itens, Escalas, Personagem: settings.tuning) feed
  // the panels' three levels (lib/pigchicken/patio-tuning.ts); whoever may edit saves into it with Salvar no Pátio
  const changeLayoutRef = useRef(changeLayout)
  changeLayoutRef.current = changeLayout
  const patioLayoutRef = useRef(patio?.layout)
  patioLayoutRef.current = patio?.layout
  const patioTuningJson = JSON.stringify(patio?.layout.settings?.tuning ?? null)
  const canSaveTuning = !!patio && access.canEdit
  const patioLocked = patio?.layout.settings?.locked === true
  useEffect(() => {
    setPatioTuning(JSON.parse(patioTuningJson) ?? undefined, canSaveTuning ? (part, diff) => {
      const layout = patioLayoutRef.current
      if (!layout) return
      const tuning = { ...layout.settings?.tuning, [part]: diff }
      if (diff === undefined) delete tuning[part]
      changeLayoutRef.current({ ...layout, settings: { ...layout.settings, tuning: Object.keys(tuning).length ? tuning : undefined } })
    } : null, patioLocked)
  }, [patioTuningJson, canSaveTuning, patioLocked])
  useEffect(() => () => setPatioTuning(undefined, null), [])
  // the Modo editor (panel or editing switch) turns itself off after EDITOR_IDLE_MS with no change to the map made
  // here (changeLayout); the others' live edits do not count
  const editorIdleWatch = (editorOn || editActive) && access.canEdit && !ghostSession
  useEffect(() => {
    if (!editorIdleWatch) return
    lastEditAt.current = Date.now()
    let timer = 0
    const check = () => {
      const left = EDITOR_IDLE_MS - (Date.now() - lastEditAt.current)
      if (left > 0) { timer = window.setTimeout(check, left); return }
      setEditorOn(false)
      setEditActive(false)
      setToast(t("Modo editor desligado depois de 5 minutos sem edição."))
    }
    timer = window.setTimeout(check, EDITOR_IDLE_MS)
    return () => window.clearTimeout(timer)
  }, [editorIdleWatch])
  const liveRef = useRef({ apply: pl.applyLiveLayout, adopt: pl.adoptRevision, isDefault: isDefaultLobby })
  liveRef.current = { apply: pl.applyLiveLayout, adopt: pl.adoptRevision, isDefault: isDefaultLobby }
  useEffect(() => {
    // only from a room of the open Pátio: another Pátio's map or revision would be saved over this one
    const fits = () => roomFitsPatio(getNetState().info?.patioId, patioKeyRef.current)
    const offLayout = onNetLayout(raw => {
      if (!fits()) return
      const layout = normalizeLayout(raw, liveRef.current.isDefault)
      if (layout) liveRef.current.apply(layout)
    })
    const offSaved = onNetSaved(rev => { if (fits()) liveRef.current.adopt(rev) })
    return () => { offLayout(); offSaved() }
  }, [])
  // online, the lobby decides who edits (the owner and whoever it allowed); the default Pátio stays the admin's
  useEffect(() => {
    setPatioEditAccess(netLive ? { lobbyId: patio?.id ?? null, mode: "online", canEdit: amEditor } : null)
    return () => setPatioEditAccess(null)
  }, [netLive, amEditor, patio?.id])
  // Switching Pátio is leaving one world for another: every local chicken is sucked into this Pátio's entry portal
  // (their souls flying free with them), this Pátio closes for this browser (its online lobby is left before the other
  // one loads, so nothing of it reaches the next; the Parquinho's world ends with its id) and, once the other one is
  // open (and drawn), they come out of the portal drawn for them there (its entry portal or a Portal de nascimento).
  const entryRef = useRef<LayoutElement | null>(null)
  const spawnRef = useRef<LayoutElement | null>(null)
  // the Pátio (its key) where this browser's chickens were already born
  const bornRef = useRef<string | null>(null)
  const travelling = useRef(false)
  // through: the portal (to another Pátio) they leave by, instead of the entry portal
  const travel = async <T,>(go: () => Promise<T>, through?: () => { x: number; y: number } | null): Promise<T> => {
    const actors = () => [...(engine ? [engine] : []), ...extraEngines.current.values()]
    // the ring's centre in the chickens' coordinates (the stage's, before the camera's zoom around its middle)
    const centre = (el: LayoutElement | null) => {
      const box = worldRef.current?.getBoundingClientRect()
      return box && el ? worldPointOnStage(box, el.x + el.w / 2, el.y + el.h / 2) : null
    }
    const from = through?.() ?? centre(entryRef.current)
    if (travelling.current || !from || !actors().length) return go()
    travelling.current = true
    try {
      for (const a of actors()) { portalGate(a, spawnRef.current === entryRef.current ? "patio" : "patio-exit").block(); a.setPortalEntry({ ...from, durationMs: PORTAL_TRANSITION_MS }) }
      playPortalSound("enter")
      await new Promise(r => window.setTimeout(r, PORTAL_TRANSITION_MS))
      const leaving = patioKeyRef.current, wasOnline = getNetState().status !== "off"
      if (wasOnline) await leavePatioOnline()
      trainingSpawns.current.length = 0
      let result: T
      try { result = await go() } catch (err) { if (wasOnline) setRejoin(n => n + 1); throw err }
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      if (wasOnline && patioKeyRef.current === leaving) setRejoin(n => n + 1)
      const to = centre(spawnRef.current) ?? from
      bornRef.current = patioKeyRef.current
      for (const a of actors()) { portalGate(a, "patio").block(); a.arriveAtPortal({ ...to, durationMs: PORTAL_TRANSITION_MS }) }
      playPortalSound("arrive")
      return result
    } catch (err) {
      for (const a of actors()) a.setPortalEntry(null)
      throw err
    } finally {
      travelling.current = false
    }
  }
  // another lobby (from "Abrir" or the lobby panel's Próximo / Anterior): what is pending is saved, the editor closes
  const switchLobby = (id: string | null, savePending = true, through?: () => { x: number; y: number } | null) => {
    setEditorOn(false)
    setEditActive(false)
    setEditHint(false)
    setOpenOpen(false)
    setPerson(null)
    // the players' lobby is the Pátio open here
    setLobby(prev => (prev ? { ...prev, id: id ?? prev.id } : prev))
    // (a phase of the campaign opens with its cutscene)
    return travel(async () => { await phaseOpening.play(id); await pl.switchTo(id, savePending) }, through)
  }
  // a portal to another Pátio: she waits hidden in it while the Pátio is checked; gone (or no connection), she comes
  // back out of the same portal with the notice and the portal stays for whoever edits this Pátio
  const travelThroughPortal: PatioPortalTravel = (target, portal, actor) => {
    const back = (text: string) => {
      const at = portal.centre()
      if (at) { portalGate(actor, portal.id).block(); actor.arriveAtPortal({ ...at, durationMs: PORTAL_TRANSITION_MS }); playPortalSound("arrive") }
      else actor.setPortalEntry(null)
      setToast(text)
    }
    if (travelling.current) { actor.setPortalEntry(null); return }
    void checkPatioTarget(target).then(status => {
      if (status !== "ok") { back(t(status === "missing" ? MISSING_PATIO_TEXT : OFFLINE_PATIO_TEXT)); return }
      switchLobby(targetLobbyId(target), true, portal.centre).catch(() => back(t(OFFLINE_PATIO_TEXT)))
    })
  }
  const switchRef = useRef(switchLobby)
  switchRef.current = switchLobby
  useEffect(() => onPatioOpenRequest(id => switchRef.current(id)), [])
  // a new Pátio of mine (a copy of the default one, or an empty one): I am its creator and may edit it
  const startNewPatio = (kind: NewPatioKind = 'default') => {
    setEditorOn(false)
    setEditActive(false)
    setEditHint(false)
    setOpenOpen(false)
    setPerson(null)
    void travel(() => pl.startNew(meId ?? deviceId(), kind)).then(id => {
      if (id) setLobby(prev => (prev ? { ...prev, id } : prev))
      setEditorOn(true)
    })
  }
  // on entering a Pátio one may edit (made now, opened, or through a portal), its palette and its hour are asked
  // (Configurações do Pátio → Paleta de cores → Perguntar ao entrar). Once per entry; a permission that arrives long
  // after it (the lobby's owner left, or allowed me) does not interrupt the game
  const [lookAsk, setLookAsk] = useState(false)
  const lookEntry = useRef<{ key: string | null; at: number; asked: boolean }>({ key: null, at: 0, asked: false })
  const mayEditHere = !!patio && access.canEdit && access.lobbyId === (patio.id ?? null)
  useEffect(() => {
    if (lookEntry.current.key !== patioKey) { lookEntry.current = { key: patioKey, at: Date.now(), asked: false }; setLookAsk(false) }
    const entry = lookEntry.current
    if (!patioKey || !mayEditHere || entry.asked || Date.now() - entry.at > LOOK_ASK_MS) return
    entry.asked = true
    if (loadLookAsk()) setLookAsk(true)
  }, [patioKey, mayEditHere])
  useEffect(() => {
    if (!lookAsk) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLookAsk(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [lookAsk])
  const canRename = !!patio && isAccount && (isDefaultLobby ? isAdmin : patio.name ? isAdmin || patio.creatorId === meId || patio.godparentId === meId : access.canEdit)
  const renameHint = !isAccount ? t("Entre com sua conta para dar nome ao Pátio.") : isDefaultLobby ? t("Só o admin renomeia o Pátio padrão.") : patio?.name ? t("Só o criador ou o padrinho renomeiam este Pátio.") : t("Só quem pode editar este Pátio dá o primeiro nome.")
  const toggleEditor = () => {
    if (!access.canEdit) { setEditHint(v => !v); return }
    setEditHint(false)
    setEditorOn(v => !v)
  }
  const toggleRef = useRef(toggleEditor)
  toggleRef.current = toggleEditor
  const toggleEditing = () => {
    if (!access.canEdit) { setEditHint(v => !v); return }
    setEditHint(false)
    setEditActive(v => !v)
  }
  const editingRef = useRef(toggleEditing)
  editingRef.current = toggleEditing
  const togglePanel = () => {
    if (!access.canEdit) { setEditHint(v => !v); return }
    setEditHint(false)
    keepEditing.current = true
    setEditorOn(v => !v)
  }
  const panelRef = useRef(togglePanel)
  panelRef.current = togglePanel
  // Double-tap of the Edição bind: reverts the 1st tap's switch flip and toggles the panel (same result as holding).
  const togglePanelDouble = () => {
    if (!access.canEdit) { setEditHint(true); return }
    setEditHint(false)
    keepEditing.current = true
    setEditActive(v => !v)
    setEditorOn(v => !v)
  }
  const doublePanelRef = useRef(togglePanelDouble)
  doublePanelRef.current = togglePanelDouble
  // the Edição bind (Controles; Alt and Cmd by default) turns the editing switch on and off with a tap: the key
  // pressed and let go with nothing else in between, so Cmd+Z and Alt+click keep working. Held for 0.75 s, or
  // double-tapped within 320 ms, it shows or hides the editor's panel instead (keeping the editing switch as it was).
  useEffect(() => {
    const DOUBLE_MS = 320
    let pending: string | null = null, hold = 0, isDouble = false
    let lastTap: { code: string; at: number } | null = null
    const stop = () => { window.clearTimeout(hold); hold = 0 }
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (ghostSessionRef.current || isChickenControlsListening() || e.repeat || (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable))) { pending = null; isDouble = false; lastTap = null; return }
      const c = loadChickenControls(), tok = `Key:${e.code}`
      pending = c.keys.editMode.includes(tok) || c.keys2.editMode.includes(tok) ? e.code : null
      stop()
      if (!pending) { isDouble = false; lastTap = null; return }
      if (pending.startsWith("Alt")) e.preventDefault()
      isDouble = !!lastTap && lastTap.code === pending && performance.now() - lastTap.at <= DOUBLE_MS
      hold = window.setTimeout(() => { hold = 0; pending = null; isDouble = false; lastTap = null; panelRef.current() }, 750)
    }
    const onUp = (e: KeyboardEvent) => {
      if (!pending || e.code !== pending) return
      const code = pending, dbl = isDouble
      pending = null; isDouble = false; stop()
      if (dbl) { lastTap = null; doublePanelRef.current() }
      else { lastTap = { code, at: performance.now() }; editingRef.current() }
    }
    const reset = () => { pending = null; isDouble = false; lastTap = null; stop() }
    window.addEventListener("keydown", onDown)
    window.addEventListener("keyup", onUp)
    window.addEventListener("pointerdown", reset, true)
    window.addEventListener("blur", reset)
    return () => {
      window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp)
      window.removeEventListener("pointerdown", reset, true); window.removeEventListener("blur", reset)
      stop()
    }
  }, [])
  // "=" turns the editor mode on and off
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return
      if (!ghostSessionRef.current && e.key === "=" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); toggleRef.current() }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // the version saved in the game (fetched again on entering), the open Pátio's values over it (chickenBase) and
  // this browser's unsaved changes over those: the draft
  useEffect(() => {
    const cached = getSavedChickenConfig()
    migrateDraft(cached.config)
    setSaved(cached)
    void refreshChickenConfig(true).then(setSaved)
    return subscribeChickenConfig(() => setSaved(getSavedChickenConfig()))
  }, [])
  const patioChicken = patio?.layout.settings?.tuning?.chicken
  const chickenBase = useMemo(() => normalizeChickenConfig(deepOver(saved.config, patioChicken)), [saved, patioChicken])
  // (Lock: whoever may not edit the Pátio plays it with its values)
  // (the race chosen at the globe's portal becomes Player 1's look once, as if picked in the Vestiário)
  useEffect(() => {
    const next = normalizeChickenConfig(deepOver(chickenBase, tuningLocked() ? undefined : localTuning("chicken")))
    const picked = takePickedLook()
    if (picked) { next.look = { ...picked, ...accessoriesOf(next.look) }; keepLocalTuning("chicken", chickenBase, next) }
    setDraft(next)
  }, [chickenBase, tuningVersion])

  // the chickens on screen follow the draft while the pátio is open
  useEffect(() => { setChickenConfigPreview(draft) }, [draft])
  useEffect(() => () => setChickenConfigPreview(null), [])

  const dirty = useMemo(() => !sameChickenConfig(draft, saved.config), [draft, saved])

  // the draft as last set (several changes can come before the next render)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const putDraft = (next: ChickenConfig) => {
    draftRef.current = next
    keepLocalTuning("chicken", chickenBase, normalizeChickenConfig(next))
    setDraft(next)
    setStatus(null)
  }
  // Desfazer a última alteração: the draft before each change. The changes of one control in a row (a knob being
  // dragged, a number being typed) are one step; back at the version saved in the game, there is nothing to undo.
  const undoSteps = useRef<{ list: ChickenConfig[]; key: string | null; at: number }>({ list: [], key: null, at: 0 })
  const clearUndo = () => { undoSteps.current = { list: [], key: null, at: 0 } }
  // key: the control that changed (the same key within a second continues its step)
  const update = (fn: (c: ChickenConfig) => void, key: string | null = null) => {
    if (tuningLocked()) return
    const prev = draftRef.current
    const next = structuredClone(prev)
    fn(next)
    const u = undoSteps.current, now = Date.now()
    if (!(key && key === u.key && now - u.at < 1000)) u.list.push(prev)
    if (u.list.length > 200) u.list.shift()
    u.key = key; u.at = now
    if (sameChickenConfig(next, saved.config)) clearUndo()
    putDraft(next)
  }
  const undo = () => {
    const prev = undoSteps.current.list.pop() ?? saved.config
    undoSteps.current.key = null
    if (sameChickenConfig(prev, saved.config)) clearUndo()
    putDraft(prev)
  }
  const setParam = (key: ChickenParamKey, value: unknown) => update(c => { (c.params as Record<string, unknown>)[key] = value }, `p:${key}`)
  // Pig's, Ken's, Hum's and Kids' columns: a factor over the chicken's value, a count (jumps in the air, inventory), or a per-class toggle
  const setClass = (id: ClassId, key: ChickenParamKey, value: number | boolean) => update(c => {
    c.classes ??= defaultClasses()
    c.classes[id] ??= defaultClasses()[id]
    if (isClassCount(key)) c.classes[id][key] = value as number
    else if (isClassBool(key)) c.classes[id][key] = !!value
    else (c.classes[id].factors as Record<string, number>)[key] = value as number
  }, `c:${id}:${key}`)
  // the small reset in front of a row: the chicken's value and the classes' cells back to the version saved in the game
  const resetRow = (key: ChickenParamKey) => update(c => {
    (c.params as Record<string, unknown>)[key] = (saved.config.params as Record<string, unknown>)[key]
    for (const id of CLASS_IDS) {
      const was = classValue(saved.config, id, key)
      if (was === undefined) continue
      c.classes ??= defaultClasses()
      c.classes[id] ??= defaultClasses()[id]
      if (isClassCount(key)) c.classes[id][key] = was as number
      else if (isClassBool(key)) c.classes[id][key] = was as boolean
      else (c.classes[id].factors as Record<string, number>)[key] = was as number
    }
  })
  // Reverter para o padrão: every value as the game has it now (the version saved in the game), so a Salvar no game
  // right after it has nothing to write
  const revertDraft = () => { clearUndo(); putDraft(saved.config) }

  // "Salvar no game" asks first, with every change against the saved version
  const [confirmSave, saveConfirmation] = useSaveConfirm()
  const save = async () => {
    // the hit-area as the game sees it: a pose that takes the standing frame counts as that frame
    const seen = (c: ChickenConfig) => { const n = normalizeChickenConfig(c); return { ...n, frames: effectiveFrames(n.frames) } }
    const changes = diffValues(seen(saved.config), seen(draft), chickenChangeLabel)
    const chosen = await confirmSave(changes, t("Grava a configuração central dos personagens: vale na hora para todas as telas e para todo mundo."))
    if (!chosen?.length) return
    // some changes left out: they stay in the draft, unsaved
    const all = chosen.length === changes.length
    setSaving(true)
    setStatus(null)
    try {
      const next = await saveChickenConfig(all ? draft : partialChickenConfig(seen(saved.config), chosen))
      if (all) { setLocalTuning("chicken", undefined); clearUndo() }
      setSaved(next)
      setStatus({ kind: "info", text: t("Salvo. Todas as telas com a galinha já usam esta versão.") })
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : t("Não foi possível salvar.") })
    } finally {
      setSaving(false)
    }
  }

  // Versões (admin): an older saved version comes back as the game's, asking first like Salvar no game
  const [listVersions] = useState(() => chickenConfigVersions)
  const restoreVersion = async (id: number) => {
    const older = await chickenConfigVersion(id)
    const seen = (c: ChickenConfig) => { const n = normalizeChickenConfig(c); return { ...n, frames: effectiveFrames(n.frames) } }
    const changes = diffValues(seen(saved.config), seen(older), chickenChangeLabel)
    const chosen = await confirmSave(changes, t("Traz esta versão de volta como a configuração central: vale na hora para todo mundo."))
    if (!chosen?.length) return
    setSaving(true)
    setStatus(null)
    try {
      const next = await saveChickenConfig(chosen.length === changes.length ? older : partialChickenConfig(seen(saved.config), chosen))
      setLocalTuning("chicken", undefined)
      setSaved(next)
      clearUndo()
      setStatus({ kind: "info", text: t("Versão de volta no game.") })
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : t("Não foi possível salvar.") })
    } finally {
      setSaving(false)
    }
  }

  const bodyEdit: BodyEdit | undefined = isAdmin ? {
    value: draft, saved: saved.config, update, dirty, onRevert: revertDraft, onSave: () => void save(), saving, note: status?.text ?? null,
  } : undefined

  const patioName = patio?.name ?? (patio?.id ? t("Pátio sem nome") : t("Pátio da Galinha"))
  // the Pátio's limits (the Sun panel): its width in scenes (a Pátio saved before it had one keeps this browser's
  // old "Largura do mundo") and its ceiling; the Câmera de Mira settings with that width
  const screens = patioScreens(patio?.layout.settings, pq.screens)
  const worldTop = patioWorldTop(patio?.layout.settings)
  useEffect(() => { setWeatherWorld(weatherId === null ? null : { params: weatherSet, seed: weatherSeed(weatherId), worldW: worldScenes(screens) * SCENE_W }) }, [weatherId, weatherSet, screens])
  useEffect(() => () => setWeatherWorld(null), [])
  // on desktop and tablet the world rises so her ground sits above the inventory bar at the bottom, by as much as
  // the Pátio says (Configurações do Pátio → Espaço abaixo do chão); a phone held upright keeps the touch controls' room.
  // The same configured value (`edgePad`) sets how much black border shows at the ceiling and side limits.
  const edgePad = patioGroundOnScreen(patio?.layout.settings, lowScreen)
  const groundHeight = lifted ? 16 + STICK + 12 + STICK + 16 : edgePad
  const pqWorld = useMemo(() => ({ ...pq, screens }), [pq, screens])
  // the entry portal (to the globe, and where she arrives) as the layout places it
  const spawnPortals = useMemo(() => spawnPortalsIn(elementsInWorld(patio?.layout ?? { v: 0, elements: [] }, screens)), [patio?.layout, screens])
  // the houses, in the world's units: inside the ones a local player is in, the numbers of the Grade de blocos show
  const mineHouses = useMemo(() => elementsInWorld(patio?.layout ?? { v: 0, elements: [] }, screens).filter(el => el.kind === "house"), [patio?.layout, screens])
  const entry = spawnPortals[0]
  entryRef.current = entry
  // where this browser's chickens are born: one of the Pátio's portals (the entry portal and the Portais de
  // nascimento), drawn by their chances each time a Pátio opens and kept while it is open (unless it is deleted)
  const spawnPick = useRef<{ key: string | null; id: string }>({ key: null, id: "" })
  // (a Pátio with a match, lib/pigchicken/soul-match.ts: a portal of a team is only for who is, or is to be, of it)
  const matchRules = useMemo(() => patio?.layout.elements.find(e => e.kind === "matchmanager")?.params.match ?? null, [patio?.layout])
  if (spawnPick.current.key !== patioKey || !spawnPortals.some(e => e.id === spawnPick.current.id)) {
    const pool = birthPortals(spawnPortals, !!matchRules, soulMatchStore.birthTeams(matchRules))
    spawnPick.current = { key: patioKey, id: pool[pickSpawn(spawnChances(pool), Math.random())]?.id ?? entry.id }
  }
  const spawn = spawnPortals.find(e => e.id === spawnPick.current.id) ?? entry
  spawnRef.current = spawn
  const spawnX = spawn.x + spawn.w / 2 + (spawn.kind === "entry" ? SPAWN_OFFSET : 0)
  // asked by the drawn portal's ring once the world is ready: at a Portal de nascimento she comes out of the ring
  // (once per Pátio opened; switching Pátio already brings them out of it)
  const takeBirth = () => {
    const key = patioKeyRef.current
    if (!key || travelling.current || bornRef.current === key) return false
    bornRef.current = key
    return spawnRef.current?.kind === "spawn"
  }
  const patioActors = () => [...(engine ? [engine] : []), ...extraEngines.current.values()]
  // the Grade de blocos (the Pátio Campo minado), while this Pátio has it on: its round in this browser. Turning it
  // on and off is the creator's and the godparent's (and the admin's); the room's owner may also start it again.
  // An Ativador de grid de campo minado also turns it on, for everyone in the Pátio (mine-activator-store.ts): by
  // music with the blocks as Zonas sonoras, by damage without them.
  const savedGrid = patio?.layout.settings?.mineGrid
  const gridShape = savedGrid?.shape ?? defaultMineGrid().shape
  // (the grid an activator turned on shows after its count of 3 s, with that activator's block, gap and corners)
  const activatorVia = useSyncExternalStore(mineActivatorStore.subscribe, () => mineActivatorStore.shownVia, () => null)
  const activations = useSyncExternalStore(mineActivatorStore.subscribe, () => mineActivatorStore.shown, () => 0)
  const activatorParams = useSyncExternalStore(mineActivatorStore.subscribe, () => mineActivatorStore.shownParams, () => null)
  const mineParams = useMemo(() => (activatorVia ? activatedMineGrid(savedGrid, activatorVia, activatorParams) : patioMineGrid({ mineGrid: savedGrid })), [savedGrid, activatorVia, activatorParams])
  useEffect(() => { setMineActivatorSaved(!!savedGrid?.on, gridShape) }, [savedGrid?.on, gridShape])
  // a slam on an activator's top steps its grid option there; whoever may edit the Pátio saves it in the layout (so
  // the online Pátio's browsers turn on the same grid), for the others it is only a landing
  const canEditRef = useRef(false)
  canEditRef.current = !!patio && access.canEdit
  useEffect(() => onMineActivatorSlam((id, option) => {
    const layout = patioLayoutRef.current
    if (!canEditRef.current || !layout) return
    const el = layout.elements.find(e => e.id === id && e.kind === "mineactivator")
    if (!el) return
    const next = nextMineActivatorOption(el.params.mineActivator ?? defaultMineActivator(), option)
    changeLayoutRef.current({ ...layout, elements: layout.elements.map(e => (e === el ? { ...e, params: { ...e.params, mineActivator: next } } : e)) })
  }), [])
  useEffect(() => { resetMineActivators() }, [patioKey])
  // the Mesas de chickenchess: no queue nor match of the last Pátio stays
  useEffect(() => { resetChessTables() }, [patioKey])
  useEffect(() => { resetGoldBirds(); resetTractors(); resetFootball(); resetFretboards(); resetLessons(); resetPlayground() }, [patioKey])
  // the Pátio's match: nothing of the last Pátio's stays; the team of the portal they were born at (teams by portal)
  const birthTeam = portalTeam(spawn) as ElementTeam
  useEffect(() => { resetSoulMatch(); setMatchBirthTeam(birthTeam) }, [patioKey, birthTeam])
  // a match began or its result went away: a player goes to a Portal de nascimento of her team, or back to one
  // without a team (no such portal: she stays where she is)
  const spawnPortalsRef = useRef(spawnPortals)
  spawnPortalsRef.current = spawnPortals
  const matchMove = useCallback((local: string, team: ElementTeam | "any") => {
    const actor = local === "p1" ? engine : extraEngines.current.get(local), box = worldRef.current?.getBoundingClientRect()
    const pool = teamPortals(spawnPortalsRef.current, team)
    if (!actor || !box || !pool.length || travelling.current) return
    const to = pool[pickSpawn(spawnChances(pool), Math.random())] ?? pool[0]
    portalGate(actor, to === spawnRef.current ? "patio" : to === entryRef.current ? "patio-exit" : to.id).block()
    actor.arriveAtPortal({ ...worldPointOnStage(box, to.x + to.w / 2, to.y + to.h / 2), durationMs: PORTAL_TRANSITION_MS, glide: local === "p1" })
    playPortalSound("arrive")
  }, [engine])
  const mine = useMineGrid({ patioKey, params: mineParams, width: screens * SCENE_W, top: worldTop, ground: WORLD_GROUND_Y, portals: spawnPortals })
  // the layout plus the platforms and items the blocks were born with ("Spawn de itens"), for the game alone
  const gameElements = useMineItems(patio?.layout.elements ?? NO_ELEMENTS, mineParams, mine.grid?.geo)
  // an activator filled again once the round of the grid it shows was over: a new round (the owner's, online)
  const resetMine = useRef(mine.reset)
  resetMine.current = mine.reset
  useEffect(() => { if (activations && mineStore.round?.over && !mineStore.mirrored) resetMine.current() }, [activations])
  const canGrid = !!patio && (isAdmin || (!!creator && creator === (meId ?? (typeof window === "undefined" ? null : deviceId()))) || (!!meId && patio.godparentId === meId))
  // with the round shared in the online Pátio (a game server that relays it), it is the lobby's owner's to start again
  // the other browsers' chickens, as the shared round names them ('pid:slot')
  const mineNetPlayers = netLive ? net.info!.players.filter(p => p.pid !== net.myPid).flatMap(p => Array.from({ length: p.chickens }, (_, slot) => ({ id: `${p.pid}:${slot}`, name: p.chickens > 1 ? `${p.name} ${slot + 1}` : p.name, color: netColor(p.color) }))) : []
  const canResetGrid = netLive && netCan("mine") ? amOwner : canGrid || !netLive || amOwner
  // the entry portal and the Portais de nascimento inside a house (lib/pigchicken/house-rooms.ts): seen only while it
  // is open on this screen, the entry used only by whoever is in there; born at one, she is inside (HouseDoors)
  const spawnRooms = useMemo(() => { const rooms = houseRooms(mineHouses); return new Map(spawnPortals.map(el => [el.id, elementRoom(rooms, el)])) }, [mineHouses, spawnPortals])
  useRoomShown()
  const entryRoom = spawnRooms.get(entry.id) ?? null
  const portalWorld = useMemo<ChickenPortalWorld>(() => ({ host: worldRef, x: entry.x + entry.w / 2, groundY: entry.y + entry.h - 6, d: entry.w, room: entryRoom, z: entryRoom ? ROOM_PORTAL_Z : undefined }), [entry, entryRoom])

  // the Modo editor docked at the right: the whole Pátio fits in the space left of it (its fixed layers too)
  // the docked Modo editor: the Pátio shrinks to the rest of the window. Docked at the top, the header's strip stays
  // above the panel, at the window's top: it is drawn that far above the stage, which shows nothing else up there
  const dock = useSyncExternalStore(subscribeStageInset, stageDockSnapshot, stageDockSnapshot)
  const docked = dock.right > 0 || dock.top > 0 || dock.bottom > 0
  const mainStyle: React.CSSProperties | undefined = !docked ? undefined : {
    right: dock.right, top: dock.top, bottom: dock.bottom, contain: "layout",
    ...(dock.top ? { overflow: "visible", clipPath: `inset(-${dock.top}px 0 0 0)` } : {}),
  }
  const headerTop = dock.top ? { top: -dock.top } : undefined

  // the panels the Modo editor's tabs show in place (with the editing on), the same ones the header opens floating
  const saveLayers = patio && access.canEdit ? (layers: PatioLayers) => changeLayout({ ...patio.layout, settings: { ...patio.layout.settings, layers } }) : undefined
  const cameraPanel = (
    <FloatingPanel id="parquinho" aria-label={t("Câmera de Mira")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(320, vw - 24), h: Math.min(560, vh - 80) })} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-4">
        <h2 className="flex-1 text-sm text-white">{t("Câmera de Mira")}</h2>
        <button type="button" aria-label={t("Fechar")} onClick={() => setPqOpen(false)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-field overflow-y-auto px-4 pb-4">
      <LockedFieldset className="flex flex-col gap-field">
      <label className="flex items-center justify-between gap-3 text-xs"><span className={cn("flex items-center gap-1", pqReset("camera").changed && "text-amber-300")}>{pqReset("camera").changed && <ResetArrow label={t("Câmera")} onReset={pqReset("camera").onReset} />}{t("Câmera")}</span>
        <StepSelect aria-label={t("Câmera")} value={pq.camera} onChange={e => setPqValue("camera", e.target.value as ParquinhoSettings["camera"])} className="h-8 rounded-md border border-white/15 bg-[#0b110e] px-2 font-mono text-xs">
          {CAMERA_MODES.map(m => <option key={m.value} value={m.value}>{t(m.label)}</option>)}
        </StepSelect>
      </label>
      <PqRange {...pqReset("deadband")} label={t("Folga da câmera")} unit="px" min={0} max={400} step={10} value={pq.deadband} onChange={v => setPqValue("deadband", v)} hint={t("Quanto ela anda a partir do centro antes da câmera seguir")} />
      <PqRange {...pqReset("lag")} label={t("Velocidade da câmera")} unit="" min={1} max={20} step={1} value={pq.lag} onChange={v => setPqValue("lag", v)} />
      <PqRange {...pqReset("lookAhead")} label={t("Desvio da tela de acordo com o lado")} unit="px" min={0} max={500} step={10} value={pq.lookAhead} onChange={v => setPqValue("lookAhead", v)} hint={t("Quanto a tela se desloca para o lado em que ela está olhando (câmera seguindo; 0 deixa ela no centro)")} />
      <PqRange {...pqReset("lookAheadSpeed")} label={t("Velocidade do desvio")} unit="" min={0.5} max={12} step={0.5} value={pq.lookAheadSpeed} onChange={v => setPqValue("lookAheadSpeed", v)} hint={t("Quão rápido a tela passa para o outro lado quando ela vira")} />
      <PqRange {...pqReset("aimRelease")} label={t("Mira parada volta para o movimento")} unit="s" min={0} max={AIM_RELEASE_MAX + 0.25} step={0.25} value={Number.isFinite(pq.aimRelease) ? pq.aimRelease : AIM_RELEASE_MAX + 0.25} onChange={v => setPqValue("aimRelease", v > AIM_RELEASE_MAX ? Infinity : v)} format={v => (v > AIM_RELEASE_MAX ? t("∞ (nunca)") : `${v} s`)} hint={t("Depois de quantos segundos com o mouse / analógico de mira parados o analógico esquerdo ou as teclas de movimento voltam a mirar. No fim da barra (∞) a mira fica sempre onde você deixou")} />
      <PqRange {...pqReset("keysAimRelease")} label={t("Mouse parado devolve a mira ao teclado")} unit="s" min={0} max={KEYS_AIM_RELEASE_MAX} step={0.5} value={pq.keysAimRelease} onChange={v => setPqValue("keysAimRelease", v)} format={v => (v > 0 ? `${v} s` : t("0 (nunca)"))} hint={t("Com teclado e mouse no mesmo player: depois de quantos segundos com o mouse parado as teclas de movimento voltam a mirar. Mexer o mouse pega a mira de volta. 0 deixa a mira sempre com o mouse")} />
      <PqRange {...pqReset("reticleDist")} label={t("Distância da retícula")} unit="px" min={60} max={500} step={10} value={pq.reticleDist} onChange={v => setPqValue("reticleDist", v)} hint={t("No analógico e nas setas")} />
      <PqRange {...pqReset("jumpShake")} label={t("Tremida da mira quando pula")} unit="°" min={0} max={30} step={0.5} value={pq.jumpShake} onChange={v => setPqValue("jumpShake", v)} hint={t("Quanto a mira treme ao pular (também no ar e na parede); some em meio segundo. 0 desliga")} />
      <PqRange {...pqReset("superJumpShake")} label={t("Tremida da mira quando super-pulo")} unit="°" min={0} max={30} step={0.5} value={pq.superJumpShake} onChange={v => setPqValue("superJumpShake", v)} hint={t("Quanto a mira treme no super pulo (agachar + pular). 0 desliga")} />
      {/* the camera's own fields (Ajustes keeps its own: Notas no ritmo, tambores, Debug) */}
      <SaveToGameButton part="camera" save={() => saveDefaultCamera(pq)} className="justify-end"
        patio={patioSaveOf("camera", parquinhoDefaultsFile(DEFAULT_PARQUINHO), parquinhoDefaultsFile(pq))}
        onRevert={() => { const next = { ...DEFAULT_PARQUINHO, debug: pq.debug, quantize: pq.quantize, splitScreen: pq.splitScreen, ammoAround: pq.ammoAround, ammoHud: pq.ammoHud }; setPq(next); saveParquinho(next) }} />
      </LockedFieldset>
      </div>
    </FloatingPanel>
  )
  const characterPanel = (
    <FloatingPanel id="chicken-tuning" aria-label={t("Personagem")} initial={(vw, vh) => { const w = Math.min(530, vw - 24); return { x: vw - w - 12, y: 64, w, h: vh - 104 } }} minW={380} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <h2 className="flex-1 text-sm text-white">{t("Personagem")}</h2>
        {dirty && <span className="rounded-full border border-amber-300/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300">{t("rascunho")}</span>}
        <button type="button" aria-label={t("Desfazer a última alteração")} title={t("Desfazer a última alteração")} disabled={!dirty} onClick={undo} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary disabled:opacity-45 disabled:hover:border-white/15"><Undo2 className="h-4 w-4" /></button>
        <button type="button" aria-label={t("Fechar")} onClick={() => setPanelOpen(false)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* the class columns: the chicken's value on the left, Pig's, Ken's, the people's (Hum) and the Filhote's factors over it on the right */}
        {/* the column of the character you are now is lit: its values are the ones your boneco uses */}
        <div className={cn(ROW, "sticky top-0 z-30 border-b border-white/10 bg-[#101713] px-4 py-1.5 text-center text-[10px] uppercase tracking-wider text-[#8a9a8a]")}>
          {(["chi", "pig", "fox", "human", "chick"] as const).map(k => (
            <span key={k} title={k === "chick" ? t("Kids (e os pintinhos que seguem a galinha)") : undefined} className={cn(k === "chi" && "text-left", k === myClass && "font-bold text-white")}>{k === "chi" ? "Chi" : t(CLASS_NAME[k])}</span>
          ))}
        </div>
        <LockedFieldset>
        <Group title={msg("Visual")} open={!!openGroups.Visual} onToggle={v => setOpenGroups(o => ({ ...o, Visual: v }))}>
          <button type="button" onClick={() => openVestiario(null)} className="h-8 justify-self-start rounded-md border border-white/20 px-3 hover:border-primary">{t("Abrir o vestiário (raças e partes)")}</button>
          {CHICKEN_PARAM_META.filter(p => p.group === "Visual").map(p => <ParamRow key={p.key} meta={p} draft={draft} saved={saved.config} onChange={setParam} onClass={setClass} onResetRow={resetRow} />)}
        </Group>
        {CHICKEN_PARAM_GROUPS.filter(g => g !== "Visual").map(g => (
          <Group key={g} title={g} open={!!openGroups[g]} onToggle={v => setOpenGroups(o => ({ ...o, [g]: v }))}>
            {CHICKEN_PARAM_META.filter(p => p.group === g).map(p => <ParamRow key={p.key} meta={p} draft={draft} saved={saved.config} onChange={setParam} onClass={setClass} onResetRow={resetRow} />)}
          </Group>
        ))}
        {/* Reverter para o padrão: every value (Chi, Pig, Ken, Kids, the look and the hit-areas) as the code has it;
            admin only, Salvar no game: the draft becomes the central configuration, for every screen and everyone, at once */}
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-4 py-3">
          {status && <span role="status" className={cn("min-w-0 text-[11px]", status.kind === "error" ? "text-red-300" : "text-[#8a9a8a]")}>{status.text}</span>}
          <RevertToDefaultButton onRevert={revertDraft} disabled={!dirty} />
          {isAdmin && <VersionsButton list={listVersions} restore={restoreVersion} disabled={saving} onDone={(text, error) => { if (error) setStatus({ kind: "error", text }) }} />}
          <SaveToPatioButton patio={patioSaveOf("chicken", normalizeChickenConfig(saved.config), normalizeChickenConfig(draft))} disabled={saving} />
          {isAdmin && (
            <button type="button" disabled={!dirty || saving} onClick={() => void save()} title={t("Grava a configuração central da galinha: vale na hora para todas as telas e para todo mundo")} className="h-8 rounded border border-primary/60 bg-primary/10 px-3 text-xs transition-colors hover:bg-primary/25 disabled:opacity-50">{saving ? t("Salvando…") : t("Salvar no game")}</button>
          )}
        </div>
        </LockedFieldset>
      </div>
    </FloatingPanel>
  )
  const editorTabs: PanelShortcut[] = !patio ? [] : [
    { key: "layers", label: t("Camadas"), title: t("Camadas"), icon: Eye, open: layersOpen, setOpen: setLayersOpen,
      panel: <LayersPanel {...patioLayers} onSave={saveLayers} onClose={() => setLayersOpen(false)} /> },
    { key: "grid", label: t("Grade"), heading: t("Grade de blocos"), title: t("Grade de blocos"), icon: Grid3x3, open: gridOpen, setOpen: setGridOpen,
      panel: <MineGridPanel layout={patio.layout} canEdit={access.canEdit} canGrid={canGrid} onResetGrid={mineParams && canResetGrid ? mine.reset : undefined} onChange={changeLayout} onClose={() => setGridOpen(false)} /> },
    { key: "patio", label: t("Pátio"), heading: t("Configurações do Pátio"), title: t("Configurações do Pátio"), icon: Sun, open: settingsOpen, setOpen: setSettingsOpen,
      panel: <PatioSettingsPanel layout={patio.layout} screens={screens} canEdit={access.canEdit} onChange={changeLayout} onClose={() => setSettingsOpen(false)} /> },
    { key: "camera", label: t("Câmera"), heading: t("Câmera de Mira"), title: t("Câmera de Mira"), icon: Crosshair, open: pqOpen, setOpen: setPqOpen, panel: cameraPanel },
    { key: "scales", label: t("Escalas"), heading: t("Escalas dos instrumentos"), title: t("Escalas dos instrumentos"), icon: Piano, open: scalesOpen, setOpen: setScalesOpen,
      panel: <ScalesPanel onClose={() => setScalesOpen(false)} /> },
    { key: "itemsConfig", label: t("Config de Itens"), title: t("Configurações de armas, golpes e instrumentos"), icon: Swords, open: itemsOpen, setOpen: setItemsOpen,
      panel: <ItemsPanel onEquip={equipSelected} onClose={() => setItemsOpen(false)} /> },
    { key: "skills", label: t("Habilidade"), heading: t("Níveis de habilidade"), title: t("Níveis de habilidade"), icon: SignalHigh, open: skillsOpen, setOpen: setSkillsOpen,
      panel: <SkillsPanel onClose={() => setSkillsOpen(false)} /> },
    { key: "character", label: t("Personagem"), title: t("Personagem"), icon: User, open: panelOpen, setOpen: setPanelOpen,
      panel: characterPanel },
  ]
  // the header's shortcuts, beside the pencil: with the editor's panel open each one shows its tab there (again: back
  // to Elementos); with it closed, a popup
  const closeZones = () => {
    if (zonesLit.current && !editing) patioLayers.set({ zones: 0 })
    zonesLit.current = false
    setZonesOpen(false)
  }
  const editShortcuts = !access.canEdit || !patio ? [] : [
    { key: "zones", title: t("Zonas"), icon: Music, open: zonesOpen, setOpen: (on: boolean) => { if (on) setZonesOpen(true); else closeZones() } },
    ...["patio", "itemsConfig"].flatMap(key => editorTabs.filter(tab => tab.key === key)),
  ].map(s => {
    const inTab = editorOn && (editing || !!editorTab.held) && editorTab.key === s.key
    return { key: s.key, title: s.title, icon: s.icon, on: s.open || inTab, press: () => {
      if (s.open) { s.setOpen(false); return }
      if (inTab) { setEditorTab(ELEMENTS_TAB); return }
      if (s.key === "zones" && patioLayers.layers.zones === 0) {
        zonesLit.current = !editorOn
        patioLayers.set({ zones: 33 })
      }
      if (editorOn) setEditorTab({ key: s.key, held: !editing })
      else s.setOpen(true)
    } }
  })
  const editShortcutButtons = editShortcuts.map(({ key, title, icon: Icon, on, press }) => (
    <button key={key} type="button" aria-label={title} aria-pressed={on} title={title} onClick={press} className={cn("patio-header-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors hover:border-[#ffd166] hover:text-white", on ? "border-[#ffd166] text-white" : "border-white/15 text-[#b9c7b9]")}>
      <Icon className="h-4 w-4" />
    </button>
  ))
  const foregroundProps = { screens, elements: patio?.layout.elements ?? NO_ELEMENTS, editing, sky: daySky }
  const worldProps = {
    ...foregroundProps, elements: gameElements, debug: pq.debug, worldTop, groundHeight, backdrop: patioLayers.layers.backdrop / 100,
    mountains: patio?.layout.settings?.mountains, forest: patio?.layout.settings?.forest, skyline: patio?.layout.settings?.skyline,
    clouds: patio?.layout.settings?.clouds, snowfall: patio?.layout.settings?.snowfall, seagulls: patio?.layout.settings?.seagulls,
    aurora: patio?.layout.settings?.aurora, temple: patioTemple(patio?.layout.settings), zoomMin: patioZoom(patio?.layout.settings).min,
  }
  const zonesViewProps = {
    elements: useMemo(() => elementsInWorld({ v: 1, elements: foregroundProps.elements }, screens), [foregroundProps.elements, screens]), screens,
    sceneZones: patio?.layout.settings?.sceneZones, sceneEdges: patio?.layout.settings?.sceneEdges,
    sceneMusic: patioSceneMusic(patio?.layout.settings), editable: false, opacity: patioLayers.layers.zones / 100,
  }
  const mineViewProps = {
    pass: !!mineParams?.pass, engine, extras: extraEngines, width: worldScenes(screens) * SCENE_W,
    opacity: patioLayers.layers.grid / 100, houses: mineHouses,
  }
  return (
    <main data-ghost-mode={ghostSession ? "" : undefined} data-patio-split={split ? "" : undefined} data-disable-text-selection className="fixed inset-0 overflow-hidden bg-[#05060c] text-[#dfe8df]" style={mainStyle}>
      <style>{`[data-patio-split] [data-patio-hidden], [data-ghost-mode] [data-patio-editor] { visibility: hidden !important; }`}</style>
      {/* the header's strip, behind the world: a press between its buttons is not a shot. The buttons themselves are
          in front of everything the world draws over the characters (front elements, the Grade de blocos' faces) */}
      <div aria-hidden="true" data-chicken-ignore className={cn("absolute inset-x-0 top-0 z-[120] h-14", !dock.top && "mobile:h-11")} style={headerTop} />
      <header data-pad-zone="header" className={cn("pointer-events-none @container absolute inset-x-0 top-0 z-[206] flex items-center gap-(--header-gap) bg-transparent px-4 py-2.5 [--header-gap:0.5rem] mobile:p-1 mobile:[--header-gap:0.25rem] [text-shadow:0_1px_3px_rgba(0,0,0,0.85)] [&>*]:pointer-events-auto", dock.top > 0 && "h-14 bg-[#05060c]")} style={{ "--city-neon": "var(--primary)", ...headerTop } as React.CSSProperties}>
        {/* on a phone or tablet (the mobile variant) the buttons are 4px apart, and 4px from the screen's edges */}
        {/* on a wide screen (the header's own width, so the docked Modo editor counts) two groups: left (Globo, Lobby,
            Playgrounds, Salvar, Editar, título) and right (Chat, Catálogo to Tela cheia) */}
        <div className="contents pointer-events-none! [&>*]:pointer-events-auto @min-[1100px]:flex @min-[1100px]:min-w-0 @min-[1100px]:flex-1 @min-[1100px]:basis-0 @min-[1100px]:items-center @min-[1100px]:gap-(--header-gap)">
        <button
          type="button"
          aria-label={t("Voltar ao globo")}
          aria-haspopup="dialog"
          aria-expanded={globeAsk}
          title={t("Voltar ao globo")}
          onClick={() => setGlobeAsk(v => !v)}
          className={cn("patio-header-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors hover:border-primary hover:text-white", globeAsk ? "border-primary text-white" : "border-white/15 text-[#b9c7b9]")}
        >
          <GlobeGridIcon maskId="patio-header" className="h-4 w-4" />
        </button>
        {/* the lobby switcher and the players */}
        <LobbySwitcher mode={lobby?.mode ?? "local"} status={net.status} browsers={net.info?.players.length ?? 0} roomId={net.info?.roomId ?? null} players={playersHere} open={hubTab === "lobby"} onToggle={() => { if (hubTab === "lobby") closeHub(); else setHubTab("lobby") }} onStatus={setToast} onSwitch={target => {
          // the other lobby's Pátio opens, and its room is the one joined
          setRoomInUrl(target.roomId)
          roomFor.current = target.patioId
          void leavePatioOnline()
          if ((patio?.id ?? "default") === target.patioId) void joinPatioOnline({ roomId: target.roomId, name: myName, chickens: localCount, looks: myLooks }).then(r => { if (!r.ok) setToast(r.reason) })
          else openPatioLobby(target.patioId === "default" ? null : target.patioId)
        }} />
        <button type="button" aria-label={t("Playgrounds")} aria-pressed={openOpen} title={t("Playgrounds")} onClick={() => setOpenOpen(v => !v)} className={cn("patio-header-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors hover:border-[#ffd166] hover:text-white", openOpen ? "border-[#ffd166] text-white" : "border-white/15 text-[#b9c7b9]")}>
          <FolderOpen className="h-4 w-4" />
        </button>
        <button type="button" aria-label={t("Salvar Pátio")} aria-pressed={saveOpen} title={patio?.dirty ? t("Salvar Pátio (há mudanças)") : t("Salvar Pátio")} onClick={() => setSaveOpen(v => !v)} className={cn("patio-header-btn relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors hover:border-[#ffd166] hover:text-white", saveOpen ? "border-[#ffd166] text-white" : "border-white/15 text-[#b9c7b9]")}>
          <Save className="h-4 w-4" />
          {patio?.dirty && <span aria-hidden="true" className={cn("absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full shadow-[1px_1px_0_rgba(0,0,0,0.3)]", pl.save.kind === "conflict" || pl.save.kind === "error" ? "bg-[#ff8a7a]" : "bg-[#ffd166]")} />}
        </button>
        <button
          type="button"
          aria-label={t("Modo editor")}
          aria-pressed={editing}
          title={access.canEdit ? t("Modo editor (=)") : t("Modo editor: este Pátio não é seu")}
          onClick={toggleEditor}
          className={cn("patio-header-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors hover:border-[#ffd166] hover:text-white", editing ? "border-[#ffd166] bg-[#ffd166]/15 text-white" : "border-white/15 text-[#b9c7b9]", !access.canEdit && "opacity-60")}
        >
          <Pencil className="h-4 w-4" />
        </button>
        {/* on a phone they go in the row that scrolls, just after the pencil (below) */}
        <div className="hidden sm:contents">{editShortcutButtons}</div>
        <h1 className="hidden min-w-0 items-baseline gap-1.5 whitespace-nowrap font-mono text-sm font-bold sm:flex">
          <span className="truncate" title={patioName}>{patioName}</span>
          {patio?.dirty && <span className="shrink-0 text-[11px] font-normal text-[#93a79a]"> {t("(não salvo)")}</span>}
        </h1>
        </div>
        {/* on a phone the buttons scroll sideways instead of pushing the avatar off screen */}
        <div className="ml-auto flex min-w-0 items-center gap-(--header-gap) overflow-x-auto pb-px pr-px -mb-px -mr-px [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden @min-[1100px]:contents @min-[1100px]:p-0 @min-[1100px]:m-0">
        <div className="contents [&>*]:shrink-0 [&>*]:pointer-events-auto @min-[1100px]:pointer-events-none! @min-[1100px]:flex @min-[1100px]:flex-1 @min-[1100px]:basis-0 @min-[1100px]:items-center @min-[1100px]:justify-end @min-[1100px]:gap-(--header-gap)">
        <div className="contents sm:hidden">{editShortcutButtons}</div>
        <ChickenChatButton open={chatOpen} onToggle={() => setChatOpen(v => !v)} />
        <button type="button" aria-label={t("Catálogo")} aria-pressed={catalogOpen} title={t("Catálogo: aliens, almas e pássaros")} onClick={() => { setCatalogOpen(v => !v); setItemsOpen(false); setSkillsOpen(false); setPqOpen(false); setScalesOpen(false) }} className={cn("patio-header-btn inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors hover:border-primary hover:text-white", catalogOpen ? "border-primary text-white" : "border-white/15 text-[#b9c7b9]")}>
          <BookOpen className="h-4 w-4" />
        </button>
        <button type="button" aria-label={t("Controles")} title={t("Controles")} onClick={() => setControlsOpen(v => !v)} className="patio-header-btn inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-[#b9c7b9] transition-colors hover:border-primary hover:text-white">
          <Gamepad2 className="h-4 w-4" />
        </button>
        <button type="button" aria-label={t("Ajustes")} aria-pressed={tuningOpen} title={t("Ajustes")} onClick={() => setTuningOpen(v => !v)} className={cn("patio-header-btn inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors hover:border-primary hover:text-white", tuningOpen ? "border-primary text-white" : "border-white/15 text-[#b9c7b9]")}>
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <VolumeButton />
        <RecordButton patio />
        <button type="button" aria-label={fullscreen ? t("Sair da tela cheia") : t("Tela cheia")} aria-pressed={fullscreen} title={fullscreen ? t("Sair da tela cheia") : t("Tela cheia")} onClick={toggleFullscreen} className={cn("patio-header-btn inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors hover:border-primary hover:text-white", fullscreen ? "border-primary text-white" : "border-white/15 text-[#b9c7b9]")}>
          {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
        </button>
        </div>
        </div>
      </header>
      {/* the FPS counter (Camadas → Contador de FPS) */}
      <FpsCounter />
      {/* the avatars: one per local player, at the right end of that player's inventory (drawn by the Parquinho).
          While a player's character is off the screen, the Parquinho moves their avatar to the screen's edge on that
          side and turns the arrow (the wrapper's first child) towards the character */}
      <div data-chicken-ignore className="pointer-events-none fixed z-[206] flex flex-col" style={{ top: INV_STACK.top + (invOffset?.y ?? 0), right: INV_STACK.right - (invOffset?.x ?? 0), gap: INV_STACK.rowGap }}>
        {[{ id: null as string | null, look: draft.look, name: meName ?? "Player 1", color: colors.p1 }, ...others.map(p => ({ id: p.id as string | null, look: p.look ?? draft.look, name: p.name, color: colors[p.id] ?? PLAYER_COLORS[0] }))].map(row => {
          const on = hubTab === "vestiario" && vestFor === row.id
          return (
            <div key={row.id ?? "me"} ref={el => { if (el) avatarEls.current.set(row.id ?? "p1", el); else avatarEls.current.delete(row.id ?? "p1") }} className="relative shrink-0" style={{ width: INV_STACK.size, height: INV_STACK.size }}>
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-0 w-0 opacity-0">
                <svg width="8" height="12" viewBox="0 0 8 12" className="absolute -top-1.5" style={{ left: INV_STACK.size / 2 + 1 }}><path d="M0 0L8 6L0 12Z" fill={row.color} /></svg>
              </span>
              <button type="button" aria-label={t("Vestiário · {name}", { name: row.name })} aria-pressed={on} title={t("Vestiário · {name}", { name: row.name })} onClick={() => { if (on) closeHub(); else openVestiario(row.id) }} className={cn("pointer-events-auto block h-full w-full overflow-hidden rounded-full border-[3px] bg-[#101713] transition-shadow", on && "ring-2 ring-white/80 ring-offset-1 ring-offset-black")} style={{ borderColor: row.color }}>
                <ChickenHeadIcon look={row.look} />
              </button>
            </div>
          )
        })}
      </div>
      {editHint && !access.canEdit && (
        <div role="dialog" aria-label={t("Sem permissão para editar")} className="fixed left-1/2 top-1/2 z-[330] w-[min(20rem,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[#ffd166]/50 bg-[#101713] p-4 text-center font-mono text-[11px] leading-relaxed text-[#dfe8df] shadow-lg [text-shadow:none]">
          <p className="font-bold text-white">{t("Este Pátio não é seu.")}</p>
          <p className="mt-1">{t("Crie um Pátio novo para poder editar, ou receba a permissão do dono deste pátio.")}</p>
          <div className="mt-3 flex justify-center gap-2">
            <button type="button" onClick={() => startNewPatio()} className="h-8 rounded-md border border-[#ffd166] bg-[#ffd166] px-3 font-bold text-[#05060c]">{t("Criar um Pátio novo")}</button>
            <button type="button" onClick={() => setEditHint(false)} className="h-8 rounded-md border border-white/20 px-3">{t("Fechar")}</button>
          </div>
        </div>
      )}
      {lookAsk && patio && mayEditHere && <PatioLookDialog settings={patio.layout.settings} onChange={settings => changeLayout({ ...patio.layout, settings })} onClose={() => setLookAsk(false)} />}
      {globeAsk && (
        <>
          {/* a press outside closes it, and is not a shot */}
          <div aria-hidden="true" data-chicken-ignore className="fixed inset-0 z-[329]" onClick={() => setGlobeAsk(false)} />
          <div role="dialog" aria-label={t("Back to the globe?")} className="fixed left-1/2 top-1/2 z-[330] w-[min(16rem,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-primary/50 bg-[#101713] p-4 text-center font-mono text-[11px] text-[#dfe8df] shadow-lg">
            <p className="text-sm font-bold text-white">{t("Back to the globe?")}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Link href="/" autoFocus className="inline-flex h-8 items-center rounded-md border border-primary bg-primary px-4 font-bold text-[#05060c]">{t("Sim")}</Link>
              <button type="button" onClick={() => setGlobeAsk(false)} className="h-8 rounded-md border border-white/20 px-4">{t("Não")}</button>
            </div>
          </div>
        </>
      )}
      {toast && (
        <div role="status" className="pointer-events-none fixed left-1/2 top-16 z-[330] max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg border border-amber-300/40 bg-black/80 px-4 py-2 text-center font-mono text-xs text-amber-100 backdrop-blur animate-in fade-in">
          {toast}
        </div>
      )}


      {/* the world (ground included) is in fixed units: the same size on every screen, only the crop changes */}
      <RoomCamera.Provider value={split ? "p1" : null}>
        <SceneryLayer worldRef={worldRef} off={editing} />
        <ParquinhoWorld {...worldProps} worldRef={worldRef} />
        <MineGridLayer {...mineViewProps} worldRef={worldRef} />
      </RoomCamera.Provider>
      <ChickenLayer dropIn={false} fixedScale controlsFront recording={ghostSession} onEngine={setEngine} groundHeight={groundHeight} controlsBottom={controlsBottom} chickEngines={chickEngines} chickKey={patio ? patio.id ?? "default" : null} />
      <CurtainCall engine={engine} patioId={patio?.id ?? null} startX={spawnX} />
      <ChickenPortal engine={engine} id={spawn === entry ? "patio" : "patio-exit"} href="/" world={portalWorld} look={entry.params.portalLook} label={msg("Back to the globe?")} enabled={!editing} visible={editing || houseRoomsStore.shows(entryRoom)} actors={() => roomActors(engine, extraEngines.current, entryRoom)} birth={spawn === entry ? takeBirth : undefined} closeAfterSpawn holdOpen={editing} startClosed={spawn !== entry} />
      {/* the Portais de nascimento: the same ring, leading nowhere; the one drawn for this visit is where they arrive.
          Every one of these rings closes once the chickens came out of it (back to the globe: the Globe button) */}
      {spawnPortals.slice(1).map(el => <ChickenPortal key={el.id} look={el.params.portalLook} engine={engine} id={el === spawn ? "patio" : el.id} href="/" world={{ host: worldRef, x: el.x + el.w / 2, groundY: el.y + el.h - 6, d: el.w, room: spawnRooms.get(el.id), z: spawnRooms.get(el.id) ? ROOM_PORTAL_Z : undefined }} visible={editing || houseRoomsStore.shows(spawnRooms.get(el.id))} enabled={false} actors={patioActors} birth={el === spawn ? takeBirth : undefined} closeAfterSpawn holdOpen={editing} startClosed={el !== spawn} />)}
      <PatioPortals engine={engine} extras={extraEngines} worldRef={worldRef} elements={patio?.layout.elements ?? NO_ELEMENTS} screens={screens} editing={editing} onTravel={travelThroughPortal} />
      <HouseDoors engine={engine} extras={extraEngines} elements={patio?.layout.elements ?? NO_ELEMENTS} screens={screens} editing={editing} />
      <LocalChickens players={others} lead={engine} groundHeight={groundHeight} engines={extraEngines} />
      {mode === "online" && <OnlineChickens own={() => (engine ? [engine, ...others.map(p => extraEngines.current.get(p.id)).filter((e): e is ChickenEngine => !!e)] : [])} groundHeight={groundHeight} onSpeakers={setSpeakers} chicks={chickEngines} netChicks={netChicks} netPlayers={netPlayers} />}
      <ParquinhoPlay engine={engine} settings={pqWorld} worldTop={worldTop} worldRef={worldRef} groundHeight={groundHeight} edgePad={edgePad} lifted={lifted} spawnX={spawnX} fgRef={fgRef} devices={myDevices} extras={extraEngines} bots={playerBots} chicks={chickEngines} netChicks={netChicks} netPlayers={netPlayers} colors={colors} names={playerNames} looks={playerLooks} avatars={avatarEls} elements={gameElements} ghostCatalog={patio?.layout.ghosts} ghostSession={ghostSession} trainingSpawns={trainingSpawns} equipRequest={isAdmin ? equipRequest : undefined} inventoryLimit={patioInventoryLimit(patio?.layout.settings)} noteLoad={patioNoteLoad(patio?.layout.settings)} noteForces={patioNoteForces(patio?.layout.settings)} sceneZones={patio?.layout.settings?.sceneZones} sceneEdges={patio?.layout.settings?.sceneEdges} sceneMusic={patioSceneMusic(patio?.layout.settings)} scaleFan={patioLayers.layers.scale / 100} scaleFanSize={patioLayers.layers.scaleSize} scaleFanFade={patioLayers.layers.scaleFade / 100} scaleFanLines={patioLayers.layers.scaleLines / 100} scaleKeep={patioLayers.layers.scaleKeep} hitboxes={patioLayers.layers.hitboxes} stageDebug={patioLayers.layers.stageDebug} patioKey={patio ? patio.id ?? "default" : null} zoomRange={patioZoom(patio?.layout.settings)} itemGlow={patioItemGlow(patio?.layout.settings)} piksRewards={patioPiks(patio?.layout.settings)} pvp={patioPvp(patio?.layout.settings)} palette={patio?.layout.settings?.palette} patioEditing={editing} onMatchMove={matchMove} splitViews={splitViews} splitPlayers={splitPlayers} onSplit={setSplitViewers} />
      {/* the trees in front of her (half see-through) */}
      <RoomCamera.Provider value={split ? "p1" : null}>
        <ParquinhoForeground {...foregroundProps} fgRef={fgRef} />
      </RoomCamera.Provider>
      <Fireflies fireflies={patioFireflies(patio?.layout.settings)} editing={editing} />
      <WeatherFront />
      {(editorOn || editActive || zonesOpen) && patio && access.canEdit && <PatioEditor palette={editorOn} tab={editorTab} onTab={setEditorTab} zonesPopup={zonesOpen} onZonesPopup={on => { if (on) setZonesOpen(true); else closeZones() }} ghostSession={!!ghostSession} onGhostSession={startGhostSession} layout={patio.layout} screens={screens} onChange={changeLayout} onClose={() => setEditorOn(false)} active={editActive} onActive={setEditActive} onSpawnEnemy={(kind, x, y) => trainingSpawns.current.push({ kind, x, y })}
        me={meId ?? deviceId()} signedIn={!!meId} soundLayer={patioLayers.layers.zones / 100} onSoundLayer={() => patioLayers.set({ zones: patioLayers.layers.zones ? 0 : 33 })}
        onSoundLevel={zones => { zonesLit.current = false; patioLayers.set({ zones }) }} shortcuts={editorTabs} />}
      {/* the "Zonas sonoras" layer outside the editor: only shown, the tags do not change anything */}
      {patioLayers.layers.zones > 0 && !(editing && patio && access.canEdit) && (
        <MusicZonesLayer {...zonesViewProps}
          onSlam={patio && access.canEdit ? (scene, zone) => {
            const settings = { ...patio.layout.settings, sceneZones: withSceneZone(patio.layout.settings?.sceneZones, scene, zone) }
            if (!settings.sceneZones) delete settings.sceneZones
            changeLayout({ ...patio.layout, settings })
          } : undefined}
          onFall={patio && access.canEdit ? changes => {
            const next = new Map(changes.map(c => [c.el.id, c.zone]))
            changeLayout({ ...patio.layout, elements: patio.layout.elements.map(e => (next.has(e.id) ? { ...e, params: { ...e.params, zone: next.get(e.id)! } } : e)) })
          } : undefined} />
      )}
      {splitViewers.map(viewer => (
        <RoomCamera.Provider key={viewer} value={viewer}>
          <PatioSplitView views={splitViews} viewer={viewer}>
            {world => <>
              <ParquinhoWorld {...worldProps} worldRef={world} secondary />
              <MineGridLayer {...mineViewProps} worldRef={world} player={viewer} />
              <ParquinhoForeground {...foregroundProps} />
              {patioLayers.layers.zones > 0 && <MusicZonesLayer {...zonesViewProps} />}
              <Fireflies fireflies={patioFireflies(patio?.layout.settings)} />
              <WeatherFront />
            </>}
          </PatioSplitView>
        </RoomCamera.Provider>
      ))}
      {/* a match of a Mesa de chickenchess, over the Pátio */}
      <PatioChess names={playerNames} looks={playerLooks} />
      {/* what a phase of the campaign gives, one prize at a time */}
      <PhasePrizes />
      {/* an Ativador de grid: the count before its grid and the flash of its options */}
      <MineActivatorOverlay saved={savedGrid} world={{ width: screens * SCENE_W, top: worldTop, ground: WORLD_GROUND_Y }} />
      <ChickenChat players={chatPlayers} open={chatOpen} onOpenChange={setChatOpen} bottom={groundHeight + 12} myName={me?.name} />
      {saveOpen && patio && (
        <PatioSavePanel
          patio={patio} remote={pl.remote} save={pl.save} canEdit={access.canEdit} canRename={canRename} renameHint={renameHint} isAccount={isAccount}
          onSave={() => void pl.saveNow()} onRename={pl.rename} onFavorite={on => void pl.favorite(on)} onResolve={c => void pl.resolveConflict(c)}
          onPerson={setPerson} onLogin={online.openLogin} onClose={() => setSaveOpen(false)}
        />
      )}
      {openOpen && (
        <PatioOpenPanel
          currentId={patio?.id ?? null} me={meId} isAdmin={isAdmin} isAccount={isAccount}
          onOpen={switchLobby} onNew={startNewPatio} onLogin={online.openLogin}
          onDeleted={async id => { if (id === patio?.id) await switchLobby(null, false); forgetPatio(id) }}
          onFavoriteCurrent={pl.favorite} refreshKey={listRefresh}
          onGlobe={() => setGlobeAsk(v => !v)} globeOpen={globeAsk}
          onClose={() => setOpenOpen(false)}
        />
      )}
      {layersOpen && <LayersPanel {...patioLayers} onSave={saveLayers} onClose={() => setLayersOpen(false)} />}
      {mineParams && <MineRoundEnd players={[{ id: "p1", name: meName ?? "Player 1", color: colors.p1 }, ...others.map(p => ({ id: p.id as string, name: p.name, color: colors[p.id] ?? PLAYER_COLORS[0] })), ...mineNetPlayers]} onReset={canResetGrid ? mine.reset : undefined} />}
      {settingsOpen && patio && <PatioSettingsPanel layout={patio.layout} screens={screens} canEdit={access.canEdit} onChange={changeLayout} onClose={() => setSettingsOpen(false)} />}
      {gridOpen && patio && <MineGridPanel layout={patio.layout} canEdit={access.canEdit} canGrid={canGrid} onResetGrid={mineParams && canResetGrid ? mine.reset : undefined} onChange={changeLayout} onClose={() => setGridOpen(false)} />}
      {person && <PatioPersonPanel key={person.userId} person={person} onClose={() => setPerson(null)} />}
      {itemsOpen && <ItemsPanel onEquip={equipSelected} onClose={() => setItemsOpen(false)} />}
      {skillsOpen && <SkillsPanel onClose={() => setSkillsOpen(false)} />}
      {scalesOpen && <ScalesPanel onClose={() => setScalesOpen(false)} />}
      {catalogOpen && <CatalogPanel onClose={() => setCatalogOpen(false)} onAlienDrop={patio && access.canEdit ? (v, cx, cy) => {
        // an alien's card let go over the Pátio: that variation comes there, centred on the pointer (y: its foot)
        const p = screenToWorld(cx, cy)
        trainingSpawns.current.push({ kind: "alien", x: p.x, y: p.y + variantSize(v).h / 2, variant: v.id })
      } : undefined} />}
      {botsOpen && <BotsPanel onClose={() => setBotsOpen(false)} />}
      {jukeboxOpen && <JukeboxPanel onClose={() => setJukeboxOpen(false)} />}
      {midiOpen && <MidiPanel onClose={() => setMidiOpen(false)} />}
      {editingSong && <SongEditorPanel key={editingSong} songId={editingSong} onClose={() => setEditingSong(null)} />}
      {pqOpen && cameraPanel}
      {/* Ajustes: the universal ones (the same for every character); saved in this browser, the admin's go with the camera's defaults */}
      {tuningOpen && (
        <FloatingPanel id="patio-tuning" aria-label={t("Ajustes")} initial={(vw, vh) => { const w = Math.min(320, vw - 24); return { x: vw - w - 12, y: 64, w, h: Math.min(320, vh - 80) } }} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
          <div data-drag-handle className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-4">
            <h2 className="flex-1 text-sm text-white">{t("Ajustes")}</h2>
            <button type="button" aria-label={t("Fechar")} onClick={() => setTuningOpen(false)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-field overflow-y-auto px-4 pb-4">
            <label className="flex items-center justify-between gap-3 text-xs">
              <span className={cn("flex items-center gap-1", pqReset("splitScreen").changed && "text-amber-300")}>
                {pqReset("splitScreen").changed && <ResetArrow label={t("Tela dividida dinâmica")} onReset={pqReset("splitScreen").onReset} />}
                {t("Tela dividida dinâmica")}
              </span>
              <input type="checkbox" checked={pq.splitScreen} disabled={tuningLocked()} onChange={e => setPqValue("splitScreen", e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs"><span>{t("Notas no ritmo (quantizar)")}</span><input type="checkbox" checked={pq.quantize} onChange={e => setPqValue("quantize", e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" /></label>
            <div className="flex flex-col gap-1.5 text-xs">
              <span>{t("Tambores e pentes")}</span>
              <label className="flex items-center justify-between gap-3 pl-3 text-[#b9c7b9]"><span>{t("Em volta")}</span><input type="checkbox" checked={pq.ammoAround} onChange={e => setPqValue("ammoAround", e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" /></label>
              <label className="flex items-center justify-between gap-3 pl-3 text-[#b9c7b9]"><span>{t("Na mira")}</span><input type="checkbox" checked={pq.ammoHud} onChange={e => setPqValue("ammoHud", e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" /></label>
            </div>
            <label className="flex items-center justify-between gap-3 text-xs" title={t("A linha de estado no rodapé, o que o estado do boneco muda no instrumento, os nomes das cenas e as linhas dos telhados que são plataformas")}><span>{t("Debug")}</span><input type="checkbox" checked={pq.debug} onChange={e => setPqValue("debug", e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" /></label>
            <DrawingField rowClassName="flex items-center justify-between gap-3 text-xs" selectClassName="rounded-md border border-white/15 bg-[#0c120f] px-2 py-1 text-xs text-[#dfe8df]" />
            <fieldset className="grid gap-field border-t border-white/10 pt-2">
              <legend className="pr-2 text-[11px] text-[#93a79a]">{t("Gravação de vídeo")}</legend>
              <RecordingFields patio rowClassName="flex items-center justify-between gap-3"
                selectClassName="rounded-md border border-white/15 bg-[#0c120f] px-2 py-1 text-xs text-[#dfe8df]"
                checkboxClassName="h-5 w-5 accent-[var(--primary)]" />
            </fieldset>
            <SaveToGameButton part="camera" save={() => saveDefaultTuning(pq)} className="justify-end"
              onRevert={() => {
                resetRecordingPreferences()
                setPq(prev => {
                  const { debug, quantize, splitScreen, ammoAround, ammoHud } = DEFAULT_PARQUINHO
                  const next = { ...prev, debug, quantize, splitScreen, ammoAround, ammoHud }
                  saveParquinho(next)
                  return next
                })
              }} />
          </div>
        </FloatingPanel>
      )}
      <ChickenControlsPanel open={controlsOpen} onOpenChange={setControlsOpen} editLayout />

      {/* the confirmation of the central configuration's Salvar no game (Personagem and the Vestiário's Hit-area) */}
      {saveConfirmation}
      {hubTab && lobby && (
        <PlayersPanel
          tab={hubTab}
          onTab={setHubTab}
          lobby={shownLobby ?? lobby}
          link={patioInviteLink(patioLinkId, net.status === "online" ? net.info?.roomId ?? null : null, window.location.origin)}
          seats={net.status === "online" && net.info ? { used: net.info.players.length, max: LOBBY_MAX } : null}
          connecting={mode === "online" && net.status !== "online"}
          onPublic={on => setNetPublic(on)}
          devices={devices}
          meName={meName}
          meLook={draft.look}
          onGlobe={() => setGlobeAsk(v => !v)}
          globeOpen={globeAsk}
          onClose={closeHub}
          onMode={setMode}
          onAdd={addPlayer}
          onAddBot={addBot}
          onBot={id => changeLobby(s => cycleBot(s, id))}
          onBotLevel={id => changeLobby(s => cycleBotLevel(s, id))}
          onBotEditor={() => setBotsOpen(v => !v)}
          friends={vestFriends}
          profile={vestProfile}
          vest={vestPlayer?.look
            ? { key: vestPlayer.id, look: vestPlayer.look, savedLook: vestPlayer.look, onChange: (look: ChickenLook) => changeLobby(s => setPlayerLook(s, vestPlayer.id, look)), admin: isAdmin, editor: bodyEdit }
            : { key: "me", look: draft.look, savedLook: saved.config.look, onChange: look => update(c => { c.look = look }, "look"), admin: isAdmin, editor: bodyEdit }}
          onRemove={removeFromLobby}
          onAssign={(d, id) => changeLobby(s => assignDevice(s, d, id))}
          onEditor={editorInLobby}
          onRename={(id, name) => changeLobby(s => renameLocalPlayer(s, id, name))}
          onAvatar={id => openVestiario(id)}
        />
      )}


      {panelOpen && characterPanel}
      {/* while the Pátio opening is still coming from the database: nothing of the world shows (use-patio-lobby.ts) */}
      {!patio && (
        <div role="status" className="fixed inset-0 z-[900] flex items-center justify-center bg-[#05060c] font-mono text-xs text-[#8a9a8a]">
          Carregando…
        </div>
      )}
    </main>
  )
}

function Group({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: (open: boolean) => void; children: React.ReactNode }) {
  const t = useT()
  return (
    <PatioDisclosure title={t(title)} open={open} onToggle={onToggle}>
      <div className="grid gap-field px-4 pb-4">{children}</div>
    </PatioDisclosure>
  )
}

// a change of the central configuration in words: the setting's label, Pig's and Ken's factors, the look's parts
const PARAM_LABEL: Record<string, string> = Object.fromEntries(CHICKEN_PARAM_META.map(m => [m.key, m.label]))
const PARAM_GROUP: Record<string, string> = Object.fromEntries(CHICKEN_PARAM_META.map(m => [m.key, m.group]))
const paramLabel = (k: string) => isClassBool(k) && PARAM_GROUP[k] ? `${tr(PARAM_GROUP[k])} › ${tr(PARAM_LABEL[k] ?? k)}` : tr(PARAM_LABEL[k] ?? k)
function chickenChangeLabel([part, a, b, c, d]: string[]) {
  if (part === "params") return paramLabel(a)
  if (part === "classes") return `${tr(CLASS_NAME[a as ClassId] ?? a)} › ${isClassCount(b) || isClassBool(b) ? paramLabel(b) : tr("{label} (fator)", { label: paramLabel(c) })}`
  if (part === "look") {
    const slot = ACCESSORY_SLOTS.find(key => key === a)
    return `${tr("Visual")} › ${slot ? tr(ACCESSORY_LABEL[slot]) : a}`
  }
  if (part === "enemyVisuals") return `${tr("Inimigos")} › ${tr(ENEMY_VISUALS[a as keyof typeof ENEMY_VISUALS].label)}`
  if (part === "headGear") {
    const kind = (["helmet", "hat", "glasses"] as const).find(k => a.startsWith(k))
    return [tr("Acessórios"), ...(kind ? [tr(GEAR_KIND_LABEL[kind])] : []), tr(HEAD_GEAR[a as keyof HeadGearSettings].label)].join(" › ")
  }
  if (part === "lookUp") {
    const field = b === "angle" ? tr("Ângulo") : tr("Eixo") + " " + b.toUpperCase()
    return `${tr("Boneco")} › ${a === "hum" ? tr("Humanoide") : tr(FRAME_LABEL[a as FrameClass])} › ${tr("Olhar para cima")} › ${field}`
  }
  if (part === "frames") {
    const key = (k: string) => tr(FRAME_KEYS.find(f => f.key === k)?.label ?? k)
    return b === "poses" ? `${tr("Hit-area")} › ${tr(FRAME_LABEL[a as FrameClass] ?? a)} › ${c ? tr(POSE_LABEL[c as FramePose] ?? c) : "poses"}${d ? ` › ${key(d)}` : ""}` : `${tr("Hit-area")} › ${tr(FRAME_LABEL[a as FrameClass] ?? a)} › ${tr(POSE_LABEL.stand)} › ${key(b)}`
  }
  if (part === "humanoid") {
    const key = (keys: { key: string; label: string }[], k: string) => tr(keys.find(f => f.key === k)?.label ?? k)
    const head = tr("Humanoide")
    if (a === "skel") return `${head} › ${tr(HUMAN_SKEL_LABEL[b as HumanSkelId] ?? b)} › ${key(HUMAN_SKEL_KEYS, c)}`
    if (a === "gaits") return `${head} › ${tr(HUMAN_GAIT_LABEL[b as HumanGaitId] ?? b)} › ${key(HUMAN_GAIT_KEYS, c)}`
    if (a === "faces") return `${head} › ${tr(HUMAN_CUE_LABEL[b as HumanCue] ?? b)} › ${c === "mood" ? tr("Humor") : c === "talk" ? tr("Boca") : tr("Fica (s)")}`
    if (a === "feel") return `${head} › ${key(HUMAN_FEEL_KEYS, b)}`
  }
  return [part, a, b, c].filter(Boolean).join(" › ")
}

// a row of the Personagem panel: the chicken's value, then Pig's, Ken's, the people's and the Filhote's
const ROW = "grid grid-cols-[minmax(0,1fr)_40px_40px_40px_40px] items-center gap-2"
const CLASS_NAME: Record<ClassId, string> = { pig: "Pig", fox: "Ken", human: "Hum", chick: msg("Kids") }

function ParamRow({ meta, draft, saved, onChange, onClass, onResetRow }: { meta: ChickenParamMeta; draft: ChickenConfig; saved: ChickenConfig; onChange: (key: ChickenParamKey, value: unknown) => void; onClass: (id: ClassId, key: ChickenParamKey, value: number | boolean) => void; onResetRow: (key: ChickenParamKey) => void }) {
  const t = useT()
  const value = draft.params[meta.key] ?? defaultChickenConfig().params[meta.key]
  const changed = value !== (saved.params[meta.key] ?? defaultChickenConfig().params[meta.key])
  // the row (the chicken's value and Pig's, Ken's and the Kids' cells) off the game's: the small reset in front
  const rowChanged = changed || CLASS_IDS.some(id => classValue(draft, id, meta.key) !== classValue(saved, id, meta.key))
  const arrow = rowChanged && <ResetArrow label={t(meta.label)} onReset={() => onResetRow(meta.key)} />
  if (meta.type === "bool") {
    if (isClassBool(meta.key)) {
      return (
        <div className={ROW} title={meta.hint ? t(meta.hint) : undefined}>
          <label className={cn("flex items-center justify-between gap-3", changed && "text-amber-300")}>
            <span className="flex min-w-0 items-center gap-1">{arrow}<CombinationLabel meta={meta} /></span>
            <input type="checkbox" aria-label={`${t(meta.label)}: Chi`} title={`${t(meta.label)}: Chi`} checked={!!value} onChange={e => onChange(meta.key, e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
          </label>
          {CLASS_IDS.map(id => <ClassCell key={id} id={id} meta={meta} draft={draft} saved={saved} onClass={onClass} />)}
        </div>
      )
    }
    return (
      <label className={ROW} title={meta.hint ? t(meta.hint) : undefined}>
        <span className={cn("flex items-center justify-between gap-3", changed && "text-amber-300")}><span className="flex min-w-0 items-center gap-1">{arrow}<CombinationLabel meta={meta} /></span><input type="checkbox" checked={!!value} onChange={e => onChange(meta.key, e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" /></span>
      </label>
    )
  }
  if (meta.type === "select") {
    return (
      <label className={ROW}>
        <span className="flex min-w-0 items-center justify-between gap-3">
          <span className={cn("flex min-w-0 items-center gap-1", changed && "text-amber-300")}>{arrow}<CombinationLabel meta={meta} /></span>
          <StepSelect value={String(value)} onChange={e => onChange(meta.key, e.target.value)} className="h-8 w-36 shrink-0 rounded-md border border-white/15 bg-[#0b110e] px-2">
            <option value="">{t("sem som")}</option>
            <option value="all">{t("sorteio")}</option>
            {CHICKEN_SOUND_TYPES.map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}
          </StepSelect>
        </span>
      </label>
    )
  }
  const n = value as number
  return (
    <div className={ROW}>
      <PatioRange label={<CombinationLabel meta={meta} />} name={t(meta.label)} min={meta.min} max={meta.max} step={meta.step}
        value={n} display={`${fmt(n, meta.step)}${meta.unit ? ` ${t(meta.unit)}` : ""}`} hint={meta.hint ? t(meta.hint) : undefined} changed={changed} resettable={rowChanged}
        onChange={value => onChange(meta.key, value)} onReset={() => onResetRow(meta.key)} />
      {CLASS_IDS.map(id => <ClassCell key={id} id={id} meta={meta} draft={draft} saved={saved} onClass={onClass} />)}
    </div>
  )
}

// a class's value of a param in a configuration: its count, toggle or factor (undefined: the class has none for it)
function classValue(c: ChickenConfig, id: ClassId, key: ChickenParamKey): number | boolean | undefined {
  const cls = c.classes?.[id] ?? defaultClasses()[id]
  if (isClassCount(key)) return cls[key] ?? defaultClasses()[id][key]
  if (isClassBool(key)) return cls[key] ?? defaultClasses()[id][key]
  return CLASS_FACTOR_KEYS.includes(key as (typeof CLASS_FACTOR_KEYS)[number]) ? cls.factors[key as (typeof CLASS_FACTOR_KEYS)[number]] : undefined
}

// Pig's, Ken's, Hum's and Kids' cell: a knob with the factor over the chicken's value; counts are numbers and ability toggles are checkboxes
function ClassCell({ id, meta, draft, saved, onClass }: { id: ClassId; meta: ChickenParamMeta; draft: ChickenConfig; saved: ChickenConfig; onClass: (id: ClassId, key: ChickenParamKey, value: number | boolean) => void }) {
  const t = useT()
  const name = `${t(meta.label)}: ${t(CLASS_NAME[id])}`
  // (a draft kept from before the classes were saved with it has none)
  const now = draft.classes?.[id] ?? defaultClasses()[id], before = saved.classes?.[id] ?? defaultClasses()[id]
  if (isClassBool(meta.key)) {
    const v = now[meta.key] ?? defaultClasses()[id][meta.key], was = before[meta.key] ?? defaultClasses()[id][meta.key]
    return (
      <span className="flex justify-center">
        <input type="checkbox" aria-label={name} title={name} checked={!!v}
          onChange={e => onClass(id, meta.key, e.target.checked)}
          className={cn("h-5 w-5 accent-[var(--primary)]", v !== was && "ring-2 ring-amber-300/80 ring-offset-1 ring-offset-[#101713] rounded-sm")} />
      </span>
    )
  }
  if (isClassCount(meta.key)) {
    const max = CLASS_COUNT_MAX[meta.key], v = now[meta.key] ?? defaultClasses()[id][meta.key], was = before[meta.key] ?? defaultClasses()[id][meta.key]
    return <input type="number" aria-label={name} title={name} min={0} max={max} step={1} value={v}
      onChange={e => { const x = Math.round(Number(e.target.value)); if (Number.isFinite(x)) onClass(id, meta.key, Math.max(0, Math.min(max, x))) }}
      onDoubleClick={() => onClass(id, meta.key, was)}
      className={cn("h-10 w-10 rounded-md border border-white/15 bg-[#0b110e] text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none", v !== was && "text-amber-300")} />
  }
  const key = meta.key as (typeof CLASS_FACTOR_KEYS)[number]
  if (!CLASS_FACTOR_KEYS.includes(key)) return <span />
  const f = now.factors[key], was = before.factors[key]
  return (
    <div onDoubleClick={() => onClass(id, meta.key, was)}>
      <Knob value={f} min={0} max={CLASS_FACTOR_MAX} step={0.01} logarithmic label={name} ariaLabel={t("{name} (× o valor da galinha)", { name })} hideLabel
        formatValue={x => `${Math.round(x * 100) / 100}`} accentColor={f !== was ? "#fcd34d" : undefined} onChange={x => onClass(id, meta.key, x)} />
    </div>
  )
}

function PqRange({ label, unit, min, max, step, value, onChange, hint, format, changed, onReset }: { label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; hint?: string; format?: (v: number) => string; changed?: boolean; onReset?: () => void }) {
  return <PatioRange label={label} min={min} max={max} step={step} value={value} onChange={onChange} hint={hint} changed={changed} onReset={onReset}
    display={format ? format(value) : `${value}${unit ? ` ${unit}` : ""}`} />
}
