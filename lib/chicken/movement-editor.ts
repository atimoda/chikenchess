// The Vestiário and Personagem edit the same draft. A shared setting (e.g. step time)
// appears in each movement that uses it, with just one stored value and one reset.
import { msg } from '../i18n'
import type { FrameClass } from './body-frame'
import type { ChickenConfig } from './config'
import { CHICKEN_PARAM_META, type ChickenParamKey, type ChickenParamMeta } from './param-meta'
import { isClassBool, isClassCount } from './species'

export type AnimalClass = Exclude<FrameClass, 'hum'>
export const MOVEMENT_SPECIES = { chi: 'chicken', pig: 'pig', ken: 'fox', baby: 'chick' } as const
const legs = ['legBend', 'femurAngle', 'femurSwing'] as const
const step = ['stepTime', 'stepGap', 'foldPortion', 'foldAnkle', 'reachAngle', 'toeCurl', ...legs] as const
const walk = [...step, 'bodyBob', 'bodyRock', 'bodySway'] as const
const head = ['headLead', 'headLag', 'headSnapTime'] as const
const jump = ['jumpHeight', 'gravity', 'jumpPush', 'jumpFlaps', 'jumpFlapRate'] as const
const air = ['airSpeed', 'airControl', 'terminalVelocity'] as const
const brood = ['broodDepth', 'broodSpeed', 'broodEyeDelay', 'broodStandOnMove'] as const
const move = (label: string, ...keys: ChickenParamKey[]) => ({ label, keys })

export const BODY_MOVES = {
  walk: move(msg('Caminhada'), 'walkSpeed', 'acceleration', 'deceleration', 'backpedal', ...walk, ...head),
  run: move(msg('Corrida'), 'runMultiplier', 'runBoost', 'runBoostTime', 'runHeadTilt', 'runLean', 'walkSpeed', 'acceleration', 'deceleration', ...walk),
  idle: move(msg('Parado'), 'idleMin', 'idleMax', 'blinkMin', 'blinkMax', ...legs),
  lookUp: move(msg('Olhar para cima')),
  crouch: move(msg('Agachar'), 'crouchDepth', 'standBoost', 'standBoostTime', ...legs),
  crouchWalk: move(msg('Agachado andando'), 'crouchSpeed', 'crouchSwing', 'crouchRunSpeed', 'crouchDepth', ...walk, ...head),
  slide: move(msg('Slide'), 'slideFriction', 'slideTurnBoost', 'slideMinSpeed', 'maxSpeed', 'crouchDepth', 'standBoost', 'standBoostTime'),
  brood: move(msg('Chocar'), ...brood, ...legs),
  broodWalk: move(msg('Andar chocando'), 'broodWalk', 'walkSpeed', ...brood, ...step),
  jump: move(msg('Pulo'), ...jump, ...air),
  airJump: move(msg('Pulo no ar'), 'airJumps', 'jumpDecay', 'stableJump', ...jump, ...air),
  superJump: move(msg('Super pulo'), 'superJump', 'crouchJumpBoost', 'crouchRunJumpBoost', 'crouchDepth', ...jump),
  broodJump: move(msg('Pulo chocando'), 'broodJumpBoost', 'wallBroodJumpBoost', 'broodJumpVerticalBoost', 'runBroodJumpBoost', 'crouchRunBroodJumpBoost', 'shockingGroundStop', 'shockingBodyDepth', 'shockingLegBend', 'broodDepth', 'broodJumpFlaps', 'jumpFlapRate', 'jumpHeight', 'gravity'),
  airBroodJump: move(msg('Pulo chocando no ar'), 'airBroodJumpBoost', 'airRunBroodJumpBoost', 'broodJumpVerticalBoost', 'shockingAirStop', 'shockingAirMaxMultiplier', 'shockingAirChargeTime', 'shockingAirAfterTimeMultiplier', 'shockingAirKneeBend', 'shockingAirFlapRate', 'broodJumpFlaps', 'airJumps'),
  fly: move(msg('Voo'), 'flyFallDivisor', 'flyUpFallAtten', 'flyDownFallAtten', 'flapRate', 'gravity', ...air),
  fastFall: move(msg('Queda rápida'), 'fastFall', 'fallSideSpeed', 'gravity', ...air),
  cling: move(msg('Agarrar'), 'clingEnabled', 'climbSpeed', 'clingTilt', 'clingTurnTime', 'clingBend', 'clingDropDamage', 'wallJump', ...walk, ...head),
  seat: move(msg('Sentado'), ...legs),
  held: move(msg('Arrastado'), 'heldFlapRate', 'toeCurl'),
  throw: move(msg('Arremesso'), 'throwEnabled', 'throwPoseAngle', 'throwPoseSpeed', 'throwGroundStop', 'throwAirStop'),
  push: move(msg('Empurrão'), 'knockbackTaken', 'weight', 'gravity', 'deceleration'),
}
export type BodyMove = keyof typeof BODY_MOVES
export const MOVE_IDS = Object.keys(BODY_MOVES) as BodyMove[]
const meta = new Map(CHICKEN_PARAM_META.map(m => [m.key, m]))
export const movementFields = (id: BodyMove): ChickenParamMeta[] => BODY_MOVES[id].keys.map(key => meta.get(key)!)

export function movementValue(c: ChickenConfig, cls: AnimalClass, key: ChickenParamKey) {
  const species = MOVEMENT_SPECIES[cls]
  if (species === 'chicken' || key === 'broodStandOnMove') return c.params[key]
  const tuning = c.classes[species]
  if (isClassBool(key)) return tuning[key]
  return isClassCount(key) ? tuning[key] : tuning.factors[key as keyof typeof tuning.factors]
}

export function setMovementValue(c: ChickenConfig, cls: AnimalClass, key: ChickenParamKey, value: number | boolean) {
  const species = MOVEMENT_SPECIES[cls]
  if (key === 'broodStandOnMove') { c.params.broodStandOnMove = !!value; return }
  if (isClassBool(key)) {
    if (species === 'chicken') c.params[key] = !!value
    else c.classes[species][key] = !!value
    return
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return
  if (species === 'chicken') { (c.params as Record<string, unknown>)[key] = value; return }
  const tuning = c.classes[species]
  if (isClassCount(key)) tuning[key] = value
  else tuning.factors[key as keyof typeof tuning.factors] = value
}
