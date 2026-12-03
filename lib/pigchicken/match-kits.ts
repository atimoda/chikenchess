// Lobbies e bases prontos: sets of elements of the Pátio's match (soul-match.ts) that the Modo editor's palette puts
// in the Pátio in one drag, each already in its place and with its rules. A lobby is a closed room (floor, two walls
// and a roof of hard Paredes) with a Portal de nascimento without a team, the Gerenciador de partida with the rules
// of that kind of game and what those rules take: the Botão de partida (a match that starts by the button) and a
// Placa de time for each team (teams that are chosen). A base is what a team needs out in the arena: its Portal de
// nascimento, its Ninho de almas and a Gaiola on a Suporte. Pure: the editor adds what `matchKit` returns.
import { msg } from '../i18n'
import { CAGE_IDS } from './items'
import { ELEMENT_DEFS, createElement, type ElementKind, type ElementParams, type LayoutElement } from './layout'
import { MATCH_BUTTON_BOX, MATCH_DEFAULTS, MATCH_MANAGER_BOX, MATCH_TEAMS, SOUL_NEST_BOX, TEAM_SIGN_BOX, type MatchRules, type MatchTeam } from './soul-match'
import { isSpawnPortal, portalTeam, spawnChances } from './spawn-portals'
import { defaultSurface } from './surfaces'

export const LOBBY_KITS = ['hunt', 'race', 'gold', 'four', 'ffa', 'quick', 'solo'] as const
export type LobbyKit = (typeof LOBBY_KITS)[number]
export type BaseKit = `base${MatchTeam}`
export type MatchKit = LobbyKit | BaseKit
export const BASE_KITS: BaseKit[] = MATCH_TEAMS.map((_, i) => `base${i}` as BaseKit)
export const isMatchKit = (v: unknown): v is MatchKit => (LOBBY_KITS as readonly unknown[]).includes(v) || (BASE_KITS as unknown[]).includes(v)
const baseTeam = (kit: MatchKit): MatchTeam | null => (kit.startsWith('base') ? (Number(kit.slice(4)) as MatchTeam) : null)

// each kind of game: its name, what it is and the rules that differ from the Gerenciador's defaults
export const LOBBY_KIT_DEFS: Record<LobbyKit, { label: string; hint: string; rules: Partial<MatchRules> }> = {
  hunt: {
    label: msg('Lobby: Caça às Almas'),
    hint: msg('Dois times escolhidos nas Placas, 5 minutos: vence quem depositar mais almas. No empate, morte súbita.'),
    rules: { pick: 'choose', swap: true, countdown: 5, suddenDeath: true, toLobby: true, pvp: 'match' },
  },
  race: {
    label: msg('Lobby: Corrida de almas'),
    hint: msg('Dois times sorteados, sem relógio: vence o primeiro time a depositar 30 almas.'),
    rules: { pick: 'draw', countdown: 5, duration: 0, goal: 30, toLobby: true, pvp: 'match' },
  },
  gold: {
    label: msg('Lobby: Beija-flor-dourado'),
    hint: msg('Dois times escolhidos nas Placas, até 10 minutos: a partida acaba quando um Beija-flor-dourado é depositado.'),
    rules: { pick: 'choose', swap: true, countdown: 5, duration: 600, goldEnds: true, suddenDeath: true, toLobby: true, pvp: 'match' },
  },
  four: {
    label: msg('Lobby: Quatro times'),
    hint: msg('Quatro times escolhidos nas Placas, 5 minutos: vence o time com mais almas.'),
    rules: { teamCount: 4, pick: 'choose', swap: true, countdown: 5, suddenDeath: true, toLobby: true, pvp: 'match' },
  },
  ffa: {
    label: msg('Lobby: Cada um por si'),
    hint: msg('Sem times, 3 minutos: vence quem depositar mais almas. Todos se machucam enquanto a partida vale.'),
    rules: { format: 'ffa', countdown: 5, duration: 180, toLobby: true, pvp: 'match' },
  },
  quick: {
    label: msg('Lobby: Partida rápida'),
    hint: msg('Começa sozinha quando há 2 jogadores, com times sorteados e 3 minutos. Acabou, todos voltam e outra começa.'),
    rules: { pick: 'draw', start: 'auto', countdown: 10, duration: 180, resultTime: 8, toLobby: true, pvp: 'match' },
  },
  solo: {
    label: msg('Lobby: Contra o relógio'),
    hint: msg('Para jogar só: 2 minutos para depositar o máximo de almas.'),
    rules: { format: 'ffa', need: 1, duration: 120, resultTime: 8, toLobby: true },
  },
}
export const BASE_KIT_LABEL = msg('Base do time {team}')
export const BASE_KIT_HINT = msg('O Portal de nascimento do time, o Ninho de almas dele e uma Gaiola.')
export const lobbyRules = (kit: LobbyKit): MatchRules => ({ ...MATCH_DEFAULTS, ...LOBBY_KIT_DEFS[kit].rules })

