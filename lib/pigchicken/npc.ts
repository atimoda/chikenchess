// The NPCs (element 'npc' of the layout): a character placed in the Modo editor that lives in the Pátio on its own,
// with the bots' brain (lib/chicken/bot-brain.ts, mode 'follow', no items) and a routine around the spot where it
// was put (its home, the bottom middle of its box). Pure: what is kept in the layout, and whom the brain follows.
//
// - stay (Parado): it stands at home and goes back there if pushed away.
// - wander (Passear): it strolls around home like a bot round its owner (its own steps and hops).
// - follow (Seguir quem chega perto): the nearest player within `radius` of home is the one it trails; with no one
//   that near it strolls back round home.
// - chess (Desafiar no xadrez): it stands at home until a player gets ready, alone, at a Mesa de xadrez
//   within `radius` of home; after a while (`chess.wait`) it goes over and opens its talk at `chess.approach`.
//
// Its conversation (`lines`): short lines in order, each said by the NPC or by the player, going on to the next one,
// to another, to the end, to a match against this NPC ('play': the one it is set to play, 'chess': plain chess), to
// 'key' (the next line for who brought a Chave, `chess.nokey` for who did not), or to the player's answers (each with
// a way of its own). With Usar near it the talk opens at its first line, or at `first` the first time (in this page).
// `barks`: loose phrases it says by itself now and then while someone is near. The runtime and its balloons are in components/pigchicken/patio-npcs.ts.
//
// Its AI is the bots' numbers in use for its level (lib/chicken/bot-params.ts) with its own changes over them
// (`ai`: only the fields edited on this NPC). The runtime is components/pigchicken/patio-npcs.ts.
import { LOOK_ART } from '../chicken/look-art'
import { BOT_FOLLOW, BOT_FOLLOW_META, BOT_LEVELS, BOT_LEVEL_FIELDS, BOT_LEVEL_KEYS, botFieldsDiff, botParamsOver, type BotBody, type BotLevelKey, type BotParams } from '../chicken/bot-brain'
import type { BotLevel } from '../chess-bots'
import { cleanBotLevel } from './chess-table'
import { RACK_ITEM_IDS, type ItemId } from './items'
import { msg } from '../i18n'

export const NPC_ROUTINES = ['stay', 'wander', 'follow', 'chess'] as const
export type NpcRoutine = (typeof NPC_ROUTINES)[number]
export const NPC_ROUTINE_LABELS: Record<NpcRoutine, string> = { stay: msg('Parado'), wander: msg('Passear por perto'), follow: msg('Seguir quem chega perto'), chess: msg('Desafiar no xadrez') }

type Num = number | [number, number]
// its AI: the fields changed on it, over the bots' numbers of its level and the following shared by every level
export type NpcAi = { level?: Record<string, Num>; follow?: Record<string, Num> }
// what a challenger plays: plain chess; ChickenChess for who hands it a Chave (it opens the table's ChickenChess;
// without one, plain chess); or ChickenChess with no Chave
export const NPC_GAMES = ['chess', 'key', 'chicken'] as const
export type NpcGame = (typeof NPC_GAMES)[number]
export const NPC_GAME_LABELS: Record<NpcGame, string> = { chess: msg('Xadrez normal'), key: msg('ChickenChess com a Chave'), chicken: msg('ChickenChess') }
// where a line goes after it: the next line of the list ('next'), the end ('end'), a match against this NPC ('play',
// or 'chess' for a plain one whatever it plays), 'key' (the next line with a Chave, `chess.nokey` without) or a line
// by its id
export type NpcChoice = { text: string; to: string }
// give: an item it hands over with the line; the line is skipped for who already has one (or left it lying by it)
export type NpcLine = { id: string; who: 'npc' | 'player'; text: string; to: string; choices: NpcChoice[]; give?: ItemId }
// the challenger's: how long it takes to come (s, drawn between the two), the line it opens with when it comes ('':
// the first), and the lines for an invitation accepted when someone else is already waiting at the table (`other`: once
// said, the player joins them), with no table free (`full`) or for who brought no Chave (`nokey`); '': nothing said.
// game and bot: what it plays, and how hard
export type NpcChess = { game: NpcGame; bot: BotLevel; wait: [number, number]; approach: string; other: string; full: string; nokey: string }
export type NpcParams = {
  name: string
  breed: string
  face: 1 | -1
  routine: NpcRoutine
  radius: number // px around home where a player gets followed (follow) or a table is watched (chess)
  level: number // 1 to 5, like the bots'
  ai: NpcAi
  lines: NpcLine[]
  first: string // the line the first talk starts at ('': the first line, like every other talk)
  barks: string[]
  chess: NpcChess
}

