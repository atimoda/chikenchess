'use client'
import { stableHtml } from '@/lib/utils'
import { METER_IDS, meterLabel } from '@/lib/music/meter'
import { Knob } from './knob'
import { PiecePalette, type PalettePiece } from './creative/piece-palette'
import { InstrumentParameters, paramsSection } from './creative/instrument-parameters'
import { useParamsScope } from '@/hooks/use-params-scope'
import { NoteParamsHostContext, type NoteParamsSelection } from './music-note-params'
import { MusicPerformanceControls } from './music-performance-controls'
import { InfoTip, HelpLabel } from './info-tip'
import { MusicBpmRamp, MusicHarmonyReadout, MusicPendingTransitions } from './music-transition-view'

import Link from 'next/link'
import { MusicReactionEditor, ReactionScopeSwitch, type ReactionScope } from './music-reaction-editor'
import type { ReactionContext } from '@/lib/music/reactions'
import { createRef, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Color, Square } from 'chess.js'
import { InvitedStudy, MatchPanel, StudyStatus, boardShape } from './creative/match-panel'
import { useCreativeBot } from '@/hooks/use-creative-bot'
import { invitedStudy, useCreativeRoom } from '@/hooks/use-creative-room'
import { editedPosition, opposite, orientationFor, playStudyMove, resizeStudy, STANDARD, studyFen, studyGame, studySquare } from '@/lib/creative-match'
import type { BotKind, BotLevel } from '@/lib/chess-bots'
import { toast } from 'sonner'
import { ArrowLeft, Database, Dice5, Download, Pause, Pencil, Play, Power, Save, Upload } from 'lucide-react'
import { ChessgroundBoard, PiecesSVG, type AnalysisArrow } from './chessground-board'
import { BoardResizeHandles } from './board-resize-handles'
import { BOARD_CARDS_RESIZE_RATIO, powerCardsResizeLimits, useBoardResize } from '@/hooks/use-board-resize'
import { useBoardPan } from '@/hooks/use-board-pan'
import { useCreativeAnalysis } from '@/hooks/use-creative-analysis'
import { connectRects, squareRect, type WidgetConnection } from '@/hooks/use-game-widget-layout'
import { arrowsForAnalysis } from '@/lib/analysis-arrows'
import { PowerCardHand, type PowerCardAction, type PowerCardKind } from './power-card-hand'
import { GameWidgetConnections } from './game-presentation'
import { CreativeWidget, type CreativeWidgetSize } from './creative/creative-widget'
import { useCreativeMusic } from '@/hooks/use-creative-music'
import { identifyPitchCollection } from '@/lib/music/scales'
import { CREATIVE_STORAGE, ROOTS, SCALES, SCALE_LABELS, SOUNDS, createCreativeSession, createDusseldorfSession, creativeBoardPieces, creativeSnapshot, mapCreativeBoardPieces, moveCreativePiece, parseCreativeSession, placeCreativePiece, removeCreativePiece, resetCreativePositions, updateCreativeArrangement, type CreativeSession } from '@/lib/music/creative'
import { validateMusicSnapshot } from '@/lib/music/runtime'
import { DEFAULT_KIT_GROUPS, EDITABLE_CITY_KITS, KIT_LIBRARY_STORAGE, cityKitStorageKey, defaultCityKit, loadCityKit, prepareCityKitForCreative, resetLegacyMusicStorage, updateKitLibrary } from '@/lib/music/city-kits'
import { cities, getCityById } from '@/lib/cities-data'
import { STYLE_REVISION } from '@/lib/music/styled-kits'
import { HARMONY_PLANS, type HarmonyPlanId } from '@/lib/music/harmony'
import { createRandomCityKit } from '@/lib/music/random-kit'
import { listRemoteKits, loadRemoteKit, remoteKitError, saveRemoteKit, watchCreativeAccount, type CreativeAccount, type RemoteKitEntry } from '@/lib/online/creative-kits'
import { saveOfficialCityKit } from '@/lib/admin/official-kit-client'
import { ensureCityKits } from '@/lib/music/city-kit-store'
import { SampleSourceControls } from './music-lab-controls'
import { MusicTransportReadout, MusicVoiceReadout, MusicVoiceBadge } from './music-playback'
import { MusicSongPanel, type SongPanelLink } from './music-song-panel'
import { VersionChangelog } from './version-changelog'
import { GamePreferences } from './game-preferences'
import { RecordButton } from './record-button'
import styles from './creative-studio.module.css'
import { duckSourceOptions } from '@/lib/music/sound-design'
import LEGACY_KITS from '@/data/music/legacy-kits.json'
import { msg, t as tr, tx, useLocale } from '@/lib/i18n'

const pieceNames = { p: msg('Pawn'), n: msg('Knight'), b: msg('Bishop'), r: msg('Rook'), q: msg('Queen'), k: msg('King') }
const MOUTH_BREATHER_KIT = 'builtin:mouth-breather'
const DUSSELDORF_ORIGINAL_KIT = 'builtin:dusseldorf-original'
const DEFAULT_KIT_PREFIX = 'default:'
/** The stage of the draft kept in this browser. */
function draftCityId(): string | null {
  try { return (JSON.parse(localStorage.getItem(CREATIVE_STORAGE) ?? 'null') as { cityId?: string } | null)?.cityId ?? null } catch { return null }
}
// Electronic World kits as they were before the 26/10 revision, for history; no city link.
const LEGACY_KIT_PREFIX = 'legacy:'
const USER_KIT_PREFIX = 'user:'
type Instrument = CreativeSession['instruments'][string]
type Effects = CreativeSession['effects'][string]
type Mapping = CreativeSession['mappings'][string]

function messageOf(error: unknown) {
  if (error && typeof error === 'object' && 'issues' in error && Array.isArray(error.issues)) {
    return error.issues.slice(0, 2).map((issue: { message: string; path: string[] }) => `${issue.path.join('.')}: ${issue.message}`).join(' ')
  }
  return error instanceof Error ? tr(error.message) : tr('Could not load the configuration.')
}


// Routine feedback expires. Data-preservation warnings require acknowledgement.
// A new id each time: reusing the id of a toast that is already leaving would lose the new message.
let noticeId = 0
const dismissNotice = () => { toast.dismiss(`creative-notice-${noticeId}`) }
function setNotice(message: string, requiresAcknowledgement = false) {
  dismissNotice()
  toast(message, { id: `creative-notice-${++noticeId}`, duration: requiresAcknowledgement ? Infinity : 3000, closeButton: requiresAcknowledgement })
}

// What "unsaved changes" compares: which pieces are switched on is a listening choice, not a kit edit.
function kitFingerprint(kit: CreativeSession) {
  return JSON.stringify({ ...kit, pieces: kit.pieces.map(({ active: _active, ...piece }) => piece), extras: kit.extras?.map(({ active: _active, ...piece }) => piece) })
}

type CreativeWidgetId = 'match' | 'kit' | 'transport' | 'reactions' | 'code' | 'instrument' | 'source' | 'band'
// Left column works on the kit and the session; right column on the selected piece.
// `piece` widgets draw their line to the selected piece, the others to the board.
const CREATIVE_WIDGETS: { id: CreativeWidgetId; title: string; side: 'left' | 'right'; width: number; on: boolean; link: 'board' | 'piece'; autoHeight?: number }[] = [
  { id: 'match', title: msg('Partida'), side: 'right', width: 380, on: true, link: 'board', autoHeight: 226 },
  { id: 'kit', title: msg('Creative kit'), side: 'left', width: 380, on: true, link: 'board', autoHeight: 280 },
  { id: 'transport', title: msg('Transport'), side: 'left', width: 420, on: true, link: 'board' },
  { id: 'reactions', title: msg('States & Events'), side: 'left', width: 420, on: false, link: 'board' },
  { id: 'code', title: msg('Strudel code'), side: 'left', width: 420, on: false, link: 'board' },
  { id: 'instrument', title: msg('Instrument'), side: 'right', width: 380, on: true, link: 'piece' },
  { id: 'source', title: msg('Sample source'), side: 'right', width: 380, on: false, link: 'piece' },
  { id: 'band', title: msg('{n} voices'), side: 'right', width: 380, on: false, link: 'board' },
]
const WIDGET_TOP = 76
const WIDGET_GAP = 10
const WIDGET_HEADER = 34
const CREATIVE_BOARD_WIDTH = 'min(90vw, max(200px, calc((100dvh - 200px) / 1.3)), max(260px, calc(100vw - 880px)), 512px)'
type WidgetLayout = { positions: Record<CreativeWidgetId, { x: number; y: number }>; sizes: Record<CreativeWidgetId, CreativeWidgetSize> }

function initialWidgets(compact = false) {
  return Object.fromEntries(CREATIVE_WIDGETS.map(widget => [
    widget.id, widget.on && !(compact && (widget.id === 'instrument' || widget.id === 'transport')),
  ])) as Record<CreativeWidgetId, boolean>
}

