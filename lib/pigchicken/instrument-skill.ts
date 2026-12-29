// Destreza nos instrumentos (docs/mechanics/chicken/character-select.md): the level of Destreza a player gave the
// category of the instrument in hand (Sopros, Cordas, Teclas, Percussão) sets how well it plays. Avançado is the
// instrument as configured; below it the numbers get worse step by step and it plays out of tune (every press of Atirar
// still sounds); above it they get better up to Virtuoso, the instrument's whole potential. The numbers here are the
// code's: the ones in use come from the Níveis de habilidade editor (lib/pigchicken/skill-params.ts). Pure rules, no
// sound.
import { msg } from '../i18n'
import type { ItemDef } from './items'
import type { SoulShot } from './souls'

// the instruments diagram's categories, in its order (lib/chicken/character-pick.ts)
export const SKILL_CATS: readonly SoulShot[] = ['wind', 'strings', 'keys', 'percussion']

// per level (DEX_LEVELS' order: Desastre … Virtuoso). Multipliers over the instrument's own numbers:
// rate: notes per second; speed / range: how fast and far its notes fly; damage: notes and blast; spread: the cone;
// reload / charge: seconds to reload and to charge; meleeCool / meleeTime / meleeDamage: the instrument's blow (its
// wait between blows, how long it takes to swing, its harm). detune: how far notes drift out of tune (semitones, at
// most)
export type InstrumentSkill = { rate: number; speed: number; range: number; damage: number; spread: number; reload: number; charge: number; meleeCool: number; meleeTime: number; meleeDamage: number; detune: number }
export const SKILL_LEVELS: readonly InstrumentSkill[] = [
  // Desastre
  { rate: 0.6, speed: 0.75, range: 0.7, damage: 0.55, spread: 2.5, reload: 1.6, charge: 1.6, meleeCool: 1.8, meleeTime: 1.5, meleeDamage: 0.6, detune: 0.7 },
  // Iniciante
  { rate: 0.75, speed: 0.85, range: 0.82, damage: 0.72, spread: 1.7, reload: 1.3, charge: 1.3, meleeCool: 1.4, meleeTime: 1.25, meleeDamage: 0.78, detune: 0.3 },
  // Intermediário
  { rate: 0.9, speed: 0.93, range: 0.92, damage: 0.88, spread: 1.25, reload: 1.12, charge: 1.12, meleeCool: 1.15, meleeTime: 1.1, meleeDamage: 0.9, detune: 0.1 },
  // Avançado: as configured
  { rate: 1, speed: 1, range: 1, damage: 1, spread: 1, reload: 1, charge: 1, meleeCool: 1, meleeTime: 1, meleeDamage: 1, detune: 0 },
  // Especialista
  { rate: 1.08, speed: 1.05, range: 1.05, damage: 1.1, spread: 0.9, reload: 0.92, charge: 0.92, meleeCool: 0.92, meleeTime: 0.95, meleeDamage: 1.08, detune: 0 },
  // Mestre
  { rate: 1.16, speed: 1.1, range: 1.1, damage: 1.2, spread: 0.8, reload: 0.85, charge: 0.85, meleeCool: 0.85, meleeTime: 0.9, meleeDamage: 1.16, detune: 0 },
  // Virtuoso
  { rate: 1.25, speed: 1.15, range: 1.15, damage: 1.3, spread: 0.65, reload: 0.75, charge: 0.75, meleeCool: 0.75, meleeTime: 0.85, meleeDamage: 1.25, detune: 0 },
]

/** The level (DEX_LEVELS index) a player plays an instrument of this category at; null: no choice made, or no category. */
export function skillLevel(levels: readonly number[] | null | undefined, cat: SoulShot | null): number | null {
  if (!levels || !cat) return null
  const i = SKILL_CATS.indexOf(cat)
  return i < 0 || typeof levels[i] !== 'number' ? null : levels[i]
}

/** Every level's numbers, by its index in DEX_LEVELS. One table for every instrument. */
export type SkillParams = { instruments: Record<string, InstrumentSkill> }
export const SKILL_LEVEL_KEYS: readonly string[] = SKILL_LEVELS.map((_, i) => String(i))
export const CODE_SKILLS: SkillParams = { instruments: Object.fromEntries(SKILL_LEVELS.map((k, i) => [String(i), { ...k }])) }

