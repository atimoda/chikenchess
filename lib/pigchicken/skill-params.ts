// The skill levels' numbers in use (the Níveis de habilidade editor, components/pigchicken/skills-panel.tsx): the code's
// (CODE_SKILLS in lib/pigchicken/instrument-skill.ts) with three levels over them (lib/pigchicken/patio-tuning.ts, part
// 'skills'): the game's default ("Salvar no game", game-defaults part 'skills'), the open Pátio's ("Salvar no Pátio",
// settings.tuning.skills) and this browser's own changes. The combat reads skillParams() each time it needs them, so a
// change counts at once.
import { liveDefault, onGameDefault } from '../game-defaults'
import { CODE_SKILLS, skillsOver, type SkillParams } from './instrument-skill'
import { effectiveTuning, keepLocalTuning, subscribeTuning, tuningLocked } from './patio-tuning'

export const DEFAULT_SKILLS: SkillParams = liveDefault('skills', CODE_SKILLS, raw => skillsOver(raw))
/** What Salvar no game writes: the whole table, as the editor shows it. */
export const skillsDefaultsFile = (p: SkillParams): SkillParams => skillsOver(p)

const tuning = () => effectiveTuning('skills', DEFAULT_SKILLS, raw => skillsOver(raw))
let live: SkillParams | null = null
const listeners = new Set<(p: SkillParams) => void>()
const tell = () => listeners.forEach(fn => fn(skillParams()))

/** The numbers in use: a new object whenever they change. */
export function skillParams(): SkillParams {
  if (!live) live = tuning().value
  return live
}

/** The editor's change: this browser's values (a diff over the Pátio's), heard at once. */
export function setSkillParams(next: SkillParams) {
  if (tuningLocked()) return
  live = skillsOver(next)
  keepLocalTuning('skills', tuning().base, live)
  tell()
}

const reload = () => { live = null; tell() }
// a new default saved in the game, another Pátio, or its values saved or changed
onGameDefault('skills', reload)
subscribeTuning(part => { if (part === 'skills') reload() })

export function subscribeSkillParams(fn: (p: SkillParams) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