/** Columns at both sides of the centered board; open widgets share the height left by the others. */
function initialWidgetLayout(width: number, height: number, open = initialWidgets()): WidgetLayout {
  const positions = {} as WidgetLayout['positions'], sizes = {} as WidgetLayout['sizes']
  for (const side of ['left', 'right'] as const) {
    const column = CREATIVE_WIDGETS.filter(widget => widget.side === side)
    const flexible = column.filter(widget => open[widget.id] && !widget.autoHeight)
    const available = height - WIDGET_TOP - 12 - (WIDGET_HEADER + WIDGET_GAP) * column.length
    const automatic = column.reduce((total, widget) => total + (open[widget.id] ? widget.autoHeight ?? 0 : 0), 0)
    const share = Math.max(96, Math.floor((available - automatic) / Math.max(1, flexible.length)))
    const autoLimit = Math.max(96, available - share * flexible.length)
    let y = WIDGET_TOP
    for (const widget of column) {
      const widgetWidth = Math.min(widget.width, Math.max(260, width / 2 - 154))
      positions[widget.id] = { x: side === 'left' ? 16 : Math.max(16, width - widgetWidth - 16), y }
      const body = widget.autoHeight ? Math.min(widget.autoHeight, autoLimit) : share
      sizes[widget.id] = { width: widgetWidth, height: open[widget.id] && body !== widget.autoHeight ? body : undefined }
      y += WIDGET_HEADER + WIDGET_GAP + (open[widget.id] ? body : 0)
    }
  }
  return { positions, sizes }
}

const PALETTE_ORDER = ['p', 'r', 'n', 'b', 'q', 'k']
const RULED = { borderColor: '#c9a85a', color: '#f0d48e', boxShadow: 'inset 0 0 0 1px #c9a85a55' } as const
const RULED_TEXT = { color: '#f0d48e' } as const
export function CreativeStudio() {
  // An invited tab never mounts the kit editor or writes to the local draft.
  const [invitation, setInvitation] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    const read = () => setInvitation(invitedStudy())
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  if (invitation === undefined) return null
  return invitation ? <InvitedStudy key={invitation} token={invitation} /> : <CreativeEditor />
}

