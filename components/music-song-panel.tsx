'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { useLayoutEffect, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Square } from 'chess.js'
import type { Arrangement } from '@/lib/music/arrangement'
import type { HarmonyPlanId } from '@/lib/music/harmony'
import type { MusicPiece } from '@/lib/music/model'
import type { MusicMonitor, VoiceStatus } from '@/lib/music/monitor'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n'
import { MusicArrangementControls } from './music-arrangement-controls'
import { MusicPlaybackViewport, MusicVoiceBadge } from './music-playback'
import { MusicMiniRoll } from './music-piano-editor'
import { NoteParamsHostContext } from './music-note-params'
import styles from './music-playback.module.css'
import type { MusicSnapshot } from '@/lib/music/runtime'

export interface SongPanelLink { square: Square; anchor: HTMLElement }
const NO_LINKS: SongPanelLink[] = []

// Note params live only in the full Piece Params; the list's editors drop them.
const ignoreNoteParams = () => {}

/** Opens and closes its content with an ease-in-out height change; the content
 * fades in whenever `mode` changes, so closed, compact and expanded all animate. */
function Reveal({ open, mode, children }: { open: boolean; mode: string; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(open)
  const [height, setHeight] = useState(0)
  const [animating, setAnimating] = useState(false)
  if (open && !mounted) setMounted(true)
  useEffect(() => {
    const element = inner.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new window.ResizeObserver(() => setHeight(element.offsetHeight))
    observer.observe(element)
    return () => observer.disconnect()
  }, [mounted])
  // Unmount after the closing transition so hidden rows keep no live strips.
  useEffect(() => {
    if (open) return
    const timer = window.setTimeout(() => setMounted(false), 320)
    return () => window.clearTimeout(timer)
  }, [open])
  if (!mounted) return null
  return <div className="transition-[height] duration-300 ease-in-out motion-reduce:transition-none"
    style={{ height: open ? height : 0, overflow: open && height > 0 && !animating ? 'visible' : 'hidden' }}
    onTransitionRun={event => { if (event.target === event.currentTarget) setAnimating(true) }}
    onTransitionEnd={event => { if (event.target === event.currentTarget) setAnimating(false) }}>
    <div ref={inner} className="flow-root">
      <div key={mode} className="animate-in fade-in duration-300 motion-reduce:animate-none">{children}</div>
    </div>
  </div>
}

/** The match's compact Global Sections bar, shared by the instrument list and
 * Piece Params (above the variation tabs). */
export function MusicSongSections({ arrangement, harmony, monitor, onChange, onSeek, selectedSectionId, onSelectSection }: {
  arrangement: Arrangement
  harmony?: HarmonyPlanId
  monitor: MusicMonitor
  onChange?: (arrangement: Arrangement) => void
  onSeek: (sectionId: string) => void
  /** Section whose parameters the instrument editor's Section scope edits. */
  selectedSectionId?: string | null
  onSelectSection?: (sectionId: string | null) => void
}) {
  const t = useT()
  return <section aria-label={t('Global Sections')} className="min-w-0">
    <MusicArrangementControls compact arrangement={arrangement} harmony={harmony ?? 'kit'} monitor={monitor} onChange={onChange} onSeek={onSeek} selectedId={selectedSectionId} onSelect={onSelectSection} />
  </section>
}

/** Piece name colored green while playing; hides the "Inactive" status badge when muted or inactive. */
function SongPieceName({ name, active, monitor, id }: { name: string; active: boolean; monitor: MusicMonitor; id: string }) {
  const status = useSyncExternalStore<VoiceStatus>(monitor.subscribe, () => monitor.getSnapshot().tracks[id]?.status ?? 'inactive', () => 'inactive')
  const playing = active && (status === 'note' || status === 'rest')
  return <>
    <span className={cn('truncate transition-colors', playing ? (status === 'note' ? 'text-[#d5f49d]' : 'text-[#c0e494]') : active ? 'text-[#e0e9df]' : 'text-[#e0e9df]/65')}>{name}</span>
    {active && status !== 'inactive' && <span className="shrink-0 scale-90"><MusicVoiceBadge monitor={monitor} id={id} /></span>}
  </>
}

/** The compact roll expands in the list. Only the FX link opens the full editor. */
export function MusicSongPanel({ pieces, names, activeIds, soloIds, monitor, arrangement, harmony, onArrangementChange, onSeek, selectedSectionId, onSelectSection, onSelect, onToggle, onSolo, canToggle, onLinksChange, ownColor = 'w', onAudition, snapshot, selectedId = null, selectedView, showMidi = true, onOpenParams, columns = false }: {
  pieces: readonly MusicPiece[]
  snapshot?: MusicSnapshot
  selectedId?: string | null
  /** The selected piece's full sequencer, tabs and actions, shown under its row. */
  selectedView?: ReactNode
  /** Compact MIDI strips for the active pieces. */
  showMidi?: boolean
  onOpenParams?: (square: Square) => void
  /** Creative: White and Black side by side instead of one column. */
  columns?: boolean
  /** The player's team, listed first; the opponent's pieces follow in the same column. */
  ownColor?: 'w' | 'b'
  /** Plays the piece's note as a tap on the board would, on selection or speaker hover. */
  onAudition?: (square: Square) => void
  names: Readonly<Record<string, string | undefined>>
  activeIds: ReadonlySet<string>
  soloIds: ReadonlySet<string>
  monitor: MusicMonitor
  arrangement?: Arrangement
  harmony?: HarmonyPlanId
  onArrangementChange?: (arrangement: Arrangement) => void
  onSeek: (sectionId: string) => void
  selectedSectionId?: string | null
  onSelectSection?: (sectionId: string | null) => void
  /** Null deselects. */
  onSelect: (square: Square | null) => void
  onToggle: (square: Square) => void
  onSolo?: (id: string) => void
  canToggle?: (piece: MusicPiece) => boolean
  onLinksChange: (links: SongPanelLink[]) => void
}) {
  const t = useT()
  const list = useRef<HTMLElement>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const selectedSquare = pieces.find(piece => piece.id === selectedId)?.square
  const hoveredSquare = pieces.find(piece => piece.id === hoveredId)?.square
  // Scroll only the list, never the page. A later manual scroll can hide the link.
  const lastRevealed = useRef<string | null>(null)
  useLayoutEffect(() => {
    const section = list.current
    if (!section) return
    const viewport = columns ? section.closest<HTMLElement>('[data-voices-scroll]') : section
    if (!viewport) return
    const anchor = (square?: Square) => square && section.querySelector<HTMLButtonElement>(`[data-score-square="${square}"]`)
    const selected = anchor(selectedSquare), hovered = anchor(hoveredSquare)
    const reveal = selected && lastRevealed.current !== selectedId
    lastRevealed.current = selected ? selectedId : null
    if (!selected && !hovered) return
    const visibleBounds = () => {
      const bounds = viewport.getBoundingClientRect()
      const top = columns ? section.previousElementSibling?.getBoundingClientRect().bottom ?? bounds.top : bounds.top
      return { top, bottom: bounds.bottom }
    }
    if (reveal) {
      const { top, bottom } = visibleBounds(), rect = selected.getBoundingClientRect()
      if (rect.top < top) viewport.scrollTop += rect.top - top - 6
      else if (rect.bottom > bottom) viewport.scrollTop += rect.bottom - bottom + 10
    }
    // Follow both rows through scroll and height transitions of preceding rolls.
    const measure = () => {
      const { top, bottom } = visibleBounds()
      const links: SongPanelLink[] = []
      for (const button of [selected, hovered]) {
        if (!button || links.some(link => link.anchor === button)) continue
        const rect = button.getBoundingClientRect()
        const center = rect.top + rect.height / 2
        if (rect.width && center >= top && center <= bottom) {
          links.push({ square: button.dataset.scoreSquare as Square, anchor: button })
        }
      }
      onLinksChange(links)
    }
    measure()
    // The links re-render the whole match: at most once per frame.
    let frame = 0
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure() }) }
    const observer = new ResizeObserver(schedule)
    observer.observe(viewport)
    for (const team of section.children) observer.observe(team)
    viewport.addEventListener('scroll', schedule, { passive: true })
    return () => {
      observer.disconnect()
      viewport.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
      onLinksChange(NO_LINKS)
    }
  }, [selectedId, selectedSquare, hoveredSquare, columns, onLinksChange])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  // A different selection (from the board too) collapses the expanded row.
  const [lastSelectedId, setLastSelectedId] = useState(selectedId)
  if (lastSelectedId !== selectedId) {
    setLastSelectedId(selectedId)
    if (selectedId !== expandedId) setExpandedId(null)
  }
  const [blink, setBlink] = useState<{ id: string; sequence: number } | null>(null)
  // Resolve the current square by identity after the double-click window.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelClick = () => {
    if (pending.current !== null) clearTimeout(pending.current)
    pending.current = null
  }
  const selectTitle = useRef<(id: string) => void>(() => {})
  useLayoutEffect(() => {
    selectTitle.current = id => {
      const piece = pieces.find(item => item.id === id)
      if (!piece) return
      const enable = !activeIds.has(id) && (canToggle?.(piece) ?? true)
      if (selectedId === id && !enable) return onSelect(null)
      if (enable) onToggle(piece.square)
      onSelect(piece.square)
      onAudition?.(piece.square)
    }
  })
  useEffect(() => cancelClick, [selectedId])
  const expand = (piece: MusicPiece) => { setExpandedId(piece.id); if (selectedId !== piece.id) onSelect(piece.square) }
  const teams = ownColor === 'w' ? ['w', 'b'] as const : ['b', 'w'] as const
  return <div className={cn('flex min-w-0 flex-col gap-2', !columns && 'h-full min-h-0')}>
    {arrangement && <div className={columns ? 'sticky -top-[10px] z-10 -mx-3 -mt-2.5 -mb-1 bg-[#000000eb] px-3 pt-2.5 pb-1' : 'shrink-0'}>
      <MusicSongSections arrangement={arrangement} harmony={harmony} monitor={monitor} onChange={onArrangementChange} onSeek={onSeek} selectedSectionId={selectedSectionId} onSelectSection={onSelectSection} />
    </div>}
    <section ref={list} aria-label={t('Instruments')} className={columns ? 'grid min-w-0 grid-cols-2 items-start gap-3' : 'scrollbar-hide flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pb-2.5'}>
      {teams.map(color => <div key={color} className="min-w-0">
        <h3 className="m-0 px-1 pb-1.5 font-mono text-[9px] uppercase leading-none tracking-[1px] text-[#96a79a]">{color === 'w' ? t('White') : t('Black')}</h3>
        {pieces.filter(piece => piece.color === color).sort((a, b) => a.origin.localeCompare(b.origin)).map(piece => {
          const active = activeIds.has(piece.id)
          const muted = !active
          const solo = soloIds.has(piece.id)
          const name = names[piece.id] ?? piece.id
          const toggleAllowed = canToggle?.(piece) ?? true
          const selected = selectedId === piece.id
          const instrument = snapshot?.instruments?.[piece.id]
          const expanded = selected && expandedId === piece.id && !!selectedView
          const compact = showMidi && active && !!snapshot && !!instrument
          return <div key={piece.id} className={cn('relative min-w-0 rounded', selected && 'after:pointer-events-none after:absolute after:inset-0 after:rounded after:border-2 after:border-white')} data-selected={selected || undefined} data-expanded={expanded || undefined}>
          <div data-piece-row={piece.id} className="flex min-w-0 items-stretch"
            onPointerEnter={event => { if (event.pointerType === 'mouse') setHoveredId(piece.id) }}
            onPointerLeave={() => setHoveredId(null)}
            onFocus={event => { if (event.target.matches(':focus-visible')) setHoveredId(piece.id) }}
            onBlur={event => { if (!event.currentTarget.matches(':hover')) setHoveredId(id => id === piece.id ? null : id) }}>
            <button type="button" data-score-square={piece.square}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 bg-transparent py-[3px] pl-1 pr-1 text-left font-mono text-[10px]"
              aria-label={`${name} (${piece.square})`} aria-pressed={selected}
              onClick={event => {
                cancelClick()
                if (event.detail === 0) selectTitle.current(piece.id)
                else if (event.detail === 1) pending.current = setTimeout(() => selectTitle.current(piece.id), 220)
              }}
              onDoubleClick={() => {
                cancelClick()
                if (toggleAllowed && active) onToggle(piece.square)
              }}>
              <SongPieceName name={name} active={active} monitor={monitor} id={piece.id} />
            </button>
            {onOpenParams && <button type="button" className="shrink-0 cursor-pointer bg-transparent px-1 font-mono text-[10px] font-semibold leading-none text-[#849389] hover:text-white/80"
              aria-label={t('Open FX for {name}', { name })} title={t('Open FX')} onClick={() => onOpenParams(piece.square)}>{t('FX')}</button>}
            <button type="button"
              className={cn('relative grid w-5 shrink-0 cursor-pointer place-items-center bg-transparent p-0 disabled:cursor-not-allowed disabled:opacity-40', muted ? 'text-white' : 'text-[#849389] hover:text-white/80')}
              aria-label={active ? t('Mute {name} ({square})', { name, square: piece.square }) : t('Unmute {name} ({square})', { name, square: piece.square })} aria-pressed={muted} disabled={!toggleAllowed}
              title={toggleAllowed ? (muted ? t('Unmute') : t('Mute')) : t('This piece cannot be changed now')}
              onPointerEnter={event => {
                if (event.pointerType !== 'mouse' || !onAudition) return
                onAudition(piece.square)
                setBlink(b => ({ id: piece.id, sequence: (b?.sequence ?? 0) + 1 }))
              }}
              onClick={() => { cancelClick(); onToggle(piece.square) }}>
              {muted ? <VolumeX size={12} aria-hidden /> : <Volume2 size={12} aria-hidden />}
              {blink?.id === piece.id && <span key={blink.sequence} aria-hidden="true" className={styles.auditionBlink} onAnimationEnd={() => setBlink(b => b?.sequence === blink.sequence ? null : b)} />}</button>
            {onSolo && <button type="button" className={cn('w-5 shrink-0 cursor-pointer bg-transparent p-0 font-mono text-[10px] font-semibold leading-none', solo ? 'text-white' : 'text-[#849389] hover:text-white/80')}
              aria-label={solo ? t('Disable solo {name}', { name }) : t('Enable solo {name}', { name })} title={t('Solo')} aria-pressed={solo} onClick={() => onSolo(piece.id)}>S</button>}
          </div>
          <Reveal open={expanded || compact} mode={expanded ? 'full' : 'compact'}>
            {expanded ? <div className="pb-1 pl-1 pr-1 pt-0.5"><NoteParamsHostContext.Provider value={ignoreNoteParams}><MusicPlaybackViewport visualUpdatesEnabled pieceParamsLayout>{selectedView}</MusicPlaybackViewport></NoteParamsHostContext.Provider></div>
              : snapshot && instrument && <button type="button" className="block w-full cursor-pointer bg-transparent pb-[3px] pl-1 pr-1 pt-0 text-left" aria-label={t('Expand the MIDI of {name}', { name })} title={t('Expand the sequencer')} onClick={() => expand(piece)}>
                <MusicMiniRoll snapshot={snapshot} id={piece.id} monitor={monitor} instrument={instrument}/></button>}
          </Reveal>
          </div>
        })}
      </div>)}
    </section>
  </div>
}
