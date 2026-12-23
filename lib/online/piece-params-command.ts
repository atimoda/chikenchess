// Entry of the piece-params Edge Function bundle (scripts/build-online.mjs).
import { parsePieceParams } from "./piece-params";

// filled in by the build with contextSections() of match-tonality.ts
declare const __MATCH_SECTIONS__: Record<string, string[]>;

export function parseMatchPieceParams(value: unknown, contextCityId?: string | null) {
  if (!contextCityId) return parsePieceParams(value);
  const table = __MATCH_SECTIONS__;
  if (!Object.hasOwn(table, contextCityId)) throw new Error("Unknown musical context");
  return parsePieceParams(value, table[contextCityId]);
}