// the room: its walls' thickness, how high it is inside, the room left at its ends and between two things
export const LOBBY_ROOM = { wall: 40, inside: 460, pad: 90, gap: 70, style: 'stone' } as const
const BASE_GAP = 60
// a portal's ring dips a little into the floor it stands on
const PORTAL_SINK = 6

type Part = { kind: ElementKind; w: number; h: number; sink?: number; params?: ElementParams }
// what stands in a kit, left to right
function parts(kit: MatchKit): Part[] {
  const spawn = ELEMENT_DEFS.spawn, team = baseTeam(kit)
  if (team !== null) return [
    { kind: 'spawn', w: spawn.w, h: spawn.h, sink: PORTAL_SINK, params: { team } },
    { kind: 'soulnest', ...SOUL_NEST_BOX, params: { team } },
    { kind: 'rack', w: ELEMENT_DEFS.rack.w, h: ELEMENT_DEFS.rack.h, params: { item: CAGE_IDS[0], respawnDelay: 5 } },
  ]
  const rules = lobbyRules(kit as LobbyKit), teams = rules.format === 'teams'
  return [
    { kind: 'spawn', w: spawn.w, h: spawn.h, sink: PORTAL_SINK },
    { kind: 'matchmanager', ...MATCH_MANAGER_BOX, params: { match: rules } },
    ...(rules.start === 'button' ? [{ kind: 'matchbutton' as const, ...MATCH_BUTTON_BOX, params: { matchAction: 'start' as const } }] : []),
    ...(teams && rules.pick === 'choose' ? MATCH_TEAMS.slice(0, rules.teamCount).map((_, i) => ({ kind: 'teamsign' as const, ...TEAM_SIGN_BOX, params: { team: i as MatchTeam } })) : []),
  ]
}
const row = (list: Part[], gap: number) => list.reduce((a, p) => a + p.w, 0) + gap * (list.length - 1)

/** how much room a kit takes (a lobby: its walls included) */
export function matchKitBox(kit: MatchKit): { w: number; h: number } {
  const list = parts(kit)
  if (baseTeam(kit) !== null) return { w: row(list, BASE_GAP), h: Math.max(...list.map(p => p.h)) }
  return { w: row(list, LOBBY_ROOM.gap) + 2 * (LOBBY_ROOM.pad + LOBBY_ROOM.wall), h: LOBBY_ROOM.inside + 2 * LOBBY_ROOM.wall }
}

/** a kit's elements, in the world: centred on `cx`, standing on `floor` (a lobby: the bottom of its own floor) */
export function matchKit(kit: MatchKit, cx: number, floor: number): LayoutElement[] {
  const list = parts(kit), box = matchKitBox(kit), lobby = baseTeam(kit) === null
  const left = cx - box.w / 2, out: LayoutElement[] = []
  const put = (p: Part, x: number, ground: number) => out.push({ ...createElement(p.kind, 0, 0, p.params), x, y: ground - p.h + (p.sink ?? 0), w: p.w, h: p.h })
  const { wall: T, inside, pad, gap, style } = LOBBY_ROOM
  if (lobby) {
    const slab = (x: number, y: number, w: number, h: number) => put({ kind: 'wall', w, h, params: { surface: defaultSurface('wall', style) } }, x, y + h)
    slab(left, floor - T, box.w, T) // the floor
    slab(left, floor - box.h, box.w, T) // the roof
    slab(left, floor - T - inside, T, inside) // the walls
    slab(left + box.w - T, floor - T - inside, T, inside)
  }
  let x = left + (lobby ? T + pad : 0)
  for (const p of list) { put(p, x, lobby ? floor - T : floor); x += p.w + (lobby ? gap : BASE_GAP) }
  return out
}

/** a lobby put in the Pátio: who arrives is born in it. Its Portal de nascimento takes the whole chance of the
 * portals without a team (the Portal de entrada and the others stay at 0%); the teams' portals keep theirs */
export function lobbyTakesBirths<T extends LayoutElement>(elements: T[], lobbyPortal: string): T[] {
  const portals = elements.filter(isSpawnPortal)
  if (portals.length <= 1 || !portals.some(p => p.id === lobbyPortal)) return elements
  const chances = spawnChances(portals)
  const free = portals.map(p => portalTeam(p) === -1), mine = portals.findIndex(p => p.id === lobbyPortal)
  const pool = chances.reduce((a, c, i) => a + (free[i] ? c : 0), 0)
  const next = new Map(portals.map((p, i) => [p.id, i === mine ? pool : free[i] ? 0 : chances[i]]))
  return elements.map(el => (next.has(el.id) ? { ...el, params: { ...el.params, spawnChance: next.get(el.id)! } } : el))
}
