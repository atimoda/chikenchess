import { isAdminUser } from './access'
import { getOnlineClient, requireOnlineClient } from '../online/client'
import { adoptGameDefault, announceGameDefault, freshGameDefault, type GameDefaultPart } from '../game-defaults'
import PATIO_FILE from '../../data/pigchicken/default-patio.json'
import ITEMS_FILE from '../../data/pigchicken/default-items.json'
import SCALES_FILE from '../../data/pigchicken/default-scales.json'
import CONTROLS_FILE from '../../data/chicken/default-controls.json'
import SOULS_FILE from '../../data/pigchicken/default-souls.json'
import BOTS_FILE from '../../data/chicken/default-bots.json'
import { BOT_FOLLOW_META, BOT_LEVEL_META, botParamsOver, type BotParams } from '../chicken/bot-brain'
import { botsDefaultsFile } from '../chicken/bot-params'
import { CODE_SKILLS, SKILL_META, skillsOver, type SkillParams } from '../pigchicken/instrument-skill'
import { skillsDefaultsFile } from '../pigchicken/skill-params'
import { DEX_LEVELS } from '../chicken/dexterity'
import REACTIONS_FILE from '../../data/music/reactions.json'
import { INSTRUMENT_FILTERS, TRIGGERS, actionSummary, defaultGlobalReactions, type Reactions, type Trigger } from '../music/reactions'
import { globalReactionsFile, readSet } from '../music/global-reactions'
import { t } from '../i18n'
import ALIENS_FILE from '../../data/pigchicken/default-aliens.json'
import { aliensDefaultsFile, catalogMap, mergeCatalog, type Catalog } from '../pigchicken/alien-catalog'
import { chickenControlsDefaultsFile, type ChickenControls } from '../chicken/controls'
import { CHAR_CLASSES, CODE_CLASS_DEX, SPECIALTIES, classDexOver, classDexWith, type CharClassId, type SpecialtyId } from '../chicken/character-pick'
import { classDexFile, classDexRead, classDexWithRace, raceNudgesOver } from '../chicken/race-dex'
import { LOOK_ART } from '../chicken/look-art'
import { DEFAULT_ITEMS, ITEM_PARAM_META, itemsDefaultsFile, itemsOver, type ItemDef, type ItemId } from '../pigchicken/items'
import { applyChanges, diffValues, type SaveChange } from './save-diff'
import { soulsFile, type SoulEntry } from '../pigchicken/soul-library'
import { scalesDefaultsFile, type ScaleParams } from '../pigchicken/scale-params'
import type { InstrumentScaleId } from '../pigchicken/instrument-scales'
import { patioSettingsDefaultsFile, type PatioSettings } from '../pigchicken/patio-settings'
import type { PatioLayers } from '../pigchicken/patio-layers'
import { parquinhoDefaultsFile, parquinhoOver, type ParquinhoSettings } from '../pigchicken/settings'
import { mixDefaultsFile, type Mix } from '../pigchicken/mixer'
import { mineGridDefaultsFile, type MineGridParams } from '../pigchicken/mine-grid'

// "Salvar no game": admins save a part of the game's defaults in Supabase (lib/game-defaults.ts), which counts at once
// for everyone, from any address; the database checks the admin. Each part keeps its last 50 versions to restore.

/** Calls back with whether this browser's session is an admin's, now and whenever it changes. */
export function watchAdminSession(onChange: (admin: boolean) => void) {
  const client = getOnlineClient()
  if (!client) { onChange(false); return () => {} }
  void client.auth.getSession().then(({ data }) => onChange(isAdminUser(data.session?.user)), () => onChange(false))
  const { data } = client.auth.onAuthStateChange((_event, session) => onChange(isAdminUser(session?.user)))
  return () => data.subscription.unsubscribe()
}

// The confirmation before a save writes: it gets every change against the part as the game reads it now and answers
// with the ones to write (null: none, cancelled). Set by the button for the length of its save (one save at a time)
type ConfirmSave = (changes: SaveChange[]) => Promise<SaveChange[] | null>
let confirmHook: ConfirmSave | null = null
export class SaveCancelled extends Error { constructor() { super('Cancelado.') } }
/** Runs a save asking `confirm` with the changes before writing; a "no" rejects with SaveCancelled. */
export async function withSaveConfirm<T>(confirm: ConfirmSave, run: () => Promise<T>): Promise<T> {
  confirmHook = confirm
  try { return await run() } finally { confirmHook = null }
}