function CreativeEditor() {
  useLocale()
  const rootRef = useRef<HTMLElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const powerCardsRef = useRef<HTMLDivElement | null>(null)
  const [stacked, setStacked] = useState(false)
  const boardResize = useBoardResize({ boardRef, enabled: true, useLongEdge: true, reservedHeight: () => (powerCardsRef.current?.offsetWidth ?? 0) * BOARD_CARDS_RESIZE_RATIO })
  const cardsResize = useBoardResize({ boardRef: powerCardsRef, enabled: true, customLimits: powerCardsResizeLimits })
  const boardPan = useBoardPan({ boardRef, enabled: !stacked })
  const cardsPan = useBoardPan({ boardRef: powerCardsRef, enabled: !stacked })
  const [widgetOn, setWidgetOn] = useState(() => initialWidgets())
  const [widgetLayout, setWidgetLayout] = useState<WidgetLayout>(() => initialWidgetLayout(1440, 900))
  const [widgetOrder, setWidgetOrder] = useState<CreativeWidgetId[]>(() => CREATIVE_WIDGETS.map(widget => widget.id))
  const [widgetRefs] = useState(() => Object.fromEntries(CREATIVE_WIDGETS.map(widget => [widget.id, createRef<HTMLDivElement>()])) as Record<CreativeWidgetId, RefObject<HTMLDivElement | null>>)
  const [connections, setConnections] = useState<WidgetConnection[]>([])
  const [hoverConnections, setHoverConnections] = useState<WidgetConnection[]>([])
  const [layoutTick, setLayoutTick] = useState(0)
  const analysis = useCreativeAnalysis()
  const [analysisArrows, setAnalysisArrows] = useState<AnalysisArrow[]>([])
  const arrowTimerRef = useRef<number | null>(null)
  // Piece positions before each move, for the Mulligan card.
  const positionHistoryRef = useRef<Pick<CreativeSession, 'pieces' | 'extras' | 'study'>[]>([])
  const [historyLength, setHistoryLength] = useState(0)
  const [undoAnimationKey, setUndoAnimationKey] = useState(0)
  const [reactionScope, setReactionScope] = useState<ReactionScope>('kit')
  const [songLinks, setSongLinks] = useState<SongPanelLink[]>([])
  const [session, setSession] = useState(createCreativeSession)
  const [side, setSide] = useState<Color>('w')
  const [bot, setBot] = useState(false)
  const [kind, setKind] = useState<BotKind>('pure')
  const [level, setLevel] = useState<BotLevel>('medium')
  const [token, setToken] = useState<string | null>(null)
  const study = session.study ?? STANDARD
  const { rows, columns, turn } = study
  const orientation = orientationFor(side)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [selectedId, setSelectedId] = useState('w:b1')
  const [soloIds, setSoloIds] = useState<Set<string>>(() => new Set())
  const soloMemoryRef = useRef<string[] | null>(null)
  // A note picked in the MIDI editor opens the Note scope; a section picked in the arrangement strip opens Section.
  const [noteSelection, setNoteSelection] = useState<NoteParamsSelection | null>(null)
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const sectionExists = !!selectedSectionId && session.arrangement.sections.some(section => section.id === selectedSectionId)
  const params = useParamsScope(noteSelection, sectionExists ? selectedSectionId : null)
  const soloCycleIdsRef = useRef<Set<string>>(new Set())
  const [boardSelected, setBoardSelected] = useState(true)
  const [account, setAccount] = useState<CreativeAccount | null>(null)
  const [remoteKits, setRemoteKits] = useState<RemoteKitEntry[]>([])
  // Bumped on every kit load: the runtime restarts its clock only for a new kit, never for a rename.
  const [kitIdentity, setKitIdentity] = useState(0)
  const savedFingerprint = useRef<string | null>(null)
  const [kits, setKits] = useState<CreativeSession[]>([])
  const [selectedKit, setSelectedKit] = useState('')
  const [simulation, setSimulation] = useState<ReactionContext>({ ply:0, states:[{ trigger:'opening',color:'w',ply:0 }], events:[] })
  const showCode = widgetOn.code
  const [editingInstrumentName, setEditingInstrumentName] = useState(false)
  const music = useCreativeMusic(session, playing, soloIds, simulation, showCode, `kit-${kitIdentity}`)
  // Controls show what is sounding now; a change still edits the kit's base value.
  const liveCollection = identifyPitchCollection(music.snapshot.scale, session.scale)
  const live = { root: liveCollection.root as CreativeSession['root'], scale: liveCollection.scale ?? session.scale, harmony: music.snapshot.harmony ?? session.harmony }
  const ruled = { bpm: Math.abs(music.snapshot.bpm - session.bpm) > .05, root: live.root !== session.root, scale: live.scale !== session.scale, harmony: live.harmony !== session.harmony }
  const boardPieces = useMemo(() => creativeBoardPieces(session), [session])
  // A piece taken off the board stays selectable through its instrument (kit pieces keep their data).
  const selected = boardPieces.find(p => p.id === selectedId) ?? { ...session.pieces.find(p => p.id === selectedId) ?? session.pieces[0], instrumentId: session.pieces.find(p => p.id === selectedId)?.id ?? session.pieces[0].id }
  const selectedOnBoard = boardPieces.some(p => p.id === selected.id)
  const instrumentId = selected.instrumentId
  const fen = useMemo(() => studyFen(session), [session])
  const boardGame = useMemo(() => studyGame(fen, { rows, columns }), [fen, rows, columns])
  const room = useCreativeRoom(token, { fen, rows, columns, side, move: (from, to) => {
    if (turn !== side && !busy && token) commitMove(from, to)
  } })
  const inMatch = bot || !!token
  useCreativeBot(bot && ready && !busy && turn !== side, boardGame, study, kind, level, (from, to) => {
    if (bot && turn !== side && !busy) commitMove(from, to)
  })
  const boardColor = getCityById(session.cityId ?? '')?.color ?? '#00ffaa'
  const boardActiveSquares = useMemo(() => new Set(boardPieces.filter(piece => piece.active).map(piece => piece.square)), [boardPieces])
  const selectedInstrument = session.instruments[instrumentId]
  const instrument = soloIds.has(selectedId) && selectedInstrument.loopEnabled === false
    ? { ...selectedInstrument, loopEnabled: true }
    : selectedInstrument
  const effects = session.effects[instrumentId]
  const mapping = session.mappings[instrumentId]
  const activeCount = boardPieces.filter(p => p.active).length
  const activeIds = useMemo(() => new Set(boardPieces.filter(piece => piece.active).map(piece => piece.id)), [boardPieces])
  const cityName = (cityId?: string) => EDITABLE_CITY_KITS.find(city => city.id === cityId)?.name
  const kitLabel = (kit: CreativeSession) => `${kit.name}${cityName(kit.cityId) ? ` (${cityName(kit.cityId)})` : ''}`
  const admin = account?.admin === true
  // Account kits come first; browser-only kits with another name stay listed beside them.
  const libraryNames = [...new Set([...remoteKits.map(kit => kit.name), ...kits.map(kit => kit.name)])]

  useEffect(() => {
    let cancelled = false
    async function restore() {
      resetLegacyMusicStorage()
      let restored: CreativeSession | undefined
      let baseline: CreativeSession | undefined
      try {
        const query = new window.URLSearchParams(window.location.search)
        const requestedCity = query.get('city')
        const requestedPreset = query.get('preset')
        // the official kits of the cities read below: the asked one, the draft's and the ones with a kit linked in this browser
        await ensureCityKits([requestedCity, draftCityId(), ...EDITABLE_CITY_KITS.map(city => city.id).filter(id => localStorage.getItem(cityKitStorageKey(id)))])
        const requestedKit = requestedCity ? (query.get('official') === '1' ? defaultCityKit(requestedCity) : loadCityKit(requestedCity)) : null
        let saved = requestedKit ? JSON.stringify(prepareCityKitForCreative(requestedKit, requestedCity!)) : localStorage.getItem(CREATIVE_STORAGE)
        if (requestedPreset && ['manchester-1999', 'dusseldorf-original', 'mouth-breather'].includes(requestedPreset)) {
          const response = await window.fetch(`/presets/${requestedPreset}.json`)
          if (!response.ok) throw new Error(msg('Official preset unavailable.'))
          saved = await response.text()
        }
        if (saved) {
          const parsed = parseCreativeSession(saved)
          await validateMusicSnapshot(creativeSnapshot(parsed, false))
          if (!cancelled) {
            restored = parsed
            setSession(parsed)
          }
        }
      } catch (error) {
        if (!cancelled) setNotice(tr('Could not restore the draft: {error}', { error: messageOf(error) }), true)
      }
      try {
        const activeCustom = new Map<string, CreativeSession>()
        for (const city of EDITABLE_CITY_KITS) {
          const active = loadCityKit(city.id), standard = defaultCityKit(city.id)
          if (active && standard && JSON.stringify(active) !== JSON.stringify(standard)) activeCustom.set(city.id, active)
        }
        const savedKits: unknown = JSON.parse(localStorage.getItem(KIT_LIBRARY_STORAGE) ?? '[]')
        if (Array.isArray(savedKits) && !cancelled) {
          const parsed = savedKits.slice(0, 30).flatMap(kit => {
            try { return [parseCreativeSession(JSON.stringify(kit))] } catch { return [] }
          })
          const byName = new Map(parsed.map(kit => [kit.name, kit]))
          for (const kit of activeCustom.values()) byName.set(kit.name, kit)
          const candidates = [...byName.values()].map(kit => kit.cityId && activeCustom.get(kit.cityId)?.name !== kit.name ? { ...kit, cityId: undefined } : kit)
          const savedNames = new Set(parsed.map(kit => kit.name))
          const normalized = candidates.filter(kit => savedNames.has(kit.name))
          for (const kit of candidates) if (!savedNames.has(kit.name) && normalized.length < 30) normalized.push(kit)
          setKits(normalized)
          localStorage.setItem(KIT_LIBRARY_STORAGE, JSON.stringify(normalized))
          if (restored) {
            const user = normalized.find(kit => kit.name === restored!.name)
            baseline = user
            const standard = restored.cityId && defaultCityKit(restored.cityId)?.name === restored.name
            setSelectedKit(user ? `${USER_KIT_PREFIX}${user.name}` : standard ? `${DEFAULT_KIT_PREFIX}${restored.cityId}` : restored.name === 'Mouth Breather · estudo eefano' ? MOUTH_BREATHER_KIT : restored.name === 'Düsseldorf · Electro 01' ? DUSSELDORF_ORIGINAL_KIT : LEGACY_KITS.some(kit => kit.name === restored!.name) ? `${LEGACY_KIT_PREFIX}${LEGACY_KITS.find(kit => kit.name === restored!.name)!.id}` : '')
          }
        }
      } catch (error) {
        if (!cancelled) setNotice(tr('Could not load the kit library: {error}', { error: messageOf(error) }))
      } finally {
        if (!cancelled) {
          savedFingerprint.current = baseline ?? restored ? kitFingerprint((baseline ?? restored)!) : null
          setReady(true)
        }
      }
    }
    void restore()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => {
      try { localStorage.setItem(CREATIVE_STORAGE, JSON.stringify(session)) }
      catch { setNotice(tr('Local storage unavailable. Export the kit to keep your changes.'), true) }
    }, 300)
    return () => clearTimeout(timer)
  }, [session, ready])

  useEffect(() => setEditingInstrumentName(false), [selectedId])
  useEffect(() => watchCreativeAccount(setAccount), [])
  useEffect(() => {
    if (!account) { setRemoteKits([]); return }
    let current = true
    listRemoteKits().then(list => { if (current) setRemoteKits(list) }, error => { if (current) setNotice(tr('Could not list your account’s kits: {error}', { error: remoteKitError(error) })) })
    return () => { current = false }
  }, [account])
  useEffect(() => { if (music.error) setNotice(tr('Audio: {error}', { error: music.error })) }, [music.error])
  useEffect(() => () => { dismissNotice() }, [])

  const updateInstrument = useCallback((update: Partial<Instrument>) => {
    setSession(s => ({ ...s, instruments: { ...s.instruments, [instrumentId]: { ...s.instruments[instrumentId], ...update } } }))
  }, [instrumentId])
  function updateEffects(update: Partial<Effects>) {
    setSession(s => ({ ...s, effects: { ...s.effects, [instrumentId]: { ...s.effects[instrumentId], ...update } } }))
  }
  function updateMapping(update: Partial<Mapping>) {
    setSession(s => ({ ...s, mappings: { ...s.mappings, [instrumentId]: { ...s.mappings[instrumentId], ...update } } }))
  }
  function setBoardActive(active: (piece: { id: string; color: string; active: boolean }) => boolean) {
    setSession(s => mapCreativeBoardPieces(s, p => ({ active: active(p) })))
  }
  function toggleActive(id: string) {
    const piece = boardPieces.find(p => p.id === id)
    if (!piece) return
    // Switching on a piece outside the Solo ends it: the pieces from before come back with this one.
    if (soloIds.size && !soloIds.has(id)) {
      const restore = new Set([...(soloMemoryRef.current ?? []), ...soloCycleIdsRef.current, ...boardPieces.filter(p => p.active).map(p => p.id), id])
      clearSolo()
      setBoardActive(p => restore.has(p.id))
      setPlaying(true)
      return
    }
    if (!piece.active) setPlaying(true)
    else if (activeCount === 1) setPlaying(false)
    setBoardActive(p => p.id === id ? !p.active : p.active)
  }
  function toggleSolo(id: string) {
    music.endAudition()
    if (soloIds.has(id)) {
      const nextSoloIds = new Set(soloIds)
      nextSoloIds.delete(id)
      setSoloIds(nextSoloIds)
      if (nextSoloIds.size) {
        setBoardActive(p => nextSoloIds.has(p.id))
      } else {
        const restore = new Set([...(soloMemoryRef.current ?? []), ...soloCycleIdsRef.current, ...boardPieces.filter(p => p.active).map(p => p.id)])
        setBoardActive(p => restore.has(p.id))
        soloMemoryRef.current = null
        soloCycleIdsRef.current = new Set()
      }
      return
    }
    if (!soloIds.size) {
      soloMemoryRef.current = boardPieces
        .filter(p => p.active && session.instruments[p.instrumentId]?.loopEnabled !== false)
        .map(p => p.id)
      soloCycleIdsRef.current = new Set()
    }
    const nextSoloIds = new Set([...soloIds, id])
    soloCycleIdsRef.current.add(id)
    setSoloIds(nextSoloIds)
    setPlaying(true)
    setBoardActive(p => nextSoloIds.has(p.id))
  }
  function stop() { setPlaying(false); music.endAudition() }
  function select(id: string) { music.endAudition(); setSelectedId(id); setBoardSelected(true) }
  function confirmDiscard() {
    const base = createCreativeSession()
    const fingerprint = kitFingerprint(session)
    const unsaved = savedFingerprint.current === null ? fingerprint !== kitFingerprint({ ...base, name: session.name }) : fingerprint !== savedFingerprint.current
    return !unsaved || window.confirm(tr('The current kit has unsaved changes. Change it anyway?'))
  }

  async function loadSession(next: CreativeSession, autoplay = false) {
    setBusy(true)
    try {
      await validateMusicSnapshot(creativeSnapshot(next, false))
      music.endAudition(); setSoloIds(new Set()); soloMemoryRef.current = null; soloCycleIdsRef.current = new Set(); setSimulation({ply:0,states:[{trigger:'opening',color:'w',ply:0}],events:[]}); setSession(next); setPlaying(autoplay)
      setBot(false); setToken(null)
      setKitIdentity(identity => identity + 1)
      positionHistoryRef.current = []; setHistoryLength(0)
      savedFingerprint.current = kitFingerprint(next)
      setNotice(tr(autoplay ? 'Kit “{name}” loaded and playing.' : 'Kit “{name}” loaded and paused.', { name: next.name }))
    } catch (error) { setNotice(tr('Kit not loaded: {error}', { error: messageOf(error) })) }
    finally { setBusy(false) }
  }
  async function loadSelectedKit() {
    if (!selectedKit || !confirmDiscard()) return
    if (selectedKit.startsWith(USER_KIT_PREFIX)) {
      const name = selectedKit.slice(USER_KIT_PREFIX.length)
      if (account && remoteKits.some(kit => kit.name === name)) {
        try { await loadSession(parseCreativeSession(JSON.stringify(await loadRemoteKit(name))), true) }
        catch (error) { setNotice(tr('Kit not loaded: {error}', { error: remoteKitError(error) })) }
        return
      }
      const kit = kits.find(item => item.name === name)
      if (kit) await loadSession(kit, true)
      return
    }
    if (selectedKit.startsWith(DEFAULT_KIT_PREFIX)) {
      const cityId = selectedKit.slice(DEFAULT_KIT_PREFIX.length)
      setBusy(true)
      await ensureCityKits([cityId])
      setBusy(false)
      const kit = defaultCityKit(cityId)
      if (kit) await loadSession(kit, true)
      return
    }
    if (selectedKit.startsWith(LEGACY_KIT_PREFIX)) {
      try {
        const response = await window.fetch(`/presets/legacy/${selectedKit.slice(LEGACY_KIT_PREFIX.length)}.json`)
        if (!response.ok) throw new Error(msg('Legacy kit unavailable'))
        await loadSession(parseCreativeSession(await response.text()), true)
      } catch (error) { setNotice(messageOf(error)) }
      return
    }
    if (selectedKit === DUSSELDORF_ORIGINAL_KIT) {
      await loadSession({ ...createDusseldorfSession(), cityId: undefined }, true)
      return
    }
    if (selectedKit === MOUTH_BREATHER_KIT) {
      try {
        const response = await window.fetch('/presets/mouth-breather.json')
        if (!response.ok) throw new Error(msg('Preset unavailable'))
        await loadSession(parseCreativeSession(await response.text()), true)
      } catch (error) { setNotice(messageOf(error)) }
    }
  }
  async function saveKit() {
    if (!session.name.trim()) { setNotice(tr('Name the kit before saving.')); return }
    if (session.cityId) await ensureCityKits([session.cityId])
    const revision = session.cityId ? defaultCityKit(session.cityId)?.catalogRevision ?? STYLE_REVISION : STYLE_REVISION
    const clean = parseCreativeSession(JSON.stringify({...session, catalogRevision: revision}))
    // Only admins link kits to a stage; everyone else's kits stay in their library.
    const linked = admin && clean.cityId ? clean : { ...clean, cityId: undefined }
    let replacedLink = false
    if (linked.cityId) {
      const customConflict = kits.find(kit => kit.cityId === linked.cityId && kit.name !== linked.name)
      const standard = defaultCityKit(linked.cityId)
      const standardConflict = !kits.some(kit => kit.cityId === linked.cityId) && standard?.name !== linked.name ? standard : undefined
      const conflict = customConflict ?? standardConflict
      const city = cityName(linked.cityId)
      if (conflict && !window.confirm(tr('{city} already has the kit “{conflict}” linked. Link “{linked}” to the city instead? The previous link will be removed.', { city: city ?? tr('This city'), conflict: conflict.name, linked: linked.name }))) return
      replacedLink = Boolean(conflict)
    }
    let remoteError = ''
    if (account) {
      setBusy(true)
      try {
        const saved = await saveRemoteKit(linked)
        setRemoteKits(list => [...list.filter(kit => kit.name !== saved.name), saved])
      } catch (error) { remoteError = remoteKitError(error) }
      finally { setBusy(false) }
    }
    const updated = updateKitLibrary(kits, linked)
    try {
      for (const cityId of updated.releasedCityIds) {
        const current = localStorage.getItem(cityKitStorageKey(cityId))
        if (current) {
          try { if (parseCreativeSession(current).name === linked.name) localStorage.removeItem(cityKitStorageKey(cityId)) } catch { /* corrupt slots already fall back to the default */ }
        }
      }
      localStorage.setItem(KIT_LIBRARY_STORAGE, JSON.stringify(updated.kits))
      if (linked.cityId) localStorage.setItem(cityKitStorageKey(linked.cityId), JSON.stringify(linked))
    } catch { if (!account || remoteError) { setNotice(tr('Could not save locally. Use Export.'), true); return } }
    setKits(updated.kits); setSession(clean); setSelectedKit(`${USER_KIT_PREFIX}${clean.name}`)
    savedFingerprint.current = kitFingerprint(clean)
    const city = EDITABLE_CITY_KITS.find(item => item.id === linked.cityId)
    if (remoteError) { setNotice(tr('Kit “{name}” saved only in this browser: {error}', { name: clean.name, error: remoteError }), true); return }
    setNotice(city
      ? tr(account ? 'Kit “{name}” saved to your account and linked to the {city} stage.' : 'Kit “{name}” saved in this browser and linked to the {city} stage.', { name: clean.name, city: city.name }) + (replacedLink ? ` ${tr('The city’s previous link was removed.')}` : '')
      : tr(account ? 'Kit “{name}” saved to your account. Saving with the same name updates it.' : 'Kit “{name}” saved in this browser. Saving with the same name updates it.', { name: clean.name }))
  }
  async function saveToGame() {
    const cityId = session.cityId
    if (!cityId) { setNotice(tr('Pick a Linked stage before using Save DB.')); return }
    if (!session.name.trim()) { setNotice(tr('Name the kit before saving.')); return }
    const city = cityName(cityId) ?? cityId
    if (!window.confirm(tr('Replace the official {city} kit with “{name}” for every player?', { city, name: session.name }))) return
    setBusy(true)
    try {
      await saveOfficialCityKit(cityId, session)
      setNotice(tr('Kit “{name}” saved as the official {city} kit. It plays from the next match on, for everyone.', { name: session.name, city }))
    } catch (error) { setNotice(tr('Save DB failed: {error}', { error: messageOf(error) }), true) }
    finally { setBusy(false) }
  }
  function newRandomKit() {
    if (!confirmDiscard()) return
    // A linked stage keeps its style; otherwise each click also draws the style.
    const city = (session.cityId ? getCityById(session.cityId) : undefined) ?? cities[Math.floor(Math.random() * cities.length)]
    setSelectedKit('')
    void loadSession(createRandomCityKit(city, Math.random().toString(36).slice(2, 8)), true)
  }
  function exportKit() {
    if (!session.name.trim()) { setNotice(tr('Name the kit before exporting.')); return }
    const url = window.URL.createObjectURL(new window.Blob([JSON.stringify(session, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url; link.download = `${session.name.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 60) || 'kit'}.chickenchess.json`
    link.click()
    setTimeout(() => window.URL.revokeObjectURL(url), 1000)
    setNotice(tr('Kit exported with instruments, patterns, positions and settings.'))
  }

  function replacePosition(next: CreativeSession) {
    music.endAudition()
    rememberPositions()
    const remaining = creativeBoardPieces(next)
    const ids = new Set(remaining.map(piece => piece.id))
    if (soloIds.size) setSoloIds(new Set([...soloIds].filter(id => ids.has(id))))
    if (!ids.has(selectedId)) {
      setSelectedId(selected.instrumentId)
      setBoardSelected(false)
    }
    setSession(next)
  }
  function commitMove(from: Square, to: Square) {
    const next = playStudyMove(session, from, to)
    if (next === session) return
    replacePosition(next)
    const piece = creativeBoardPieces(next).find(item => item.square === to)
    if (piece) select(piece.id)
    setPlaying(true)
  }
  function resetBoard() { replacePosition(resetCreativePositions(session)) }
  function rememberPositions() {
    positionHistoryRef.current = [...positionHistoryRef.current.slice(-49), { pieces: session.pieces, extras: session.extras, study: session.study }]
    setHistoryLength(positionHistoryRef.current.length)
  }
  function undoPositions() {
    const previous = positionHistoryRef.current.pop()
    setHistoryLength(positionHistoryRef.current.length)
    if (!previous) return
    setBot(false)
    music.endAudition()
    setUndoAnimationKey(key => key + 1)
    // Positions, removals and extras come back; loops keep their current on/off state where they still exist.
    setSession(s => {
      const active = new Map(creativeBoardPieces(s).map(piece => [piece.id, piece.active]))
      return {
        ...s,
        study: previous.study,
        pieces: previous.pieces.map(piece => ({ ...piece, active: active.get(piece.id) ?? piece.active })),
        extras: previous.extras?.map(piece => ({ ...piece, active: active.get(piece.id) ?? piece.active })),
      }
    })
  }

  // In a study the cards follow the turn, in free editing they follow the instrument.
  const analysisSide = inMatch ? turn : selected.color
  const analysisFen = inMatch ? fen : `${fen.split(' ')[0]} ${analysisSide} - - 0 1`
  const analysisGame = useMemo(() => studyGame(analysisFen, { rows, columns }), [analysisFen, rows, columns])
  const analysisFenRef = useRef(analysisGame.fen())
  analysisFenRef.current = analysisGame.fen()
  const clearArrows = useCallback(() => {
    if (arrowTimerRef.current !== null) window.clearTimeout(arrowTimerRef.current)
    arrowTimerRef.current = null
    setAnalysisArrows([])
  }, [])
  useEffect(() => {
    clearArrows()
    analysis.cancel()
  }, [analysisGame, clearArrows, analysis.cancel])
  function showRankedMoves(kind: 'best' | 'worst') {
    analysis.analyze(analysisGame, (result, error) => {
      if (!result) { setNotice(tr(kind === 'best' ? 'Best moves unavailable: {error}' : 'Worst moves unavailable: {error}', { error: error ? tr(error) : tr('this position could not be analyzed.') })); return }
      if (result.fen !== analysisFenRef.current) return
      const arrows = arrowsForAnalysis(result, kind)
      if (!arrows.length) { setNotice(tr(kind === 'best' ? (analysisSide === 'w' ? 'No best moves for White in this position.' : 'No best moves for Black in this position.') : (analysisSide === 'w' ? 'No worst moves for White in this position.' : 'No worst moves for Black in this position.'))); return }
      if (arrowTimerRef.current !== null) window.clearTimeout(arrowTimerRef.current)
      setAnalysisArrows(arrows)
      arrowTimerRef.current = window.setTimeout(() => { arrowTimerRef.current = null; setAnalysisArrows([]) }, 3000)
    }, study)
  }

  function toggleWidget(id: CreativeWidgetId) {
    const opening = !widgetOn[id]
    setWidgetOn(current => ({ ...current, [id]: opening }))
    bringToFront(id)
    // A widget opened near the bottom moves up so its body has room to unfold.
    if (opening && !stacked) setWidgetLayout(layout => {
      const position = layout.positions[id], height = layout.sizes[id].height ?? 320
      const top = Math.max(WIDGET_TOP, Math.min(position.y, window.innerHeight - height - WIDGET_HEADER - 16))
      return top === position.y ? layout : { ...layout, positions: { ...layout.positions, [id]: { ...position, y: top } } }
    })
  }
  function bringToFront(id: CreativeWidgetId) {
    setWidgetOrder(order => order[order.length - 1] === id ? order : [...order.filter(item => item !== id), id])
  }

  // First layout uses the real viewport; later viewport changes only keep every title bar reachable.
  useLayoutEffect(() => {
    const media = window.matchMedia('(max-width: 980px), (max-height: 485px)')
    const open = initialWidgets(!media.matches && window.innerHeight < 600)
    setWidgetOn(open)
    setWidgetLayout(initialWidgetLayout(window.innerWidth, window.innerHeight, open))
    const update = () => setStacked(media.matches)
    update()
    const resize = () => {
      setWidgetLayout(layout => {
        const positions = { ...layout.positions }
        for (const widget of CREATIVE_WIDGETS) {
          const position = positions[widget.id]
          positions[widget.id] = { x: Math.max(-200, Math.min(position.x, window.innerWidth - 80)), y: Math.max(0, Math.min(position.y, window.innerHeight - WIDGET_HEADER)) }
        }
        return { ...layout, positions }
      })
    }
    media.addEventListener('change', update)
    window.addEventListener('resize', resize)
    return () => { media.removeEventListener('change', update); window.removeEventListener('resize', resize) }
  }, [])

  useEffect(() => {
    if (stacked) return
    const observer = new window.ResizeObserver(() => setLayoutTick(tick => tick + 1))
    if (boardRef.current) observer.observe(boardRef.current)
    for (const widget of CREATIVE_WIDGETS) if (widgetRefs[widget.id].current) observer.observe(widgetRefs[widget.id].current!)
    return () => observer.disconnect()
  }, [stacked, widgetOn, widgetRefs])

  // Lines from each open widget to the board, or to the selected piece for the instrument widgets.
  const selectedSquareForLines = boardSelected && selectedOnBoard ? selected.square : null
  useLayoutEffect(() => {
    // A drag can commit several layouts before paint. Measure only the latest
    // one, without scheduling another synchronous React update from the commit.
    const frame = window.requestAnimationFrame(() => {
      const root = rootRef.current, board = boardRef.current
      if (stacked || !root || !board) {
        setConnections(current => current.length ? [] : current)
        setHoverConnections(current => current.length ? [] : current)
        return
      }
      const rootRect = root.getBoundingClientRect(), boardRect = board.getBoundingClientRect()
      const pieceRect = selectedSquareForLines ? squareRect(selectedSquareForLines as Square, boardRect, orientation, study) : null
      const next: WidgetConnection[] = []
      for (const widget of CREATIVE_WIDGETS) {
        const element = widgetRefs[widget.id].current
        if (!widgetOn[widget.id] || !element) continue
        if (widget.id === 'band' && pieceRect) continue
        next.push(connectRects(element.getBoundingClientRect(), widget.link === 'piece' && pieceRect ? pieceRect : boardRect, rootRect))
      }
      setConnections(next)
      setHoverConnections(widgetOn.band ? songLinks.flatMap(({ square, anchor, selected }) => {
        const target = squareRect(square, boardRect, orientation, study)
        return target && anchor.isConnected ? [{ ...connectRects(anchor.getBoundingClientRect(), target, rootRect, true), selected }] : []
      }) : [])
    })
    return () => window.cancelAnimationFrame(frame)
  }, [stacked, widgetOn, widgetLayout, widgetRefs, boardPan.offset, boardResize.width, cardsResize.width, selectedSquareForLines, layoutTick, songLinks, orientation, study])

  const kitWidget = <fieldset disabled={!ready || busy} className={styles.kitHeader} aria-label={tr('Current kit and library')}>
    <div className={styles.kitPick}>
      <label><span className={styles.helpCaption}>{tr('Kit')}<InfoTip label={tr('Load and try kits')}>{tr('My kits lists the kits saved {where} and the standalone studies.', { where: tr(account ? 'in your account and in this browser' : 'in this browser') })} {tr('The cities’ default kits are below, grouped by campaign and named by year, city and style, followed by Legacy kits: earlier versions of the Electronic World and Brazilian kits, kept for history and not linked to any city. Load asks first when the current kit has unsaved changes.')}</InfoTip></span><select aria-label={tr('Current Creative kit')} value={selectedKit} onChange={e => setSelectedKit(e.target.value)}>
        <option value="">{tr('Current draft')}</option>
        <optgroup label={tr('My kits')}>
          {libraryNames.map(name => { const kit = kits.find(item => item.name === name); return <option key={name} value={`${USER_KIT_PREFIX}${name}`}>{kit ? kitLabel(kit) : name}</option> })}
          <option value={MOUTH_BREATHER_KIT}>Mouth Breather · eefano study</option>
          <option value={DUSSELDORF_ORIGINAL_KIT}>Düsseldorf · Electro 01</option>
        </optgroup>
        {DEFAULT_KIT_GROUPS.map(group=><optgroup key={group.id} label={tr('Default kits · {group}', { group: group.name })}>{group.kits.map(kit=><option key={kit.id} value={`${DEFAULT_KIT_PREFIX}${kit.id}`}>{kit.label}</option>)}</optgroup>)}
        <optgroup label={tr('Legacy kits')}>{LEGACY_KITS.map(kit=><option key={kit.id} value={`${LEGACY_KIT_PREFIX}${kit.id}`}>{kit.name} ({kit.city})</option>)}</optgroup>
      </select></label>
      <button className={styles.primary} disabled={!selectedKit} onClick={() => void loadSelectedKit()}>{tr('Load')}</button>
    </div>
    <div className={styles.kitFields} data-single={!admin || undefined}>
      <label>{tr('Kit name')}<input maxLength={80} value={session.name} onChange={e => setSession(s => ({ ...s, name: e.target.value }))} /></label>
      {admin && <label><span className={styles.helpCaption}>{tr('Linked stage')}<InfoTip label={tr('Link kit to stage')}>{tr('A city uses only one saved kit at a time. Replacing an existing link keeps the previous kit in the library without a city. Save DB makes the kit the stage’s official kit for every player.')}</InfoTip></span><select value={session.cityId ?? ''} onChange={e => setSession(s => ({ ...s, cityId: e.target.value || undefined }))}><option value="">{tr('No city')}</option>{EDITABLE_CITY_KITS.map(city => <option key={city.id} value={city.id}>{city.name}</option>)}</select></label>}
    </div>
    <div className={styles.actions}>
      <button className={styles.primary} onClick={() => void saveKit()} title={tr(account ? 'Save to your account' : 'Save in this browser')}><Save size={15} />{tr('Save kit')}</button>
      {admin && <button onClick={() => void saveToGame()} disabled={!session.cityId} title={tr('Save this kit as the linked stage’s official kit, for every player')}><Database size={15} />{tr('Save DB')}</button>}
      <button onClick={exportKit}><Download size={15} />{tr('Export')}</button>
      <label className={styles.upload}><Upload size={15} />{tr('Import')}<input type="file" accept=".json,application/json" aria-label={tr('Import kit JSON')} onChange={async e => {
        const file = e.target.files?.[0]; e.target.value = ''
        if (!file) return
        if (file.size > 150000) { setNotice(tr('Kit file too large. Limit: 150 KB.')); return }
        try { const kit = parseCreativeSession(await file.text()); if (!confirmDiscard()) return; setSelectedKit(''); await loadSession(kit) } catch (error) { setNotice(tr('Kit not imported: {error}', { error: messageOf(error) })) }
      }} /></label>
      <button onClick={newRandomKit}><Dice5 size={15} />{tr('New random kit')}</button>
    </div>
  </fieldset>

  const transportWidget = <fieldset disabled={!ready || busy} className={styles.widgetFieldset}>
    <section className={styles.transport} aria-label={tr('Session controls')}>
      <button className={styles.primary} onClick={() => { if (playing) stop(); else { music.unlock(); setPlaying(true) } }} aria-pressed={playing}>
        {playing ? <Pause size={17} /> : <Play size={17} />}{playing ? tr('Pause') : tr('Play')}
      </button>
      <div className={styles.transportKnob}><span>{tr('Volume')}</span><Knob label={tr('Volume')} hideLabel value={session.volume} min={0} max={1} step={0.01} onChange={volume => setSession(s => ({ ...s, volume }))} /></div>
      <div className={styles.transportKnob} title={ruled.bpm ? tr("A rule is changing the tempo to {bpm} BPM; the knob sets the kit's base tempo.", { bpm: music.snapshot.bpm.toFixed(1) }) : undefined}><span style={ruled.bpm ? RULED_TEXT : undefined}>{ruled.bpm ? tr('BPM · {n}', { n: Math.round(music.snapshot.bpm) }) : 'BPM'}</span><Knob label="BPM" hideLabel value={session.bpm} min={30} max={240} step={1} formatValue={value => String(value)} onChange={bpm => setSession(s => ({ ...s, bpm }))} /></div>
      <label><HelpLabel label={tr('Time signature')}>{tr('{meter}. In compound meters each beat splits into three; in odd eighth-note meters the clock counts equal eighths and the accents form groups. Changing the time signature restarts the session clock.', { meter: meterLabel(session.meter) })}</HelpLabel><select aria-label={tr('Time signature')} value={session.meter} onChange={e => setSession(s => ({ ...s, meter: e.target.value as CreativeSession['meter'] }))}>{METER_IDS.map(meter=><option key={meter} value={meter}>{meter}</option>)}</select></label>
      <label><HelpLabel label={tr('Root')}>{tr('Reference note shared by the pitched pieces. Melody degrees follow this note.')}</HelpLabel><select aria-label={tr('Root')} value={live.root} style={ruled.root ? RULED : undefined} title={ruled.root ? tr('Changed by a rule; the kit uses {value}', { value: session.root }) : undefined} onChange={e => setSession(s => ({ ...s, root: e.target.value as CreativeSession['root'] }))}>{ROOTS.map(root => <option key={root}>{root}</option>)}</select></label>
      <label><HelpLabel label={tr('Scale ({notes})', { notes: music.snapshot.scale.join(' ') })}>{tr('Set of notes allowed for pitched voices. Unpitched samples keep their original pitch.')}</HelpLabel><select aria-label={tr('Scale')} value={live.scale} style={ruled.scale ? RULED : undefined} title={ruled.scale ? tr('Changed by a rule; the kit uses {value}', { value: tr(SCALE_LABELS[session.scale]) }) : undefined} onChange={e => setSession(s => ({ ...s, scale: e.target.value as CreativeSession['scale'] }))}>{(Object.keys(SCALES) as (keyof typeof SCALES)[]).map(scale => <option key={scale} value={scale}>{tr(SCALE_LABELS[scale])}</option>)}</select></label>
      <div className={styles.harmonyControl}><label><span className={styles.helpCaption}><span>{tr('Harmony')} <MusicHarmonyReadout monitor={music.monitor} compact /></span><InfoTip label={tr('Harmony')}>{tr('Kit Harmony uses the harmonic degrees saved in each section of the global Arrangement. The other plans use their own progression and disable editing those degrees. The kit’s degrees are kept for when you return to Kit Harmony. Pitched basses, chords and melodies share this harmony.')}</InfoTip></span><select aria-label={tr('Harmony')} value={live.harmony} style={ruled.harmony ? RULED : undefined} title={ruled.harmony ? tr('Changed by a rule; the kit uses {value}', { value: tr(HARMONY_PLANS[session.harmony].label) }) : undefined} onChange={e => {
        const harmony = e.target.value as HarmonyPlanId
        setSession(s => ({ ...s, harmony }))
      }}>{Object.entries(HARMONY_PLANS).map(([id,plan]) => <option key={id} value={id}>{tr(plan.label)}</option>)}</select></label></div>
      <div className={styles.rampSlot}><MusicBpmRamp monitor={music.monitor}/><MusicTransportReadout arrangement={session.arrangement} monitor={music.monitor} showStatus={false} showBeatUnit /><MusicPendingTransitions monitor={music.monitor}/></div>
    </section>
  </fieldset>

  const clearSolo = () => { setSoloIds(new Set()); soloMemoryRef.current = null; soloCycleIdsRef.current = new Set() }
  const activateSide = (color: 'w' | 'b') => { clearSolo(); setBoardActive(p => p.color === color); setPlaying(true) }
  const muteAll = () => { stop(); setBoardActive(() => false); clearSolo() }
  const bandLinks = <span className={styles.bandLinks}>{tx('Activate {white} / {black} / {mute} all', { white: <button type="button" key="w" onClick={() => activateSide('w')} disabled={!ready || busy}>{tr('White')}</button>, black: <button type="button" key="b" onClick={() => activateSide('b')} disabled={!ready || busy}>{tr('Black')}</button>, mute: <button type="button" key="m" onClick={muteAll} disabled={!ready || busy}>{tr('Mute')}</button> })}</span>

  // The match's Song & Instruments list, with White and Black side by side.
  const bandWidget = <fieldset disabled={!ready || busy} className={styles.widgetFieldset}>
    <div data-match-ui><MusicSongPanel
      columns
      pieces={music.snapshot.pieces}
      names={Object.fromEntries(boardPieces.map(piece => [piece.id, session.instruments[piece.instrumentId]?.name]))}
      activeIds={activeIds}
      soloIds={soloIds}
      monitor={music.monitor}
      arrangement={session.arrangement}
      harmony={session.harmony}
      onArrangementChange={arrangement => setSession(s => updateCreativeArrangement(s, arrangement))}
      onSeek={music.seekSection}
      selectedSectionId={sectionExists ? selectedSectionId : null}
      onSelectSection={id => { setSelectedSectionId(id); if (id) params.showSection() }}
      onSelect={square => {
        const piece = square && boardPieces.find(item => item.square === square)
        if (piece) select(piece.id)
        else { music.endAudition(); setBoardSelected(false) }
      }}
      onToggle={square => { const piece = boardPieces.find(item => item.square === square); if (piece) toggleActive(piece.id) }}
      onSolo={toggleSolo}
      snapshot={music.snapshot}
      selectedId={boardSelected ? selectedId : null}
      selectedView={<MusicVoiceReadout instrument={instrument} onInstrumentChange={updateInstrument} variationTabs showStatus={false} monitor={music.monitor} id={selectedId} snapshot={music.snapshot} manual={music.preview?.id === selectedId && music.preview.mode === 'manual'} />}
      onAudition={square => { const piece = boardPieces.find(item => item.square === square); if (piece) { music.audition(piece.id, square); music.releaseAudition() } }}
      onLinksChange={setSongLinks}
    /></div>
    <div className={styles.actions}>
      <button onClick={resetBoard}>{tr('Reset positions')}</button>
    </div>
  </fieldset>

  const instrumentWidget = <fieldset disabled={!ready || busy} className={styles.widgetFieldset}>
    <aside className={styles.inspector} aria-label={tr('Instrument editor')}>
      <section className={styles.panel}>
        <div className={styles.instrumentIdentity}>
          <span className={styles.instrumentAvatar} aria-hidden="true" dangerouslySetInnerHTML={stableHtml(PiecesSVG[`${selected.color}${selected.type.toUpperCase()}` as keyof typeof PiecesSVG])} />
          <div className={styles.instrumentHeading}>
            <div className={styles.instrumentTitle}>
              {editingInstrumentName ? <input autoFocus aria-label={tr('Instrument name')} maxLength={60} value={instrument.name} onChange={e => updateInstrument({ name: e.target.value || 'Instrument' })} onBlur={() => setEditingInstrumentName(false)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur() }} /> : <h2>{instrument.name}</h2>}
              <button type="button" className={styles.editName} aria-label={tr('Edit instrument name')} title={tr('Edit name')} onClick={() => setEditingInstrumentName(true)}><Pencil size={14} /></button>
            </div>
            <span className={styles.instrumentMeta}>{tr(pieceNames[selected.type])} - {selected.origin} - {selectedOnBoard ? tr('on {square}', { square: selected.square }) : tr('off the board')} - <MusicVoiceBadge monitor={music.monitor} id={selectedId} /></span>
          </div>
        </div>
        <div className={styles.actions}>
          <button className={!selected.active && music.preview?.id === selectedId ? styles.partialPower : undefined} aria-label={tr(selected.active ? 'Turn loop off' : 'Turn loop on')} title={tr(selected.active ? 'Loop on' : music.preview?.id === selectedId ? 'Temporary preview' : 'Loop off')} aria-pressed={selected.active} onClick={() => toggleActive(selectedId)}><Power size={16} /></button>
          <button aria-pressed={soloIds.has(selectedId)} onClick={() => toggleSolo(selectedId)}>{tr('Solo')}</button>
        </div>
        <NoteParamsHostContext.Provider value={setNoteSelection}>
          <MusicVoiceReadout instrument={instrument} onInstrumentChange={updateInstrument} variationTabs manageVariations expanded showStatus={false} monitor={music.monitor} id={selectedId} snapshot={music.snapshot} manual={music.preview?.id === selectedId && music.preview.mode === 'manual'} />
        </NoteParamsHostContext.Provider>
        <InstrumentParameters instrument={instrument} effects={effects} mapping={mapping}
          updateInstrument={patch => updateInstrument(patch as Partial<Instrument>)} updateEffects={updateEffects} updateMapping={updateMapping}
          duckSources={duckSourceOptions(session.pieces, session.instruments, selected)}
          tab={params.tab} onTab={params.setTab} scope={params.scope} onScope={params.setScope} noteSelection={noteSelection}
          section={paramsSection(session.arrangement, instrument, sectionExists ? selectedSectionId : null)} />
        <MusicPerformanceControls key={selectedId} arrangement={session.arrangement} override={music.snapshot.sectionOverrides?.[selectedId]} instrument={instrument} onChange={updateInstrument} monitor={music.monitor} />
      </section>
    </aside>
  </fieldset>

  // Where the selected instrument's sound comes from: sample bank or synth, plus how it plays.
  const sourceWidget = <fieldset disabled={!ready || busy} className={styles.widgetFieldset}>
    <section className={styles.panel} aria-label={tr('Sample source')}>
        <SampleSourceControls instrument={instrument} onChange={updateInstrument} />
      <div className={styles.pair}><label><span className={styles.helpCaption}>{tr('Behavior')}<InfoTip label={tr('Instrument behavior')}>
        <p><b>{tr('Pulse / percussion:')}</b> {tr('plays the written rhythm and notes without following the harmonic progression or the rank/file transposition. Without explicit settings, it uses short notes (0.12 fraction) and zero sustain.')}</p>
        <p><b>{tr('Phrase / sequencer:')}</b> {tr('plays the written melody; pitched voices follow the harmony and the position’s degree map. Without an explicit length, it uses a 0.7 fraction.')}</p>
        <p><b>{tr('Sustained / chords:')}</b> {tr('on pitched voices, a non-static harmony turns each attack into a chord with voice leading. With static harmony, it keeps the written notes/chords. Without an explicit length, it uses a 0.95 fraction; it never holds sound indefinitely.')}</p>
        <p>{tr('All of them allow MIDI variations, per-piece arrangement, ADSR and effects. Pitch slides need a pitched voice; unpitched samples don’t follow degrees/chords. Changing the behavior doesn’t change the source/timbre or reset the saved parameters. The manual gesture plays one note per square, without running the sequence. The piece type doesn’t restrict the choice.')}</p>
      </InfoTip></span><select value={instrument.behavior} onChange={e => updateInstrument({ behavior: e.target.value as Instrument['behavior'] })}><option value="pulse">{tr('Pulse / percussion')}</option><option value="phrase">{tr('Phrase / sequencer')}</option><option value="sustain">{tr('Sustained / chords')}</option></select></label>
        <label><HelpLabel label={tr('Synth timbre')}>{tr('Waveform used by the Synthesis source. If the current source is a sample, picking a timbre switches the source to Synthesis. To go back to samples, choose Sample bank under Sound source.')}</HelpLabel><select value={instrument.sound} onChange={e => updateInstrument({ sound: e.target.value as Instrument['sound'], source: { kind: 'synth' } })}>{SOUNDS.map(sound => <option key={sound}>{sound}</option>)}</select></label></div>
    </section>
  </fieldset>

  const reactionsWidget = <fieldset disabled={!ready || busy} className={styles.widgetFieldset}>
    <MusicReactionEditor kit={session.reactions} onKitChange={reactions=>setSession(s=>({...s,reactions}))} kitName={session.name} context={simulation} onContext={setSimulation} descriptions={music.reactionDescriptions} bpm={music.snapshot.bpm} scale={music.snapshot.scale} admin={admin} embedded scope={reactionScope} onScopeChange={setReactionScope} />
  </fieldset>

  const codeWidget = <div className={styles.code}>
    {music.codeStats && <p>{tr('Export: {kb} KB · {stacks} stacks · {timeCats} timeCat · {orbits} orbits · {filters} declared filters', { kb: (music.codeStats.bytes / 1024).toFixed(1), stacks: music.codeStats.stacks, timeCats: music.codeStats.timeCats, orbits: music.codeStats.orbits, filters: music.codeStats.filters })}<InfoTip label={tr('Export metrics')}>{tr('Counts of the generated code, not of active audio nodes. The effects and voices actually running vary during the music.')}</InfoTip></p>}
    <pre>{music.code}</pre>
  </div>

  const matchWidget = <fieldset className={styles.widgetFieldset} disabled={!ready || busy}>
    <MatchPanel study={study} bot={bot} kind={kind} level={level} token={token} status={room.status}
      onKind={setKind} onLevel={setLevel}
      onBot={() => { music.endAudition(); setToken(null); setBot(!bot) }}
      onInvite={() => { music.endAudition(); setBot(false); setToken(token ? null : crypto.randomUUID()) }}
      onResize={(rows, columns) => replacePosition(resizeStudy(session, { rows, columns }))}
      onTurn={turn => replacePosition({ ...session, study: { ...study, turn, enPassant: '-' } })}
      onFlip={() => { music.endAudition(); setSide(opposite(side)) }}
      onReset={resetBoard} />
  </fieldset>
  const widgetContent: Record<CreativeWidgetId, React.ReactNode> = { match: matchWidget, kit: kitWidget, transport: transportWidget, reactions: reactionsWidget, code: codeWidget, instrument: instrumentWidget, source: sourceWidget, band: bandWidget }
  const widgetInfo: Partial<Record<CreativeWidgetId, React.ReactNode>> = {
    reactions: <ReactionScopeSwitch scope={reactionScope} onChange={setReactionScope} />,
    code: <InfoTip label={tr('Running code')}>{tr('Generated from the active voices and the preview. To edit it, use the instrument controls.')}</InfoTip>,
    instrument: <InfoTip label={tr('Selected instrument')}>{tr('The instrument of the selected piece, with its knobs in tabs like the match’s Piece params. Selecting a note in the MIDI editor opens the Note tab. Its line goes to that piece on the board.')}</InfoTip>,
    band: bandLinks,
  }
  // Palette: one piece per kit instrument, pawns first, as listed under a match board.
  const paletteFor = (color: 'w' | 'b'): PalettePiece[] => session.pieces
    .filter(piece => piece.color === color)
    .sort((a, b) => PALETTE_ORDER.indexOf(a.type) - PALETTE_ORDER.indexOf(b.type) || a.origin.localeCompare(b.origin))
    .map(piece => ({ id: piece.id, type: piece.type, name: session.instruments[piece.id]?.name ?? tr(pieceNames[piece.type]) }))
  const squareAt = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    return studySquare((clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height, study, side)
  }
  // The palette sounds through a copy already on the board; an instrument with no piece placed stays silent.
  const paletteVoice = (sourceId: string) => boardPieces.find(piece => piece.id === sourceId) ?? boardPieces.find(piece => piece.instrumentId === sourceId)
  const paletteAudition = useRef<string | null>(null)
  const palette = (color: 'w' | 'b', justify: 'start' | 'end') => <PiecePalette
    color={color}
    justify={justify}
    pieces={paletteFor(color)}
    disabled={!ready || busy}
    onPress={id => { const voice = paletteVoice(id); paletteAudition.current = null; if (voice) { music.audition(voice.id, voice.square); music.releaseAudition() } }}
    onDragOver={(id, x, y) => {
      const square = squareAt(x, y), voice = paletteVoice(id)
      if (!voice || !square || paletteAudition.current === square) return
      paletteAudition.current = square
      music.audition(voice.id, square)
    }}
    onDrop={(id, x, y) => {
      paletteAudition.current = null
      music.endAudition()
      const square = squareAt(x, y)
      if (!square) return
      rememberPositions()
      const placed = placeCreativePiece(session, id, square)
      setSession(editedPosition(placed.session))
      select(placed.id)
      setPlaying(true)
    }}
    onCancel={() => { paletteAudition.current = null; music.releaseAudition() }}
  />
  function dropOffBoard(square: Square) {
    const piece = boardPieces.find(item => item.square === square)
    if (!piece) return
    music.endAudition()
    rememberPositions()
    setSession(current => editedPosition(removeCreativePiece(current, piece.id)))
    if (soloIds.has(piece.id)) { const next = new Set(soloIds); next.delete(piece.id); setSoloIds(next) }
    if (selectedId === piece.id && piece.id !== piece.instrumentId) setSelectedId(piece.instrumentId)
  }

  const cardActions: Record<PowerCardKind, PowerCardAction> = {
    best: { disabled: analysis.busy, onClick: () => showRankedMoves('best'), title: inMatch ? tr('Best moves') : tr(selected.color === 'w' ? 'Best moves for White (the selected piece’s side)' : 'Best moves for Black (the selected piece’s side)') },
    worst: { disabled: analysis.busy, onClick: () => showRankedMoves('worst'), title: inMatch ? tr('Worst moves') : tr(selected.color === 'w' ? 'Worst moves for White (the selected piece’s side)' : 'Worst moves for Black (the selected piece’s side)') },
    undo: { disabled: historyLength === 0, onClick: undoPositions, title: tr('Undo the last piece move') },
    freeze: { disabled: true, title: tr('Freeze only works in matches') },
    shield: { disabled: true, title: tr('Shield only works in matches') },
  }

  const widgets = CREATIVE_WIDGETS.map(widget => <CreativeWidget
    key={widget.id}
    id={widget.id}
    title={widget.id === 'band' ? tr('{n} voices', { n: boardPieces.length }) : tr(widget.title)}
    titleNote={widget.id === 'band' ? tr('({n} active)', { n: activeCount }) : undefined}
    on={widgetOn[widget.id]}
    onToggle={() => toggleWidget(widget.id)}
    position={widgetLayout.positions[widget.id]}
    onPositionChange={position => setWidgetLayout(layout => ({ ...layout, positions: { ...layout.positions, [widget.id]: position } }))}
    size={widgetLayout.sizes[widget.id]}
    onSizeChange={size => setWidgetLayout(layout => ({ ...layout, sizes: { ...layout.sizes, [widget.id]: size } }))}
    zIndex={30 + widgetOrder.indexOf(widget.id)}
    onFront={() => bringToFront(widget.id)}
    cityColor={boardColor}
    stacked={stacked}
    widgetRef={widgetRefs[widget.id]}
    info={widgetInfo[widget.id]}
  >{widgetContent[widget.id]}</CreativeWidget>)

  const defaultWidth = stacked ? 'min(90vw, 480px)' : CREATIVE_BOARD_WIDTH
  return <main className={styles.lab} data-disable-text-selection data-stacked={stacked || undefined} ref={rootRef} style={{ '--game-board-width': boardResize.width === null ? defaultWidth : `${boardResize.width}px`, '--power-cards-width': cardsResize.width === null ? defaultWidth : `${cardsResize.width}px` } as React.CSSProperties}>
    <header data-pad-zone="header" className={`${styles.studio} ${styles.labHeader}`}>
      <Link href="/" aria-label={tr('Back to the world')} className={styles.back}><ArrowLeft size={18} /></Link>
      <h1 className={styles.labTitle}>Chickenchess Lab<VersionChangelog /></h1>
      <RecordButton />
      <GamePreferences />
    </header>

    {!stacked && <GameWidgetConnections visible pieceConnections={connections} />}
    {!stacked && <GameWidgetConnections overlay visible pieceConnections={hoverConnections} />}

    <div className={styles.stage}>
      <div className={styles.boardGroup} style={{ translate: boardPan.translate }}>
        <div className={`${styles.boardRow} ${inMatch ? styles.studyTurn : ''}`}>{inMatch
          ? token && room.status !== 'connected' ? tr('Waiting for opponent') : <StudyStatus game={boardGame} side={side} bot={bot} />
          : palette(opposite(side), 'end')}</div>
        <div ref={boardRef} className={styles.board} style={boardShape(study)} role="group" aria-label={tr('Creative board')} aria-busy={!music.auditionReady}>
          <BoardResizeHandles enabled={boardResize.enabled} onStart={boardResize.startResize} onResizeBy={boardResize.resizeBy} onCancel={boardResize.cancelResize} />
          <fieldset className={styles.boardReadyGate} disabled={!music.auditionReady} onMouseDownCapture={music.unlock}
            onPointerUpCapture={event => { if (event.pointerType !== 'mouse') music.unlock() }}>
          <ChessgroundBoard
            key={`${side}-${rows}-${columns}-${inMatch ? fen : 'edit'}`}
            game={boardGame}
            dimensions={study}
            orientation={orientation}
            playerColor={side}
            deferMoves
            movesDisabled={busy || (!!token && room.status !== 'connected')}
            onMove={move => { if (inMatch && turn === side) commitMove(move.from, move.to) }}
            onPieceDoubleTap={square => {
              const piece = boardPieces.find(item => item.square === square)
              if (piece) toggleActive(piece.id)
            }}
            cityColor={boardColor}
            isThinking={false}
            synthSelectedSquare={boardSelected && selectedOnBoard ? selected.square as Square : null}
            activeSquares={boardActiveSquares}
            musicPulseMonitor={music.pulseMonitor}
            analysisArrows={analysisArrows}
            onEmptySquarePointerDown={boardPan.enabled ? boardPan.startPan : undefined}
            onBoardClick={square => {
              const piece = boardPieces.find(item => item.square === square)
              // Updating the instrument editors can compile every variation.
              // Let the gesture submit its sample before that lower-priority render.
              if (piece) startTransition(() => { setSelectedId(piece.id); setBoardSelected(true) })
              else { music.endAudition(); setBoardSelected(false) }
            }}
            onPieceHold={square => {
              const id = boardPieces.find(item => item.square === square)?.id
              if (id) music.audition(id, square)
            }}
            onDragOverSquare={(from, to) => {
              const id = boardPieces.find(item => item.square === from)?.id
              if (id) music.audition(id, to)
            }}
            onPieceRelease={music.releaseAudition}
            onPieceCancel={music.endAudition}
            freeMode={inMatch ? undefined : {
              mode: 'move',
              auditionPiece: { color: selected.color, type: selected.type },
              onMove: (from, to) => {
                const piece = boardPieces.find(item => item.square === from)
                if (!piece) return
                setPlaying(true)
                select(piece.id)
                rememberPositions()
                setSession(current => editedPosition(moveCreativePiece(current, piece.id, to)))
              },
              onDropOutside: dropOffBoard,
              onTogglePiece: square => {
                const piece = boardPieces.find(item => item.square === square)
                if (piece) { select(piece.id); toggleActive(piece.id) }
              },
              squareLabel: square => {
                const piece = boardPieces.find(item => item.square === square)
                return `${square}${piece ? ` · ${tr(pieceNames[piece.type])} ${tr(piece.color === 'w' ? 'white' : 'black')} · ${session.instruments[piece.instrumentId].name} · ${tr(piece.active ? 'active' : 'inactive')}` : ` · ${tr('empty')}`}`
              },
            }}
          />
          </fieldset>
          {!music.auditionReady && <div className={styles.boardLoading} role="status">{tr('Preparing kit sounds…')}</div>}
        </div>
        <div className={styles.boardRow}>
          {!inMatch && palette(side, 'start')}
        </div>
      </div>
      <PowerCardHand hideCost visible={ready} undoAnimationKey={undoAnimationKey} rowRef={powerCardsRef} resize={{ enabled: cardsResize.enabled, onStart: cardsResize.startResize, onResizeBy: cardsResize.resizeBy, onCancel: cardsResize.cancelResize }} move={cardsPan.enabled ? { translate: cardsPan.translate, moving: cardsPan.panning, onPointerDown: cardsPan.startPan } : undefined} actions={cardActions} />
    </div>

    {stacked ? <div className={styles.widgetStack}>{widgets}</div> : widgets}
  </main>
}
