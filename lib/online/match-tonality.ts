import { cities } from "../cities-data";
import { defaultCityKit } from "../music/city-kits";
import type { TeamTonality } from "./types";

/** The key/scale each city's match starts with (its kit's). `default`: the first city, for an id that left the map.
 * scripts/build-online.mjs runs this and gives the Edge Function only the result: the kits themselves weigh megabytes. */
export function contextTonalities(): Record<string, TeamTonality> {
  const table: Record<string, TeamTonality> = {};
  for (const { id } of cities) {
    const { root, scale } = defaultCityKit(id)!;
    table[id] = { root, scale };
  }
  table.default = table[cities[0].id];
  return table;
}