const RULE_TARGET = { both: 'os dois lados', actor: 'quem causou', opponent: 'o oponente', w: 'brancas', b: 'pretas' }
/** A States & Events rule in words: "Volume +6% · quem causou · 2 meios-lances". */
const ruleText = (rule: Reactions['rules'][number]) => [
  rule.enabled ? '' : 'desligada', rule.actions.map(actionSummary).join(' + ') || 'sem efeito', RULE_TARGET[rule.target],
  rule.instruments ? t(INSTRUMENT_FILTERS[rule.instruments]) : '', rule.duration ? `${rule.duration} ${rule.duration === 1 ? 'meio-lance' : 'meios-lances'}` : 'até o fim',
  rule.quantize ? 'no compasso' : ''].filter(Boolean).join(' · ')

// how each file is compared (as the game reads it, so keys a file lacks are not news) and its changes named
const ITEM_KEY_LABEL: Record<string, string> = Object.fromEntries(ITEM_PARAM_META.map(m => [m.key, m.label]))
const CLASS_WORD: Record<string, string> = { pig: 'Pig', fox: 'Ken', hum: 'Humano' }
// (write: the file again from what read gave, when that is not already one; for a save of only some changes)
const PART_DIFF: Partial<Record<GameDefaultPart, { read?: (file: unknown) => unknown; write?: (read: unknown) => unknown; label?: (path: string[]) => string; text?: (path: string[], value: unknown) => string | null }>> = {
  camera: {
    read: file => parquinhoDefaultsFile(parquinhoOver(file)),
    label: path => path[0] === 'splitScreen' ? 'Tela dividida dinâmica' : path.join(' › '),
  },
  // by variation (its name first): "Sino › shot › speed"
  aliens: {
    read: file => catalogMap(mergeCatalog((file as { variants?: unknown } | null)?.variants)),
    write: map => aliensDefaultsFile(mergeCatalog(Object.values((map ?? {}) as Record<string, unknown>))),
    label: ([id, ...rest]) => [mergeCatalog(null).find(v => v.id === id)?.name ?? id, ...rest].join(' › '),
  },
  // "Chi › Habilidades › Healer"
  // a race's: "Chi D'Angola › Instrumentos › Sopros"
  classDex: {
    read: file => classDexRead(file),
    write: map => classDexFile(map, raceNudgesOver(map)),
    label: path => {
      const [who, spec, i] = path[0] === 'races' ? path.slice(1) : path
      const s = SPECIALTIES.find(x => x.id === spec)
      const name = path[0] === 'races' ? LOOK_ART.BREEDS.find(b => b.id === who)?.label ?? who : CHAR_CLASSES.find(c => c.id === who)?.label ?? who
      return [name, s?.label ?? spec, s?.cats[Number(i)]?.label ?? i].join(' › ')
    },
  },
  // "Nível 3 › Reação antes de ir atrás › mín", "Seguir › Distância do dono › máx"
  bots: {
    read: file => botParamsOver(file),
    label: ([group, a, b, c]) => {
      const end = (i: string | undefined) => (i === '0' ? 'mín' : i === '1' ? 'máx' : i)
      if (group === 'levels') return [`Nível ${a}`, BOT_LEVEL_META.flatMap(g => g.fields).find(m => m.key === b)?.label ?? b, end(c)].filter(Boolean).join(' › ')
      if (group === 'follow') return ['Seguir', BOT_FOLLOW_META.find(m => m.key === a)?.label ?? a, end(b)].filter(Boolean).join(' › ')
      return group === 'showAim' ? 'Mostrar a mira dos bots' : group === 'idleNotes' ? 'Musical toca sem inimigo' : [group, a, b, c].filter(Boolean).join(' › ')
    },
  },
  // "Desastre › Cadência"
  skills: {
    read: file => skillsOver(file),
    label: ([, level, key]) => [DEX_LEVELS[Number(level)] ?? level, SKILL_META.flatMap(g => g.fields).find(m => m.key === key)?.label ?? key].filter(Boolean).join(' › '),
  },
  // by trigger, whose rules are compared whole: "Regras › Xeque"
  reactions: {
    read: file => {
      const { rules, ...rest } = readSet(file, defaultGlobalReactions())
      return { ...rest, rules: Object.fromEntries([...new Set(rules.map(rule => rule.trigger))].map(trigger => [trigger, rules.filter(rule => rule.trigger === trigger)])) }
    },
    write: read => {
      const { rules, ...rest } = read as Omit<Reactions, 'rules'> & { rules?: Record<string, Reactions['rules']> }
      return globalReactionsFile({ ...rest, rules: Object.values(rules ?? {}).flat() })
    },
    text: ([group], value) => group !== 'rules' ? null : (value as Reactions['rules'] | undefined)?.map(ruleText).join('  |  ') || 'sem regras',
    label: ([group, key]) => group === 'rules' ? `Regras › ${t(TRIGGERS[key as Trigger] ?? key)}` : group === 'minimumPieces' ? 'Força mínima (peças)' : ['Limites', key].filter(Boolean).join(' › '),
  },
  items: {
    read: file => itemsDefaultsFile(itemsOver(file)),
    label: ([id, key, cls, sub]) => [DEFAULT_ITEMS[id as ItemId]?.name ?? id,
      ...(key === 'classPoints' ? [`Pontos do ${CLASS_WORD[cls] ?? cls}`, ITEM_KEY_LABEL[sub] ?? sub] : [ITEM_KEY_LABEL[key] ?? key])].filter(Boolean).join(' › '),
  },
}

