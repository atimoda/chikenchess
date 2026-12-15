"use client"

import { useCallback, useEffect, useState } from "react"
import { calculateCrossfaderPosition, teamGainsForCrossfader, type TeamMix } from "@/lib/music/team-mixer"

export function useMatchCrossfader({
  sessionId,
  topColor,
  onTeamMixChange,
  evalScore,
  evalMate,
  turn,
  crossfaderSync = true,
}: {
  sessionId: string
  topColor: "w" | "b"
  onTeamMixChange: (color: "w" | "b", patch: Partial<TeamMix>) => void
  evalScore?: number | null
  evalMate?: number | null
  turn?: "w" | "b"
  crossfaderSync?: boolean
}) {
  const [crossfader, setCrossfader] = useState(0)
  const bottomColor: "w" | "b" = topColor === "w" ? "b" : "w"

  const updateCrossfader = useCallback((pos: number) => {
    const gains = teamGainsForCrossfader(pos)
    setCrossfader(pos)
    onTeamMixChange(topColor, { gain: gains.left })
    onTeamMixChange(bottomColor, { gain: gains.right })
  }, [topColor, bottomColor, onTeamMixChange])

  useEffect(() => {
    if (!crossfaderSync) return
    if (turn === undefined) {
      updateCrossfader(0)
      return
    }
    const target = calculateCrossfaderPosition({
      score: evalScore ?? null,
      mate: evalMate ?? null,
      turn,
      topColor,
    })
    updateCrossfader(target)
  }, [sessionId, evalScore, evalMate, turn, topColor, updateCrossfader, crossfaderSync])

  return { crossfader, updateCrossfader }
}
