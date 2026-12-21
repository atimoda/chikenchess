// The bots' numbers in use (the Bots editor, components/pigchicken/bots-panel.tsx): the code's (CODE_BOT_PARAMS in
// lib/chicken/bot-brain.ts) with three levels over them (lib/pigchicken/patio-tuning.ts, part 'bots'): the game's
// default ("Salvar no game", game-defaults part 'bots'; never saved: data/chicken/default-bots.json), the open Pátio's
// ("Salvar no Pátio", settings.tuning.bots) and this browser's own changes. The Parquinho's bots read botParams()
// each step, so a change counts at once.
import DEFAULTS_FILE from '../../data/chicken/default-bots.json'
import { liveDefault, onGameDefault } from '../game-defaults'
import { effectiveTuning, keepLocalTuning, subscribeTuning, tuningLocked } from '../pigchicken/patio-tuning'
import { botParamsOver, type BotParams } from './bot-brain'

export const DEFAULT_BOTS: BotParams = liveDefault('bots', DEFAULTS_FILE, raw => botParamsOver(raw))
/** What Salvar no game writes: the whole set, as the editor shows it. */
export const botsDefaultsFile = (p: BotParams): BotParams => botParamsOver(p)

export function botsTuning() {
  return { game: DEFAULT_BOTS, ...effectiveTuning('bots', DEFAULT_BOTS, raw => botParamsOver(raw)) }
}

let live: BotParams | null = null
const listeners = new Set<(p: BotParams) => void>()
const tell = () => listeners.forEach(fn => fn(botParams()))

export function botParams(): BotParams {
  if (!live) live = botsTuning().value
  return live
}

/** The editor's change: this browser's values (a diff over the Pátio's), heard at once. */
export function setBotParams(next: BotParams) {
  if (tuningLocked()) return
  live = botParamsOver(next)
  keepLocalTuning('bots', botsTuning().base, live)
  tell()
}

const reload = () => { live = null; tell() }
// a new default saved in the game, another Pátio, or its values saved or changed
onGameDefault('bots', reload)
subscribeTuning(part => { if (part === 'bots') reload() })

export function subscribeBotParams(fn: (p: BotParams) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
