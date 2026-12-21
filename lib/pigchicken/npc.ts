// The NPCs (element 'npc' of the layout): a character placed in the Modo editor that lives in the Pátio on its own,
// with the bots' brain (lib/chicken/bot-brain.ts, mode 'follow', no items) and a routine around the spot where it
// was put (its home, the bottom middle of its box). Pure: what is kept in the layout, and whom the brain follows.
//
// - stay (Parado): it stands at home and goes back there if pushed away.
// - wander (Passear): it strolls around home like a bot round its owner (its own steps and hops).
// - follow (Seguir quem chega perto): the nearest player within `radius` of home is the one it trails; with no one
//   that near it strolls back round home.
//
// Its AI is the bots' numbers in use for its level (lib/chicken/bot-params.ts) with its own changes over them
// (`ai`: only the fields edited on this NPC). The runtime is components/pigchicken/patio-npcs.ts.
import { LOOK_ART } from '../chicken/look-art'
import { BOT_FOLLOW, BOT_FOLLOW_META, BOT_LEVELS, BOT_LEVEL_FIELDS, BOT_LEVEL_KEYS, botFieldsDiff, botParamsOver, type BotBody, type BotLevelKey, type BotParams } from '../chicken/bot-brain'
import { msg } from '../i18n'

export const NPC_ROUTINES = ['stay', 'wander', 'follow'] as const
export type NpcRoutine = (typeof NPC_ROUTINES)[number]
export const NPC_ROUTINE_LABELS: Record<NpcRoutine, string> = { stay: msg('Parado'), wander: msg('Passear por perto'), follow: msg('Seguir quem chega perto') }

type Num = number | [number, number]
// its AI: the fields changed on it, over the bots' numbers of its level and the following shared by every level
export type NpcAi = { level?: Record<string, Num>; follow?: Record<string, Num> }
export type NpcParams = {
  name: string
  breed: string
  face: 1 | -1
  routine: NpcRoutine
  radius: number // px around home where a player gets followed (follow)
  level: number // 1 to 5, like the bots'
  ai: NpcAi
}

export const NPC_BOX = { w: 64, h: 120 }
export const NPC_NAME_MAX = 40
export const NPC_RADIUS = { min: 50, max: 3000, step: 10, value: 450 }
export const DEFAULT_NPC_BREED = 'caipira'
// how close a player gets for its name to show over its head
export const NPC_NAME_NEAR = 320

export const defaultNpc = (): NpcParams => ({ name: '', breed: DEFAULT_NPC_BREED, face: 1, routine: 'wander', radius: NPC_RADIUS.value, level: 3, ai: {} })

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export function normalizeNpc(raw: unknown): NpcParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = defaultNpc()
  const a = (r.ai && typeof r.ai === 'object' ? r.ai : {}) as Record<string, unknown>
  const level = botFieldsDiff(a.level, BOT_LEVEL_FIELDS, BOT_LEVELS[0]), follow = botFieldsDiff(a.follow, BOT_FOLLOW_META, BOT_FOLLOW)
  const ai: NpcAi = {}
  if (Object.keys(level).length) ai.level = level
  if (Object.keys(follow).length) ai.follow = follow
  return {
    name: typeof r.name === 'string' ? r.name.trim().slice(0, NPC_NAME_MAX) : d.name,
    breed: LOOK_ART.BREEDS.some(b => b.id === r.breed) ? (r.breed as string) : d.breed,
    face: r.face === -1 ? -1 : 1,
    routine: NPC_ROUTINES.includes(r.routine as NpcRoutine) ? (r.routine as NpcRoutine) : d.routine,
    radius: typeof r.radius === 'number' && Number.isFinite(r.radius) ? Math.round(clamp(r.radius, NPC_RADIUS.min, NPC_RADIUS.max)) : d.radius,
    level: typeof r.level === 'number' && Number.isFinite(r.level) ? Math.round(clamp(r.level, 1, BOT_LEVEL_KEYS.length)) : d.level,
    ai,
  }
}

export const npcLevelKey = (npc: Pick<NpcParams, 'level'>): BotLevelKey => String(clamp(Math.round(npc.level) || 1, 1, 5)) as BotLevelKey

/** Its numbers: the bots' in use (base) with its own changes over its level and the following. Parado keeps it at
 * home: no distance, no spot aside, no steps or hops of its own. */
export function npcBotParams(npc: NpcParams, base: BotParams): BotParams {
  const key = npcLevelKey(npc)
  const p = botParamsOver({ levels: { [key]: { ...base.levels[key], ...npc.ai.level } }, follow: { ...base.follow, ...npc.ai.follow } }, base)
  if (npc.routine === 'stay') Object.assign(p.follow, { gap: [8, 24], goAt: 1.5, offset: 0, wanderRate: 0, hopRate: 0 })
  return p
}

/** Whom it goes after this step: a player near home (follow) or its home (standing still there, a leader at rest). */
export function npcLeader(npc: NpcParams, home: { x: number; y: number }, players: readonly BotBody[]): BotBody & { player: boolean } {
  if (npc.routine === 'follow') {
    let best: BotBody | null = null, bd = Infinity
    for (const p of players) {
      const d = Math.hypot(p.x - home.x, p.y - home.y)
      if (d <= npc.radius && d < bd) { best = p; bd = d }
    }
    if (best) return { ...best, player: true }
  }
  return { x: home.x, y: home.y, vx: 0, vy: 0, grounded: true, player: false }
}