export const NPC_BOX = { w: 64, h: 120 }
export const NPC_NAME_MAX = 40
export const NPC_RADIUS = { min: 50, max: 3000, step: 10, value: 450 }
export const NPC_WAIT = { min: 0, max: 60, step: 0.5, value: [3, 8] as [number, number] }
export const DEFAULT_NPC_BREED = 'caipira'
// how close a player gets for its name to show over its head
export const NPC_NAME_NEAR = 320

export const NPC_LINES_MAX = 40
export const NPC_LINE_MAX = 140 // letters of a line (it fits in a balloon)
export const NPC_CHOICES_MAX = 4
export const NPC_CHOICE_MAX = 60
export const NPC_BARKS_MAX = 8
export const NPC_BARK_MAX = 80
// how close (px, feet to feet) a player gets for Usar to open the talk, and how far away it closes
export const NPC_TALK_NEAR = 160
export const NPC_TALK_FAR = 280

export const defaultNpc = (): NpcParams => ({ name: '', breed: DEFAULT_NPC_BREED, face: 1, routine: 'wander', radius: NPC_RADIUS.value, level: 3, ai: {}, lines: [], first: '', barks: [], chess: { game: 'chess', bot: 'easy', wait: [...NPC_WAIT.value], approach: '', other: '', full: '', nokey: '' } })

const WAYS: readonly string[] = ['next', 'end', 'play', 'chess', 'key']
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
/** A line id not yet in the list. */
export const newNpcLineId = (lines: readonly Pick<NpcLine, 'id'>[]) => {
  for (let i = lines.length + 1; ; i++) if (!lines.some(l => l.id === `l${i}`)) return `l${i}`
}
export function normalizeNpcLines(raw: unknown): NpcLine[] {
  const list = (Array.isArray(raw) ? raw : []).slice(0, NPC_LINES_MAX).filter(x => x && typeof x === 'object') as Record<string, unknown>[]
  const ids = new Set<string>()
  const lines = list.map(r => {
    let id = typeof r.id === 'string' && /^[\w-]{1,24}$/.test(r.id) && !ids.has(r.id) ? r.id : ''
    if (!id) id = newNpcLineId([...ids].map(x => ({ id: x })))
    ids.add(id)
    const choices = (Array.isArray(r.choices) ? r.choices : []).slice(0, NPC_CHOICES_MAX)
      .filter(c => c && typeof c === 'object').map(c => ({ text: text((c as NpcChoice).text, NPC_CHOICE_MAX), to: typeof (c as NpcChoice).to === 'string' ? (c as NpcChoice).to : 'next' }))
    return { id, who: r.who === 'player' ? 'player' as const : 'npc' as const, text: text(r.text, NPC_LINE_MAX), to: typeof r.to === 'string' ? r.to : 'next', choices, ...(RACK_ITEM_IDS.includes(r.give as ItemId) ? { give: r.give as ItemId } : {}) }
  })
  // (a way to a line that is not there any more goes on to the next one)
  const way = (to: string) => (WAYS.includes(to) || ids.has(to) ? to : 'next')
  return lines.map(l => ({ ...l, to: way(l.to), choices: l.choices.map(c => ({ ...c, to: way(c.to) })) }))
}

/** The line a talk opens at: the first-visit one the first time, else the first line (null: it has nothing to say). */
export function npcTalkStart(npc: Pick<NpcParams, 'lines' | 'first'>, talkedBefore: boolean): string | null {
  if (!npc.lines.length) return null
  if (!talkedBefore && npc.first && npc.lines.some(l => l.id === npc.first)) return npc.first
  return npc.lines[0].id
}
/** The line said from this one on: one that hands over what the player already `has` is passed over. */
export function npcTalkSaid(npc: Pick<NpcParams, 'lines' | 'chess'>, id: string | null, has: (item: ItemId) => boolean): string | null {
  for (let k = 0; id && k < NPC_LINES_MAX; k++) {
    const line = npc.lines.find(l => l.id === id)
    if (!line?.give || line.choices.length || !has(line.give)) return id
    id = npcTalkNext(npc, id)
  }
  return null
}
/** A talk left in the middle: the first line still to come that hands over something the player does not have (up to a
 *  line with answers, whose way is not known), so that who leaves early does not go without it. */
export function npcGiftAhead(npc: Pick<NpcParams, 'lines' | 'chess'>, id: string, has: (item: ItemId) => boolean): NpcLine | null {
  let at: string | null = id
  for (let k = 0; k < NPC_LINES_MAX; k++) {
    if (npc.lines.find(l => l.id === at)?.choices.length) return null
    at = npcTalkNext(npc, at!)
    const line = npc.lines.find(l => l.id === at)
    if (!line) return null
    if (line.give && !has(line.give)) return line
  }
  return null
}
/** The line after this one (with answers, after the answer chosen); null: the talk is over. hasKey: the player has a
 * Chave, or the table's ChickenChess is already open. */