// the editor's fields (components/pigchicken/skills-panel.tsx), in order
export type SkillMeta = { key: keyof InstrumentSkill; label: string; min: number; max: number; step: number; unit: string }
export const SKILL_META: readonly { group: string; fields: readonly SkillMeta[] }[] = [
  { group: msg('Notas'), fields: [
    { key: 'rate', label: msg('Cadência'), min: 0.1, max: 3, step: 0.01, unit: '×' },
    { key: 'speed', label: msg('Velocidade'), min: 0.1, max: 3, step: 0.01, unit: '×' },
    { key: 'range', label: msg('Alcance'), min: 0.1, max: 3, step: 0.01, unit: '×' },
    { key: 'damage', label: msg('Dano'), min: 0, max: 3, step: 0.01, unit: '×' },
    { key: 'spread', label: msg('Espalhamento'), min: 0, max: 5, step: 0.01, unit: '×' },
    { key: 'reload', label: msg('Tempo de recarga'), min: 0.1, max: 4, step: 0.01, unit: '×' },
    { key: 'charge', label: msg('Tempo de carga'), min: 0.1, max: 4, step: 0.01, unit: '×' },
    { key: 'detune', label: msg('Desafinação'), min: 0, max: 2, step: 0.01, unit: msg('semitons') },
  ] },
  { group: msg('Golpe'), fields: [
    { key: 'meleeDamage', label: msg('Dano do golpe'), min: 0, max: 3, step: 0.01, unit: '×' },
    { key: 'meleeCool', label: msg('Espera entre golpes'), min: 0, max: 4, step: 0.01, unit: '×' },
    { key: 'meleeTime', label: msg('Duração do golpe'), min: 0.1, max: 4, step: 0.01, unit: '×' },
  ] },
]
const FIELDS = SKILL_META.flatMap(g => g.fields)

/** Every level's numbers read from a saved value: the base's where missing or broken, held to each field's limits. */
export function skillsOver(raw: unknown, base: SkillParams = CODE_SKILLS): SkillParams {
  const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const levels = obj(obj(raw).instruments)
  return { instruments: Object.fromEntries(SKILL_LEVEL_KEYS.map(k => {
    const from = obj(levels[k])
    return [k, Object.fromEntries(FIELDS.map(({ key, min, max }) => {
      const v = from[key]
      return [key, typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : base.instruments[k][key]]
    })) as InstrumentSkill]
  })) }
}

/** The instrument with a level's numbers (the same object when the level leaves them all as configured). */
export function skilledDef(d: ItemDef, level: number, skills: SkillParams = CODE_SKILLS): ItemDef {
  const k = skills.instruments[level]
  if (!k || FIELDS.every(f => f.key === 'detune' || k[f.key] === 1)) return d
  return {
    ...d,
    rate: d.rate * k.rate,
    speed: d.speed * k.speed,
    range: d.range * k.range,
    damage: d.damage * k.damage,
    explodeDamage: d.explodeDamage * k.damage,
    spreadBase: d.spreadBase * k.spread,
    spreadShot: d.spreadShot * k.spread,
    spreadMax: d.spreadMax * k.spread,
    reloadTime: d.reloadTime * k.reload,
    chargeTime: d.chargeTime * k.charge,
    meleeCooldown: d.meleeCooldown * k.meleeCool,
    meleeTime: d.meleeTime * k.meleeTime,
    meleeDamage: d.meleeDamage * k.meleeDamage,
  }
}

/**
 * How far out of tune it plays now (semitones): a slow wandering drift, different for each player (`seed`), up to the
 * level's detune. t: seconds.
 */
export function skillDetune(level: number | null, t: number, seed = 0, skills: SkillParams = CODE_SKILLS): number {
  const amp = level === null ? 0 : skills.instruments[level]?.detune ?? 0
  if (!amp) return 0
  const w = 0.55 * Math.sin(t * 2.3 + seed) + 0.3 * Math.sin(t * 5.7 + seed * 1.9) + 0.15 * Math.sin(t * 11.1 + seed * 3.1)
  return amp * w
}
