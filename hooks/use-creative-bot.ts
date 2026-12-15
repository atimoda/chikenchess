'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Chess, Square } from 'chess.js'
import { DEFAULT_BOT_PROFILES, findBotProfile, type BotKind, type BotLevel } from '@/lib/chess-bots'
import { chooseStudyMove, type Study } from '@/lib/creative-match'
import { useCreativeAnalysis } from './use-creative-analysis'

export function useCreativeBot(active: boolean, game: Chess, study: Study, kind: BotKind, level: BotLevel,
  move: (from: Square, to: Square) => void) {
  const { analyze, cancel } = useCreativeAnalysis()
  const commit = useRef(move)
  useLayoutEffect(() => { commit.current = move })
  const { rows, columns } = study
  useEffect(() => {
    if (!active || game.isGameOver()) return
    const profile = findBotProfile(DEFAULT_BOT_PROFILES, kind, level)!
    let stale = false
    const timer = window.setTimeout(() => {
      analyze(game, analysis => {
        if (stale) return
        const uci = analysis && chooseStudyMove(profile, analysis)
        const legal = game.moves({ verbose: true })
        const chosen = legal.find(candidate => candidate.from + candidate.to === uci?.slice(0, 4)) ?? legal[0]
        if (chosen) commit.current(chosen.from, chosen.to)
      }, { rows, columns }, profile.alwaysBestMove ? 10 : 3 + Math.floor(profile.skill / 4))
    }, 550)
    return () => { stale = true; window.clearTimeout(timer); cancel() }
  }, [active, game, rows, columns, kind, level, analyze, cancel])
}