export function npcTalkNext(npc: Pick<NpcParams, 'lines' | 'chess'>, id: string, choice = 0, hasKey = false): string | null {
  const i = npc.lines.findIndex(l => l.id === id), to = npcTalkWay(npc, id, choice)
  if (to === 'key' && !hasKey) return npc.lines.some(l => l.id === npc.chess.nokey) ? npc.chess.nokey : null
  if (to === 'next' || to === 'key') return npc.lines[i + 1]?.id ?? null
  return npc.lines.some(l => l.id === to) ? to : null
}
/** Where a line (with answers, the answer chosen) goes, as it is written: 'next', 'end', 'play', 'chess', 'key' or a line's id. */
export function npcTalkWay(npc: Pick<NpcParams, 'lines'>, id: string, choice = 0): string {
  const i = npc.lines.findIndex(l => l.id === id)
  if (i < 0) return 'end'
  const line = npc.lines[i]
  return line.choices.length ? line.choices[Math.max(0, Math.min(line.choices.length - 1, choice))].to : line.to
}

const say = (id: string, text: string, to = 'next', choices: NpcChoice[] = []): NpcLine => ({ id, who: 'npc', text, to, choices })
// the lines said before the invitation, by the NPC the player comes to talk with
const leadTo = (before: NpcLine[], to: string) => before.map((l, i) => (i === before.length - 1 ? { ...l, to } : l))
const taken = (): NpcLine[] => [
  say('other', 'Ah, já tem alguém pra jogar com você.'),
  say('go', 'Vai lá jogar com ele, eu espero.', 'end'),
  say('full', 'Parece que a mesa tá ocupada.'),
  say('wait', 'Vamo esperar...', 'end'),
]
const chessTalk = (game: NpcGame, approach: string, nokey = ''): NpcChess => ({ game, bot: 'easy', wait: [...NPC_WAIT.value], approach, other: 'other', full: 'full', nokey })
// what ChickenChess is, for who never played it; it goes on to the line after it
const chickenRules = (): NpcLine[] => [
  say('cards', 'A diferença é que tem umas cartinhas especiais.'),
  say('freeze', 'Você pode congelar uma peça do adversário por uma rodada.'),
  say('shield', 'Ou proteger uma peça sua por uma rodada.'),
  say('plan', 'Isso deixa mais estratégico.'),
  say('ah', 'Ah.'),
  say('charm', 'As peças são encantadas, também.'),
  say('notes', 'Tocam notas musicais sequenciadas.'),
  say('wild', 'Maior doidera.'),
]
type NpcInvitation = Pick<NpcParams, 'lines' | 'chess'>

/** The invitation to a match of ChickenChess, as a talk: the challenge, whether the player knows it (the rules for who
 * does not), the match, and the lines for a table that is taken. `before`: lines of its own said when it is the player
 * who comes to talk, before the question. offer: what it says when it is the one who comes. */
export function npcChallenge(before: NpcLine[] = [], offer = 'Duvido alguém me vencer nesse jogo de xadrez musical.'): NpcInvitation {
  const deal = (): NpcChoice[] => [{ text: 'Sim', to: 'play' }, { text: 'Não', to: 'bye' }]
  return {
    lines: [
      ...leadTo(before, 'ask'),
      say('offer', offer),
      say('ask', 'Já jogou chickenchess?', 'next', [{ text: 'Sim', to: 'luck' }, { text: 'Não', to: 'next' }]),
      ...chickenRules(),
      say('match', 'Quer jogar uma partidinha?', 'next', deal()),
      say('luck', 'Quer tentar a sorte?', 'next', deal()),
      say('bye', 'Tá bom, valeu.'),
      say('call', 'Me chama se quiser levar uma surra.', 'end'),
      ...taken(),
    ],
    chess: chessTalk('chicken', 'offer'),
  }
}

/** The invitation of who asks for a Chave: with one, whether the player knows ChickenChess, the Chave handed over and
 * the match; without one, a plain chess match instead. */
export function npcKeyChallenge(before: NpcLine[] = [], ask = 'As cartas do chickenchess estão trancadas. Trouxe a Chave?', nokey = 'Sem a Chave não dá. Serve um xadrez normal?'): NpcInvitation {
  return {
    lines: [
      ...leadTo(before, 'ask'),
      say('ask', ask, 'key'),
      say('know', 'Opa, é essa mesmo! Já jogou chickenchess?', 'next', [{ text: 'Sim', to: 'hand' }, { text: 'Não', to: 'next' }]),
      ...chickenRules(),
      say('hand', 'Me dá a Chave que eu abro as cartas.', 'next', [{ text: 'Entregar a Chave', to: 'play' }, { text: 'Agora não', to: 'bye' }]),
      say('nokey', nokey, 'next', [{ text: 'Bora', to: 'chess' }, { text: 'Agora não', to: 'bye' }]),
      say('bye', 'Tá bom, valeu.', 'end'),
      ...taken(),
    ],
    chess: chessTalk('key', 'ask', 'nokey'),
  }
}

