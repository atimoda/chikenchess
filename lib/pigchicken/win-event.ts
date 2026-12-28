// What happens when somebody wins a game of the Pátio, or a part of one: its fireworks, the items that jump out and
// their Piks. Each game keeps one WinEvent for each moment of its own (the Braço do violão: a round done and the
// whole game won) and fires it with fireWinEvent; the Modo editor edits it with components/pigchicken/win-event-fields.tsx.
// Rules: docs/mechanics/patio/win-event.md.
import { normalizeLoot, rollLoot, type LootEntry } from './chests'
import type { Combat } from './combat'
import { emitFireworkEvent, queueFireworkBurst } from './firework-bus'
import { defaultFireworkConfig, normalizeFireworkConfig, type FireworkConfig } from './fireworks'
import type { ItemId } from './items'
import { cleanPiks } from './piks'

export type WinEvent = { fireworks: FireworkConfig; prize: LootEntry[]; piks: number }

/** Nothing happens. */
export const noWinEvent = (): WinEvent => ({ fireworks: defaultFireworkConfig('off'), prize: [], piks: 0 })
/** A show over the whole game and `items`, each one always. */
export const winEventWith = (items: readonly ItemId[], fireworks: Partial<FireworkConfig> = {}): WinEvent => ({
  fireworks: defaultFireworkConfig('auto', { palette: 'festive', shots: 9, duration: 3, height: 420, scale: 1.2, ...fireworks }),
  prize: items.map(pick => ({ pick, chance: 100 })), piks: 0,
})
export function normalizeWinEvent(raw: unknown, fallback: WinEvent): WinEvent {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return { fireworks: normalizeFireworkConfig(o.fireworks, fallback.fireworks), prize: normalizeLoot(o.prize, fallback.prize), piks: cleanPiks(o.piks, fallback.piks) }
}

/** Where a win happens: the rockets leave from `ground`, spread to `spread` px each side of x; the prize jumps out at
 *  `top`, up and to `side`. */
export type WinSpot = { x: number; ground: number; spread: number; top: number; side: 1 | -1 }
/** Fires it. gives: this browser hands out the items (one of them does: offline, itself; online, who decides the
 *  game); the fireworks go off in every browser. */
export function fireWinEvent(combat: Combat, e: WinEvent, at: WinSpot, gives: boolean, accent?: string) {
  fireWinFireworks(e, at, accent)
  if (gives) combat.popPrize(at.x, at.top, rollLoot(e.prize), e.piks, at.side)
}
export function fireWinFireworks(e: WinEvent, at: Pick<WinSpot, 'x' | 'ground' | 'spread'>, accent?: string) {
  if (e.fireworks.style !== 'off') queueFireworkBurst({ x: at.x, y: at.ground, config: e.fireworks, accent, spreadX: at.spread })
}
/** The whole game is won: the Lançadores de fogos that wait for it go off too. */
export const announceWin = (accent?: string) => emitFireworkEvent('gameWin', accent)
