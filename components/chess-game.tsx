"use client"

import { GamePreferences } from "./game-preferences"
import { PowerCardHand } from "./power-card-hand"
import { PowerTargetingOverlay } from "./power-targeting-overlay"
import { animateInsufficientEggs, getOfflineMulliganPreviewMoves, HISTORY_MULLIGAN_STEP_COST, HISTORY_PREVIEW_STEP_MS } from "@/lib/power-presentation"
import { NO_SQUARES, useHistoryMulligan } from "@/hooks/use-history-mulligan"
import { HistoryMulliganCard } from "./match/history-mulligan-card"
import { launchPowerCardFlight, measurePowerCardRect, type ScreenRect } from "@/lib/power-card-flight"
import { usePowerDisplay } from "@/hooks/use-power-display"
import { useChancePosition } from "@/hooks/use-chance-position"
import { useSpectrogramMode } from "@/hooks/use-spectrogram-mode"
import { useCrossfaderSync } from "@/hooks/use-crossfader-sync"
import { useCrossfaderPosition } from "@/hooks/use-crossfader-position"
import { useMatchCrossfader } from "@/hooks/use-match-crossfader"
import { useAwardAnimations } from "@/hooks/use-award-animations"

import moveMessages from "@/data/ui/move-messages.json"

import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from "react"
import { Chess, type Move, type Square } from "chess.js"
import { cn } from "@/lib/utils"
import type { CityData } from "@/lib/cities-data"
import { ChessgroundBoard, PiecesSVG, type AnalysisArrow } from "./chessground-board"
import { usePowerTargetingGesture } from '@/hooks/use-power-targeting-gesture'
import { LiveCodeWidget } from "./live-code-widget"
import { StockfishDebugOverlay } from "./stockfish-debug-overlay"
import { SynthControlPanel } from "./synth-control-panel"
import { MusicSongPanel, MusicSongSections, type SongPanelLink } from "./music-song-panel"
import { PieceDebugWidget } from "./piece-debug-widget"
import { useMusic } from "@/hooks/use-music"
import { MusicTransportReadout, MusicVoiceBadge, MusicVoiceReadout } from './music-playback'
import { MusicHarmonyReadout } from './music-transition-view'
import { VersionChangelog } from './version-changelog'
import { VictoryBasket } from './victory-basket'
import { matchEggPayout, matchEggSources } from '@/lib/match-eggs'
import { trackMatchCompleted, trackMatchStarted } from '@/lib/game-analytics'
import { useSfx } from "@/hooks/use-sfx"
import { Button } from "@/components/ui/button"
import { DEFAULT_EFFECTS, DEFAULT_GLOBAL_EFFECTS, type GlobalEffects } from "@/lib/types"
import { Undo2, Redo2, Snowflake, Shield, Eye } from "lucide-react"
import { toast } from "sonner"
import { conquerCity, getPlayerProfile, settleCityDraw, markRankedMoveNotice, rankedMoveEggReward, STARTING_MATCH_GOLDEN_EGGS, type RankedMoveReward } from "@/lib/game-progression"
import { RELEASE_LABEL } from "@/lib/release"
import { analysisLogSummary, appendMatchLog, copyMatchLog, formatMatchLog, type MatchLogEvent } from "@/lib/match-log"
import { EGG_REWARDS, cappedMatchEggs, rankedMoveEggsForPosition, rankedMoveStreakKind, rankedStreakDoubles, squareEggsExtraMs } from "@/lib/egg-rewards"
import { MixerWidget } from "./mixer-widget"
import { BoardCrossfader } from "./crossfader-control"
import { BOARD_HEADER_CHIP_CLASS, BoardMusicSelectors, type BoardDropdownId } from "./board-music-selectors"
import { SpectrogramWidget } from "./spectrogram-widget"
import { isConstrainedDevice } from "@/lib/performance"
import { ChessEvaluationQueue, STOCKFISH_WORKER_URL, rankedMoveRewardDetails, rememberMoveSuggestions, squareEggTargets, squareMoveRewardDetails, type ShownMoveSuggestions, type ChessMoveAnalysis, type StockfishTrace } from "@/lib/chess-evaluation"
import { WidgetToggleLayer } from "./widget-toggle-layer"
import { useWidgetMinimize } from "./widget-minimize"
import { OpponentMoveTimer } from "@/lib/opponent-move-timer"
import { advanceMatchPowers, canUseMatchPower, createMatchPower, hasUsedPowerThisTurn, permittedPowerMoves, permitsPowerMove, shieldCaptureBlockMessage, type MatchPower, type MatchPowerKind } from "@/lib/chess-powers"
import { clonePoweredChess, freezeApplicationError, makePoweredChess, setPoweredChessPowers, stockfishSupportsPosition, syncPoweredMoveSan } from "@/lib/powered-chess"
import { analyzePoweredMovesInWorker } from "@/lib/powered-analysis-client"
import { useGameWidgetLayout } from "@/hooks/use-game-widget-layout"
import { launchEggFlight, type EggFlight } from "@/lib/egg-flight"
import { useCapturedPieces, useMatchViewport } from "@/hooks/use-match-layout"
import { CapturedPieces } from "./match/captured-pieces"
import { EggCounter, MATCH_STATUS_TEXT_CLASS, MatchStatus } from "./match/egg-counter"
import { BotAvatar, BotProfileDialog, CounterAvatarFace, OwnChickenAvatar, PlayerProfileDialog } from "./match/match-avatars"
import { GameplayTipDialog, useGameplayTip } from "./match/gameplay-tip"
import { MATCH_HEADER_BUTTON_CLASS, MatchViewControls } from "./match/match-view-controls"
import { InviteFriendDialog, useMatchInvite } from "./match/match-invite"
import { PlayerKitSelectors } from "./match/player-kit-selectors"
import { tonalityCost } from "@/lib/music/tonality-cost"
import type { CreativeSession } from "@/lib/music/creative"
import { loadCityKit } from "@/lib/music/city-kits"
import { ensureCityKits } from "@/lib/music/city-kit-store"
import { useCityKitsReady } from "@/hooks/use-city-kits"
import { BOARD_CARDS_RESIZE_RATIO, powerCardsResizeLimits, useBoardResize } from "@/hooks/use-board-resize"
import { DESKTOP_CARDS_WIDTH, embedRestOffsets, matchRestOffsets, useBoardPan } from "@/hooks/use-board-pan"
import { arrowsForAnalysis, type AnalysisArrowKind } from "@/lib/analysis-arrows"
import { BoardResizeHandles } from "./board-resize-handles"
import { GameActionCostHint, GameActionRow, GameBoardChanceBar, GameCityBackground, GameCityTitleIntro, GameFooter, GameWidgetConnections, GameWidgetEntranceStyles, GlobeGridIcon } from "./game-presentation"
import { chessUndoPly } from "@/lib/pigchicken/chess-table"
import { BotControlWidget } from "./bot-control-widget"
import { BOT_KIND_NAMES, BOT_LEVEL_NAMES, ChessBot, DEFAULT_BOT_ID, DEFAULT_BOT_PROFILES, findBotProfile, getBotConfigParams, type BotConfigParams, type BotKind, type BotLevel, type BotProfile } from "@/lib/chess-bots"
import { loadEditableBotProfiles, saveBotProfile } from "@/lib/admin/bot-profiles-client"
import { isAdminUser } from "@/lib/admin/access"
import { msg, t as tr, useT } from "@/lib/i18n"
import { useOnline } from "./online/online-provider"
import { ChickenHeadIcon } from "./chicken/chicken-vestiario"
import type { ChickenLook } from "@/lib/chicken/look-art"
import type { Occurrence, Trigger } from "@/lib/music/reactions"
import { duckSourceOptions } from "@/lib/music/sound-design"


/** A match played over the Pátio, at a Mesa de chickenchess (components/pigchicken/patio-chess.tsx). */
export interface ChessEmbed {
  /** Black is played by a second person at this screen instead of the bot. */
  hotseat: boolean
  /** How loud the music is where the Pátio's player stands (the table's Raio do som) times the Pátio's own volume
   * for these matches, 0 to 1. */
  volume: number
  /** The Pátio's volume for these matches alone (lib/pigchicken/mixer.ts), 0 to 1: the match's sound effects. */
  sfxVolume?: number
  /** Plain chess: only the board and the captured pieces (no eggs, powers, cards, widgets, music nor its selectors). */
  plain?: boolean
  /** How hard the bot plays (its kind follows `plain`); it does not change during the match. */
  bot?: BotLevel
  /** Who sits at each side of the table, White at the left stool: the face beside that side's eggs and its name. */
  faces?: Record<'w' | 'b', { look: ChickenLook | null; name?: string } | null>
  /** Shown right of the Harmonia dropdown, over the board (the Pátio's Encerrar and Minimizar partida). */
  headerEnd?: React.ReactNode
  /** Whether the music engine runs at all (off outside the table's radius, to save the device). */
  audible: boolean
  /** The match ended on the board: checkmate for one side, or a draw. */
  onResult: (result: 'w' | 'b' | 'draw') => void
  /** The sides this screen plays: both (two people at this screen, or one against the bot), one of them (the other
   * one is played on another screen), or none (it only watches). */
  side?: 'w' | 'b' | 'both' | null
  /** This screen runs the bot (Black); off, Black's moves come from `acts`. */
  botHere?: boolean
  /** Everything played in the match so far, as the table has it: moves in UCI, powers as `P:<kind>:<square>`, a
   * Mulligan as `U:<half-moves left>`. The ones this screen did not play yet are played here. */
  acts?: readonly string[]
  /** A move or a power played on this screen: its number in the match and the position after it. */
  onAct?: (act: string, n: number, fen: string) => void
  /** What this screen played no longer matches the table's acts: start again from them. */
  onDesync?: () => void
  /** The match ended: the golden eggs this screen's player takes from it (the campaign's rule: a win takes both
   * counters, a draw splits them, a loss takes none) and the side that takes them. Once per match. */
  onEggs?: (eggs: number, side: 'w' | 'b') => void
}

interface ChessGameProps {
  city: CityData
  onBack: () => void
  panelsFollowPlayerTurn: boolean
  /** Other game modes can show the Best/Worst glyph behind the destination piece. */
  showRankedMoveMarks?: boolean
  /** Over the Pátio: no intro text nor city background, the board comes in at once, no campaign progress. */
  embed?: ChessEmbed
}

// the height the Pátio's header takes from a match over it (set by components/pigchicken/patio-chess.tsx)
const EMBED_TOP = "var(--patio-chess-top, 56px)"
// a match over the Pátio opens (on a computer) with the board over its table and the players on it, the hand under one
// half of the board (hooks/use-board-pan.ts, embedRestOffsets) and the Mixer and the Partitura at its sides
const EMBED_BOARD_WIDTH = `min(90vw,calc(100dvh - 350px - ${EMBED_TOP}),48.5dvh,512px)`
const EMBED_CARDS_WIDTH = "min(90vw,44.6dvh,512px)"
const EMBED_MARGIN_TOP = `max(30px, calc(50vh - 393px - ${EMBED_TOP}))`
const EMBED_ANCHORS = { mixer: { dx: -168, dy: 49 }, knobs: { dx: 107, dy: -88 }, minTop: 8 }
const NONE_FOLDED = () => false, ALL_FOLDED = () => true, EMBED_FOLDED = (id: string) => id !== 'mixer' && id !== 'knobs'
// Campaign opening: pause between the lines, and from the last line to the button
const INTRO_LINE_DELAY_MS = 1500
const INTRO_BUTTON_DELAY_MS = 2000

const { BEST_MOVE_MESSAGES, BEST_MOVES_WITH_WORST_SCORES_MESSAGES, OTHER_PIECE_BEST_MESSAGES, OTHER_PIECE_WORST_MESSAGES, WORST_MOVE_MESSAGES, BEST_STREAK_MESSAGES, WORST_STREAK_MESSAGES, BEST_STREAK_6_PLUS_MESSAGES, WORST_STREAK_6_PLUS_MESSAGES, SINGLE_LEGAL_MOVE_MESSAGES } = moveMessages

function randomMessage(messages: string[]) {
  return messages[Math.floor(Math.random() * messages.length)]
}

function rankedStreakFromHistory(history: Move[], classifications: Map<string, RankedMoveReward | null>) {
  let kind: RankedMoveReward | null = null
  let count = 0
  for (const move of history) {
    if (move.color !== 'w') continue
    const key = `${move.before}|${move.from}${move.to}${move.promotion ?? ''}`
    const next = classifications.get(key) ?? null
    if (next) {
      count = next === kind ? count + 1 : 1
      kind = next
    } else {
      count = 0
      kind = null
    }
  }
  return { kind, count }
}

function stockfishPosition(game: Chess): string {
  const history = game.history({ verbose: true })
  if (!history.length) return `position fen ${game.fen()}`
  const replay = new Chess(history[0].before)
  try {
    for (const move of history) replay.move({ from: move.from, to: move.to, promotion: move.promotion })
    if (replay.fen() === game.fen()) return `position fen ${history[0].before} moves ${history.map(move => `${move.from}${move.to}${move.promotion ?? ''}`).join(' ')}`
  } catch { /* A protected king may have made a move chess.js normally rejects. */ }
  return `position fen ${game.fen()}`
}

function MoveAnalysisReadout({ analysis, status }: { analysis: ChessMoveAnalysis | null; status?: string }) {
  const t = useT()
  if (status) return <div className="text-white/40">{t(status)}</div>
  if (!analysis) return <div className="text-white/40">{t("Analisando movimentos…")}</div>
  if (analysis.source === 'powers') return <div aria-label={t("Desempenho da análise")} className="border-t border-white/15 pt-2 text-white/40">{t("Análise com poderes · {moves} lances · {nodes} respostas · {ms} ms", { moves: analysis.legalMoves, nodes: analysis.nodes.toLocaleString(), ms: analysis.elapsedMs })}</div>
  return <div aria-label={t("Desempenho da análise")} className="border-t border-white/15 pt-2">
    <div className="text-white/40">{t(analysis.final ? 'Estimativa final' : 'Prévia em atualização')} · {t(analysis.side === 'w' ? 'brancas a jogar' : 'pretas a jogar')} · {t("avaliação {quickMs} ms / prof. {quickDepth} · ranking {engineMs} ms / prof. {depth} · {nodes} nós", { quickMs: analysis.quickMs, quickDepth: analysis.quickDepth, engineMs: analysis.engineMs, depth: analysis.depth, nodes: (analysis.quickNodes + analysis.nodes).toLocaleString() })}</div>
    {!analysis.complete&&<div className="text-white/40">{t("Orçamento esgotado antes de comparar todas as jogadas.")}</div>}
  </div>
}

/** The match of a city, mounted once the city's official kit was checked in the database. */
export function ChessGame(props: ChessGameProps) {
  if (useCityKitsReady([props.city.id])) return <ChessMatch {...props} />
  return props.embed ? null : <div aria-hidden="true" className="min-h-dvh bg-black" />
}