/** The invitation to a plain chess match. bet: what it puts on the table, said to who accepts and to who does not. */
export function npcChessChallenge(before: NpcLine[] = [], bet?: { yes: string; no: string }): NpcInvitation {
  return {
    lines: [
      ...leadTo(before, 'ask'),
      say('ask', 'Quer jogar uma partidinha de xadrez?', 'next', [{ text: 'Sim', to: bet ? 'yes' : 'play' }, { text: 'Não', to: bet ? 'no' : 'bye' }]),
      ...(bet ? [
        say('yes', bet.yes, 'next', [{ text: 'Opa, bora', to: 'play' }]),
        say('no', bet.no, 'next', [{ text: 'Então bora.', to: 'play' }, { text: 'Não quero mesmo, valeu', to: 'end' }]),
      ] : [say('bye', 'Tá bom, valeu.', 'end')]),
      ...taken(),
    ],
    chess: chessTalk('chess', 'ask'),
  }
}
/** The ready-made invitation of who plays this. */
export const npcInvitation = (game: NpcGame): NpcInvitation => (game === 'chess' ? npcChessChallenge() : game === 'key' ? npcKeyChallenge() : npcChallenge())

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export function normalizeNpc(raw: unknown): NpcParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = defaultNpc()
  const a = (r.ai && typeof r.ai === 'object' ? r.ai : {}) as Record<string, unknown>
  const level = botFieldsDiff(a.level, BOT_LEVEL_FIELDS, BOT_LEVELS[0]), follow = botFieldsDiff(a.follow, BOT_FOLLOW_META, BOT_FOLLOW)
  const ai: NpcAi = {}
  if (Object.keys(level).length) ai.level = level
  if (Object.keys(follow).length) ai.follow = follow
  const lines = normalizeNpcLines(r.lines)
  const c = (r.chess && typeof r.chess === 'object' ? r.chess : {}) as Record<string, unknown>
  const lineId = (v: unknown) => (typeof v === 'string' && lines.some(l => l.id === v) ? v : '')
  const wait = (Array.isArray(c.wait) && c.wait.length === 2 && c.wait.every(v => typeof v === 'number' && Number.isFinite(v)) ? c.wait as number[] : d.chess.wait)
    .map(v => clamp(v, NPC_WAIT.min, NPC_WAIT.max)).sort((x, y) => x - y) as [number, number]
  return {
    name: typeof r.name === 'string' ? r.name.trim().slice(0, NPC_NAME_MAX) : d.name,
    breed: LOOK_ART.BREEDS.some(b => b.id === r.breed) ? (r.breed as string) : d.breed,
    face: r.face === -1 ? -1 : 1,
    routine: NPC_ROUTINES.includes(r.routine as NpcRoutine) ? (r.routine as NpcRoutine) : d.routine,
    radius: typeof r.radius === 'number' && Number.isFinite(r.radius) ? Math.round(clamp(r.radius, NPC_RADIUS.min, NPC_RADIUS.max)) : d.radius,
    level: typeof r.level === 'number' && Number.isFinite(r.level) ? Math.round(clamp(r.level, 1, BOT_LEVEL_KEYS.length)) : d.level,
    ai,
    lines,
    first: lineId(r.first),
    barks: (Array.isArray(r.barks) ? r.barks : []).map(b => text(b, NPC_BARK_MAX)).filter(Boolean).slice(0, NPC_BARKS_MAX),
    chess: { game: NPC_GAMES.includes(c.game as NpcGame) ? (c.game as NpcGame) : d.chess.game, bot: cleanBotLevel(c.bot), wait, approach: lineId(c.approach), other: lineId(c.other), full: lineId(c.full), nokey: lineId(c.nokey) },
  }
}

export const npcLevelKey = (npc: Pick<NpcParams, 'level'>): BotLevelKey => String(clamp(Math.round(npc.level) || 1, 1, 5)) as BotLevelKey

/** Its numbers: the bots' in use (base) with its own changes over its level and the following. Parado and the
 * challenger keep it at home: no distance, no spot aside, no steps or hops of its own. */
export function npcBotParams(npc: NpcParams, base: BotParams): BotParams {
  const key = npcLevelKey(npc)
  const p = botParamsOver({ levels: { [key]: { ...base.levels[key], ...npc.ai.level } }, follow: { ...base.follow, ...npc.ai.follow } }, base)
  if (npc.routine === 'stay' || npc.routine === 'chess') Object.assign(p.follow, { gap: [8, 24], goAt: 1.5, offset: 0, wanderRate: 0, hopRate: 0 })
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
