// What the hats, helmets and glasses do when a shot hits the head, set in Vestiário → Boneco → Cabeça and shared by
// everyone who plays. Rules: docs/mechanics/patio/headshot.md.
import { msg } from '../i18n'

export const HEAD_GEAR = {
  helmetHits: { label: msg('Tiros que aguenta'), max: 10, initial: 3 },
  helmetShield: { label: msg('Protege do dano'), max: 100, initial: 100 },
  hatHits: { label: msg('Tiros que aguenta'), max: 10, initial: 1 },
  hatShield: { label: msg('Protege do dano'), max: 100, initial: 100 },
  glassesHits: { label: msg('Tiros que aguenta'), max: 10, initial: 1 },
  glassesShield: { label: msg('Protege do dano'), max: 100, initial: 0 },
  groundSeconds: { label: msg('Quebrado no chão'), max: 300, initial: 20 },
  backSeconds: { label: msg('Volta para a cabeça'), max: 300, initial: 30 },
  // 0: against the shot, towards who fired; 1: along with it
  flyWith: { label: msg('Voa no sentido do tiro'), max: 1, initial: 0 },
}
export type HeadGearSettings = Record<keyof typeof HEAD_GEAR, number>
export type GearKind = 'helmet' | 'hat' | 'glasses'
export const GEAR_KIND_LABEL: Record<GearKind, string> = { helmet: msg('Capacetes'), hat: msg('Chapéus e bonés'), glasses: msg('Óculos') }

export function normalizeHeadGear(raw?: unknown): HeadGearSettings {
  const src = raw as Partial<HeadGearSettings> | null | undefined
  const out = {} as HeadGearSettings
  for (const key of Object.keys(HEAD_GEAR) as (keyof HeadGearSettings)[]) {
    const n = src?.[key], { max, initial } = HEAD_GEAR[key]
    out[key] = typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : initial
  }
  return out
}
/** How many shots it takes (0: shots go through it, as if it were not there). */
export const gearHits = (s: HeadGearSettings, kind: GearKind) => s[`${kind}Hits`]
/** The share of the damage it takes for her (0 to 1). */
export const gearShield = (s: HeadGearSettings, kind: GearKind) => s[`${kind}Shield`] / 100
