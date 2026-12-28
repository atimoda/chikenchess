// How a stance's numbers are written (Itens → Dinâmica pelo estado) and the debug line that says which of them are on
// right now (Ajustes → Debug). Texts only: no drawing, no combat state.
import { msg } from '../i18n'
import { intervalName, isIntervalKey } from './chord-intervals'
import { pickName, tuningName } from './guitar'
import { RING_UNUSED, chordTypeAt } from './guitar-ring'
import { arpBeatName, arpHolds, stanceParamMeta, type ItemDef } from './items'
import { STANCE_PARAM_LABELS, type Dynamic, type Stance, type StanceParam } from './stance-dynamics'

type Label = (text: string, values?: Record<string, string>) => string

// a number's name on an instrument (a projectile is a note, its damage is harmony)
export const stanceParamLabel = (k: StanceParam) => STANCE_PARAM_LABELS[k] ?? (k === 'damage' ? msg('Harmonia por nota') : stanceParamMeta(k).label)

/** A number's value as the panels write it. */
export function stanceValueLabel(k: StanceParam, v: number, t: Label): string {
  if (isIntervalKey(k)) return intervalName(v, t)
  if (k === 'chromatic') return v > 0 ? t('ligadas') : t('desligadas')
  if (k === 'slapPop' || k === 'palmMute' || k === 'gallop') return v > 0 ? t('ligado') : t('desligado')
  if (k === 'chordType') return t(chordTypeAt(v).label)
  if (k === 'tuning') return tuningName(v, t)
  if (k === 'pick') return v > 0 ? pickName(v, t).toLowerCase() : t('desligado')
  if (k === 'arpBeat') return arpBeatName(v, t).toLowerCase()
  const unit = stanceParamMeta(k).unit
  return unit === '°' ? `${v}°` : `${v}${unit ? ` ${t(unit)}` : ''}`
}

/**
 * What is changing the instrument she holds because of what her body is doing: the stance's numbers that differ from
 * the item's own (`d`: the item with no stance over it), its dynamic when it is not the one of standing still, and
 * what Correr and Agachar do to it by themselves. `mute`: the plunger (0 open … 1 shut), `valve`: the semitones the
 * valves lower the tube by, `toot`: the Didgeridoo's toot sounding, `ring`:
 * she plays on the Violão horizontal, whose chord is the Acorde and nothing else. Empty: the plain instrument.
 */
export function stanceModifiers(d: ItemDef, stance: Stance, now: { run: boolean; mute: number; valve: number; toot: boolean; dynamic: Dynamic | null; ring?: boolean }, t: Label): string[] {
  const rule = d.stances[stance], out = rule.set.filter(e => e.value !== d[e.key] && (now.ring ? !RING_UNUSED.includes(e.key) : e.key !== 'chordType')).map(e => `${t(stanceParamLabel(e.key))}: ${stanceValueLabel(e.key, e.value, t)}`)
  const pick = rule.set.find(e => e.key === 'pick')?.value ?? d.pick, notes = rule.set.find(e => e.key === 'pellets')?.value ?? d.pellets
  // (the Galope keeps its rhythm whatever Correr does)
  const gallops = (rule.set.find(e => e.key === 'gallop')?.value ?? d.gallop) > 0
  if (now.run && !gallops && (arpHolds(d) || d.strumRoll)) out.push(t('arpejo em dobro'))
  if (now.run && pick > 0 && notes > 1 && !now.ring) out.push(t('dedilhado em dobro'))
  if (now.mute > 0.5) out.push(t('surdina fechada'))
  if (now.valve > 0) out.push(t('válvula: {n} semitons abaixo', { n: String(now.valve) }))
  if (now.toot) out.push(t('Toot'))
  if (now.dynamic && now.dynamic !== d.stances.idle.dyn) out.push(t('Dinâmica: {nome}', { nome: now.dynamic }))
  return out
}