// The repository's files: what a part the server never saved still is (lib/game-defaults.ts)
const FILES: Record<GameDefaultPart, unknown> = {
  settings: PATIO_FILE.settings, layers: PATIO_FILE.layers, camera: PATIO_FILE.camera, volume: PATIO_FILE.volume,
  mineGrid: (PATIO_FILE as { mineGrid?: unknown }).mineGrid, items: ITEMS_FILE, scales: SCALES_FILE, controls: CONTROLS_FILE, souls: SOULS_FILE, aliens: ALIENS_FILE,
  classDex: CODE_CLASS_DEX, bots: BOTS_FILE, reactions: REACTIONS_FILE, skills: CODE_SKILLS,
}

export class GameDefaultsError extends Error {}
function saveErrorMessage(error: unknown) {
  const e = (error && typeof error === 'object' ? error : {}) as { message?: string; code?: string }
  const msg = e.message ?? ''
  if (msg.includes('CONFIG_CONFLICT')) return 'Outra versão foi salva enquanto você salvava. Tente de novo para ver o que muda.'
  if (msg.includes('ADMIN_REQUIRED') || msg.includes('UNAUTHORIZED')) return 'Só a conta admin pode salvar no game.'
  if (msg.includes('CONFIG_TOO_LARGE')) return 'Grande demais para salvar.'
  if (msg.includes('INVALID_PART')) return 'O servidor ainda não aceita esta parte dos padrões do game (falta aplicar a migração dela).'
  if (e.code === 'PGRST202' || msg.includes('game_defaults')) return 'O servidor ainda não tem os padrões do game (falta aplicar a migração 202611250002_game_defaults.sql).'
  return msg || 'Não deu para salvar no game.'
}

/** Saves a part of the game's defaults in Supabase (admin only): value is the part's new content, or how to make it
 *  from the content the game has now. Asks first with the changes, then everyone gets it on their next read. */
async function savePart(part: GameDefaultPart, value: unknown) {
  const client = getOnlineClient()
  const { data } = client ? await client.auth.getSession() : { data: { session: null } }
  if (!client || !data.session || !isAdminUser(data.session.user)) throw new Error('Entre com uma conta admin.')
  const held = await freshGameDefault(part)
  const current = held?.value ?? FILES[part]
  let next = typeof value === 'function' ? value(current) : value
  if (confirmHook) {
    const how = PART_DIFF[part] ?? {}
    const seen = how.read ? how.read(current) : current
    const changes = diffValues(seen, how.read ? how.read(next) : next, how.label)
      .map(change => {
        const before = how.text?.(change.path, change.before), after = how.text?.(change.path, change.after)
        return before && after ? { ...change, text: [before, after] as [string, string] } : change
      })
    const chosen = await confirmHook(changes)
    if (!chosen?.length) throw new SaveCancelled()
    // some changes left out: the part as it is now with only the chosen ones
    if (chosen.length < changes.length) {
      const partial = applyChanges(seen, chosen)
      next = how.write ? how.write(partial) : partial
    }
  }
  const { data: saved, error } = await client.rpc('game_defaults_save', { p_part: part, p_value: next, p_revision: held?.revision ?? 0 })
  if (error) throw new GameDefaultsError(saveErrorMessage(error))
  adoptGameDefault(part, { value: saved.value, revision: Number(saved.revision) || 0, updatedAt: typeof saved.updated_at === 'string' ? saved.updated_at : null })
  announceGameDefault(part)
}

export type GameDefaultVersion = { id: number; revision: number; updatedAt: string; by: string | null }
/** The saved versions of a part (newest first), admin only. */
export async function gameDefaultVersions(part: GameDefaultPart): Promise<GameDefaultVersion[]> {
  const { data, error } = await requireOnlineClient().rpc('game_defaults_versions', { p_part: part })
  if (error) throw new GameDefaultsError(saveErrorMessage(error))
  return ((data ?? []) as { id: number; revision: number; updated_at: string; by: string | null }[]).map(v => ({ id: Number(v.id), revision: v.revision, updatedAt: v.updated_at, by: v.by }))
}
/** Brings back an older version of a part: saves its value again (with the same confirmation as Salvar no game). */
export async function restoreGameDefault(part: GameDefaultPart, id: number) {
  const { data, error } = await requireOnlineClient().rpc('game_defaults_version', { p_id: id })
  if (error) throw new GameDefaultsError(saveErrorMessage(error))
  if (!data || data.part !== part) throw new GameDefaultsError('Versão não encontrada.')
  await savePart(part, data.value)
}

