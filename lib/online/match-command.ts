// Entry of the match-command Edge Function bundle (scripts/build-online.mjs).
import type { TeamTonality } from "./types";
export { applyLobbyBotTurn, applyMatchCommand, parseMatchCommand } from "./domain";

// filled in by the build with contextTonalities() of match-tonality.ts
declare const __MATCH_TONALITIES__: Record<string, TeamTonality>;

/** The key/scale a match starts with: its context city's kit. */
export function matchContextTonality(contextCityId: string | null | undefined): TeamTonality {
  const table = __MATCH_TONALITIES__;
  return contextCityId && Object.hasOwn(table, contextCityId) ? table[contextCityId] : table.default;
}
