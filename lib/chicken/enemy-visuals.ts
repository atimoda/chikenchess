// Shared by the Boneco editor, the central character config and the Pátio simulation.
import { msg } from '../i18n'

export const ENEMY_VISUALS = {
  debrisSeconds: { label: msg('Peças do robô'), max: 300, initial: 30 },
  bodySeconds: { label: msg('Corpo do zumbi'), max: 300, initial: 15 },
  spray: { label: msg('Sangue a cada dano'), max: 200, initial: 100 },
  feathers: { label: msg('Penas a cada dano'), max: 200, initial: 100 },
  pool: { label: msg('Poça de sangue'), max: 200, initial: 100 },
}
export type EnemyVisuals = Record<keyof typeof ENEMY_VISUALS, number>

export function normalizeEnemyVisuals(raw?: unknown): EnemyVisuals {
  const src = raw as Partial<EnemyVisuals> | null
  const out = {} as EnemyVisuals
  for (const key of Object.keys(ENEMY_VISUALS) as (keyof EnemyVisuals)[]) {
    const n = src?.[key], { max, initial } = ENEMY_VISUALS[key]
    out[key] = typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : initial
  }
  return out
}