/** Saves these controls as the game's default. */
export const saveDefaultChickenControls = (controls: ChickenControls) => savePart('controls', chickenControlsDefaultsFile(controls))
/** Saves these items as the game's default. */
export const saveDefaultItems = (items: Record<ItemId, ItemDef>) => savePart('items', itemsDefaultsFile(items))
/** Saves these scale numbers (the Escalas panel) as the game's default. */
export const saveDefaultScales = (scales: Record<InstrumentScaleId, ScaleParams>) => savePart('scales', scalesDefaultsFile(scales))
/** Saves this catalogue of souls (what differs from the code's) as the game's default. */
export const saveDefaultSouls = (entries: readonly SoulEntry[]) => savePart('souls', soulsFile(entries))
/** Saves this Catálogo de aliens (the variations that differ from the code's) as the game's default. */
export const saveDefaultAliens = (catalog: Catalog) => savePart('aliens', aliensDefaultsFile(catalog))
/** Saves the Bots editor's numbers (levels, following, general) as the game's default. */
export const saveDefaultBots = (params: BotParams) => savePart('bots', botsDefaultsFile(params))
/** Saves the skill levels' numbers (the Níveis de habilidade panel) as the game's default. */
export const saveDefaultSkills = (params: SkillParams) => savePart('skills', skillsDefaultsFile(params))
/** Saves these global States & Events rules (Creative) as the ones every kit follows. */
export const saveDefaultReactions = (value: Reactions) => savePart('reactions', globalReactionsFile(value))
/** Saves this class's Especialidade (the character selection's diagrams) as its Especialidade de fábrica, keeping the
 *  other classes' as the game has them. */
export const saveDefaultClassDex = (id: CharClassId, dex: Record<SpecialtyId, number[]>) => savePart('classDex', (current: unknown) => classDexFile(classDexWith(classDexOver(current), id, dex), raceNudgesOver(current)))
/** Saves these diagrams as a race's Especialidade de fábrica: kept as the nudge from its class's (so it follows the
 *  class), the classes and the other races as the game has them. */
export const saveDefaultRaceDex = (breed: string, dex: Record<SpecialtyId, number[]>) => savePart('classDex', (current: unknown) => classDexWithRace(current, breed, dex))

// the Pátio panels' parts (once the parts of data/pigchicken/default-patio.json)
// value: the part's new content, or how to make it from the part as the game has it now
const savePatioPart = (part: 'settings' | 'layers' | 'camera' | 'volume' | 'mineGrid', value: unknown) => savePart(part, value)
/** Writes this Pátio's settings (its width as shown) as what a new empty Pátio starts with. */
export const saveDefaultPatioSettings = (settings: PatioSettings | undefined, screens: number) => savePatioPart('settings', patioSettingsDefaultsFile(settings, screens))
/** Writes these layers as the Camadas panel's defaults. */
export const saveDefaultPatioLayers = (layers: PatioLayers) => savePatioPart('layers', layers)
// the file's `camera` is shared by two panels: each writes only its own fields and keeps the other's as they are
/** Writes these settings as the Câmera de Mira panel's defaults, keeping the Ajustes fields. */
export const saveDefaultCamera = (settings: ParquinhoSettings) =>
  savePatioPart('camera', (camera: unknown) => {
    const { quantize, splitScreen } = parquinhoOver(camera)
    return parquinhoDefaultsFile({ ...settings, quantize, splitScreen })
  })
/** Writes the Ajustes panel's defaults and keeps the Câmera de Mira's fields as the file has them. */
export const saveDefaultTuning = (settings: ParquinhoSettings) =>
  savePatioPart('camera', (camera: unknown) => parquinhoDefaultsFile({ ...parquinhoOver(camera), quantize: settings.quantize, splitScreen: settings.splitScreen }))
/** Writes these volumes as the Volume panel's defaults. */
export const saveDefaultVolume = (mix: Mix) => savePatioPart('volume', mixDefaultsFile(mix))
/** Writes this Grade de blocos (all but Ligar) as the grid's defaults: what a Pátio that saved none starts with. */
export const saveDefaultMineGrid = (grid: MineGridParams) => savePatioPart('mineGrid', mineGridDefaultsFile(grid))
