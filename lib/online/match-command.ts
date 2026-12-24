// Entry of the match-command Edge Function bundle (scripts/build-online.mjs).
import type { TeamTonality } from "./types";
export { applyLobbyBotTurn, applyMatchCommand, parseMatchCommand } from "./domain";

// filled in by the build with contextTonalities() of match-tonality.ts
declare const __MATCH_TONALITIES__: Record<string, TeamTonality>;

/** The key/scale a match starts with: its context city's kit, `saved` when the database holds one (city_kit_context). */
export function matchContextTonality(contextCityId: string | null | undefined, saved?: TeamTonality | null): TeamTonality {
  if (saved) return { root: saved.root, scale: saved.scale };
  const table = __MATCH_TONALITIES__;
  return contextCityId && Object.hasOwn(table, contextCityId) ? table[contextCityId] : table.default;
}