function ChessMatch({ city, onBack, panelsFollowPlayerTurn, showRankedMoveMarks = false, embed }: ChessGameProps) {
  const embedRef = useRef(embed)
  embedRef.current = embed
  const hotseat = !!embed?.hotseat
  const plain = !!embed?.plain
  // over the Pátio, a match played across screens: the side this screen moves (both at one screen), none when it
  // watches; the powers are the ones of the side this screen plays
  const netSide = embed?.side === undefined ? 'both' : embed.side
  const watching = netSide === null
  const powerColor: 'w' | 'b' = netSide === 'b' ? 'b' : 'w'
  const netLocked = !!embed?.acts
  // at a table of the Pátio the Mulligan is for whoever plays the bot, until the match is decided (the mate there
  // already gave its prizes)
  const undoLocked = plain || (netLocked && !(embed?.botHere && netSide === 'w'))
  // the acts of the match this screen has on its board (its own and the ones that came), and how it tells its own
  const netLogRef = useRef<string[]>([])
  const netReplayingRef = useRef(false)
  const netEmitRef = useRef<(act: string, fen: string) => void>(() => {})
  netEmitRef.current = (act, fen) => {
    const e = embedRef.current
    if (!e?.onAct || netReplayingRef.current) return
    const n = netLogRef.current.length
    netLogRef.current.push(act)
    e.onAct(act, n, fen)
  }
  // White at the bottom, except for whoever plays Black at a table of the Pátio; mixer rows follow the orientation.
  const t = useT()
  const boardOrientation: "white" | "black" = netSide === 'b' ? "black" : "white"
  const [game, setGame] = useState(() => makePoweredChess(new Chess()))
  // over the Pátio the powers are always the hand of cards (the match has no Preferências there)
  const [savedPowerDisplay, setPowerDisplay] = usePowerDisplay()
  const powerDisplay = embed ? "cards" : savedPowerDisplay
  const online = useOnline()
  const isAdmin = isAdminUser(online.user)
  const ownNickname = online.profile?.display_name?.trim() || null
  const [chancePosition, setChancePosition] = useChancePosition()
  const [spectrogramMode, setSpectrogramMode] = useSpectrogramMode()
  const [crossfaderSync, setCrossfaderSync] = useCrossfaderSync()
  const [crossfaderPosition, setCrossfaderPosition] = useCrossfaderPosition()
  // Off: rewarded moves keep their phrases and egg totals, without flying eggs or the Best/Worst whistle.
  const [awardAnimations, setAwardAnimations] = useAwardAnimations()
  const awardAnimationsRef = useRef(awardAnimations)
  awardAnimationsRef.current = awardAnimations
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasPlaybackStarted, setHasPlaybackStarted] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)
  const [isThinking, setIsThinking] = useState(false)
  const [moveHistory, setMoveHistory] = useState<string[]>([])
  const [redoStack, setRedoStack] = useState<string[]>([]) // Stack of SAN moves to redo
  const redoStackRef = useRef<string[]>([])
  const powerTimelineRef = useRef<Array<{ game: Chess; powers: MatchPower[] }>>([{ game: clonePoweredChess(game, []), powers: [] }])
  const redoTimelineRef = useRef<Array<{ game: Chess; powers: MatchPower[] }>>([])
  const [undoAnimationKey, setUndoAnimationKey] = useState(0)
  const [gameStatus, setGameStatus] = useState<string>(msg("Your move"))
  const [botProfiles, setBotProfiles] = useState<BotProfile[]>(() => DEFAULT_BOT_PROFILES)
  // over the Pátio the table (or the NPC at it) says which bot plays
  const firstBotId = (embed?.bot && findBotProfile(DEFAULT_BOT_PROFILES, plain ? 'pure' : 'chicken', embed.bot)?.id) ?? DEFAULT_BOT_ID
  const [selectedBotId, setSelectedBotId] = useState<string>(firstBotId)
  const selectedBotProfile = useMemo(
    () => botProfiles.find(profile => profile.id === selectedBotId) ?? botProfiles[0] ?? DEFAULT_BOT_PROFILES[0],
    [botProfiles, selectedBotId],
  )
  const [botParams, setBotParams] = useState<BotConfigParams>(() => getBotConfigParams(DEFAULT_BOT_PROFILES.find(profile => profile.id === firstBotId) ?? DEFAULT_BOT_PROFILES[0]))
  const activeBot = useMemo(() => new ChessBot(selectedBotProfile, botParams), [selectedBotProfile, botParams])
  const activeBotRef = useRef<ChessBot>(activeBot)
  activeBotRef.current = activeBot
  const [openDropdown, setOpenDropdown] = useState<BoardDropdownId>(null)
  // Every city starts on Easy Pure Chess; the menu can override it for this match.
  useEffect(() => {
    const initialBot = botProfiles.find(profile => profile.id === firstBotId) ?? botProfiles[0] ?? DEFAULT_BOT_PROFILES[0]
    setSelectedBotId(initialBot.id)
    setBotParams(getBotConfigParams(initialBot))
  }, [city.id, firstBotId])

  useEffect(() => {
    const updateVisibility = () => setTabVisible(document.visibilityState === 'visible')
    updateVisibility()
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

  const [globalEffects, setGlobalEffects] = useState<GlobalEffects>({ ...DEFAULT_GLOBAL_EFFECTS, bpm: city.bpm })
  const [lastEvalScore, setLastEvalScore] = useState<number | null>(null)
  const lastEvalScoreRef = useRef<number | null>(null)
  lastEvalScoreRef.current = lastEvalScore
  const [lastEvalMate, setLastEvalMate] = useState<number | null>(null)
  const lastEvalMateRef = useRef<number | null>(null)
  lastEvalMateRef.current = lastEvalMate
  const [evaluationError, setEvaluationError] = useState<string | null>(null)
  const [stockfishDebugOn, setStockfishDebugOn] = useState(false)
  const [stockfishDebugPosition, setStockfishDebugPosition] = useState<{ x: number; y: number } | null>(null)
  const stockfishDebugOnRef = useRef(false)
  const [stockfishTrace, setStockfishTrace] = useState<StockfishTrace | null>(null)
  const stockfishTraceRef = useRef<StockfishTrace | null>(null)
  const stockfishTraceTimerRef = useRef<number | null>(null)
  const [workerEpoch, setWorkerEpoch] = useState(0)
  const workerRetriesRef = useRef(0)
  const workerRetryTimerRef = useRef<number | null>(null)
  const aiMoveCallbackRef = useRef<(uci: string) => void>(() => {})
  const aiMoveTimerRef = useRef<OpponentMoveTimer | null>(null)
  if (!aiMoveTimerRef.current) aiMoveTimerRef.current = new OpponentMoveTimer()
  const aiMoveCandidateRef = useRef<{ fen: string; uci: string } | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [moveAnalysis, setMoveAnalysis] = useState<ChessMoveAnalysis | null>(null)
  const [liveMoveAnalysis, setLiveMoveAnalysis] = useState<ChessMoveAnalysis | null>(null)
  const currentCompleteAnalysisRef = useRef<ChessMoveAnalysis | null>(null)
  const botPrePowerAnalysisRef = useRef<ChessMoveAnalysis | null>(null)
  const analysisArrowKindRef = useRef<AnalysisArrowKind | null>(null)
  const pendingShownSuggestionsRef = useRef<ShownMoveSuggestions | null>(null)
  const shownSuggestionsRef = useRef<ShownMoveSuggestions[]>([])
  // The group whose eggs sit on its destination squares; any piece landing there earns them.
  const [squareEggGroup, setSquareEggGroup] = useState<ShownMoveSuggestions | null>(null)
  const squareEggGroupRef = useRef<ShownMoveSuggestions | null>(null)
  // When the square eggs start fading (epoch ms); they are gone, and no longer pay any piece, after the fade.
  const [squareEggFadeAt, setSquareEggFadeAt] = useState<number | null>(null)
  const squareEggTimeoutRef = useRef<number | null>(null)
  const suggestionPositionKeyRef = useRef<string | null>(null)

  const [visibleEggs, setVisibleEggs] = useState(STARTING_MATCH_GOLDEN_EGGS)
  const playerEggBalanceRef = useRef(STARTING_MATCH_GOLDEN_EGGS)
  const opponentEggBalanceRef = useRef(STARTING_MATCH_GOLDEN_EGGS)
  const botTurnCountRef = useRef(0)
  const botLastWorstTurnRef = useRef<number | null>(null)
  const botLastPowerTurnRef = useRef<Record<MatchPowerKind, number | null>>({ freeze: null, shield: null })
  const debugEggClicksRef = useRef(0)
  const collectedMatchEggsRef = useRef(0)
  /** Eggs earned while the player's counter was full: the only match eggs that add historic points. */
  const historicMatchPointsRef = useRef(0)
  const victoryToastRef = useRef<string | number | null>(null)
  // Bot checkmate keeps the match open for a Mulligan; this notice offers the way back to the globe.
  const defeatToastRef = useRef<string | number | null>(null)
  const dismissDefeatToast = useCallback(() => {
    if (defeatToastRef.current !== null) toast.dismiss(defeatToastRef.current)
    defeatToastRef.current = null
  }, [])
  useEffect(() => () => {
    if (victoryToastRef.current !== null) toast.dismiss(victoryToastRef.current)
    if (defeatToastRef.current !== null) toast.dismiss(defeatToastRef.current)
  }, [])
  const victorySettledRef = useRef(false)
  const reportedMatchResultRef = useRef<string | null>(null)
  const reportedMatchStartRef = useRef(false)
  const matchStartedAtRef = useRef<number | null>(null)
  const matchUsageRef = useRef({ freeze: 0, shield: 0, undo: 0, redo: 0, best: 0, worst: 0 })
  const [rankedMoveMark, setRankedMoveMark] = useState<{ square: Square; kind: RankedMoveReward; id: number } | null>(null)
  const [rankedMoveAnnouncement, setRankedMoveAnnouncement] = useState<{ square: Square; kind: RankedMoveReward | 'neutral'; id: number; headline: string; earnedEggs: number; streak: boolean; comeback?: boolean } | null>(null)
  const [eggFlight, setEggFlight] = useState<EggFlight | null>(null)
  const [hoveredCostAction, setHoveredCostAction] = useState<'best' | 'undo' | 'redo' | 'worst' | 'freeze' | 'shield' | null>(null)
  const costHintTimerRef = useRef<number | null>(null)
  const costHintHideTimerRef = useRef<number | null>(null)
  const [mulliganPreviewActive, setMulliganPreviewActive] = useState(false)
  const mulliganPreviewMoves = useMemo(() => {
    if (!mulliganPreviewActive) return null
    return getOfflineMulliganPreviewMoves(game)
  }, [mulliganPreviewActive, game])
  const opponentEggCounterRef = useRef<HTMLDivElement | null>(null)
  const [visibleOpponentEggs, setVisibleOpponentEggs] = useState(STARTING_MATCH_GOLDEN_EGGS)
  const eggCounterRef = useRef<HTMLDivElement | null>(null)
  const [armedPower, setArmedPower] = useState<MatchPowerKind | null>(null)
  const [flyingPowerCard, setFlyingPowerCard] = useState<MatchPowerKind | null>(null)
  const [matchPowers, setMatchPowers] = useState<MatchPower[]>([])
  // Powers, Mulligan and Best/Worst have no trace in the move list, so the music keeps its own log.
  const [reactionLog, setReactionLog] = useState<Occurrence[]>([])
  const recordReaction = useCallback((trigger: Trigger, color: 'w' | 'b', ply: number) => setReactionLog(log => [...log, { trigger, color, ply }].slice(-128)), [])
  // Diagnostic log copied from Preferences: every move with its egg reward state, powers, Undo/Redo and views.
  const matchLogRef = useRef<MatchLogEvent[]>([])
  const loggedGameOverFenRef = useRef<string | null>(null)
  const logMatch = useCallback((event: MatchLogEvent) => appendMatchLog(matchLogRef.current, {
    ...event,
    eggsAfter: { w: playerEggBalanceRef.current, b: opponentEggBalanceRef.current },
    ...(matchPowersRef.current.length ? { powers: matchPowersRef.current.map(power => `${power.kind} ${power.square} ${power.appliedBy ?? 'w'}`) } : {}),
  }), [])
  const matchPowersRef = useRef<MatchPower[]>([])
  const playerHasActivePower = matchPowers.some(p => (p.appliedBy ?? 'w') === (embed?.side === 'b' ? 'b' : 'w'))
  const powerButtonRefs = useRef<Record<MatchPowerKind, HTMLButtonElement | null>>({ freeze: null, shield: null })
  const powerSerialRef = useRef(0)
  const rewardedMovesRef = useRef(new Set<string>())
  const rankedMoveKindsRef = useRef(new Map<string, RankedMoveReward | null>())
  const rankedMoveStreakRef = useRef<{ kind: RankedMoveReward | null; count: number }>({ kind: null, count: 0 })
  const botRewardedMovesRef = useRef(new Set<string>())
  const botRankedMoveStreakRef = useRef<{ kind: RankedMoveReward | null; count: number }>({ kind: null, count: 0 })
  const rewardSerialRef = useRef(0)
  const rewardMarkTimerRef = useRef<number | null>(null)
  const rewardAnnouncementTimerRef = useRef<number | null>(null)
  const flightCleanupsRef = useRef(new Set<() => void>())
  const [analysisArrows, setAnalysisArrows] = useState<AnalysisArrow[]>([])
  const analysisArrowTimeoutRef = useRef<number | null>(null)
 
  const gameRef = useRef(game)
  const rewardedCheckmateFenRef = useRef<string | null>(null)
  const settledDrawFenRef = useRef<string | null>(null)
  const evaluationQueueRef = useRef<ChessEvaluationQueue | null>(null)
  const poweredAnalysisSequenceRef = useRef(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const centerContainerRef = useRef<HTMLDivElement | null>(null)
  const knobsRef = useRef<HTMLDivElement | null>(null)
  const knobsHandleRef = useRef<HTMLDivElement | null>(null)
  const knobsToggleRef = useRef<HTMLButtonElement | null>(null)
  const knobsBackRef = useRef<HTMLButtonElement | null>(null)
  const pieceDebugRef = useRef<HTMLDivElement | null>(null)
  const pieceDebugHandleRef = useRef<HTMLDivElement | null>(null)
  const pieceDebugToggleRef = useRef<HTMLButtonElement | null>(null)
  const globalPanelRef = useRef<HTMLDivElement | null>(null)
  const globalPanelToggleRef = useRef<HTMLButtonElement | null>(null)
  const mixerRef = useRef<HTMLDivElement | null>(null)
  const mixerHandleRef = useRef<HTMLDivElement | null>(null)
  const mixerToggleRef = useRef<HTMLButtonElement | null>(null)
  const liveCodeRef = useRef<HTMLDivElement | null>(null)
  const liveCodeHandleRef = useRef<HTMLDivElement | null>(null)
  const liveCodeToggleRef = useRef<HTMLButtonElement | null>(null)
  const botControlRef = useRef<HTMLDivElement | null>(null)
  const botControlHandleRef = useRef<HTMLDivElement | null>(null)
  const botControlToggleRef = useRef<HTMLButtonElement | null>(null)
  const boardAreaRef = useRef<HTMLDivElement | null>(null)
  const movesTickerRef = useRef<HTMLDivElement>(null)
  const [knobsPosition, setKnobsPosition] = useState<{ x: number; y: number } | null>(null)
  const [pieceDebugPosition, setPieceDebugPosition] = useState<{ x: number; y: number } | null>(null)
  const [globalPanelPosition, setGlobalPanelPosition] = useState<{ x: number; y: number } | null>(null)
  const [mixerPosition, setMixerPosition] = useState<{ x: number; y: number } | null>(null)
  const [spectrogramPosition, setSpectrogramPosition] = useState<{ x: number; y: number } | null>(null)
  const [liveCodePosition, setLiveCodePosition] = useState<{ x: number; y: number } | null>(null)
  const [botControlPosition, setBotControlPosition] = useState<{ x: number; y: number } | null>(null)
  const [botControlOn, setBotControlOn] = useState(false)
  const [canSaveBot, setCanSaveBot] = useState(false)
  const [savingBot, setSavingBot] = useState(false)
  
  // Intro State
  // 0 = Intro Text, 1 = City Title, 2 = Board Descend, 3 = Game Active
  const [introPhase, setIntroPhase] = useState(embed ? 1 : 0)
  const [currentIntroLine, setCurrentIntroLine] = useState(0)
  const [showIntroButton, setShowIntroButton] = useState(false)
  const [showIntroBoxes, setShowIntroBoxes] = useState(false)
  const [showIntroGlow, setShowIntroGlow] = useState(true)
  const [introExitStarted, setIntroExitStarted] = useState(false)
  const gameplayTip = useGameplayTip(introPhase === 3 && !plain)
  const introStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const introVolumeFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const introStartRequestedRef = useRef(false)
  const introContinueRequestedRef = useRef(false)

  useEffect(() => () => {
    if (introStartTimerRef.current) clearTimeout(introStartTimerRef.current)
    if (introVolumeFadeTimerRef.current) clearTimeout(introVolumeFadeTimerRef.current)
  }, [])

  const [activeWidgetOrder, setActiveWidgetOrder] = useState<string[]>([])
  const [widgetTogglesReady, setWidgetTogglesReady] = useState(false)
  const [musicEngineOn, setMusicEngineOn] = useState(true)

  const [isBackgroundDark, setIsBackgroundDark] = useState(false)

  const boardScale = 1

  
    // Auto-scroll to end (right) when history changes
    useEffect(() => {
        if (movesTickerRef.current) {
            movesTickerRef.current.scrollTo({
                left: movesTickerRef.current.scrollWidth,
                behavior: "smooth"
            })
        }
    }, [moveHistory])
  
  // Intro Animation Logic
  useEffect(() => {
      if (introPhase !== 0 || showIntroButton) return
      // The last phrase is the button: it follows the lines above after a slightly longer pause.
      const lastLine = (city.introPhrases?.length || 0) - 2
      const timer = setTimeout(() => {
          if (currentIntroLine < lastLine) setCurrentIntroLine(currentIntroLine + 1)
          else setShowIntroButton(true)
      }, currentIntroLine < lastLine ? INTRO_LINE_DELAY_MS : INTRO_BUTTON_DELAY_MS)
      return () => clearTimeout(timer)
  }, [introPhase, city.introPhrases, currentIntroLine, showIntroButton])

  const skipIntro = () => {
      if (introPhase === 0) {
          setCurrentIntroLine(city.introPhrases?.length || 0)
          setShowIntroButton(true)
      }
  }

  const playIntroKick = () => {
      void engineRef.current?.resume()
      playDrum('bd', 0.7, 0.6)
  }

  const handleContinue = () => {
      if (introContinueRequestedRef.current) return
      introContinueRequestedRef.current = true
      playIntroKick()

      // Show the city title for five seconds, with an optional click to advance.
      setIntroPhase(1)
      setShowIntroBoxes(true)
      introStartRequestedRef.current = false
      if (introStartTimerRef.current) clearTimeout(introStartTimerRef.current)
      introStartTimerRef.current = setTimeout(() => handleStartGame(), 5000)
  }

  const beginGameTransition = () => {
      // Fade the city glow first, then fade the title itself over one second.
      engineRef.current?.playSeatbelt()
      setIntroExitStarted(true)
      setShowIntroGlow(false)
      setIsBackgroundDark(true)
      
      // Let the title chime ring through before starting the gameplay volume fade.
      introVolumeFadeTimerRef.current = setTimeout(() => {
          introVolumeFadeTimerRef.current = null
          if (engineRef.current) {
              engineRef.current.setGlobalVolume(0)
              if (engineRef.current.context && engineRef.current.context.state === 'suspended') {
                  engineRef.current.context.resume()
              }
          }
          handleGlobalEffectChange("volume", 0)

          let vol = 0
          const fadeInterval = setInterval(() => {
              vol += 0.05
              if (vol >= 0.8) {
                  vol = 0.8
                  clearInterval(fadeInterval)
              }
              handleGlobalEffectChange("volume", vol)
          }, 3000 / (0.8 / 0.05))
      }, 1500)

      // Wait for background darken (1s) before board descend
      setTimeout(() => {
          setIntroPhase(2) // Board Descend
          setTimeout(() => {
              setIntroPhase(3) // Game Active (Controls appear)
          }, 3500) // Finish descent and leave time for the 1.5 s title fade
      }, 1000)
  }

  const handleStartGame = () => {
      if (introStartRequestedRef.current) return
      introStartRequestedRef.current = true
      if (introStartTimerRef.current) clearTimeout(introStartTimerRef.current)
      introStartTimerRef.current = null
      beginGameTransition()
  }
  // over the Pátio the count was the intro: the title and the board come in at once
  const embedStartRef = useRef(handleStartGame)
  embedStartRef.current = handleStartGame
  useEffect(() => { if (embedRef.current) embedStartRef.current() }, [])

  const { isMobile, isPortraitMobile } = useMatchViewport(boardScale)
  // Minimizar: each widget folds down to its title strip; over the Pátio they begin folded, on a computer all but the
  // Mixer and the Partitura
  const widgetMinimize = useWidgetMinimize(!embed ? NONE_FOLDED : isMobile ? ALL_FOLDED : EMBED_FOLDED)
  const powerCardsRef = useRef<HTMLDivElement | null>(null)
  const boardResize = useBoardResize({ boardRef: boardAreaRef, enabled: !isPortraitMobile, scale: boardScale, reservedHeight: powerDisplay === "cards" ? () => (powerCardsRef.current?.offsetWidth ?? 0) * BOARD_CARDS_RESIZE_RATIO : undefined })
  const cardsResize = useBoardResize({ boardRef: powerCardsRef, enabled: !isPortraitMobile && powerDisplay === "cards", customLimits: powerCardsResizeLimits })
  // tablet/desktop open with the board and the hand where the 21/12/2026 layout puts them; over the Pátio, the hand to
  // the side where this screen's player sits
  const [restOffsets] = useState(() => {
    const width = typeof window === "undefined" ? 1280 : window.innerWidth
    return embed ? embedRestOffsets(width, typeof window === "undefined" ? 800 : window.innerHeight, netSide === 'b' ? 'right' : 'left') : matchRestOffsets(width)
  })
  const boardPan = useBoardPan({ boardRef: boardAreaRef, enabled: !isMobile && introPhase >= 3, defaultOffset: isMobile ? undefined : restOffsets.board })
  const cardsPan = useBoardPan({ boardRef: powerCardsRef, enabled: !isMobile && introPhase >= 3 && powerDisplay === "cards", defaultOffset: isMobile ? undefined : restOffsets.cards })
  // the buttons mode drags from its background like the cards
  const actionRowRef = useRef<HTMLDivElement | null>(null)
  const actionsPan = useBoardPan({ boardRef: actionRowRef, enabled: !isMobile && introPhase >= 3 && powerDisplay !== "cards" })

  const [knobsOn, setKnobsOn] = useState(false)
  const knobsManuallyClosedRef = useRef(false)
  const [songLinks, setSongLinks] = useState<SongPanelLink[]>([])
  // Piece Params shows the Song & Instruments list until the full params are opened.
  const [paramsOpen, setParamsOpen] = useState(false)
  // Section picked in the Sections bar: the Section scope of Piece params edits it.
  const [paramsSectionId, setParamsSectionId] = useState<string | null>(null)
  const [songMidiOn, setSongMidiOn] = useState(true)
  const mixerManuallyClosedRef = useRef(false)
  const musicWidgetsBeforeMuteRef = useRef<{
    mixer: boolean
    spectrogram: boolean
    knobs: boolean
    pieceDebug: boolean
    order: string[]
  } | null>(null)
  const restoreMusicWidgetsOnNextEffectRef = useRef(false)
  const firstMovePanelsActivatedRef = useRef(false)
  const [globalPanelOn, setGlobalPanelOn] = useState(false)
  const [mixerOn, setMixerOn] = useState(false)
  const [spectrogramOn, setSpectrogramOn] = useState(false)
  const [pieceDebugOn, setPieceDebugOn] = useState(false)
  const [liveCodeOn, setLiveCodeOn] = useState(false)
  const [codeBackdropOn, setCodeBackdropOn] = useState(false)
  const [codeTextOn, setCodeTextOn] = useState(true)
  const toggleCodeBackdrop = () => {
    const next = !codeBackdropOn
    setCodeBackdropOn(next)
    if (!next) {
      setLiveCodeOn(false)
      setPieceDebugOn(false)
      setBotControlOn(false)
      setActiveWidgetOrder(current => current.filter(id => id !== "liveCode" && id !== "pieceDebug" && id !== "botControl"))
      stockfishDebugOnRef.current = false
      setStockfishDebugOn(false)
    }
  }
  const toggleStockfishDebug = () => {
    const next = !stockfishDebugOnRef.current
    stockfishDebugOnRef.current = next
    setStockfishDebugOn(next)
    if (next) setStockfishTrace(stockfishTraceRef.current)
  }
  const restartStockfish = useCallback(() => {
    if (workerRetryTimerRef.current !== null) window.clearTimeout(workerRetryTimerRef.current)
    workerRetryTimerRef.current = null
    workerRetriesRef.current = 0
    setWorkerEpoch(epoch => epoch + 1)
  }, [])

  const deactivatePlaybackWidgets = useCallback(() => {
    setGlobalPanelOn(false)
    setMixerOn(false)
    setKnobsOn(false)
    setActiveWidgetOrder(current => current.filter(id => id !== 'globalPanel' && id !== 'mixer' && id !== 'knobs'))
  }, [])
  
  const spectrogramHandleRef = useRef<HTMLDivElement | null>(null)
  const spectrogramToggleRef = useRef<HTMLButtonElement | null>(null)

  // Engine scores by ply feed the music's tension and swing triggers; 10 cp steps avoid a re-render per search depth.
  const [evaluationLog, setEvaluationLog] = useState<Record<number, number>>({})
  useEffect(() => {
    // Scores arrive for the position on the board; a new move resets the engine before the next one.
    if (lastEvalScore === null) return
    const ply = gameRef.current.history().length
    const score = Math.round(Math.max(-1000, Math.min(1000, lastEvalScore)) / 10) * 10
    setEvaluationLog(log => log[ply] === score ? log : { ...Object.fromEntries(Object.entries(log).filter(([at]) => Number(at) < ply)), [ply]: score })
  }, [lastEvalScore])
  const musicOptions = useMemo(() => ({ actionEvents: reactionLog, evaluations: evaluationLog }), [reactionLog, evaluationLog])
  const musicPositions = useMemo(() => powerTimelineRef.current.map(entry => entry.game), [game, matchPowers])
  const music = useMusic(game, city, isPlaying && tabVisible, globalEffects.bpm, globalEffects.volume * (embed ? embed.volume : 1), codeBackdropOn || liveCodeOn, musicEngineOn && !plain && (!embed || embed.audible), musicPositions, musicOptions)
  if (paramsOpen && !music.selected) setParamsOpen(false)
  // The bottom player's kit (white): starts as the city's, changes among the conquered stages' kits (bottom-right corner).
  const [playerKitId, setPlayerKitId] = useState(city.id)
  const [unlockedKits, setUnlockedKits] = useState<ReadonlySet<string>>(() => new Set([city.id]))
  useEffect(() => {
    setPlayerKitId(city.id)
    setUnlockedKits(new Set([city.id, ...getPlayerProfile().conqueredCityIds]))
  }, [city.id])
  const kitPickRef = useRef(0)
  const changePlayerKit = useCallback(async (cityId: string) => {
    const pick = ++kitPickRef.current
    await ensureCityKits([cityId])
    const source = loadCityKit(cityId)
    if (!source || pick !== kitPickRef.current) return
    try { music.replaceTeamKit("w", source) } catch { return }
    setPlayerKitId(cityId)
  }, [music.replaceTeamKit])
  useEffect(() => { if (!tabVisible) music.endAudition() }, [tabVisible, music.endAudition])
  // Before the first move the header's key/scale is both kits' (free); from then on each side has its own, and the
  // player pays golden eggs to move theirs (lib/music/tonality-cost.ts). A paid key stays, even after a Mulligan back to
  // the first move; another match returns both to the shared one.
  const tonalityStarted = moveHistory.length > 0 || music.hasTeamTonality
  const { setTeamTonality } = music
  useEffect(() => {
    setTeamTonality('w', null)
    setTeamTonality('b', null)
  }, [city.id, setTeamTonality])
  const playerKitPanelRef = useRef<HTMLDivElement>(null)
  // the header follows the top side's own key/scale (campaign: the bot; not over the Pátio or at the hotseat table)
  const splitTonality = tonalityStarted && !embed
  const topSide = 'b' as const

  const { resumeAudio, playCheckmate, playVictoryFanfare, playDrawKalimba, playSquareSample, playDrum, engineRef } = useSfx()

  // A city kit owns its initial tempo. The global control can still change it
  // freely after the kit has been loaded for this match.
  useEffect(() => {
    const kitBpm = music.kitBpm
    const kitVolume = music.kitVolume
    if (kitBpm == null) return
    setGlobalEffects(current => current.bpm === kitBpm && current.volume === kitVolume ? current : { ...current, bpm: kitBpm, volume: kitVolume ?? current.volume })
  }, [city.id, music.kitBpm, music.kitVolume])

  const sfxScale = embed ? embed.sfxVolume ?? 1 : 1
  const sfxScaleRef = useRef(sfxScale)
  sfxScaleRef.current = sfxScale
  // Global Effects Handlers
  const handleGlobalEffectChange = useCallback((effect: keyof GlobalEffects, value: number) => {
    setGlobalEffects(prev => {
        const next = { ...prev, [effect]: value }
        
        if (effect === "volume") engineRef.current?.setGlobalVolume(value * sfxScaleRef.current)
        
        return next
    })
  }, [engineRef])
  // over the Pátio its volume for these matches scales the match's sound effects too
  useEffect(() => {
    if (embedRef.current) engineRef.current?.setGlobalVolume(globalEffects.volume * sfxScale)
  }, [engineRef, globalEffects.volume, sfxScale])

  // Keep ref in sync
  useEffect(() => {
    gameRef.current = game
  }, [game])

  useEffect(() => {
    return () => {
      if (rewardMarkTimerRef.current !== null) window.clearTimeout(rewardMarkTimerRef.current)
      if (costHintTimerRef.current !== null) window.clearTimeout(costHintTimerRef.current)
      if (costHintHideTimerRef.current !== null) window.clearTimeout(costHintHideTimerRef.current)
      flightCleanupsRef.current.forEach(cleanup => cleanup())
      flightCleanupsRef.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!eggFlight) return
    const counterEl = eggFlight.owner === 'b' ? opponentEggCounterRef.current : eggCounterRef.current
    launchEggFlight(eggFlight, counterEl, boardAreaRef.current, flightCleanupsRef.current, { still: eggFlight.direction === 'earn' && !awardAnimationsRef.current })
  }, [eggFlight])

  // One single-thread engine, shared by evaluation and opponent play.
  useEffect(() => {
    const worker = new Worker(STOCKFISH_WORKER_URL)
    const queue = new ChessEvaluationQueue(worker, {
      onBusy: setIsEvaluating,
      onScore: (score, mate) => { workerRetriesRef.current = 0; setLastEvalScore(score); setLastEvalMate(mate); setEvaluationError(null) },
      onAnalysis: analysis => {
        setMoveAnalysis(analysis)
        if (!analysis || analysis.complete) currentCompleteAnalysisRef.current = analysis
      },
      onProgress: analysis => {
        setLiveMoveAnalysis(analysis)
        if (!analysis || analysis.complete) currentCompleteAnalysisRef.current = analysis
      },
      onTrace: trace => {
        stockfishTraceRef.current = trace
        if (!stockfishDebugOnRef.current || stockfishTraceTimerRef.current !== null) return
        stockfishTraceTimerRef.current = window.setTimeout(() => {
          stockfishTraceTimerRef.current = null
          setStockfishTrace(stockfishTraceRef.current)
        }, 80)
      },
      onMove: (uci, fen) => {
        if (gameRef.current.fen() === fen && gameRef.current.turn() === 'b') aiMoveCandidateRef.current = { fen, uci }
      },
      onError: message => {
        worker.terminate(); setEvaluationError(message); setLastEvalScore(null)
        if (workerRetriesRef.current < 2) {
          workerRetriesRef.current += 1
          workerRetryTimerRef.current = window.setTimeout(() => {
            workerRetryTimerRef.current = null
            setWorkerEpoch(epoch => epoch + 1)
          }, 300)
        }
      },
    }, isConstrainedDevice())
    evaluationQueueRef.current = queue
    worker.onmessage = event => queue.handleMessage(String(event.data))
    worker.onerror = () => queue.fail()
    worker.onmessageerror = () => queue.fail()
    queue.initialize()
    return () => {
      if (stockfishTraceTimerRef.current !== null) window.clearTimeout(stockfishTraceTimerRef.current)
      stockfishTraceTimerRef.current = null
      if (workerRetryTimerRef.current !== null) window.clearTimeout(workerRetryTimerRef.current)
      workerRetryTimerRef.current = null
      queue.reset(); worker.terminate(); evaluationQueueRef.current = null
    }
  }, [workerEpoch])

  useEffect(() => {
    aiMoveTimerRef.current?.setPaused(!isPlaying)
  }, [isPlaying])

  useEffect(() => () => { aiMoveTimerRef.current?.cancel() }, [])

  useEffect(() => () => { poweredAnalysisSequenceRef.current++ }, [])

  const clearSquareEggs = useCallback(() => {
    if (squareEggTimeoutRef.current !== null) window.clearTimeout(squareEggTimeoutRef.current)
    squareEggTimeoutRef.current = null
    squareEggGroupRef.current = null
    setSquareEggGroup(null)
  }, [])

  const requestEvaluation = useCallback((gameInstance: Chess, opponentSkill?: number, opponentDelayMs?: number) => {
    // two people at the Pátio's table: nobody plays for Black
    if (embedRef.current?.hotseat || (embedRef.current?.acts && !embedRef.current.botHere)) opponentSkill = undefined
    const analysisSequence = ++poweredAnalysisSequenceRef.current
    // Applying a power can change legal moves without changing the FEN. Clear
    // the previous ranking so a quick move cannot earn an outdated reward.
    currentCompleteAnalysisRef.current = null
    setMoveAnalysis(null)
    setLiveMoveAnalysis(null)
    setPoweredChessPowers(gameInstance, matchPowersRef.current)
    aiMoveCandidateRef.current = null
    if (analysisArrowTimeoutRef.current !== null) window.clearTimeout(analysisArrowTimeoutRef.current)
    analysisArrowTimeoutRef.current = null
    setAnalysisArrows([])
    analysisArrowKindRef.current = null
    pendingShownSuggestionsRef.current = null
    clearSquareEggs()
    gameRef.current = gameInstance
    if (matchPowersRef.current.length && !gameInstance.moves({ verbose: true }).length && clonePoweredChess(gameInstance, []).moves({ verbose: true }).length) {
      matchPowersRef.current = []
      setMatchPowers([])
      setPoweredChessPowers(gameInstance, [])
      powerTimelineRef.current[gameInstance.history().length] = { game: clonePoweredChess(gameInstance, []), powers: [] }
      toast.info(tr('Powers faded because no reply was available'))
    }
    // Powers can change the available moves without changing the FEN.
    const suggestionKey = `${gameInstance.fen()}|${JSON.stringify(matchPowersRef.current)}`
    if (suggestionPositionKeyRef.current !== suggestionKey) shownSuggestionsRef.current = []
    suggestionPositionKeyRef.current = suggestionKey
    if (gameInstance.isGameOver()) {
      aiMoveTimerRef.current?.cancel()
      evaluationQueueRef.current?.reset()
      setLastEvalScore(gameInstance.isCheckmate() ? (gameInstance.turn() === 'w' ? -100000 : 100000) : 0)
      setLastEvalMate(gameInstance.isCheckmate() ? 0 : null)
      setIsThinking(false)
      return
    }
    const allMoves = clonePoweredChess(gameInstance, []).moves({ verbose: true })
    let permittedMoves = permittedPowerMoves(allMoves, matchPowersRef.current, gameInstance.history().length + 1)
    if (matchPowersRef.current.length) permittedMoves = gameInstance.moves({ verbose: true })
    const candidates = permittedMoves.map(move => ({
      uci: `${move.from}${move.to}${move.promotion ?? ''}`, san: move.san,
    }))
    const opponentCandidates = permittedMoves.map(move => `${move.from}${move.to}${move.promotion ?? ''}`)
    const position = stockfishPosition(gameInstance)
    if (matchPowersRef.current.length || !stockfishSupportsPosition(gameInstance)) {
      evaluationQueueRef.current?.reset()
      setIsEvaluating(true)
      const currentPowers = matchPowersRef.current.map(power => ({ ...power }))
      void analyzePoweredMovesInWorker(gameInstance, currentPowers, () => poweredAnalysisSequenceRef.current !== analysisSequence).then(analysis => {
        if (!analysis || poweredAnalysisSequenceRef.current !== analysisSequence) return
        setMoveAnalysis(analysis)
        setLiveMoveAnalysis(analysis)
        currentCompleteAnalysisRef.current = analysis
        setIsEvaluating(false)
        setEvaluationError(null)
        const whiteScore = (analysis.best[0]?.score ?? 0) * (analysis.side === 'w' ? 1 : -1)
        setLastEvalScore(whiteScore)
        setLastEvalMate(null)
        if (analysis.side === 'b' && analysis.best[0]) aiMoveCandidateRef.current = { fen: analysis.fen, uci: analysis.best[0].uci }
      }).catch(error => {
        if (poweredAnalysisSequenceRef.current !== analysisSequence) return
        setIsEvaluating(false)
        setEvaluationError(error instanceof Error ? error.message : tr('Não foi possível avaliar os poderes.'))
      })
    } else if (evaluationQueueRef.current?.hasFailed && workerRetryTimerRef.current === null) {
      // The retries for an earlier position ran out: a new position gets a fresh
      // engine, and the restart evaluates the current position again.
      workerRetriesRef.current = 0
      setWorkerEpoch(epoch => epoch + 1)
    } else evaluationQueueRef.current?.request(gameInstance.fen(), gameInstance.turn(), candidates, { position, skill: opponentSkill, searchMoves: permittedMoves.length < allMoves.length ? opponentCandidates : undefined })
    if (gameInstance.turn() === 'b' && opponentSkill !== undefined) {
      const fen = gameInstance.fen()
      const delayMs = opponentDelayMs ?? activeBotRef.current.delayMs
      aiMoveTimerRef.current?.schedule(fen, delayMs, () => {
        if (gameRef.current.fen() !== fen || gameRef.current.turn() !== 'b') return
        const currentBot = activeBotRef.current
        const nextBotTurnCount = botTurnCountRef.current + 1
        botTurnCountRef.current = nextBotTurnCount
        const suggested = aiMoveCandidateRef.current?.fen === fen ? aiMoveCandidateRef.current.uci
          : evaluationQueueRef.current?.bestAvailableMove(fen) ?? null
        const bestAvailable = evaluationQueueRef.current?.bestAvailableMove(fen) ?? null
        const decision = currentBot.decideTurn({
          game: gameRef.current,
          powers: matchPowersRef.current,
          botTurnNumber: nextBotTurnCount,
          lastWorstMoveTurn: botLastWorstTurnRef.current,
          lastFreezeTurn: botLastPowerTurnRef.current.freeze,
          lastShieldTurn: botLastPowerTurnRef.current.shield,
          botEggs: opponentEggBalanceRef.current,
          whiteScore: lastEvalScoreRef.current,
          whiteMate: lastEvalMateRef.current,
          blackAnalysis: currentCompleteAnalysisRef.current,
          stockfishSuggestedUci: suggested,
          bestAvailableUci: bestAvailable,
          permittedMoves,
        })

        if (decision.usedWorstMoveForEggs) botLastWorstTurnRef.current = nextBotTurnCount

        if (decision.insufficientEggs && currentBot.isChickenBot) {
          void engineRef.current?.playBlockedCue()
          animateInsufficientEggs(opponentEggCounterRef.current)
        }

        if (
          decision.powerAction &&
          currentBot.isChickenBot &&
          canUseMatchPower(gameRef.current, 'b') &&
          (decision.powerAction.kind !== 'freeze' || gameRef.current.get(decision.powerAction.square)?.color !== 'b')
        ) {
          const power = createMatchPower(
            decision.powerAction.kind,
            decision.powerAction.square,
            gameRef.current,
            ++powerSerialRef.current,
          )
          const freezeErr = freezeApplicationError(gameRef.current, matchPowersRef.current, power)
          if (!freezeErr && opponentEggBalanceRef.current >= 3) {
            botPrePowerAnalysisRef.current = currentCompleteAnalysisRef.current
            botLastPowerTurnRef.current = { ...botLastPowerTurnRef.current, [decision.powerAction.kind]: nextBotTurnCount }
            opponentEggBalanceRef.current = Math.max(0, opponentEggBalanceRef.current - 3)
            setVisibleOpponentEggs(opponentEggBalanceRef.current)
            const targetSquareEl = boardAreaRef.current?.querySelector<HTMLElement>(`[data-square="${decision.powerAction.square}"]`)
            const bounds = (rect: DOMRect) => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })
            setEggFlight({
              id: ++rewardSerialRef.current,
              amount: 3,
              direction: 'spend',
              owner: 'b',
              from: opponentEggCounterRef.current ? bounds(opponentEggCounterRef.current.getBoundingClientRect()) : undefined,
              to: targetSquareEl ? bounds(targetSquareEl.getBoundingClientRect()) : undefined,
            })
            if (decision.powerAction.kind === 'freeze') playDrum('ch', 0.648, 1)
            else playDrum('oh', 0.696)
            recordReaction(decision.powerAction.kind, 'b', gameRef.current.history().length)
            matchPowersRef.current = [...matchPowersRef.current, power]
            logMatch({ t: 'power', by: 'b', kind: decision.powerAction.kind, square: decision.powerAction.square, cost: 3, ply: gameRef.current.history().length, fen: gameRef.current.fen() })
            setMatchPowers(matchPowersRef.current)
            setPoweredChessPowers(gameRef.current, matchPowersRef.current)
            powerTimelineRef.current[gameRef.current.history().length] = {
              game: clonePoweredChess(gameRef.current, matchPowersRef.current),
              powers: matchPowersRef.current.map(item => ({ ...item })),
            }
            const nextGame = clonePoweredChess(gameRef.current, matchPowersRef.current)
            setGame(nextGame)
            gameRef.current = nextGame
            netEmitRef.current(`P:${decision.powerAction.kind}:${decision.powerAction.square}`, nextGame.fen())
            requestEvaluation(nextGame)
            const nextFen = nextGame.fen()
            aiMoveTimerRef.current?.schedule(nextFen, 1000, () => {
              if (gameRef.current.fen() !== nextFen || gameRef.current.turn() !== 'b') return
              // After a Freeze, prefer the best move of the analysis that already counts the new power.
              // A Shield keeps its planned advance, which is the reason it was applied.
              const reanalyzedUci = decision.powerAction?.kind === 'freeze' && aiMoveCandidateRef.current?.fen === nextFen
                ? aiMoveCandidateRef.current.uci
                : null
              const moveUci = reanalyzedUci ?? decision.moveUci
              if (moveUci) aiMoveCallbackRef.current(moveUci)
              setIsThinking(false)
            })
            return
          }
        }

        if (decision.moveUci) aiMoveCallbackRef.current(decision.moveUci)
        setIsThinking(false)
      })
    } else aiMoveTimerRef.current?.cancel()
  }, [engineRef, playDrum, clearSquareEggs])

  const handleBotLevelChange = useCallback((botId: string) => {
    const nextProfile = botProfiles.find(profile => profile.id === botId) ?? botProfiles[0] ?? DEFAULT_BOT_PROFILES[0]
    const nextParams = getBotConfigParams(nextProfile)
    const nextBot = new ChessBot(nextProfile, nextParams)
    activeBotRef.current = nextBot
    logMatch({ t: 'bot', name: nextBot.name, ply: gameRef.current.history().length })
    setSelectedBotId(nextProfile.id)
    setBotParams(nextParams)
    if (aiMoveTimerRef.current?.hasPending && gameRef.current.turn() === 'b') {
      setIsThinking(true)
      requestEvaluation(gameRef.current, nextBot.skill, nextBot.delayMs)
    } else {
      evaluationQueueRef.current?.setSkill(nextBot.skill)
    }
  }, [botProfiles, requestEvaluation, logMatch])

  // The bot's kind and difficulty are chosen apart: each change picks the catalog's bot with both.
  const handleBotKindChange = useCallback((kind: BotKind) => {
    const next = findBotProfile(botProfiles, kind, activeBotRef.current.level)
    if (next) handleBotLevelChange(next.id)
  }, [botProfiles, handleBotLevelChange])
  const handleBotDifficultyChange = useCallback((level: BotLevel) => {
    const next = findBotProfile(botProfiles, activeBotRef.current.kind, level)
    if (next) handleBotLevelChange(next.id)
  }, [botProfiles, handleBotLevelChange])
  const [profileOpen, setProfileOpen] = useState(false)
  const [botPanelOpen, setBotPanelOpen] = useState(false)
  // Convidar um amigo / Copiar link in the bot's panel: a private 1v1 lobby with this city's kit
  const matchInvite = useMatchInvite(city.id)
  const [inviteOpen, setInviteOpen] = useState(false)

  const handleBotParamsChange = useCallback((patch: Partial<BotConfigParams>) => {
    setBotParams(current => {
      const next = { ...current, ...patch }
      activeBotRef.current = new ChessBot(selectedBotProfile, next)
      return next
    })
  }, [selectedBotProfile])

  useEffect(() => {
    if (!codeBackdropOn || !botControlOn) return
    let active = true
    void loadEditableBotProfiles().then(profiles => {
      if (!active) return
      if (profiles) setBotProfiles(profiles)
      setCanSaveBot(!!profiles)
    })
    return () => { active = false }
  }, [codeBackdropOn, botControlOn])

  const handleSaveBot = useCallback(async () => {
    if (savingBot || !canSaveBot) return
    setSavingBot(true)
    try {
      const updatedBot = activeBotRef.current.toUpdatedProfile()
      setBotProfiles(await saveBotProfile(updatedBot))
      toast.success(tr('Configurações de "{name}" salvas no jogo', { name: updatedBot.name }))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : tr('Falha ao salvar bot.'))
    } finally {
      setSavingBot(false)
    }
  }, [canSaveBot, savingBot])

  useEffect(() => () => {
    if (analysisArrowTimeoutRef.current !== null) window.clearTimeout(analysisArrowTimeoutRef.current)
  }, [])

  const squareEggs = useMemo(() => squareEggTargets(squareEggGroup).map(({ square, kind, comeback }) => {
    const streak = rankedMoveStreakRef.current
    const count = streak.kind === rankedMoveStreakKind(kind, comeback) ? streak.count + 1 : 1
    const eggs = rankedMoveEggsForPosition(rankedMoveEggReward(kind, rankedStreakDoubles(count, comeback) ? 2 : 1), squareEggGroup?.analysis.legalMoves ?? Infinity)
    return { square: square as Square, kind, eggs }
  }).filter(target => target.eggs > 0), [squareEggGroup])

  const displayedAnalysis = moveAnalysis?.fen === game.fen() ? moveAnalysis : liveMoveAnalysis?.fen === game.fen() ? liveMoveAnalysis : null
  const showAnalysisArrows = useCallback((kind: AnalysisArrowKind) => {
    if (matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w') || !displayedAnalysis?.complete || displayedAnalysis.fen !== gameRef.current.fen()) return
    // The Debug top-ten view is a testing aid: it does not count as a Best use or a shown suggestion.
    if (kind !== 'top') {
      matchUsageRef.current[kind]++
      recordReaction(kind === 'best' ? 'seeBest' : 'seeWorst', 'w', gameRef.current.history().length)
    }
    if (analysisArrowTimeoutRef.current !== null) window.clearTimeout(analysisArrowTimeoutRef.current)
    if (awardAnimationsRef.current) void engineRef.current?.playAnalysisWhistle(kind === 'worst' ? 'down' : 'up')
    analysisArrowKindRef.current = kind
    pendingShownSuggestionsRef.current = kind === 'top' ? null : { kind, analysis: displayedAnalysis }
    logMatch({ t: 'view', kind, ply: gameRef.current.history().length, cost: kind === 'top' ? 2 : 1, fen: displayedAnalysis.fen, analysis: analysisLogSummary(displayedAnalysis) })
    setAnalysisArrows(arrowsForAnalysis(displayedAnalysis, kind))
    analysisArrowTimeoutRef.current = window.setTimeout(() => {
      setAnalysisArrows([])
      analysisArrowKindRef.current = null
      pendingShownSuggestionsRef.current = null
      analysisArrowTimeoutRef.current = null
    }, 3000)
    if (squareEggTimeoutRef.current !== null) window.clearTimeout(squareEggTimeoutRef.current)
    squareEggTimeoutRef.current = kind === 'top' ? null : window.setTimeout(clearSquareEggs, 3000 + squareEggsExtraMs())
    if (kind !== 'top') setSquareEggFadeAt(Date.now() + 3000 + EGG_REWARDS.squareEggsHoldSeconds * 1000)
    if (kind === 'top') clearSquareEggs()
  }, [displayedAnalysis, clearSquareEggs, logMatch])

  useEffect(() => {
    const kind = analysisArrowKindRef.current
    if (matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w') || !kind || !displayedAnalysis?.complete || displayedAnalysis.fen !== gameRef.current.fen()) return
    pendingShownSuggestionsRef.current = kind === 'top' ? null : { kind, analysis: displayedAnalysis }
    setAnalysisArrows(arrowsForAnalysis(displayedAnalysis, kind))
  }, [displayedAnalysis])

  useLayoutEffect(() => {
    const shown = pendingShownSuggestionsRef.current
    if (analysisArrows.length && shown?.analysis.fen === gameRef.current.fen()) {
      shownSuggestionsRef.current = rememberMoveSuggestions(shownSuggestionsRef.current, shown)
      squareEggGroupRef.current = shown
      setSquareEggGroup(shown)
    }
  }, [analysisArrows])

  const hideCostHint = () => {
    if (costHintTimerRef.current !== null) window.clearTimeout(costHintTimerRef.current)
    if (costHintHideTimerRef.current !== null) window.clearTimeout(costHintHideTimerRef.current)
    costHintTimerRef.current = null
    costHintHideTimerRef.current = null
    setHoveredCostAction(null)
  }

  const hasEggsForAction = (amount: number) => {
    if (playerEggBalanceRef.current < amount) {
      void engineRef.current?.playBlockedCue()
      animateInsufficientEggs(eggCounterRef.current)
      const shortfall = amount - playerEggBalanceRef.current
      toast.error(shortfall === 1 ? tr('You need 1 more golden egg to use this') : tr('You need {n} more golden eggs to use this', { n: shortfall }))
      return false
    }
    return true
  }

  const spendEggForAction = (targetEl: HTMLElement, amount: number, action: () => void) => {
    hideCostHint()
    if (!hasEggsForAction(amount)) return
    const bounds = (rect: DOMRect) => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })
    playerEggBalanceRef.current -= amount
    setVisibleEggs(playerEggBalanceRef.current)
    setEggFlight({
      id: ++rewardSerialRef.current,
      amount,
      direction: 'spend',
      from: eggCounterRef.current ? bounds(eggCounterRef.current.getBoundingClientRect()) : undefined,
      to: bounds(targetEl.getBoundingClientRect()),
    })
    action()
  }

  const targetPower = (square: Square, kind = armedPower, meta?: { cardRect?: ScreenRect | null }) => {
    if (!kind || introPhase !== 3 || watching || !canUseMatchPower(gameRef.current, powerColor)) return
    if (hasUsedPowerThisTurn(matchPowersRef.current, kind, gameRef.current, powerColor)) {
      setArmedPower(null)
      toast.info(kind === 'freeze' ? tr('Freeze can be used once per turn') : tr('Shield can be used once per turn'))
      return
    }
    if (matchPowersRef.current.some(power => power.kind === kind && power.square === square)) {
      toast.info(tr('This square already has that power'))
      return
    }
    const button = powerButtonRefs.current[kind]
    if (!button) return
    const targetSquareEl = boardAreaRef.current?.querySelector<HTMLElement>(`[data-square="${square}"]`)
    const cardFromRect = powerDisplay === "cards" ? (meta?.cardRect ?? measurePowerCardRect(button)) : null
    const power = createMatchPower(kind, square, gameRef.current, ++powerSerialRef.current)
    const freezeError = freezeApplicationError(gameRef.current, matchPowersRef.current, power)
    if (freezeError) {
      setArmedPower(null)
      toast.error(freezeError)
      return
    }
    spendEggForAction(targetSquareEl ?? button, 3, () => {
      if (powerDisplay === "cards" && targetSquareEl && cardFromRect) {
        setFlyingPowerCard(kind)
        launchPowerCardFlight(kind, cardFromRect, targetSquareEl, flightCleanupsRef.current, {
          onFinish: () => setFlyingPowerCard(current => current === kind ? null : current),
        })
      }
      matchUsageRef.current[kind]++
      recordReaction(kind, powerColor, gameRef.current.history().length)
      matchPowersRef.current = [...matchPowersRef.current, power]
      logMatch({ t: 'power', by: powerColor, kind, square, cost: 3, ply: gameRef.current.history().length, fen: gameRef.current.fen() })
      setMatchPowers(matchPowersRef.current)
      setPoweredChessPowers(gameRef.current, matchPowersRef.current)
      powerTimelineRef.current[gameRef.current.history().length] = {
        game: clonePoweredChess(gameRef.current, matchPowersRef.current), powers: matchPowersRef.current.map(item => ({ ...item })),
      }
      redoTimelineRef.current = []
      redoStackRef.current = []
      setRedoStack([])
      setArmedPower(null)
      const nextGame = clonePoweredChess(gameRef.current, matchPowersRef.current)
      setGame(nextGame)
      gameRef.current = nextGame
      netEmitRef.current(`P:${kind}:${square}`, nextGame.fen())
      requestEvaluation(nextGame)
    })
  }

  const powerTargeting = usePowerTargetingGesture({
    armedPower,
    enabled: introPhase === 3 && !watching && canUseMatchPower(game, powerColor),
    boardRef: boardAreaRef,
    showCard: powerDisplay === "cards",
    getCardButton: kind => powerButtonRefs.current[kind],
    onArm: kind => { if (kind) hideCostHint(); setArmedPower(kind) },
    canArm: () => hasEggsForAction(3),
    onBegin: () => { void engineRef.current?.resume() },
    onTarget: targetPower,
    onHover: kind => engineRef.current?.playPowerHover(kind),
  })

  // Temporary testing easter egg: each ten clicks grants ten match eggs.
  const playerTonalityCost = (root: CreativeSession['root'], scale: CreativeSession['scale']) =>
    music.teamBaseTonality ? tonalityCost({ root, scale }, music.teamBaseTonality.b) : 0
  const changePlayerTonality = (root: CreativeSession['root'], scale: CreativeSession['scale']) => {
    const own = music.teamBaseTonality?.w
    if (!own || (own.root === root && own.scale === scale)) return
    const cost = playerTonalityCost(root, scale)
    const apply = () => {
      music.setTeamTonality('w', { root, scale })
      logMatch({ t: 'tonality', by: 'w', root, scale, cost, ply: gameRef.current.history().length })
    }
    if (cost <= 0) { apply(); return }
    spendEggForAction(playerKitPanelRef.current ?? document.body, cost, apply)
  }

  const getDebugEggs = useCallback(() => {
    debugEggClicksRef.current += 1
    if (debugEggClicksRef.current < 10) return
    debugEggClicksRef.current = 0
    playerEggBalanceRef.current += 10
    setVisibleEggs(playerEggBalanceRef.current)
    logMatch({ t: 'debugEggs', amount: 10 })
  }, [logMatch])

  // over the Pátio: the eggs of the match go to the cesto of this screen's player who takes them (lib/match-eggs.ts)
  const embedEggsPaidRef = useRef(false)
  const payEmbedEggs = (winner: 'w' | 'b' | null) => {
    if (plain || !embed?.onEggs || netSide === null || embedEggsPaidRef.current) return
    embedEggsPaidRef.current = true
    const mine: 'w' | 'b' = netSide === 'b' ? 'b' : 'w', other = mine === 'w' ? 'b' : 'w'
    const opponent = activeBotRef.current.isPureChess ? 0 : opponentEggBalanceRef.current
    const pot = matchEggPayout({ [mine]: playerEggBalanceRef.current, [other]: opponent } as { w: number; b: number }, winner)
    // (two players at this screen: the winner's seat takes the pot; one player: her own side's share)
    const side: 'w' | 'b' = netSide === 'both' && winner ? winner : mine
    if (pot[side] > 0) embed.onEggs(pot[side], side)
  }

  const settleCityVictory = useCallback((draw = false) => {
    if (victorySettledRef.current) return
    victorySettledRef.current = true
    flightCleanupsRef.current.forEach(cleanup => cleanup())
    flightCleanupsRef.current.clear()
    setEggFlight(null)

    const opponentEggs = activeBotRef.current.isPureChess ? 0 : opponentEggBalanceRef.current
    const eggs = { w: playerEggBalanceRef.current, b: opponentEggs }
    const winner = draw ? null : 'w'
    const earnedEggs = matchEggPayout(eggs, winner).w
    const shares = matchEggSources(eggs, winner, 'w')
    const sources = [
      { amount: shares.w, element: () => eggCounterRef.current },
      { amount: shares.b, element: () => opponentEggCounterRef.current },
    ]
    setVisibleEggs(eggs.w)
    setVisibleOpponentEggs(eggs.b)
    const collected = historicMatchPointsRef.current
    const result = draw ? settleCityDraw(city.id, earnedEggs, collected) : conquerCity(city.id, earnedEggs, collected)
    logMatch({ t: 'settle', result: draw ? 'draw' : 'win', ply: gameRef.current.history().length, fen: gameRef.current.fen(), toProfile: earnedEggs, historicPoints: collected })
    playerEggBalanceRef.current = 0
    opponentEggBalanceRef.current = 0
    victoryToastRef.current = toast.custom(id => <VictoryBasket result={result} collected={collected} sources={sources} draw={draw}
      onLaunch={(amount, source) => {
        if (source === 0) setVisibleEggs(current => Math.max(0, current - amount))
        else setVisibleOpponentEggs(current => Math.max(0, current - amount))
      }}
      onLand={amount => { if (!document.hidden && amount > 0) engineRef.current?.playEggLanding() }}
      onComplete={() => { setVisibleEggs(0); setVisibleOpponentEggs(0) }}
      onReturn={() => { toast.dismiss(id); onBack() }} />, { duration: Infinity })
  }, [city.id, onBack, logMatch])

  const copyMatchLogText = useCallback(() => copyMatchLog(formatMatchLog({
    version: RELEASE_LABEL,
    mode: 'campaign',
    city: `${city.year} ${city.name}`,
    bot: activeBotRef.current.name,
    exportedAt: new Date().toISOString(),
    ply: gameRef.current.history().length,
    fen: gameRef.current.fen(),
    moves: gameRef.current.history().join(' '),
    eggs: { w: playerEggBalanceRef.current, b: opponentEggBalanceRef.current },
    historicPoints: historicMatchPointsRef.current,
    streak: rankedMoveStreakRef.current,
    botStreak: botRankedMoveStreakRef.current,
    usage: matchUsageRef.current,
    rewards: EGG_REWARDS,
    device: navigator.userAgent,
  }, matchLogRef.current)), [city.name, city.year])

  const forceWin = useCallback(() => {
    setGameStatus(msg("CHECKMATE - White wins!"))
    setIsPlaying(false)
    setHasPlaybackStarted(true)
    deactivatePlaybackWidgets()
    engineRef.current?.playSeatbelt()
    settleCityVictory()
  }, [deactivatePlaybackWidgets, settleCityVictory])

  const showCostHint = (action: 'best' | 'undo' | 'redo' | 'worst' | 'freeze' | 'shield') => {
    if (costHintTimerRef.current !== null) window.clearTimeout(costHintTimerRef.current)
    if (costHintHideTimerRef.current !== null) window.clearTimeout(costHintHideTimerRef.current)
    setHoveredCostAction(null)
    const reveal = () => {
      setHoveredCostAction(action)
      costHintTimerRef.current = null
      costHintHideTimerRef.current = window.setTimeout(() => {
        setHoveredCostAction(current => current === action ? null : current)
        costHintHideTimerRef.current = null
      }, 1500)
    }
    reveal()
  }
  const costHint = (action: 'best' | 'undo' | 'redo' | 'worst' | 'freeze' | 'shield', amount: number) => (
    <GameActionCostHint visible={hoveredCostAction === action} amount={amount} />
  )

  const playControlHoverKick = (volume = 1) => playDrum('bd', (0.52 + Math.random() * 0.16) * volume, 0.92 + Math.random() * 0.16)
  const playClosedAnalysisHat = (volume = 1) => playDrum('ch', (0.648 + Math.random() * 0.048) * volume, 0.96 + Math.random() * 0.08)

  useEffect(() => {
    if (introPhase !== 3 || reportedMatchStartRef.current || gameRef.current.isGameOver()) return
    reportedMatchStartRef.current = true
    matchStartedAtRef.current = Date.now()
    trackMatchStarted({
      game_mode: 'campaign',
      city_name: city.name,
      white_kit_city: city.name,
      black_kit_city: city.name,
    })
  }, [introPhase, city.name])

  useEffect(() => {
    if (introPhase === 3) {
      const isBotTurn = gameRef.current.turn() === 'b'
      const skill = isBotTurn ? activeBotRef.current.skill : undefined
      if (skill !== undefined) setIsThinking(true)
      requestEvaluation(gameRef.current, skill, isBotTurn ? activeBotRef.current.delayMs : undefined)
    }
  }, [introPhase, requestEvaluation, workerEpoch])

  // over the Pátio, a person took the bot's place: its pending move is called off and Black waits for her
  useEffect(() => {
    if (!hotseat) return
    aiMoveTimerRef.current?.cancel()
    setIsThinking(false)
    if (introPhase === 3 && !gameRef.current.isGameOver()) requestEvaluation(gameRef.current)
  }, [hotseat])


  // Report the result and update the status line when the board changes.
  useEffect(() => {
    if (game.isGameOver() && introPhase === 3) {
      const result = game.isCheckmate()
        ? game.turn() === 'w' ? 'black' : 'white'
        : 'draw'
      const resultKey = `${city.id}:${game.fen()}`
      if (reportedMatchResultRef.current !== resultKey) {
        reportedMatchResultRef.current = resultKey
        const opponentEggs = activeBotRef.current.isPureChess ? 0 : opponentEggBalanceRef.current
        const eggs = { w: playerEggBalanceRef.current, b: opponentEggs }
        const savedEggs = matchEggPayout(eggs, result === 'white' ? 'w' : result === 'black' ? 'b' : null).w
        trackMatchCompleted({
          game_mode: 'campaign',
          result,
          result_reason: game.isCheckmate() ? 'checkmate' : 'draw',
          move_count: game.history().length,
          golden_eggs_saved: savedEggs,
          golden_eggs_collected: collectedMatchEggsRef.current,
          freeze_uses: matchUsageRef.current.freeze,
          shield_uses: matchUsageRef.current.shield,
          undo_uses: matchUsageRef.current.undo,
          redo_uses: matchUsageRef.current.redo,
          best_uses: matchUsageRef.current.best,
          worst_uses: matchUsageRef.current.worst,
          ...(matchStartedAtRef.current !== null ? { observed_duration_seconds: Math.max(0, Math.round((Date.now() - matchStartedAtRef.current) / 1000)) } : {}),
          city_name: city.name,
          white_kit_city: city.name,
          black_kit_city: city.name,
        })
      }
    }

    // The same final position reached again (Undo and replay) is one more ending in the log.
    if (!game.isGameOver()) { loggedGameOverFenRef.current = null; settledDrawFenRef.current = null }
    else if (loggedGameOverFenRef.current !== game.fen()) {
      loggedGameOverFenRef.current = game.fen()
      logMatch({ t: 'gameOver', result: game.isCheckmate() ? `checkmate by ${game.turn() === 'w' ? 'b' : 'w'}` : 'draw', ply: game.history().length, fen: game.fen() })
    }

    // Update game status
    if (game.isCheckmate() && embed) {
      // over the Pátio: the table gives the prize, the match stays on the screen until its players leave
      const winner = game.turn() === "w" ? "Black" : "White"
      setGameStatus(`CHECKMATE - ${winner} wins!`)
      setIsPlaying(false)
      deactivatePlaybackWidgets()
      if (rewardedCheckmateFenRef.current !== game.fen()) {
        rewardedCheckmateFenRef.current = game.fen()
        const won = netSide === 'both' ? winner === "White" || embed.hotseat : netSide === null || (winner === "White") === (netSide === 'w')
        if (won) playVictoryFanfare(); else playCheckmate()
        embed.onResult(winner === "White" ? 'w' : 'b')
        payEmbedEggs(winner === "White" ? 'w' : 'b')
      }
    } else if (game.isCheckmate()) {
      const winner = game.turn() === "w" ? "Black" : "White"
      setGameStatus(winner === "White" ? msg("CHECKMATE - White wins!") : msg("CHECKMATE - Black wins!"))
      setIsPlaying(false)
      deactivatePlaybackWidgets()
      // If White (Player) won
      if (winner === "White") {
        if (rewardedCheckmateFenRef.current !== game.fen()) {
          playVictoryFanfare()
          rewardedCheckmateFenRef.current = game.fen()
          settleCityVictory()
        }
      } else {
        if (defeatToastRef.current === null) {
          playCheckmate()
          // Against a bot the match eggs stay in play: the player may Mulligan the mate away.
          const canMulligan = playerEggBalanceRef.current >= 2
          defeatToastRef.current = toast.error(tr("CHECKMATE!"), {
            id: 'bot-checkmate',
            duration: Infinity,
            description: canMulligan
              ? tr("Use a Mulligan (2 golden eggs) to keep playing, or return to the lobby.")
              : tr("You need 2 golden eggs to use a Mulligan. Return to the lobby."),
            action: { label: tr("Return to lobby"), onClick: () => { defeatToastRef.current = null; onBack() } },
          })
        }
      }
    } else if (game.isDraw() || game.isStalemate()) {
      setGameStatus(msg("DRAW!"))
      setIsPlaying(false)
      deactivatePlaybackWidgets()
      // once per ending: over the Pátio this effect runs again whenever the table's volume or acts change
      if (settledDrawFenRef.current !== game.fen()) {
        settledDrawFenRef.current = game.fen()
        playDrawKalimba()
        if (embed) { embed.onResult('draw'); payEmbedEggs(null) }
        else settleCityVictory(true)
      }
    } else if (game.isCheck() && (game.turn() === "w" || hotseat || watching)) {
      setGameStatus(msg("CHECK!"))
    } else if (hotseat || watching) {
      setGameStatus(game.turn() === "w" ? msg("White's move") : msg("Black's move"))
    } else {
      setGameStatus(game.turn() === "w" ? msg("Your move") : msg("Bot thinking..."))
    }
  }, [game, city, deactivatePlaybackWidgets, settleCityVictory, introPhase, onBack, logMatch, hotseat, watching])

  useEffect(() => {
    if (introPhase !== 3 || panelsFollowPlayerTurn) return

    setMixerOn(true)
    setKnobsOn(true)
    setActiveWidgetOrder(current => [
      ...current.filter(id => id !== "mixer" && id !== "knobs"),
      "mixer",
      "knobs",
    ])
  }, [introPhase, panelsFollowPlayerTurn])

  useEffect(() => {
    if (introPhase !== 3 || !panelsFollowPlayerTurn) return

    if (restoreMusicWidgetsOnNextEffectRef.current) {
      restoreMusicWidgetsOnNextEffectRef.current = false
      return
    }

    if (!musicEngineOn) {
      setMixerOn(false)
      setKnobsOn(false)
      setSpectrogramOn(false)
      setPieceDebugOn(false)
      setActiveWidgetOrder(current => current.filter(id => !['mixer', 'knobs', 'spectrogram', 'pieceDebug'].includes(id)))
      return
    }

    const playerCanEdit = game.turn() === "w" && !game.isGameOver()
    if (!playerCanEdit) {
      setMixerOn(false)
      setKnobsOn(false)
      setActiveWidgetOrder(current => current.filter(id => id !== "mixer" && id !== "knobs"))
      return
    }

    const shouldOpenMixer = !mixerManuallyClosedRef.current
    const shouldOpenPieceParams = !knobsManuallyClosedRef.current
    setMixerOn(shouldOpenMixer)
    setKnobsOn(shouldOpenPieceParams)
    setActiveWidgetOrder(current => {
      const next = current.filter(id => id !== "mixer" && id !== "knobs")
      if (shouldOpenMixer) next.push("mixer")
      if (shouldOpenPieceParams) next.push("knobs")
      return next
    })
  }, [game, introPhase, panelsFollowPlayerTurn, musicEngineOn])

  const makeAIMove = useCallback(
    (moveStr: string) => {
      console.log("makeAIMove called with:", moveStr)
      const currentGame = gameRef.current
      
      // Prevent stale moves (e.g. from previous game after reset)
      // If it's White's turn, AI (Black) shouldn't be moving
      if (currentGame.turn() === 'w') {
        console.warn("Ignored AI move because it is White's turn")
        return
      }

      const gameCopy = clonePoweredChess(currentGame, matchPowersRef.current)
      try {
        const from = moveStr.slice(0, 2)
        const to = moveStr.slice(2, 4)
        const promotion = moveStr.length > 4 ? moveStr[4] : undefined

        // Validate move legality to prevent errors
        const legalMoves = gameCopy.moves({ verbose: true })
        const matchingMove = legalMoves.find(m => m.from === from && m.to === to && (promotion ? m.promotion === promotion : true))
        const isLegal = !!matchingMove && permitsPowerMove(matchingMove, matchPowersRef.current, gameCopy.history().length + 1)

        if (!isLegal) {
          console.warn("Ignored illegal AI move:", moveStr)
          return
        }

        const move = gameCopy.move({
          from,
          to,
          promotion,
        })

        if (move) {
          const uci = `${move.from}${move.to}${move.promotion ?? ''}`
          const botAnalysis = currentCompleteAnalysisRef.current?.complete && currentCompleteAnalysisRef.current.fen === move.before
            ? currentCompleteAnalysisRef.current
            : botPrePowerAnalysisRef.current?.complete && botPrePowerAnalysisRef.current.fen === move.before
              ? botPrePowerAnalysisRef.current
              : null
          botPrePowerAnalysisRef.current = null
          let botRewardLog: Record<string, unknown> = {}
          if (activeBotRef.current.isChickenBot && botAnalysis) {
            const rewardDetails = rankedMoveRewardDetails(botAnalysis, move.before, uci, [], 'b')
            const rewardKind = rewardDetails?.kind ?? null
            const rewardKey = `${move.before}|${uci}`
            // A Best move paid as Worst (bad score) stays in the Best streak and is never doubled.
            const comeback = rewardDetails?.comeback ?? false
            const streakKind = rewardKind ? rankedMoveStreakKind(rewardKind, comeback) : null
            const previousStreak = botRankedMoveStreakRef.current
            const streakCount = streakKind ? (previousStreak.kind === streakKind ? previousStreak.count + 1 : 1) : 0
            botRankedMoveStreakRef.current = { kind: streakKind, count: streakCount }
            if (rewardKind) recordReaction(rewardKind === 'best' ? 'playBest' : 'playWorst', 'b', gameCopy.history().length)
            if (rewardKind && !botRewardedMovesRef.current.has(rewardKey)) {
              const streak = rankedStreakDoubles(streakCount, comeback)
              const fullReward = rankedMoveEggsForPosition(rankedMoveEggReward(rewardKind, streak ? 2 : 1), botAnalysis.legalMoves)
              const earnedEggs = cappedMatchEggs(opponentEggBalanceRef.current, fullReward)
              botRewardLog = { x2: streak, eggs: fullReward, earned: earnedEggs }
              // Only a move that actually paid is spent; one blocked by the cap can pay after an Undo.
              if (earnedEggs > 0) botRewardedMovesRef.current.add(rewardKey)
              opponentEggBalanceRef.current += earnedEggs
              setVisibleOpponentEggs(opponentEggBalanceRef.current)
              const id = ++rewardSerialRef.current
              if (earnedEggs > 0) setEggFlight({
                id,
                amount: earnedEggs,
                direction: 'earn',
                owner: 'b',
                sourceSquare: move.to,
              })
              if (awardAnimationsRef.current) void engineRef.current?.playRankedMoveWhistle(rewardKind)
            } else if (rewardKind) botRewardLog = { repeat: true }
            if (rewardKind) botRewardLog = { reward: rewardKind, comeback, streak: `${streakKind}x${streakCount}`, ...botRewardLog }
          }

          // A freshly chosen bot reply replaces any remaining historical redo branch.
          redoStackRef.current = []
          setRedoStack([])
          matchPowersRef.current = advanceMatchPowers(matchPowersRef.current, move, gameCopy, gameCopy.history().length)
          setMatchPowers(matchPowersRef.current)
          setPoweredChessPowers(gameCopy, matchPowersRef.current)
          syncPoweredMoveSan(gameCopy, move)
          powerTimelineRef.current = [
            ...powerTimelineRef.current.slice(0, gameCopy.history().length),
            { game: clonePoweredChess(gameCopy, matchPowersRef.current), powers: matchPowersRef.current.map(power => ({ ...power })) },
          ]
          redoTimelineRef.current = []
          logMatch({
            t: 'move', ply: gameCopy.history().length, by: 'b', san: move.san, uci, fen: move.before, bot: activeBotRef.current.name,
            ...botRewardLog,
            ...(botAnalysis ? { analysis: analysisLogSummary(botAnalysis) } : {}),
          })
          setGame(gameCopy)
          gameRef.current = gameCopy
          netEmitRef.current(uci, gameCopy.fen())
          requestEvaluation(gameCopy)
          setMoveHistory((prev) => [...prev, move.san])
          // A short touch-device cue only after a real, legal opponent reply.
          if (navigator.maxTouchPoints > 0 && typeof navigator.vibrate === 'function') {
            try { navigator.vibrate(50) } catch { /* Device restrictions must not interrupt the move. */ }
          }

        }
      } catch (e) {
        console.warn("Failed to apply AI move:", moveStr, e)
      }
    },
    [requestEvaluation, engineRef, logMatch],
  )

  useEffect(() => { aiMoveCallbackRef.current = makeAIMove }, [makeAIMove])

  // over the Pátio, a move or a power played on another screen (or before this one opened): on the board here too,
  // without eggs (those are counted where it was played)
  const applyNetAct = useCallback((act: string): boolean => {
    const before = gameRef.current
    if (act.startsWith('P:')) {
      const [, kind, square] = act.split(':') as [string, MatchPowerKind, Square]
      const power = createMatchPower(kind, square, before, ++powerSerialRef.current)
      if (freezeApplicationError(before, matchPowersRef.current, power)) return false
      const by = power.appliedBy ?? 'w', ply = before.history().length
      recordReaction(kind, by, ply)
      matchPowersRef.current = [...matchPowersRef.current, power]
      logMatch({ t: 'power', by, kind, square, ply, fen: before.fen(), net: true })
      setMatchPowers(matchPowersRef.current)
      setPoweredChessPowers(before, matchPowersRef.current)
      powerTimelineRef.current[ply] = { game: clonePoweredChess(before, matchPowersRef.current), powers: matchPowersRef.current.map(item => ({ ...item })) }
      const next = clonePoweredChess(before, matchPowersRef.current)
      gameRef.current = next
      setGame(next)
      return true
    }
    const back = chessUndoPly(act)
    if (back !== null) {
      const snapshot = powerTimelineRef.current[back], fromPly = before.history().length
      if (!snapshot || back >= fromPly) return false
      powerTimelineRef.current = powerTimelineRef.current.slice(0, back + 1)
      const g = clonePoweredChess(snapshot.game, snapshot.powers)
      matchPowersRef.current = snapshot.powers.map(power => ({ ...power }))
      setMatchPowers(matchPowersRef.current)
      setReactionLog(log => [...log.filter(entry => entry.ply <= back), { trigger: 'mulligan' as const, color: 'w' as const, ply: back }].slice(-128))
      logMatch({ t: 'undo', fromPly, ply: back, fen: g.fen(), net: true })
      setUndoAnimationKey(key => key + 1)
      gameRef.current = g
      setGame(g)
      setMoveHistory(g.history())
      return true
    }
    const g = clonePoweredChess(before, matchPowersRef.current)
    const from = act.slice(0, 2), to = act.slice(2, 4), promotion = act.length > 4 ? act[4] : undefined
    const legal = g.moves({ verbose: true }).find(m => m.from === from && m.to === to && (promotion ? m.promotion === promotion : true))
    if (!legal || !permitsPowerMove(legal, matchPowersRef.current, g.history().length + 1)) return false
    let move: Move | null = null
    try { move = g.move({ from, to, promotion }) } catch { move = null }
    if (!move) return false
    matchPowersRef.current = advanceMatchPowers(matchPowersRef.current, move, g, g.history().length)
    setMatchPowers(matchPowersRef.current)
    setPoweredChessPowers(g, matchPowersRef.current)
    syncPoweredMoveSan(g, move)
    powerTimelineRef.current = [
      ...powerTimelineRef.current.slice(0, g.history().length),
      { game: clonePoweredChess(g, matchPowersRef.current), powers: matchPowersRef.current.map(power => ({ ...power })) },
    ]
    logMatch({ t: 'move', ply: g.history().length, by: move.color, san: move.san, uci: act, fen: move.before, net: true })
    gameRef.current = g
    setGame(g)
    setMoveHistory(prev => [...prev, move!.san])
    return true
  }, [logMatch, recordReaction])

  const netActs = embed?.acts
  useEffect(() => {
    const e = embedRef.current
    if (!e?.acts || introPhase !== 3) return
    const log = netLogRef.current, acts = e.acts
    for (let i = 0; i < Math.min(log.length, acts.length); i++) if (log[i] !== acts[i]) { e.onDesync?.(); return }
    // this screen's last act is still on its way to the table: wait for it, but not forever
    if (acts.length < log.length) {
      const id = window.setTimeout(() => embedRef.current?.onDesync?.(), 6000)
      return () => window.clearTimeout(id)
    }
    if (acts.length === log.length) return
    netReplayingRef.current = true
    try {
      for (let i = log.length; i < acts.length; i++) {
        if (!applyNetAct(acts[i])) { e.onDesync?.(); return }
        log.push(acts[i])
      }
    } finally { netReplayingRef.current = false }
    if (!isPlaying) {
      setHasPlaybackStarted(true)
      setIsPlaying(true)
      void resumeAudio()
    }
    // the bot answers when it is its turn and it plays on this screen
    const g = gameRef.current, botTurn = !!e.botHere && g.turn() === 'b' && !g.isGameOver()
    if (botTurn) setIsThinking(true)
    requestEvaluation(g, botTurn ? activeBotRef.current.skill : undefined, botTurn ? activeBotRef.current.delayMs : undefined)
  }, [netActs, introPhase, applyNetAct, isPlaying, resumeAudio, requestEvaluation])

  const handlePlayerMove = useCallback(
    (move: Move) => {
      if (!firstMovePanelsActivatedRef.current) {
        firstMovePanelsActivatedRef.current = true
        setGlobalPanelOn(true)
        setActiveWidgetOrder(current => [...current.filter(id => id !== 'globalPanel'), 'globalPanel'])
      }
      const uci = `${move.from}${move.to}${move.promotion ?? ''}`
      const currentAnalysis = currentCompleteAnalysisRef.current
      // Eggs still drawn on the destination square pay that square's reward to any piece.
      // (plain chess has no eggs to win)
      const rewardDetails = plain ? null : squareMoveRewardDetails(squareEggGroupRef.current, move.before, uci)
        ?? rankedMoveRewardDetails(currentAnalysis, move.before, uci, shownSuggestionsRef.current)
      const rewardKind = rewardDetails?.kind ?? null
      const rewardKey = `${move.before}|${uci}`
      const seenMove = rankedMoveKindsRef.current.has(rewardKey)
      // A Best move paid as Worst (bad score) stays in the Best streak and is never doubled.
      const comeback = rewardDetails?.comeback ?? false
      const streakKind = rewardKind ? rankedMoveStreakKind(rewardKind, comeback) : (seenMove ? rankedMoveKindsRef.current.get(rewardKey) ?? null : null)
      rankedMoveKindsRef.current.set(rewardKey, streakKind)
      const previousStreak = rankedMoveStreakRef.current
      const streakCount = streakKind ? (previousStreak.kind === streakKind ? previousStreak.count + 1 : 1) : 0
      rankedMoveStreakRef.current = { kind: streakKind, count: streakCount }
      const squareEggShown = squareEggGroupRef.current
      const rewardLog: Record<string, unknown> = {
        reward: rewardKind,
        ...(streakKind ? { streak: `${streakKind}x${streakCount}` } : {}),
        ...(rewardDetails ? {
          comeback,
          // Where the classification came from: eggs on the square, a suggestion seen, or the current ranking.
          via: 'otherPiece' in rewardDetails ? 'square' : rankedMoveRewardDetails(null, move.before, uci, shownSuggestionsRef.current) ? 'seen' : 'ranking',
          ...('otherPiece' in rewardDetails && rewardDetails.otherPiece ? { otherPiece: rewardDetails.otherPiece } : {}),
        } : {}),
        ...(rewardKind && rewardedMovesRef.current.has(rewardKey) ? { repeat: true } : {}),
        ...(currentAnalysis?.fen === move.before ? { analysis: analysisLogSummary(currentAnalysis) } : {}),
        ...(squareEggShown?.analysis.fen === move.before ? { squareEggs: { kind: squareEggShown.kind, analysis: analysisLogSummary(squareEggShown.analysis) } } : {}),
        ...(shownSuggestionsRef.current.some(entry => entry.analysis.fen === move.before)
          ? { seen: shownSuggestionsRef.current.filter(entry => entry.analysis.fen === move.before).map(entry => ({ kind: entry.kind, analysis: analysisLogSummary(entry.analysis) })) }
          : {}),
      }
      if (rewardKind && !rewardedMovesRef.current.has(rewardKey)) {
        const streak = rankedStreakDoubles(streakCount, comeback)
        // With a single Best/Worst move on offer, the streak's x2 pays at most 3 eggs.
        const rewardLegalMoves = [currentAnalysis, squareEggGroupRef.current?.analysis, ...shownSuggestionsRef.current.map(entry => entry.analysis)]
          .find(analysis => analysis?.complete && analysis.fen === move.before)?.legalMoves ?? Infinity
        const fullReward = rankedMoveEggsForPosition(rankedMoveEggReward(rewardKind, streak ? 2 : 1), rewardLegalMoves)
        const earnedEggs = cappedMatchEggs(playerEggBalanceRef.current, fullReward)
        // Eggs past the full counter (12) do not enter the match balance: they become historic points.
        const overflowEggs = fullReward - earnedEggs
        Object.assign(rewardLog, { x2: streak, legal: rewardLegalMoves, eggs: fullReward, earned: earnedEggs, historic: overflowEggs })
        rewardedMovesRef.current.add(rewardKey)
        const reward = {
          earnedEggs,
          firstNotice: earnedEggs > 0 && markRankedMoveNotice(rewardKind),
        }
        playerEggBalanceRef.current += reward.earnedEggs
        collectedMatchEggsRef.current += reward.earnedEggs
        historicMatchPointsRef.current += overflowEggs
        setVisibleEggs(playerEggBalanceRef.current)
        const id = ++rewardSerialRef.current
        setRankedMoveMark({ square: move.to, kind: rewardKind, id })
        const legalMoveCount = currentAnalysis?.legalMoves ?? 0
        const otherPiece = rewardDetails && 'otherPiece' in rewardDetails ? rewardDetails.otherPiece : null
        const headline = legalMoveCount === 1
          ? randomMessage(SINGLE_LEGAL_MOVE_MESSAGES)
          : otherPiece
            ? randomMessage(otherPiece === 'worst' ? OTHER_PIECE_WORST_MESSAGES : OTHER_PIECE_BEST_MESSAGES)
          : comeback
            ? randomMessage(BEST_MOVES_WITH_WORST_SCORES_MESSAGES)
          : streak
            ? randomMessage(streakCount >= 6
              ? rewardKind === 'best' ? BEST_STREAK_6_PLUS_MESSAGES : WORST_STREAK_6_PLUS_MESSAGES
              : rewardKind === 'best' ? BEST_STREAK_MESSAGES : WORST_STREAK_MESSAGES)
            : randomMessage(rewardKind === 'best' ? BEST_MOVE_MESSAGES : WORST_MOVE_MESSAGES)
        setRankedMoveAnnouncement({ square: move.to, kind: rewardKind, id, headline, earnedEggs: fullReward, streak, comeback })
        setEggFlight({ sourceSquare: move.to, amount: fullReward, overflow: overflowEggs, direction: 'earn', id })
        if (rewardMarkTimerRef.current !== null) window.clearTimeout(rewardMarkTimerRef.current)
        rewardMarkTimerRef.current = window.setTimeout(() => {
          setRankedMoveMark(null)
          rewardMarkTimerRef.current = null
        }, 700)
        if (rewardAnnouncementTimerRef.current !== null) window.clearTimeout(rewardAnnouncementTimerRef.current)
        rewardAnnouncementTimerRef.current = window.setTimeout(() => {
          setRankedMoveAnnouncement(null)
          rewardAnnouncementTimerRef.current = null
        }, 5500)
        if (awardAnimationsRef.current) void engineRef.current?.playRankedMoveWhistle(rewardKind)
        if (reward.firstNotice && reward.earnedEggs > 0) {
          toast.success(rewardKind === 'worst'
            ? tr('You made one of the worst available moves! Here are {n} golden eggs as a reward :)', { n: reward.earnedEggs })
            : reward.earnedEggs === 1
              ? tr('You made one of the best available moves! Here is 1 golden egg as a reward.')
              : tr('You made one of the best available moves! Here are {n} golden eggs as a reward.', { n: reward.earnedEggs }),
            { duration: 6000 })
        }
      }
      if (!plain && !rewardKind && currentAnalysis?.complete && currentAnalysis.fen === move.before && currentAnalysis.legalMoves === 1) {
        const id = ++rewardSerialRef.current
        setRankedMoveAnnouncement({ square: move.to, kind: 'neutral', id, headline: randomMessage(SINGLE_LEGAL_MOVE_MESSAGES), earnedEggs: 0, streak: false })
        if (rewardAnnouncementTimerRef.current !== null) window.clearTimeout(rewardAnnouncementTimerRef.current)
        rewardAnnouncementTimerRef.current = window.setTimeout(() => {
          setRankedMoveAnnouncement(null)
          rewardAnnouncementTimerRef.current = null
        }, 2400)
      }
      redoStackRef.current = []
      setRedoStack([]) // Clear redo stack on new move

      // Auto-start music on first move
      if (!isPlaying) {
        setHasPlaybackStarted(true)
        setIsPlaying(true)
        void resumeAudio()
      }

      // Preserve repetition history when copying the updated game.
      const gameCopy = clonePoweredChess(game, matchPowersRef.current)
      matchPowersRef.current = advanceMatchPowers(matchPowersRef.current, move, gameCopy, gameCopy.history().length)
      setMatchPowers(matchPowersRef.current)
      setPoweredChessPowers(gameCopy, matchPowersRef.current)
      syncPoweredMoveSan(gameCopy, move)
      setMoveHistory((prev) => [...prev, move.san])
      powerTimelineRef.current = [
        ...powerTimelineRef.current.slice(0, gameCopy.history().length),
        { game: clonePoweredChess(gameCopy, matchPowersRef.current), powers: matchPowersRef.current.map(power => ({ ...power })) },
      ]
      redoTimelineRef.current = []
      logMatch({ t: 'move', ply: gameCopy.history().length, by: 'w', san: move.san, uci, fen: move.before, ...rewardLog })
      if (rewardKind) recordReaction(rewardKind === 'best' ? 'playBest' : 'playWorst', 'w', gameCopy.history().length)
      setGame(gameCopy)
      gameRef.current = gameCopy // Ensure ref is updated immediately to prevent race conditions with AI
      netEmitRef.current(uci, gameCopy.fen())

      if (!gameCopy.isGameOver()) setIsThinking(true)

      requestEvaluation(gameCopy, activeBotRef.current.skill, activeBotRef.current.delayMs)
    },
    [game, isPlaying, resumeAudio, requestEvaluation, engineRef, logMatch, plain],
  )

  const undoMove = useCallback(() => {
    setMulliganPreviewActive(false)
    const currentHistory = gameRef.current.history()
    if (currentHistory.length === 0) return
    if (embedRef.current && gameRef.current.isGameOver()) return
    const undoingCheckmate = gameRef.current.isCheckmate()

    // Determine how many steps to undo
    // If AI is thinking (odd moves), undo 1 (player's move) to cancel.
    // If player's turn (even moves), undo 2 (AI + Player) to go back to previous turn.
    const isAiThinking = currentHistory.length % 2 !== 0
    const stepsToUndo = isAiThinking ? 1 : 2
    
    if (currentHistory.length < stepsToUndo) return

    setArmedPower(null)

    const targetPly = currentHistory.length - stepsToUndo
    const removedSnapshots = powerTimelineRef.current.slice(targetPly + 1).reverse()
    const restoredSnapshot = powerTimelineRef.current[targetPly]
    if (!restoredSnapshot) return
    if (undoingCheckmate) dismissDefeatToast()
    matchUsageRef.current.undo++
    setReactionLog(log => [...log.filter(entry => entry.ply <= targetPly), { trigger: 'mulligan' as const, color: 'w' as const, ply: targetPly }].slice(-128))
    redoTimelineRef.current = [...redoTimelineRef.current, ...removedSnapshots]
    powerTimelineRef.current = powerTimelineRef.current.slice(0, targetPly + 1)
    const newGame = clonePoweredChess(restoredSnapshot.game, restoredSnapshot.powers)
    matchPowersRef.current = restoredSnapshot.powers.map(power => ({ ...power }))
    setMatchPowers(matchPowersRef.current)
    const newHistory = newGame.history()
    rankedMoveStreakRef.current = rankedStreakFromHistory(newGame.history({ verbose: true }), rankedMoveKindsRef.current)
    logMatch({
      t: 'undo', fromPly: currentHistory.length, ply: targetPly, fen: newGame.fen(), ...(undoingCheckmate ? { mulligan: true } : {}),
      streak: rankedMoveStreakRef.current.kind ? `${rankedMoveStreakRef.current.kind}x${rankedMoveStreakRef.current.count}` : null,
    })
    setRankedMoveAnnouncement(null)
    if (rewardAnnouncementTimerRef.current !== null) window.clearTimeout(rewardAnnouncementTimerRef.current)

    // requestEvaluation cancels any pending opponent result before switching position.
    setIsThinking(false)

    // Save undone moves to stack in reverse order (LIFO for redo)
    const movesToUndo = currentHistory.slice(-stepsToUndo).reverse()
    redoStackRef.current = [...redoStackRef.current, ...movesToUndo]
    setRedoStack(redoStackRef.current)

    setUndoAnimationKey(key => key + 1)
    setGame(newGame)
    setMoveHistory(newHistory)
    gameRef.current = newGame
    netEmitRef.current(`U:${targetPly}`, newGame.fen())
    if (undoingCheckmate && !newGame.isGameOver()) {
      setHasPlaybackStarted(true)
      setIsPlaying(true)
      setGlobalPanelOn(true)
      if (!panelsFollowPlayerTurn) {
        const shouldOpenMixer = !mixerManuallyClosedRef.current
        const shouldOpenPieceParams = !knobsManuallyClosedRef.current
        setMixerOn(shouldOpenMixer)
        setKnobsOn(shouldOpenPieceParams)
        setActiveWidgetOrder(current => {
          const next = current.filter(id => id !== "mixer" && id !== "knobs")
          if (shouldOpenMixer) next.push("mixer")
          if (shouldOpenPieceParams) next.push("knobs")
          return next
        })
      }
      setActiveWidgetOrder(current => [...current.filter(id => id !== 'globalPanel'), 'globalPanel'])
      void resumeAudio()
    }

    // Re-evaluate the reconstructed position with its repetition history.
    console.log("Undo to FEN:", newGame.fen())
    requestEvaluation(newGame)
  }, [dismissDefeatToast, panelsFollowPlayerTurn, requestEvaluation, resumeAudio, logMatch])

  const redoMove = useCallback(() => {
    const pendingRedo = redoStackRef.current
    if (pendingRedo.length === 0) return

    setArmedPower(null)

    const restoredSnapshot = redoTimelineRef.current.at(-1)
    if (!restoredSnapshot) return
    const newRedoStack = pendingRedo.slice(0, -1)
    const gameCopy = clonePoweredChess(restoredSnapshot.game, restoredSnapshot.powers)
    if (gameCopy.history().length === gameRef.current.history().length + 1) {
        matchUsageRef.current.redo++
        redoTimelineRef.current = redoTimelineRef.current.slice(0, -1)
        powerTimelineRef.current.push({ game: clonePoweredChess(gameCopy, restoredSnapshot.powers), powers: restoredSnapshot.powers.map(power => ({ ...power })) })
        matchPowersRef.current = restoredSnapshot.powers.map(power => ({ ...power }))
        setMatchPowers(matchPowersRef.current)
        const nextHistory = gameCopy.history()
        redoStackRef.current = newRedoStack
        setGame(gameCopy)
        setMoveHistory(nextHistory)
        rankedMoveStreakRef.current = rankedStreakFromHistory(gameCopy.history({ verbose: true }), rankedMoveKindsRef.current)
        logMatch({
          t: 'redo', ply: nextHistory.length, san: nextHistory.at(-1), fen: gameCopy.fen(),
          streak: rankedMoveStreakRef.current.kind ? `${rankedMoveStreakRef.current.kind}x${rankedMoveStreakRef.current.count}` : null,
        })
        setRankedMoveAnnouncement(null)
        if (rewardAnnouncementTimerRef.current !== null) window.clearTimeout(rewardAnnouncementTimerRef.current)
        setRedoStack(newRedoStack)
        const isBotTurn = gameCopy.turn() === 'b' && !gameCopy.isGameOver()
        const skill = isBotTurn ? activeBotRef.current.skill : undefined
        if (skill !== undefined) setIsThinking(true)
        requestEvaluation(gameCopy, skill, skill !== undefined ? activeBotRef.current.delayMs : undefined)
    }
  }, [requestEvaluation, logMatch])

  // Mulligan through the move history (hover/tap a move): docs/mechanics/powers.md.
  const history = useMemo(() => game.history({ verbose: true }), [game])
  const historyColors = useMemo(() => history.map(move => move.color), [history])
  const captures = useCapturedPieces(history, boardAreaRef, 'w')
  const [historyCardOut, setHistoryCardOut] = useState(false)
  const historyMulligan = useHistoryMulligan({
    colors: historyColors,
    own: 'w',
    available: introPhase === 3 && !undoLocked && !watching && !(embed && game.isGameOver()),
    bpm: globalEffects.bpm,
    balance: () => playerEggBalanceRef.current,
    positionAt: ply => powerTimelineRef.current[ply] ?? null,
    onInsufficient: cost => { hasEggsForAction(cost) },
    step: (index, _total, label) => {
      playDrum("sd", 0.48, Math.max(0.6, 1 - index * 0.06))
      playerEggBalanceRef.current -= HISTORY_MULLIGAN_STEP_COST
      setVisibleEggs(playerEggBalanceRef.current)
      const counter = eggCounterRef.current?.getBoundingClientRect()
      if (label && counter) setEggFlight({ id: ++rewardSerialRef.current, amount: HISTORY_MULLIGAN_STEP_COST, direction: 'spend', from: label, to: { left: counter.left, top: counter.top, width: counter.width, height: counter.height } })
      undoMove()
      return true
    },
  })
  const historyPosition = historyMulligan.position

  const toggleWidget = useCallback((id: string, setIsOn: React.Dispatch<React.SetStateAction<boolean>>) => {
    setIsOn(prev => {
        const newState = !prev
        setActiveWidgetOrder(currentOrder => {
            if (newState) {
                // Turning ON: Add to end if not present
                return currentOrder.includes(id) ? currentOrder : [...currentOrder, id]
            } else {
                // Turning OFF: Remove
                return currentOrder.filter(widgetId => widgetId !== id)
            }
        })
        return newState
    })
  }, [])

  const togglePlayerTurnPanel = useCallback((
    id: "mixer" | "knobs",
    isOn: boolean,
    setIsOn: React.Dispatch<React.SetStateAction<boolean>>,
    manuallyClosedRef: React.MutableRefObject<boolean>,
  ) => {
    manuallyClosedRef.current = isOn
    toggleWidget(id, setIsOn)
  }, [toggleWidget])

  const togglePieceDebug = useCallback(() => {
    const next = !pieceDebugOn
    if (next && !isMobile && pieceDebugPosition === null) {
      const root = rootRef.current?.getBoundingClientRect()
      const params = knobsRef.current?.getBoundingClientRect()
      if (root && params) {
        const x = params.left - root.left
        const currentY = params.top - root.top
        const height = Math.min(300, root.height * .34)
        const desiredTop = params.bottom - root.top + 12
        const overflow = Math.max(0, desiredTop + height + 12 - root.height)
        const shiftUp = Math.min(overflow, Math.max(0, currentY - 8))
        if (shiftUp > 0) setKnobsPosition(position => ({ x: position?.x ?? x, y: Math.max(8, (position?.y ?? currentY) - shiftUp) }))
        setPieceDebugPosition({ x, y: desiredTop - shiftUp })
      } else {
        setPieceDebugPosition({ x: knobsPosition?.x ?? 0, y: (knobsPosition?.y ?? 0) + (knobsRef.current?.offsetHeight ?? 520) + 12 })
      }
    }
    setPieceDebugOn(next)
    setActiveWidgetOrder(order => next
      ? [...order.filter(id => id !== 'pieceDebug'), 'pieceDebug']
      : order.filter(id => id !== 'pieceDebug'))
  }, [isMobile, knobsPosition, pieceDebugOn, pieceDebugPosition])

  const toggleBotControl = useCallback(() => {
    const next = !botControlOn
    if (next && !isMobile && botControlPosition === null) {
      const root = rootRef.current?.getBoundingClientRect()
      const debugRect = liveCodeRef.current?.getBoundingClientRect()
      if (root && debugRect) {
        const x = Math.max(8, debugRect.left - root.left)
        const desiredTop = Math.min(Math.max(8, root.height - 340), debugRect.bottom - root.top + 12)
        setBotControlPosition({ x, y: desiredTop })
      } else {
        setBotControlPosition({ x: liveCodePosition?.x ?? 24, y: (liveCodePosition?.y ?? 80) + (liveCodeRef.current?.offsetHeight ?? 360) + 12 })
      }
    }
    setBotControlOn(next)
    setActiveWidgetOrder(order => next
      ? [...order.filter(id => id !== 'botControl'), 'botControl']
      : order.filter(id => id !== 'botControl'))
  }, [botControlOn, botControlPosition, isMobile, liveCodePosition])

  const handleTogglePlay = useCallback(async () => {
    if (gameRef.current.isGameOver() || gameStatus === "DRAW!" || gameStatus.startsWith("CHECKMATE")) {
        deactivatePlaybackWidgets()
        aiMoveTimerRef.current?.cancel()
        setIsPlaying(false)
        return
    }
    // Freeze immediately, before awaiting audio, so a near-expired reply cannot slip through.
    aiMoveTimerRef.current?.setPaused(isPlaying)
    if (!isPlaying) {
      playDrum("bd", 0.60)
      // Auto-activate Board Params (Global Control Panel) when play starts
      setHasPlaybackStarted(true)
      setGlobalPanelOn(true)
      setActiveWidgetOrder(prev => [...prev.filter(id => id !== 'globalPanel'), 'globalPanel'])
    } else {
        setGlobalPanelOn(false)
        setActiveWidgetOrder(current => current.filter(id => id !== "globalPanel"))
    }
    await resumeAudio()
    setIsPlaying((prev) => !prev)
  }, [resumeAudio, isPlaying, gameStatus, deactivatePlaybackWidgets, playDrum])

  const handleToggleMusicEngine = useCallback(() => {
    const next = !musicEngineOn
    setMusicEngineOn(next)
    if (!next) {
      musicWidgetsBeforeMuteRef.current = {
        mixer: mixerOn,
        spectrogram: spectrogramOn,
        knobs: knobsOn,
        pieceDebug: pieceDebugOn,
        order: activeWidgetOrder.filter(id => ['mixer', 'spectrogram', 'knobs', 'pieceDebug'].includes(id)),
      }
      setMixerOn(false)
      setSpectrogramOn(false)
      setKnobsOn(false)
      setPieceDebugOn(false)
      setActiveWidgetOrder(order => order.filter(id => !['mixer', 'spectrogram', 'knobs', 'pieceDebug'].includes(id)))
    } else {
      const previous = musicWidgetsBeforeMuteRef.current
      if (!previous) return

      const restoredIds: string[] = []
      if (previous.mixer) restoredIds.push('mixer')
      if (previous.spectrogram) restoredIds.push('spectrogram')
      if (previous.knobs) restoredIds.push('knobs')
      if (previous.pieceDebug) restoredIds.push('pieceDebug')
      const restoredOrder = [
        ...previous.order.filter(id => restoredIds.includes(id)),
        ...restoredIds.filter(id => !previous.order.includes(id)),
      ]
      restoreMusicWidgetsOnNextEffectRef.current = panelsFollowPlayerTurn
      setMixerOn(previous.mixer)
      setSpectrogramOn(previous.spectrogram)
      setKnobsOn(previous.knobs)
      setPieceDebugOn(previous.pieceDebug)
      setActiveWidgetOrder(order => [
        ...order.filter(id => !['mixer', 'spectrogram', 'knobs', 'pieceDebug'].includes(id)),
        ...restoredOrder,
      ])
      musicWidgetsBeforeMuteRef.current = null
    }
  }, [activeWidgetOrder, knobsOn, mixerOn, musicEngineOn, panelsFollowPlayerTurn, pieceDebugOn, spectrogramOn])

  const topTeamColor: "w" | "b" = boardOrientation === "white" ? "b" : "w"
  const { crossfader, updateCrossfader } = useMatchCrossfader({
    sessionId: city.id,
    topColor: topTeamColor,
    onTeamMixChange: music.updateTeamMix,
    evalScore: lastEvalScore,
    evalMate: lastEvalMate,
    turn: game.turn(),
    crossfaderSync,
  })

  const crossfaderAbove = isPortraitMobile && crossfaderPosition === "board"
  const crossfaderBeside = !isPortraitMobile && crossfaderPosition === "board"
  const { pieceConnections, chainConnections, hoverConnections, resizeTick, mixerSide } = useGameWidgetLayout({
    // Connections are hidden on portrait phones; skip measuring them after every move.
    rootRef, boardAreaRef, boardScale, musicEngineOn: musicEngineOn && !plain && !isPortraitMobile,
    anchors: embed ? EMBED_ANCHORS : undefined,
    orientation: boardOrientation,
    selectedSquare: music.selected?.square ?? null,
    songLinks,
    scoreOpen: !!music.kit && !paramsOpen,
    introPhase, activeWidgetOrder, boardOffset: boardPan.offset,
    boardLeftReserve: crossfaderBeside ? 68 : 0,
    crossfader,
    crossfaderPosition,
    widgets: {
      knobs: { ref: knobsRef, on: knobsOn, position: knobsPosition, setPosition: setKnobsPosition },
      pieceDebug: { ref: pieceDebugRef, on: pieceDebugOn, position: pieceDebugPosition, setPosition: setPieceDebugPosition },
      globalPanel: { ref: globalPanelRef, on: globalPanelOn, position: globalPanelPosition, setPosition: setGlobalPanelPosition },
      mixer: { ref: mixerRef, on: mixerOn, position: mixerPosition, setPosition: setMixerPosition },
      spectrogram: spectrogramMode === 'widget' ? { ref: spectrogramHandleRef, on: spectrogramOn, position: spectrogramPosition, setPosition: setSpectrogramPosition } : undefined,
      liveCode: { ref: liveCodeRef, on: liveCodeOn, position: liveCodePosition, setPosition: setLiveCodePosition },
      botControl: { ref: botControlRef, on: botControlOn && codeBackdropOn, position: botControlPosition, setPosition: setBotControlPosition },
    },
  })
  const thermometerDimmed = (hasPlaybackStarted && !isPlaying)
    || game.isGameOver()
    || gameStatus === "DRAW!"
    || gameStatus.startsWith("CHECKMATE")
  const statusText = armedPower ? msg('Choose a square') : gameStatus
  const statusAlert = gameStatus.includes("CHECK") || gameStatus.includes("MATE")
  const statusColor = statusAlert ? "#ef4444" : city.color
  const turnOnCrossfader = crossfaderPosition === "board" && !armedPower &&
    ["Your move", "Bot thinking...", "White's move", "Black's move"].includes(gameStatus)
  const topTeamTurn = (hotseat || watching) && game.turn() === topTeamColor
  const statusPlacement = !armedPower && (gameStatus === "Bot thinking..." || (turnOnCrossfader && topTeamTurn)) ? "top" : "bottom"

  const handleWidgetHeaderClick = useCallback((id: string) => {
    setActiveWidgetOrder(prev => {
        const filtered = prev.filter(wId => wId !== id)
        return [...filtered, id]
    })
  }, [])

  const markWidgetToggleLayerReady = useCallback(() => setWidgetTogglesReady(true), [])
  const widgetToggleItems = useMemo(() => [
    ...(spectrogramMode === 'widget' ? [{ id: 'spectrogram', label: msg('Spectrogram'), ref: spectrogramToggleRef, isOn: spectrogramOn, cityColor: city.color, onToggle: () => toggleWidget('spectrogram', setSpectrogramOn), position: spectrogramPosition ?? { x: 0, y: 0 }, onPositionChange: setSpectrogramPosition, onDragStart: () => handleWidgetHeaderClick('spectrogram'), minimized: widgetMinimize.is('spectrogram'), onMinimize: () => widgetMinimize.toggle('spectrogram') }] : []),
    { id: 'knobs', label: msg('Score'), ref: knobsToggleRef, backRef: knobsBackRef, onBack: paramsOpen && music.selected ? () => { setParamsOpen(false); music.select(null) } : undefined, isOn: knobsOn, cityColor: city.color, onToggle: () => togglePlayerTurnPanel('knobs', knobsOn, setKnobsOn, knobsManuallyClosedRef), position: knobsPosition ?? { x: 0, y: 0 }, onPositionChange: setKnobsPosition, onDragStart: () => handleWidgetHeaderClick('knobs'), minimized: widgetMinimize.is('knobs'), onMinimize: () => widgetMinimize.toggle('knobs') },
    { id: 'pieceDebug', label: msg('Piece Debug'), ref: pieceDebugToggleRef, isOn: pieceDebugOn, cityColor: city.color, onToggle: () => toggleWidget('pieceDebug', setPieceDebugOn), position: pieceDebugPosition ?? { x: 0, y: 0 }, onPositionChange: setPieceDebugPosition, onDragStart: () => handleWidgetHeaderClick('pieceDebug'), minimized: widgetMinimize.is('pieceDebug'), onMinimize: () => widgetMinimize.toggle('pieceDebug') },
    { id: 'globalPanel', label: msg('Board Params'), ref: globalPanelToggleRef, isOn: globalPanelOn, cityColor: city.color, onToggle: () => toggleWidget('globalPanel', setGlobalPanelOn), position: globalPanelPosition ?? { x: 0, y: 0 }, onPositionChange: setGlobalPanelPosition, onDragStart: () => handleWidgetHeaderClick('globalPanel'), minimized: widgetMinimize.is('globalPanel'), onMinimize: () => widgetMinimize.toggle('globalPanel') },
    { id: 'mixer', label: 'Mixer', ref: mixerToggleRef, isOn: mixerOn, cityColor: city.color, onToggle: () => togglePlayerTurnPanel('mixer', mixerOn, setMixerOn, mixerManuallyClosedRef), position: mixerPosition ?? { x: 0, y: 0 }, onPositionChange: setMixerPosition, onDragStart: () => handleWidgetHeaderClick('mixer'), minimized: widgetMinimize.is('mixer'), onMinimize: () => widgetMinimize.toggle('mixer') },
    { id: 'liveCode', label: msg('Debug'), ref: liveCodeToggleRef, isOn: liveCodeOn, cityColor: city.color, onToggle: () => toggleWidget('liveCode', setLiveCodeOn), position: liveCodePosition ?? { x: 0, y: 0 }, onPositionChange: setLiveCodePosition, onDragStart: () => handleWidgetHeaderClick('liveCode'), minimized: widgetMinimize.is('liveCode'), onMinimize: () => widgetMinimize.toggle('liveCode') },
    { id: 'botControl', label: msg('Bot Control'), ref: botControlToggleRef, isOn: botControlOn && codeBackdropOn, cityColor: city.color, onToggle: toggleBotControl, position: botControlPosition ?? { x: 0, y: 0 }, onPositionChange: setBotControlPosition, onDragStart: () => handleWidgetHeaderClick('botControl'), minimized: widgetMinimize.is('botControl'), onMinimize: () => widgetMinimize.toggle('botControl') },
  ], [botControlOn, botControlPosition, city.color, codeBackdropOn, globalPanelOn, globalPanelPosition, handleWidgetHeaderClick, knobsOn, knobsPosition, music.selected, paramsOpen, pieceDebugOn, pieceDebugPosition, liveCodePosition, liveCodeOn, mixerOn, mixerPosition, spectrogramMode, spectrogramOn, spectrogramPosition, resizeTick, toggleBotControl, togglePlayerTurnPanel, toggleWidget, widgetMinimize])

  // The speaker in the score and the mute control in FX share playback rules.
  const toggleSongPiece = (square: Square) => {
    const turnedOn = music.togglePiece(square, false)
    if (turnedOn && !isPlaying && music.engineActive) {
      setHasPlaybackStarted(true)
      setIsPlaying(true)
      void resumeAudio()
    }
  }
  const soloSongPiece = (id: string) => {
    const turnedOn = music.toggleSolo(id, false)
    if (turnedOn && !isPlaying && music.engineActive) {
      setHasPlaybackStarted(true)
      setIsPlaying(true)
      void resumeAudio()
    }
  }
  const widgetsContent = (mobileMode: boolean) => {
      const commonStyle = mobileMode ? { position: 'static' as const, width: '100%', zIndex: 10 } : undefined
      const togglePortalized = !mobileMode && widgetTogglesReady
      return (
          <>
            {spectrogramMode === 'widget' && <SpectrogramWidget
                topColor={boardOrientation === "white" ? "b" : "w"}
                getTeamFrequencyData={music.engineActive ? music.getTeamFrequencyData : undefined}
                getFrequencyData={music.engineActive ? music.getFrequencyData : undefined}
                ref={spectrogramHandleRef}
                toggleRef={spectrogramToggleRef}
                togglePortalized={togglePortalized}
                isOn={spectrogramOn}
                onToggle={() => toggleWidget('spectrogram', setSpectrogramOn)}
                minimized={widgetMinimize.is('spectrogram')}
                onMinimize={() => widgetMinimize.toggle('spectrogram')}
                isPlaying={music.engineActive && (isPlaying || !!music.preview)}
                cityColor={city.color}
                position={mobileMode ? undefined : (spectrogramPosition || undefined)}
                onPositionChange={(pos) => setSpectrogramPosition(pos)}
                style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('spectrogram') + 10 }}
                onClickCapture={() => handleWidgetHeaderClick('spectrogram')}
            />}

            <SynthControlPanel
                duckSources={duckSourceOptions(music.snapshot.pieces, music.snapshot.instruments, music.selected)}
                instrument={music.instrument}
                selectedPiece={music.selected}
                onInstrumentChange={music.updateInstrument}
                onDeselect={() => { setParamsOpen(false); music.select(null) }}
                loopOn={music.selected ? music.activeIds.has(music.selected.id) : false}
                onLoopToggle={music.selected ? () => { if (music.selected) toggleSongPiece(music.selected.square) } : undefined}
                soloOn={music.selected ? music.soloIds.has(music.selected.id) : false}
                onSoloToggle={music.selected ? () => { if (music.selected) soloSongPiece(music.selected.id) } : undefined}
                showSong={!paramsOpen}
                songMidi={{ on: songMidiOn, onToggle: () => setSongMidiOn(on => !on) }}
                playback={knobsOn && music.selected ? <>
                  {music.selected.activation === 'check' && <p className="text-[10px] text-amber-200">{t("Ativa temporariamente pelo cheque da sua equipe.")}</p>}
                  <MusicVoiceReadout variationTabs showStatus={false} instrument={music.instrument ?? undefined} onInstrumentChange={music.updateInstrument} monitor={music.monitor} id={music.selected.id} snapshot={music.snapshot} manual={music.preview?.id === music.selected.id && music.preview.mode === 'manual'} knobUpdateMode="on-release" />
                </> : undefined}
                arrangement={music.kit?.arrangement}
                selectedSectionId={paramsSectionId}
                sections={music.kit ? <MusicSongSections arrangement={music.kit.arrangement} harmony={music.kit.harmony} monitor={music.monitor} onChange={music.updateArrangement} onSeek={music.seekSection} selectedSectionId={paramsSectionId} onSelectSection={setParamsSectionId} /> : undefined}
                song={music.kit ? <MusicSongPanel
                  pieces={music.snapshot.pieces}
                  names={Object.fromEntries(music.snapshot.pieces.map(piece => [piece.id, music.snapshot.instruments?.[piece.id]?.name]))}
                  activeIds={music.activeIds}
                  soloIds={music.soloIds}
                  monitor={music.monitor}
                  arrangement={music.kit.arrangement}
                  harmony={music.kit.harmony}
                  onArrangementChange={music.updateArrangement}
                  onSeek={music.seekSection}
                  selectedSectionId={paramsSectionId}
                  onSelectSection={setParamsSectionId}
                  onSelect={square => music.select(square)}
                  onOpenParams={square => { music.select(square); setParamsOpen(true) }}
                  snapshot={music.snapshot}
                  selectedId={music.selected?.id ?? null}
                  selectedView={knobsOn && music.selected ? <MusicVoiceReadout variationTabs showStatus={false} instrument={music.instrument ?? undefined} onInstrumentChange={music.updateInstrument} monitor={music.monitor} id={music.selected.id} snapshot={music.snapshot} manual={music.preview?.id === music.selected.id && music.preview.mode === 'manual'} knobUpdateMode="on-release" /> : undefined}
                  showMidi={songMidiOn}
                  onToggle={toggleSongPiece}
                  ownColor="w"
                  onAudition={music.tapAudition}
                  onSolo={soloSongPiece}
                  onLinksChange={setSongLinks}
                /> : undefined}
                ref={knobsRef}
                toggleRef={knobsToggleRef}
                backRef={knobsBackRef}
                togglePortalized={togglePortalized}
                monitor={knobsOn ? music.monitor : undefined}
                monitorId={knobsOn ? music.selected?.id : undefined}
                selectedSquare={music.selected?.square ?? null}
                selectedStatus={music.selected ? <MusicVoiceBadge monitor={music.monitor} id={music.selected.id} /> : undefined}
                selectedPieceInfo={music.instrument?.name ?? null}
                pieceSvg={music.selected ? PiecesSVG[`${music.selected.color}${music.selected.type.toUpperCase()}` as keyof typeof PiecesSVG] : null}
                effects={music.selected ? music.baseEffects[music.selected.id] ?? { ...DEFAULT_EFFECTS, lpf: music.instrument?.lpf, hpf: music.instrument?.hpf, reverb: 0.12, decay: 0.15 } : DEFAULT_EFFECTS}
                onEffectChange={(key, value) => {
                    if (!music.selected) return
                    music.setPieceEffect(key, value)
                }}
                cityColor={city.color}
                position={mobileMode ? undefined : (knobsPosition ?? { x: 0, y: 0 })}
                onPositionChange={setKnobsPosition}
                handleRef={knobsHandleRef}
                isOn={knobsOn}
                onToggle={() => togglePlayerTurnPanel("knobs", knobsOn, setKnobsOn, knobsManuallyClosedRef)}
                minimized={widgetMinimize.is('knobs')}
                onMinimize={() => widgetMinimize.toggle('knobs')}
                onClick={(e) => { e.stopPropagation(); handleWidgetHeaderClick('knobs') }}
                onMouseDown={(e) => e.stopPropagation()}
                style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('knobs') + 10 }}
            />

            {pieceDebugOn && <PieceDebugWidget
              ref={pieceDebugRef}
              toggleRef={pieceDebugToggleRef}
              handleRef={pieceDebugHandleRef}
              togglePortalized={togglePortalized}
              isStatic={mobileMode}
              selectedSquare={music.selected?.square ?? null}
              instrument={music.instrument ?? null}
              selectedPiece={music.selected ?? null}
              movementMapping={music.selected ? music.snapshot.mappings?.[music.selected.id] : undefined}
              arrangement={music.snapshot.arrangement}
              sectionOverride={music.selected ? music.snapshot.sectionOverrides?.[music.selected.id] : undefined}
              cityColor={city.color}
              position={mobileMode ? undefined : pieceDebugPosition ?? { x: knobsPosition?.x ?? 0, y: (knobsPosition?.y ?? 0) + (knobsRef.current?.offsetHeight ?? 520) + 12 }}
              onPositionChange={setPieceDebugPosition}
              onToggle={() => toggleWidget('pieceDebug', setPieceDebugOn)}
              minimized={widgetMinimize.is('pieceDebug')}
              onMinimize={() => widgetMinimize.toggle('pieceDebug')}
              className={mobileMode ? 'w-full' : undefined}
              style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('pieceDebug') + 10 }}
              onClickCapture={() => handleWidgetHeaderClick('pieceDebug')}
            />}

            <MixerWidget
              teamMixes={music.teamMixes}
              sessionId={city.id}
              effects={{ ...globalEffects, bpm: music.snapshot.bpm, volume: music.snapshot.volume }}
              monitor={music.monitor}
                onEffectChange={handleGlobalEffectChange}
                topColor={topTeamColor}
                onTeamMixChange={music.updateTeamMix}
                evalScore={lastEvalScore}
                evalMate={lastEvalMate}
                turn={game.turn()}
                ref={mixerRef}
                handleRef={mixerHandleRef}
                toggleRef={mixerToggleRef}
                togglePortalized={togglePortalized}
                cityColor={city.color}
                position={mobileMode ? undefined : (mixerPosition || undefined)}
                onPositionChange={setMixerPosition}
                isOn={mixerOn}
                onToggle={() => togglePlayerTurnPanel("mixer", mixerOn, setMixerOn, mixerManuallyClosedRef)}
                minimized={widgetMinimize.is('mixer')}
                onMinimize={() => widgetMinimize.toggle('mixer')}
                crossfaderSync={crossfaderSync}
                crossfader={crossfader}
                onCrossfaderChange={updateCrossfader}
                showCrossfader={crossfaderPosition === "mixer"}
                isPlaying={music.engineActive && (isPlaying || !!music.preview)}
                onTogglePlay={handleTogglePlay}
                spectrogramMode={spectrogramMode}
                getTeamFrequencyData={music.engineActive ? music.getTeamFrequencyData : undefined}
                getFrequencyData={music.engineActive ? music.getFrequencyData : undefined}
                style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('mixer') + 10 }}
                onClickCapture={() => handleWidgetHeaderClick('mixer')}
            />

            {codeBackdropOn && <LiveCodeWidget
                stockfishDebugOn={stockfishDebugOn}
                onToggleStockfishDebug={toggleStockfishDebug}
                pieceDebugOn={pieceDebugOn}
                onTogglePieceDebug={togglePieceDebug}
                botControlOn={botControlOn}
                onToggleBotControl={toggleBotControl}
                onForceWin={isAdmin ? forceWin : undefined}
                onGetEggs={getDebugEggs}
                onShowTopMoves={button => {
                  if (matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w')) return
                  spendEggForAction(button, 2, () => showAnalysisArrows("top"))
                }}
                topMovesDisabled={introPhase !== 3 || playerHasActivePower || !displayedAnalysis?.complete || !!evaluationError || analysisArrows.length > 0}
                codeVisible={codeTextOn}
                onToggleCodeVisible={() => setCodeTextOn(on => !on)}
                playback={liveCodeOn && music.engineActive ? <>
                  <div role="status">{music.error ? <span className="text-red-400">{t("Áudio: {error}", { error: music.error })}</span> : music.preview ? <span className="text-orange-300">{t("TOCANDO")} · {music.instrument?.name} · {music.preview.square}</span> : <span className="text-white/60">{t("{n} vozes ativas", { n: music.activeSquares.size })}</span>}</div>
                  {music.attackingColor && <div className="text-amber-200">{t("CHEQUE · lado atacante {side}", { side: t(music.attackingColor === 'w' ? 'branca' : 'preta') })}</div>}
                  {music.reactionDescriptions.map((description, i) => <div key={i}>{description}</div>)}
                  <MusicTransportReadout monitor={music.monitor} />
                  <MusicHarmonyReadout monitor={music.monitor} />
                  <MoveAnalysisReadout analysis={displayedAnalysis} status={evaluationError ?? (game.isGameOver() ? msg("Partida encerrada.") : undefined)} />
                </> : undefined}
                ref={liveCodeRef}
                toggleRef={liveCodeToggleRef}
                togglePortalized={togglePortalized}
                handleRef={liveCodeHandleRef}
                pattern={music.code}
                city={city}
                cityColor={city.color}
                isPlaying={music.engineActive && isPlaying}
                position={mobileMode ? undefined : (liveCodePosition || undefined)}
                onPositionChange={(pos) => setLiveCodePosition(pos)}
                isOn={liveCodeOn}
                onToggle={() => toggleWidget('liveCode', setLiveCodeOn)}
                minimized={widgetMinimize.is('liveCode')}
                onMinimize={() => widgetMinimize.toggle('liveCode')}
                style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('liveCode') + 10 }}
                onClickCapture={() => handleWidgetHeaderClick('liveCode')}
            />}

            {codeBackdropOn && botControlOn && <BotControlWidget
              ref={botControlRef}
              toggleRef={botControlToggleRef}
              handleRef={botControlHandleRef}
              togglePortalized={togglePortalized}
              isStatic={mobileMode}
              bot={selectedBotProfile}
              params={botParams}
              onParamsChange={handleBotParamsChange}
              canSaveBot={canSaveBot}
              savingBot={savingBot}
              onSaveBot={handleSaveBot}
              cityColor={city.color}
              position={mobileMode ? undefined : botControlPosition ?? { x: liveCodePosition?.x ?? 24, y: (liveCodePosition?.y ?? 80) + (liveCodeRef.current?.offsetHeight ?? 360) + 12 }}
              onPositionChange={setBotControlPosition}
              onToggle={toggleBotControl}
              minimized={widgetMinimize.is('botControl')}
              onMinimize={() => widgetMinimize.toggle('botControl')}
              className={mobileMode ? 'w-full' : undefined}
              style={mobileMode ? commonStyle : { zIndex: activeWidgetOrder.indexOf('botControl') + 10 }}
              onClickCapture={() => handleWidgetHeaderClick('botControl')}
            />}
          </>
      )
  }

  // the match's title (year and city; over the Pátio it drags the whole match) and its key, scale and harmony
  const BOARD_TITLE_STYLE: React.CSSProperties = { color: city.color, fontFamily: '"Bitcount Prop Single", sans-serif', fontVariantNumeric: 'tabular-nums' }
  // over the Pátio both counters are under the board, each at the side where its player sits, with the face of the
  // character on that stool
  const embedCounter = (side: 'w' | 'b') => {
    if (!embed || plain) return null
    const mine = side === (netSide === 'b' ? 'b' : 'w'), left = side === 'w', face = embed.faces?.[side] ?? null
    const eggs = mine ? visibleEggs : visibleOpponentEggs, bot = !mine && !!embed.botHere
    return <div className="relative shrink-0 self-center">
      <EggCounter
        ref={mine ? eggCounterRef : opponentEggCounterRef}
        tone={mine ? "player" : "opponent"}
        value={eggs}
        widthFor={[visibleEggs, visibleOpponentEggs]}
        empty={mine && eggs === 0}
        role="img"
        aria-label={mine ? (eggs === 1 ? t("1 golden egg for you") : t("{n} golden eggs for you", { n: eggs })) : (eggs === 1 ? t("1 golden egg for the opponent") : t("{n} golden eggs for the opponent", { n: eggs }))}
        avatarFirst={left}
        avatar={face?.look ? <CounterAvatarFace round><ChickenHeadIcon look={face.look} /></CounterAvatarFace> : bot ? <CounterAvatarFace><BotAvatar kind={activeBot.kind} level={activeBot.level} /></CounterAvatarFace> : undefined}
        onOpen={mine && !hotseat && !watching ? () => setProfileOpen(true) : undefined}
        openLabel={t("Your profile")}
        className={cn("transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")}
      />
      {face?.name && <span className={cn(MATCH_STATUS_TEXT_CLASS, "pointer-events-none absolute top-full mt-0.5 max-w-40 truncate whitespace-nowrap transition-opacity duration-1000", left ? "left-0" : "right-0", introPhase < 3 ? "opacity-0" : "opacity-100")} style={{ color: city.color }}>{face.name}</span>}
    </div>
  }
  const boardTitle = <>
    <h1 aria-label={`${city.year} ${city.name.toUpperCase()}`} data-embed-drag={embed ? "" : undefined} className={cn(BOARD_HEADER_CHIP_CLASS, "min-w-0", embed && "cursor-grab touch-none select-none active:cursor-grabbing")}>
      <span className="truncate">{city.year} {city.name.toUpperCase()}</span>
    </h1>
    {music.tonality && music.baseTonality && music.harmony ? <BoardMusicSelectors cityColor={city.color}
      {...(splitTonality && music.teamTonality && music.teamBaseTonality
        // once the match started, the header shows the top side's own key/scale, which only that side changes
        ? { tonality: music.teamTonality[topSide], baseTonality: music.teamBaseTonality[topSide], currentScaleLabel: music.teamTonality[topSide].label, tonalityDisabled: true }
        : { tonality: music.tonality, baseTonality: music.baseTonality, currentScaleLabel: music.currentScaleLabel })}
      onTonalityChange={music.setTonality} harmony={music.harmony} onHarmonyChange={music.setHarmony} openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} /> : null}
  </>

  return (
    <div
      ref={rootRef}
      data-chicken-ignore={embed ? "" : undefined}
      className={cn("relative w-full max-w-[100vw] select-none flex flex-col", embed ? "h-full max-h-full" : "h-[100dvh] max-h-[100dvh] bg-background", isMobile ? "overflow-x-hidden overflow-y-auto [scrollbar-width:none]" : "overflow-hidden")}
      style={embed ? undefined : {
        backgroundImage: `
          radial-gradient(circle at 20% 20%, ${city.color}08 0%, transparent 40%),
          radial-gradient(circle at 80% 80%, ${city.color}05 0%, transparent 40%)
        `,
      }}
    >
      <style jsx>{`
        @keyframes intro-pin-fade {
            from { opacity: 1; }
            to { opacity: 0; }
        }
        .intro-pin {
            animation: intro-pin-fade 5s linear forwards;
        }
        @keyframes intro-contrast {
            from { text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85); }
            to { text-shadow: 0 1px 4px transparent; }
        }
        .intro-lines {
            animation: intro-contrast 5s linear forwards;
        }
        @keyframes border-blink {
            0%, 100% { border-color: rgba(255, 255, 255, 0.2); }
            50% { border-color: white; }
        }
        .animate-border-blink {
            animation: border-blink 0.2s ease-in-out;
        }
        .mask-fade-left {
            mask-image: linear-gradient(to right, transparent, black 20%);
        }
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        @keyframes slide-in {
            from { opacity: 0; transform: translateX(20px); }
            to { opacity: 1; transform: translateX(0); }
        }
        .animate-slide-in {
            animation: slide-in 0.3s ease-out;
        }
      `}</style>
      <GameWidgetEntranceStyles />
      {!embed && <GameCityBackground city={city} isBackgroundDark={isBackgroundDark} introPhase={introPhase} />}

      {codeBackdropOn && codeTextOn && introPhase === 3 && (
        <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden opacity-75" aria-hidden="true">
          <pre className="h-full w-full overflow-hidden whitespace-pre-wrap break-all px-6 pb-6 pt-14 font-mono text-[10px] leading-4 text-[#78ff93] [text-shadow:0_0_6px_rgba(57,255,20,0.55)]">
            {music.code}
          </pre>
        </div>
      )}

      {/* Intro Overlay */}
      {introPhase < 3 && (
          <div className={cn(
              "absolute inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden outline-none",
              introPhase === 2 && "pointer-events-none"
          )}
          // gamepad: the intro is a popup until the board enters; on the title A / Start start the match
          data-pad-scope={introPhase < 2 || undefined}
          tabIndex={introPhase === 1 ? 0 : undefined} data-pad-autofocus={introPhase === 1 || undefined} data-pad-start={introPhase === 1 || undefined} data-pad-ring="none"
          onClick={() => {
              if (introPhase === 0) skipIntro()
              if (introPhase === 1) handleStartGame()
          }}>
              {/* Keep the title reveal independent of the pin fade when the intro is skipped early. */}
              {!embed && (
                  <div aria-hidden="true" className={cn("absolute inset-0 -z-10 pointer-events-none bg-background transition-opacity duration-[3000ms]", introPhase !== 0 && "opacity-0")}>
                      <div className="intro-pin absolute inset-0" style={{ backgroundColor: city.color }} />
                  </div>
              )}
              {/* Pointer Events Wrapper for Interactive Elements */}
              <div className={cn("contents", introPhase < 2 ? "pointer-events-auto" : "pointer-events-none")}>
              
              {/* Intro Phase 0: Text Lines */}
              {introPhase === 0 && (
                  <div className="flex flex-col gap-4 text-center px-6 w-full max-w-2xl items-center justify-center h-full">
                      <div className="intro-lines flex flex-col gap-4 text-white">
                      {city.introPhrases?.slice(0, -1).map((phrase, i) => (
                          <p 
                            key={i} 
                            className={cn(
                                "text-2xl md:text-4xl font-light tracking-wide transition-all duration-[1500ms]",
                                i <= currentIntroLine ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                            )}
                          >
                              {t(phrase)}
                          </p>
                      ))}
                      </div>
                      
                      <div className={cn(
                            "mt-12 transition-all duration-1000 hover:opacity-100",
                            showIntroButton ? "opacity-100" : "opacity-0"
                        )}>
                            <Button
                                  variant="outline"
                                  size="lg"
                                  className={cn(
                                    "continue-btn touch-none border-white/20 hover:bg-white/10 text-xl px-12 py-6 tracking-widest uppercase hover:scale-105 transition-all duration-300 cursor-pointer group",
                                    showIntroButton ? "animate-border-blink" : ""
                                  )}
                                  data-pad-autofocus data-pad-start
                                  onClick={(e) => {
                                      e.stopPropagation()
                                      handleContinue()
                                  }}
                              onPointerEnter={e => {
                                  if (!e.isPrimary) return
                                  void resumeAudio()
                                  playSquareSample('e4')
                              }}
                              onPointerDown={e => {
                                  // Implicit touch capture would hide the boundary crossing during a slide.
                                  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
                              }}
                              onPointerLeave={e => {
                                  // Touch also emits leave after lifting the finger, before click.
                                  if (!e.isPrimary || introContinueRequestedRef.current) return
                                  if (e.pointerType !== 'mouse' && !e.buttons) return
                                  playIntroKick()
                              }}
                              style={{
                                  "--city-neon": city.color,
                                  color: city.color
                              } as React.CSSProperties}
                          >
                              <span className="pointer-events-none group-hover:text-[var(--city-neon)] transition-colors duration-300 group-hover:drop-shadow-[0_0_8px_var(--city-neon)]">
                                {t(city.introPhrases?.[city.introPhrases.length - 1] || "CONTINUE")}
                              </span>
                          </Button>
                      </div>
                  </div>
              )}

              {/* Intro Phase 1 & 2: City title before the board enters */}
              {(introPhase === 1 || introPhase === 2) && (
                  <GameCityTitleIntro city={city} showIntroBoxes={showIntroBoxes} showIntroGlow={showIntroGlow} introExitStarted={introExitStarted} onTitleTransitionEnd={event => {
                    if (introExitStarted && event.propertyName === 'text-shadow') setShowIntroBoxes(false)
                  }} />
              )}
          </div>
          </div>
      )}

      {/* Header (over the Pátio the title and the selectors sit right over the board instead, below) */}
      {!embed && <header
        data-pad-zone="header"
        className={cn(
          "top-0 left-0 w-full flex flex-col border-b border-transparent bg-transparent transition-opacity duration-1000 pointer-events-none",
          introPhase < 3 ? "z-[110] opacity-100" : "z-[130] opacity-100",
          isMobile ? "relative shrink-0" : "absolute"
        )}
        style={{ "--city-neon": city.color } as React.CSSProperties}
      >
        <div className="w-full grid grid-cols-[auto_1fr] md:flex md:flex-wrap items-center md:justify-between gap-x-3 gap-y-1.5 px-4 md:px-6 py-2.5 md:py-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label={t("Voltar ao mapa")}
            title={t("Voltar ao mapa")}
            className={cn(
              "col-start-1 row-start-1 md:col-auto md:row-auto shrink-0 pointer-events-auto text-[var(--city-neon)] focus-visible:text-[var(--city-neon)]",
              MATCH_HEADER_BUTTON_CLASS,
              introPhase < 3 && "relative z-[111]"
            )}
          >
            <GlobeGridIcon maskId="campaign" />
          </Button>

          <div
            className={cn(
              "col-span-2 row-start-2 md:col-auto md:row-auto flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-semibold leading-none tracking-[0.025em] sm:text-xs md:text-sm pointer-events-auto transition-opacity duration-500",
              introPhase < 3 ? "opacity-0 pointer-events-none" : "opacity-100"
            )}
            style={BOARD_TITLE_STYLE}
          >
            {boardTitle}
          </div>

          <div className="col-start-2 row-start-1 justify-self-end md:col-auto md:row-auto md:ml-auto flex shrink-0 items-center gap-2 md:gap-3 pointer-events-auto">

            <div className={cn("flex items-center gap-2 md:gap-3 transition-opacity duration-500", introPhase < 3 ? "opacity-0 pointer-events-none" : "opacity-100")}>
              {/* Audio toggle */}
              <div className="flex gap-3">

                <MatchViewControls
                  codeOn={codeBackdropOn}
                  onToggleCode={toggleCodeBackdrop}
                  musicOn={musicEngineOn}
                  onToggleMusic={handleToggleMusicEngine}
                  preferences={<GamePreferences display={powerDisplay} onDisplayChange={value => { powerTargeting.cancel(); setPowerDisplay(value) }} chancePosition={chancePosition} onChancePositionChange={setChancePosition} spectrogramMode={spectrogramMode} onSpectrogramModeChange={setSpectrogramMode} crossfaderSync={crossfaderSync} onCrossfaderSyncChange={setCrossfaderSync} crossfaderPosition={crossfaderPosition} onCrossfaderPositionChange={setCrossfaderPosition} awardAnimations={awardAnimations} onAwardAnimationsChange={setAwardAnimations} onCopyMatchLog={copyMatchLogText} className={MATCH_HEADER_BUTTON_CLASS} />}
                />
              </div>
            </div>
          </div>
        </div>
      </header>}

      <div className={cn("relative z-10 w-full flex flex-col lg:block justify-start pointer-events-none", isMobile ? "shrink-0 min-h-full pb-16 pt-4" : "h-full pt-4 lg:pt-0")}
        style={{
          // (over the Pátio the match has the window less the Pátio's header: `--patio-chess-top`, patio-chess.tsx)
          "--game-board-width": boardResize.width !== null ? `${boardResize.width}px` : isMobile ? (crossfaderBeside ? "min(calc(100vw - 64px),512px)" : "min(calc(100vw - 16px),512px)") : embed ? EMBED_BOARD_WIDTH : powerDisplay === "cards" ? "min(90vw,calc(100dvh - 350px),512px)" : "min(90vw,calc(100dvh - 270px),512px)",
          // The cards keep their own size: resizing the board never resizes them.
          "--power-cards-width": cardsResize.width !== null ? `${cardsResize.width}px` : isMobile ? "min(calc(100vw - 16px),512px)" : embed ? EMBED_CARDS_WIDTH : `min(90vw,calc(100dvh - 276px),${DESKTOP_CARDS_WIDTH}px)`,
        } as React.CSSProperties}>
        
        {/* Main Game Area (Board Container) stays in place while its squares fade in. */}
        <div 
            className={cn(
            "flex flex-col items-center justify-start w-full mx-auto relative z-10 px-2 pointer-events-none lg:pt-6"
            )}
            style={{
                // over the Pátio only the title's row needs room over the board
                marginTop: isMobile ? '0px' : embed ? EMBED_MARGIN_TOP : 'max(90px, calc(50vh - 350px))'
            }}
        >
          <div
            className="w-full max-w-full flex flex-col items-center relative pointer-events-none"
            ref={centerContainerRef}
          >

            {/* over the Pátio: the city, the key, the scale and the harmony right over the board (they go with it when it
                is moved or resized), then the Pátio's own buttons; no Code, Preferências nor music button there */}
            {embed && <div className={cn("pointer-events-none w-[var(--game-board-width)]", isMobile ? "mb-1.5" : "relative h-0")} style={{ translate: boardPan.translate }}>
              <div
                className={cn(
                  "flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[11px] font-semibold leading-none tracking-[0.025em] sm:text-xs md:text-sm transition-opacity duration-500",
                  plain && !isMobile && "justify-end",
                  !isMobile && (plain ? "absolute bottom-1 right-0" : "absolute bottom-1 left-1/2 w-max max-w-[min(96vw,760px)] -translate-x-1/2"),
                  introPhase < 3 ? "opacity-0 pointer-events-none" : "opacity-100"
                )}
                style={{ ...BOARD_TITLE_STYLE, "--city-neon": city.color } as React.CSSProperties}
              >
                {!plain && boardTitle}
                {embed.headerEnd && <div className="pointer-events-auto flex items-center gap-1 pl-1 font-sans">{embed.headerEnd}</div>}
              </div>
            </div>}

            <div className={cn("relative min-h-[2rem] h-8 w-[var(--game-board-width)] pointer-events-none mb-2 sm:mb-3 flex items-center justify-between gap-1.5", isMobile && crossfaderBeside && (mixerSide === "right" ? "mr-[48px]" : "ml-[48px]"))} style={{ translate: boardPan.translate }}>
              {!plain && !turnOnCrossfader && statusPlacement === "top" && <MatchStatus placement="top" text={statusText} color={statusColor} pulse={statusAlert} className={cn("transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")} />}
              {!embed && <EggCounter
                ref={opponentEggCounterRef}
                tone="opponent"
                value={visibleOpponentEggs}
                widthFor={[visibleEggs, visibleOpponentEggs]}
                role="img"
                aria-label={visibleOpponentEggs === 1 ? t("1 golden egg for the opponent") : t("{n} golden eggs for the opponent", { n: visibleOpponentEggs })}
                // the Xadrez Puro has no golden eggs: only its avatar
                eggsHidden={activeBot.isPureChess}
                avatar={<CounterAvatarFace><BotAvatar kind={activeBot.kind} level={activeBot.level} /></CounterAvatarFace>}
                onOpen={() => setBotPanelOpen(true)}
                openLabel={`${t(BOT_KIND_NAMES[activeBot.kind])} · ${t(BOT_LEVEL_NAMES[activeBot.level])}`}
                className={cn(
                  "transition-opacity duration-1000",
                  introPhase < 3 ? "opacity-0" : "opacity-100",
                )}
              />}

              <CapturedPieces align="center" justify="end" {...captures.opponent} />
            </div>

            <div className="flex-1 flex flex-col items-center justify-center w-full relative z-20 pointer-events-none">
              {/* Board Area - Moved to Top */}
              <div
                className={cn("w-[var(--game-board-width)] aspect-square relative z-20 mb-2 sm:mb-3 pointer-events-auto", crossfaderAbove && "mt-[72px]", isMobile && crossfaderBeside && (mixerSide === "right" ? "mr-[48px]" : "ml-[48px]"))}
                ref={boardAreaRef}
                onClick={(e) => e.stopPropagation()}
                style={{
                    transform: `scale(${boardScale})`,
                    translate: boardPan.translate,
                    transition: 'transform 0.3s ease-out',
                    visibility: introPhase < 2 ? 'hidden' : 'visible',
                }}
              >
                  {!plain && crossfaderPosition === "board" && (
                    <BoardCrossfader
                      visible={introPhase >= 3}
                      isOn={musicEngineOn}
                      isPlaying={music.engineActive && (isPlaying || !!music.preview)}
                      onTogglePlay={handleTogglePlay}
                      crossfader={crossfader}
                      onCrossfaderChange={updateCrossfader}
                      topColor={topTeamColor}
                      cityColor={city.color}
                      spectrogramMode={spectrogramMode}
                      getTeamFrequencyData={music.engineActive ? music.getTeamFrequencyData : undefined}
                      getFrequencyData={music.engineActive ? music.getFrequencyData : undefined}
                      chancePosition={chancePosition}
                      isMobile={isMobile}
                      side={mixerSide}
                      aboveBoard={crossfaderAbove}
                      turnStatus={turnOnCrossfader && <MatchStatus onCrossfader placement={statusPlacement} text={statusText} color={statusColor} />}
                      chanceBar={chancePosition === "board" ? (
                        <GameBoardChanceBar
                          variant={crossfaderAbove ? "horizontal-crossfader" : "crossfader"}
                          visible={introPhase >= 3}
                          score={lastEvalScore}
                          mate={lastEvalMate}
                          evaluationError={evaluationError}
                          evaluating={isEvaluating}
                          dimmed={thermometerDimmed}
                          orientation={boardOrientation}
                        />
                      ) : undefined}
                    />
                  )}
                  {!plain && chancePosition === "board" && crossfaderPosition !== "board" && (
                    <GameBoardChanceBar
                      visible={introPhase >= 3}
                      score={lastEvalScore}
                      mate={lastEvalMate}
                      evaluationError={evaluationError}
                      evaluating={isEvaluating}
                      dimmed={thermometerDimmed}
                      orientation={boardOrientation}
                    />
                  )}
                  <BoardResizeHandles enabled={boardResize.enabled && introPhase >= 3} onStart={boardResize.startResize} onResizeBy={boardResize.resizeBy} onCancel={boardResize.cancelResize} />
                  <ChessgroundBoard 
                  game={historyPosition?.game ?? game} 
                  entranceActive={introPhase === 2}
                  undoAnimationKey={undoAnimationKey + historyMulligan.backSteps}
                  stepAnimationMs={historyPosition ? HISTORY_PREVIEW_STEP_MS : undefined}
                  mulliganPreviewMoves={historyPosition ? null : mulliganPreviewMoves}
                  orientation={boardOrientation}
                  playerColor={netSide === 'w' || netSide === 'b' ? netSide : hotseat ? game.turn() : "w"}
                  movesDisabled={watching || historyMulligan.locked}
                  onMove={handlePlayerMove} 
                  armedPower={armedPower}
                  onPowerTarget={square => targetPower(square, armedPower, { cardRect: powerTargeting.getFloatingCardRect() })}
                  onPowerCancel={powerTargeting.cancel}
                  matchPowers={historyPosition?.powers ?? matchPowers}
                  onFrozenCaptureBlocked={() => toast(tr('Não é possível capturar uma peça congelada.'), { id: 'frozen-capture-blocked', duration: 3000 })}
                  onShieldCaptureBlocked={reason => toast(shieldCaptureBlockMessage(reason), { id: 'shield-capture-blocked', duration: 3000 })}
                  onKingExposed={() => toast(tr('Você não pode deixar seu rei sob ataque.'), { id: 'king-exposed', duration: 3000 })}
                  isMoveAllowed={move => permitsPowerMove(move, matchPowersRef.current, game.history().length + 1)}
                  cityColor={city.color} 
                  isThinking={isThinking} 
                  synthSelectedSquare={historyPosition ? null : music.selected?.square ?? null}
                  musicEffectsEnabled={musicEngineOn && !plain}
                  activeSquares={historyPosition ? NO_SQUARES : music.activeSquares}
                  teamMixes={music.teamMixes}
                  onPieceHold={music.engineActive ? music.audition : undefined}
                  onPieceRelease={music.engineActive ? music.releaseAudition : undefined}
                  onPieceCancel={music.engineActive ? music.endAudition : undefined}
                  musicPulseMonitor={music.engineActive ? music.pulseMonitor : undefined}
                  analysisArrows={historyPosition ? [] : analysisArrows}
                  squareEggs={historyPosition ? [] : squareEggs}
                  squareEggsFadeAt={squareEggFadeAt}
                  rankedMoveMark={historyPosition ? null : rankedMoveMark}
                  showRankedMoveMarks={showRankedMoveMarks}
                  rankedMoveAnnouncement={rankedMoveAnnouncement}
                  onBoardClick={square => music.select(square)}
                  onPieceDoubleTap={(square) => {
                    if (introPhase !== 3 || game.turn() !== "w" || game.isGameOver()) return
                    const piece = game.get(square)
                    if (!piece) return
                    const turnedOn = music.togglePiece(square)
                    // Only the double tap that turns a piece on opens the full Piece Params.
                    if (turnedOn) setParamsOpen(true)
                    if (turnedOn && !isPlaying && music.engineActive) {
                      setHasPlaybackStarted(true)
                      setIsPlaying(true)
                      void resumeAudio()
                    }
                    if (panelsFollowPlayerTurn && !knobsOn && !knobsManuallyClosedRef.current) {
                      setKnobsOn(true)
                      setActiveWidgetOrder(current => [...current.filter(id => id !== 'knobs'), 'knobs'])
                                  }
                  }}
                  onDragOverSquare={(from, to) => {
                    if (music.engineActive) music.audition(from, to)
                  }}
                  onEmptySquarePointerDown={boardPan.enabled ? boardPan.startPan : undefined}
                />
                {stockfishDebugOn && codeBackdropOn && introPhase === 3 && <StockfishDebugOverlay
                  cityColor={city.color}
                  trace={stockfishTrace}
                  analysis={displayedAnalysis}
                  onClose={toggleStockfishDebug}
                  onRetry={restartStockfish}
                  boardRef={boardAreaRef}
                  position={stockfishDebugPosition}
                  onPositionChange={setStockfishDebugPosition}
                />}
              </div>

              <div className={cn("flex w-[var(--game-board-width)] items-start justify-between gap-1.5 pointer-events-none", isMobile && crossfaderBeside && (mixerSide === "right" ? "mr-[48px]" : "ml-[48px]"))} style={{ translate: boardPan.translate }}>
                {embedCounter('w')}
                <CapturedPieces
                  align="top"
                  justify={embed && !plain && netSide === 'b' ? "end" : "start"}
                  outlineColor={city.color}
                  className={cn("transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")}
                  {...captures.player}
                />

                {embedCounter('b')}
                {!embed && <div className="relative shrink-0 self-center">
                <EggCounter
                  ref={eggCounterRef}
                  tone="player"
                  value={visibleEggs}
                  widthFor={[visibleEggs, visibleOpponentEggs]}
                  empty={visibleEggs === 0}
                  role="img"
                  aria-label={visibleEggs === 1 ? t("1 golden egg for you") : t("{n} golden eggs for you", { n: visibleEggs })}
                  title={visibleEggs === 1 ? t("1 golden egg") : t("{n} golden eggs", { n: visibleEggs })}
                  avatar={<CounterAvatarFace round><OwnChickenAvatar /></CounterAvatarFace>}
                  onOpen={() => setProfileOpen(true)}
                  openLabel={t("Your profile")}
                  className={cn("transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")}
                />
                {/* the player's nickname under the counter, in the turn status's letters */}
                {ownNickname && <span className={cn(MATCH_STATUS_TEXT_CLASS, "pointer-events-none absolute right-0 top-full mt-0.5 max-w-40 truncate whitespace-nowrap transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")} style={{ color: city.color }}>{ownNickname}</span>}
                </div>}
              </div>

              <MatchStatus placement="bottom" text={plain ? (statusAlert || gameStatus === "DRAW!" ? gameStatus : "") : !turnOnCrossfader && statusPlacement === "bottom" ? statusText : ""} color={statusColor} pulse={statusAlert} style={{ translate: boardPan.translate }} className={cn("mb-1 sm:mb-2 transition-opacity duration-1000", introPhase < 3 ? "opacity-0" : "opacity-100")} />

              {plain ? null : powerDisplay === "cards" ? <PowerCardHand visible={introPhase === 3} locked={historyMulligan.locked} undoAnimationKey={undoAnimationKey} rowRef={powerCardsRef} liftedCard={flyingPowerCard ?? (powerTargeting.floatingVisible ? armedPower : null) ?? (historyCardOut ? "undo" : null)} resize={{ enabled: cardsResize.enabled, onStart: cardsResize.startResize, onResizeBy: cardsResize.resizeBy, onCancel: cardsResize.cancelResize }} move={cardsPan.enabled ? { translate: cardsPan.translate, moving: cardsPan.panning, onPointerDown: cardsPan.startPan } : undefined} actions={{
                best: {
                  disabled: playerHasActivePower || !displayedAnalysis?.complete || !!evaluationError || analysisArrows.some(arrow => arrow.tone === 'best'),
                  onClick: event => { if (!matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w')) spendEggForAction(event.currentTarget, 1, () => showAnalysisArrows("best")) },
                  onMouseEnter: () => playClosedAnalysisHat(), onMouseLeave: () => playDrum('oh', 0.63, 1, 0.9),
                },
                worst: {
                  disabled: playerHasActivePower || !displayedAnalysis?.complete || !!evaluationError || analysisArrows.some(arrow => arrow.tone === 'worst'),
                  onClick: event => { if (!matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w')) spendEggForAction(event.currentTarget, 1, () => showAnalysisArrows("worst")) },
                  onMouseEnter: () => playClosedAnalysisHat(0.85), onMouseLeave: () => playClosedAnalysisHat(0.6),
                },
                undo: {
                  disabled: undoLocked || moveHistory.length === 0 || (!!embed && game.isGameOver()),
                  onClick: event => {
                    setMulliganPreviewActive(false)
                    playDrum("sd", 0.48)
                    spendEggForAction(event.currentTarget, 2, undoMove)
                  },
                  onMouseEnter: () => {
                    setMulliganPreviewActive(true)
                    playControlHoverKick(0.536)
                  },
                  onMouseLeave: () => setMulliganPreviewActive(false),
                  onPointerLeave: () => setMulliganPreviewActive(false),
                  onBlur: () => setMulliganPreviewActive(false),
                  title: t("Volta 1 jogada · 2 golden eggs"),
                },
                freeze: {
                  ref: element => { powerButtonRefs.current.freeze = element },
                  disabled: watching || !canUseMatchPower(game, powerColor) || hasUsedPowerThisTurn(matchPowers, 'freeze', game, powerColor), 'aria-pressed': armedPower === 'freeze',
                  onPointerDown: event => powerTargeting.onButtonPointerDown('freeze', event),
                  onLostPointerCapture: powerTargeting.onLostPointerCapture,
                  onClick: event => powerTargeting.onButtonClick('freeze', event),
                  onMouseEnter: () => playClosedAnalysisHat(), onMouseLeave: () => playClosedAnalysisHat(0.6),
                },
                shield: {
                  ref: element => { powerButtonRefs.current.shield = element },
                  disabled: watching || !canUseMatchPower(game, powerColor) || hasUsedPowerThisTurn(matchPowers, 'shield', game, powerColor), 'aria-pressed': armedPower === 'shield',
                  onPointerDown: event => powerTargeting.onButtonPointerDown('shield', event),
                  onLostPointerCapture: powerTargeting.onLostPointerCapture,
                  onClick: event => powerTargeting.onButtonClick('shield', event),
                  onMouseEnter: () => playDrum('oh', 0.696),
                },
              }} /> : <GameActionRow visible={introPhase === 3} locked={historyMulligan.locked} rowRef={actionRowRef} move={actionsPan.enabled ? { translate: actionsPan.translate, moving: actionsPan.panning, onPointerDown: actionsPan.startPan } : undefined}>
                <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                  <button
                    data-ranked-move-action="best"
                    type="button"
                    aria-label={t("Veja as 3 melhores jogadas")}
                    title={playerHasActivePower ? t("Indisponível enquanto Freeze ou Shield estiver ativo") : t("Veja as 3 melhores jogadas")}
                    disabled={playerHasActivePower || !displayedAnalysis?.complete || !!evaluationError || analysisArrows.some(arrow => arrow.tone === 'best')}
                    onClick={event => {
                      if (matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w')) return
                      spendEggForAction(event.currentTarget, 1, () => showAnalysisArrows("best"))
                    }}
                    onMouseEnter={() => { showCostHint('best'); playClosedAnalysisHat() }}
                    onMouseLeave={() => playDrum('oh', 0.63, 1, 0.9)}
                    onPointerLeave={hideCostHint}
                    onFocus={() => showCostHint('best')}
                    onBlur={hideCostHint}
                    className="pointer-events-auto cursor-pointer relative flex h-8 w-fit shrink-0 items-center gap-0.5 sm:gap-1 rounded-md border border-green-300/35 bg-black/55 px-1 sm:px-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-green-100 transition-colors hover:bg-green-950/70 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {costHint('best', 1)}
                    <Eye className="h-3 w-3 sm:h-4 sm:w-4" />Best
                  </button>
                  <button
                    data-ranked-move-action="worst"
                    type="button"
                    aria-label={t("Veja as 3 piores jogadas")}
                    title={playerHasActivePower ? t("Indisponível enquanto Freeze ou Shield estiver ativo") : t("Veja as 3 piores jogadas")}
                    disabled={playerHasActivePower || !displayedAnalysis?.complete || !!evaluationError || analysisArrows.some(arrow => arrow.tone === 'worst')}
                    onClick={event => {
                      if (matchPowersRef.current.some(p => (p.appliedBy ?? 'w') === 'w')) return
                      spendEggForAction(event.currentTarget, 1, () => showAnalysisArrows("worst"))
                    }}
                    onMouseEnter={() => { showCostHint('worst'); playClosedAnalysisHat(0.85) }}
                    onMouseLeave={() => playClosedAnalysisHat(0.6)}
                    onPointerLeave={hideCostHint}
                    onFocus={() => showCostHint('worst')}
                    onBlur={hideCostHint}
                    className="pointer-events-auto cursor-pointer relative flex h-8 w-fit shrink-0 items-center gap-0.5 sm:gap-1 rounded-md border border-red-300/35 bg-black/55 px-1 sm:px-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-red-100 transition-colors hover:bg-red-950/70 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {costHint('worst', 1)}
                    <Eye className="h-3 w-3 sm:h-4 sm:w-4" />Worst
                  </button>
                </div>

                <div className="flex items-center justify-center gap-1 sm:gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={event => {
                      setMulliganPreviewActive(false)
                      playDrum("sd", 0.48)
                      spendEggForAction(event.currentTarget, 2, undoMove)
                    }}
                    aria-label={t("Undo · costs 2 golden eggs")}
                    data-history-mulligan-origin=""
                    onMouseEnter={() => {
                      setMulliganPreviewActive(true)
                      showCostHint('undo')
                      playControlHoverKick(0.536)
                    }}
                    onMouseLeave={() => setMulliganPreviewActive(false)}
                    onPointerLeave={() => {
                      setMulliganPreviewActive(false)
                      hideCostHint()
                    }}
                    onFocus={() => showCostHint('undo')}
                    onBlur={() => {
                      setMulliganPreviewActive(false)
                      hideCostHint()
                    }}
                    disabled={undoLocked || moveHistory.length === 0 || (!!embed && game.isGameOver())}
                    className="relative size-[38px] p-0 sm:size-[51px] overflow-visible rounded-md transition-all border border-transparent hover:bg-[var(--city-neon)] hover:text-white hover:border-[var(--city-neon)] hover:shadow-[0_0_10px_var(--city-neon)] active:bg-[var(--city-neon)] active:text-black pointer-events-auto cursor-pointer"
                    style={{
                        "--city-neon": city.color,
                        backgroundColor: "var(--city-neon)20"
                    } as React.CSSProperties}
                  >
                    {costHint('undo', 2)}
                    <Undo2 className="pointer-events-none absolute inset-0 m-auto h-7 w-7 sm:h-10 sm:w-10" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={redoMove}
                    aria-label={t("Redo")}
                    onMouseEnter={() => playControlHoverKick(0.536)}
                    onMouseDown={() => playDrum("hh", 1.5)}
                    onPointerLeave={hideCostHint}
                    disabled={netLocked || redoStack.length === 0}
                    className="relative size-[38px] p-0 sm:size-[51px] overflow-visible rounded-md transition-all border border-transparent hover:bg-[var(--city-neon)] hover:text-white hover:border-[var(--city-neon)] hover:shadow-[0_0_10px_var(--city-neon)] active:bg-[var(--city-neon)] active:text-black pointer-events-auto cursor-pointer"
                    style={{
                        "--city-neon": city.color,
                        backgroundColor: "var(--city-neon)20"
                    } as React.CSSProperties}
                  >
                    <Redo2 className="pointer-events-none absolute inset-0 m-auto h-7 w-7 sm:h-10 sm:w-10" />
                  </Button>
                </div>

                <div className="flex min-w-0 items-center justify-self-end gap-1 sm:gap-2">
                  <button
                    ref={element => { powerButtonRefs.current.freeze = element }}
                    data-match-power-action="freeze"
                    type="button"
                    disabled={watching || !canUseMatchPower(game, powerColor) || hasUsedPowerThisTurn(matchPowers, 'freeze', game, powerColor)}
                    aria-label={t("Congele uma casa por uma rodada")}
                    aria-pressed={armedPower === 'freeze'}
                    title={t("Congele uma casa por uma rodada")}
                    onPointerDown={event => powerTargeting.onButtonPointerDown('freeze', event)}
                    onLostPointerCapture={powerTargeting.onLostPointerCapture}
                    onClick={event => { hideCostHint(); powerTargeting.onButtonClick('freeze', event) }}
                    onMouseEnter={() => { showCostHint('freeze'); playClosedAnalysisHat() }}
                    onMouseLeave={() => playClosedAnalysisHat(0.6)}
                    onPointerLeave={hideCostHint}
                    onFocus={() => showCostHint('freeze')}
                    onBlur={hideCostHint}
                    className={cn("pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing relative flex h-8 w-fit items-center gap-0.5 sm:gap-1 rounded-md border bg-black/55 px-1 sm:px-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-cyan-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:touch-manipulation", armedPower === 'freeze' ? 'border-cyan-300 bg-cyan-900/70 shadow-[0_0_12px_#bcecff88]' : 'border-cyan-300/35 hover:bg-cyan-950/70')}
                  ><Snowflake className="h-3 w-3 sm:h-4 sm:w-4" />Freeze{costHint('freeze', 3)}</button>
                  <button
                    ref={element => { powerButtonRefs.current.shield = element }}
                    data-match-power-action="shield"
                    type="button"
                    disabled={watching || !canUseMatchPower(game, powerColor) || hasUsedPowerThisTurn(matchPowers, 'shield', game, powerColor)}
                    aria-label={t("Proteja uma casa por uma rodada")}
                    aria-pressed={armedPower === 'shield'}
                    title={t("Proteja uma casa por uma rodada")}
                    onPointerDown={event => powerTargeting.onButtonPointerDown('shield', event)}
                    onLostPointerCapture={powerTargeting.onLostPointerCapture}
                    onClick={event => { hideCostHint(); powerTargeting.onButtonClick('shield', event) }}
                    onMouseEnter={() => { showCostHint('shield'); playDrum('oh', 0.696) }}
                    onPointerLeave={hideCostHint}
                    onFocus={() => showCostHint('shield')}
                    onBlur={hideCostHint}
                    className={cn("pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing relative flex h-8 w-fit items-center gap-0.5 sm:gap-1 rounded-md border bg-black/55 px-1 sm:px-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-amber-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:touch-manipulation", armedPower === 'shield' ? 'border-amber-300 bg-amber-900/70 shadow-[0_0_12px_#bcecff88]' : 'border-amber-300/35 hover:bg-amber-950/70')}
                  ><Shield className="h-3 w-3 sm:h-4 sm:w-4" />Shield{costHint('shield', 3)}</button>
                </div>
              </GameActionRow>}

              {isMobile && !plain && introPhase >= 3 && <div
                data-mobile-widgets
                className="flex w-[var(--game-board-width)] flex-col gap-5 pt-5 pointer-events-auto [&>[data-widget=piece]]:order-1 [&>[data-widget=piece-debug]]:order-2 [&>[data-widget=mixer]]:order-3 [&>[data-widget=spectrum]]:order-4 [&>[data-widget=strudel]]:order-5 [&>[data-widget=board]]:order-6"
              >{widgetsContent(true)}</div>}
            </div>
          </div>

        </div>
      </div>
      
      {/* Connection Lines Layer - Moved BEHIND widgets and board (z-0 to z-10 range, but above BG) */}
      <GameWidgetConnections visible={musicEngineOn && !isPortraitMobile} pieceConnections={pieceConnections} chainConnections={chainConnections} />
      <GameWidgetConnections overlay visible={musicEngineOn && !isPortraitMobile} pieceConnections={hoverConnections} />

      <div
        data-widget-entrance={introPhase === 2 ? "true" : undefined}
        data-pad-zone="widgets"
        className={cn("transition-opacity duration-1000", introPhase < 2 ? "opacity-0 pointer-events-none" : "opacity-100")}
      >
      {!isMobile && !plain && widgetsContent(false)}
      </div>
      {!isMobile && !plain && introPhase >= 2 && <WidgetToggleLayer items={widgetToggleItems} onReady={markWidgetToggleLayerReady} />}

      {!embed && !hotseat && music.tonality && music.baseTonality && music.harmony && <PlayerKitSelectors
        cityColor={city.color}
        kitId={playerKitId}
        unlocked={unlockedKits}
        onKitChange={changePlayerKit}
        ref={playerKitPanelRef}
        {...(tonalityStarted && music.teamTonality && music.teamBaseTonality
          ? { tonality: music.teamTonality.w, baseTonality: music.teamBaseTonality.w, currentScaleLabel: music.teamTonality.w.label, onTonalityChange: changePlayerTonality, costOf: playerTonalityCost }
          : { tonality: music.tonality, baseTonality: music.baseTonality, currentScaleLabel: music.currentScaleLabel, onTonalityChange: music.setTonality })}
        harmony={music.harmony} onHarmonyChange={music.setHarmony}
        openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
        className={cn("pointer-events-auto z-[45] transition-opacity duration-1000", isMobile ? "relative mx-auto mb-10 justify-center px-4" : "fixed right-3 md:right-6", !isMobile && (codeBackdropOn ? "bottom-14" : "bottom-7"), introPhase < 3 ? "opacity-0 pointer-events-none" : "opacity-100")}
      />}

      {!plain && <GameFooter
        visible={introPhase >= 3}
        moves={moveHistory}
        history={historyMulligan.moves}
        cityColor={city.color}
        tickerRef={movesTickerRef}
        score={lastEvalScore}
        mate={lastEvalMate}
        evaluationError={evaluationError}
        evaluating={isEvaluating}
        dimmed={thermometerDimmed}
        chancePosition={chancePosition}
      />}


      <GameplayTipDialog tip={gameplayTip.tip} open={gameplayTip.open} onOpenChange={gameplayTip.setOpen} />
      <PlayerProfileDialog open={profileOpen} onOpenChange={setProfileOpen} embed={!!embed} />
      <BotProfileDialog open={botPanelOpen} onOpenChange={setBotPanelOpen} kind={activeBot.kind} level={activeBot.level} onKindChange={handleBotKindChange} onLevelChange={handleBotDifficultyChange}
        onInviteFriend={() => { setBotPanelOpen(false); setInviteOpen(true) }} onCopyLink={() => { matchInvite.setError(null); void matchInvite.copyLink() }}
        linkCopied={matchInvite.copied} inviteError={inviteOpen ? null : matchInvite.error} cityColor={city.color} embed={!!embed} />
      <InviteFriendDialog open={inviteOpen} onOpenChange={setInviteOpen} invite={matchInvite} embed={!!embed} />





      {/* Bottom Right Info & Version */}
      {codeBackdropOn && (
        <>
          <div 
            className="hidden sm:flex fixed bottom-3 right-3 z-[50] pointer-events-auto items-center gap-2 bg-background/80 backdrop-blur-sm p-1.5 px-2.5 rounded-lg border border-border shadow-sm"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <VersionChangelog />
          </div>
          <div 
            className="flex sm:hidden fixed bottom-3 right-3 z-[50] pointer-events-auto items-center gap-1.5 bg-background/80 backdrop-blur-sm py-0.5 px-2 rounded border border-border/60 shadow-sm"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <VersionChangelog />
          </div>
        </>
      )}

      <HistoryMulliganCard card={historyMulligan.card} onPresenceChange={setHistoryCardOut} />

      <PowerTargetingOverlay
        armedPower={armedPower}
        showCard={powerDisplay === "cards"}
        cursorRef={powerTargeting.cursorRef}
        cardOuterRef={powerTargeting.cardOuterRef}
        cardInnerRef={powerTargeting.cardInnerRef}
      />

    </div>
  )
}
