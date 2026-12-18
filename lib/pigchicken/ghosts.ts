import { ITEM_IDS, isInventoryItem, type ItemId } from './items'
import { LOOK_ART } from '../chicken/look-art'
import { CHALK_TEXT_MAX, DEMO_ACTIONS, DEMO_IDS, TRAINING_DEMOS, isDemoId, isGhostId, type GhostId } from './chalkboard'

export const GHOST_NAME_MAX = 80
export const GHOST_STEPS_MAX = 96
export const GHOST_STEP_TIME = { min: 0.01, max: 20, initial: 0.5 }
export const GHOST_INPUT_MODES = ['press', 'release', 'tap'] as const
export const GHOST_ACTIONS = [...DEMO_ACTIONS, 'fire', 'melee', 'throw', 'reload'] as const
export type GhostAction = (typeof GHOST_ACTIONS)[number]
export const GHOST_ITEMS = ITEM_IDS.filter(isInventoryItem)
export type GhostInputMode = (typeof GHOST_INPUT_MODES)[number]
export type GhostInput = { action: GhostAction; mode: GhostInputMode }
export type GhostStep = { seconds: number; inputs: GhostInput[]; aim?: number }
export type GhostDefinition = {
  name: string
  breed: string
  item?: ItemId
  text: string
  face: 1 | -1
  waitForGround: boolean
  steps: GhostStep[]
}

// Absent entries follow the factory catalog. Null hides a factory ghost in this Pátio.
export type GhostCatalog = Partial<Record<GhostId, GhostDefinition | null>>
export const DEFAULT_GHOST_BREED = 'caipira'

export const newGhostStep = (): GhostStep => ({ seconds: GHOST_STEP_TIME.initial, inputs: [] })
export const newGhost = (): GhostDefinition => ({
  name: '', breed: DEFAULT_GHOST_BREED, text: '', face: 1, waitForGround: false, steps: [newGhostStep()],
})

const factory = Object.fromEntries(DEMO_IDS.map(id => {
  const demo = TRAINING_DEMOS[id]
  let held: string[] = []
  const steps = demo.steps.map(([seconds, keys]): GhostStep => {
    const next = keys.split('+')
    const inputs = DEMO_ACTIONS.flatMap((action): GhostInput[] => {
      if (held.includes(action) === next.includes(action)) return []
      return [{ action, mode: next.includes(action) ? 'press' : 'release' }]
    })
    held = next
    return { seconds, inputs }
  })
  return [id, { ...newGhost(), name: demo.label, text: demo.text, face: demo.face ?? 1, waitForGround: id === 'shocking', steps }]
})) as Record<(typeof DEMO_IDS)[number], GhostDefinition>

export function resolveGhost(catalog: GhostCatalog | undefined, id: GhostId | ''): GhostDefinition | undefined {
  if (!id) return
  const custom = catalog?.[id]
  return custom === undefined && isDemoId(id) ? factory[id] : custom ?? undefined
}

export function ghostIds(catalog?: GhostCatalog): GhostId[] {
  return [...DEMO_IDS.filter(id => catalog?.[id] !== null), ...Object.keys(catalog ?? {}).filter(isGhostId).filter(id => !isDemoId(id) && catalog?.[id])]
}

const record = (raw: unknown) => raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
const isAction = (raw: unknown): raw is GhostAction => GHOST_ACTIONS.some(action => action === raw)
const isInputMode = (raw: unknown): raw is GhostInputMode => GHOST_INPUT_MODES.some(mode => mode === raw)

// Convert the old platform checkbox into editable Up edges. Any manually held Up also remains held.
function migratePlatformUp(steps: GhostStep[]): GhostStep[] {
  const held = new Set<GhostAction>()
  let emittedUp = false
  return steps.map(step => {
    for (const { action, mode } of step.inputs) {
      if (mode === 'press') held.add(action)
      else held.delete(action)
    }
    const manualUp = step.inputs.find(input => input.action === 'up')
    const up = held.has('up') || (held.has('jump') && held.has('down'))
    const inputs = step.inputs.filter(input => input.action !== 'up')
    if (manualUp?.mode === 'tap' && !up) inputs.push(manualUp)
    else if (emittedUp !== up) inputs.push({ action: 'up', mode: up ? 'press' : 'release' })
    emittedUp = up
    return { ...step, inputs }
  })
}

export function normalizeGhost(raw: unknown): GhostDefinition | undefined {
  const ghost = record(raw)
  const name = typeof ghost.name === 'string' ? ghost.name.trim().slice(0, GHOST_NAME_MAX) : ''
  if (!name || !Array.isArray(ghost.steps) || !ghost.steps.length) return
  const steps = ghost.steps.slice(0, GHOST_STEPS_MAX).map((rawStep: unknown): GhostStep => {
    const step = record(rawStep)
    const seconds = typeof step.seconds === 'number' && Number.isFinite(step.seconds) ? step.seconds : GHOST_STEP_TIME.initial
    const inputs = new Map<GhostAction, GhostInput>()
    if (Array.isArray(step.inputs)) for (const rawInput of step.inputs) {
      const { action, mode } = record(rawInput)
      if (isAction(action) && isInputMode(mode)) inputs.set(action, { action, mode })
    }
    const aim = typeof step.aim === 'number' && Number.isFinite(step.aim) ? Math.round(Math.max(-180, Math.min(180, step.aim))) : undefined
    return { ...(aim === undefined ? {} : { aim }), seconds: Math.max(GHOST_STEP_TIME.min, Math.min(GHOST_STEP_TIME.max, seconds)), inputs: [...inputs.values()] }
  })
  const item = GHOST_ITEMS.find(item => item === ghost.item)
  return {
    name,
    breed: LOOK_ART.BREEDS.find(breed => breed.id === ghost.breed)?.id ?? DEFAULT_GHOST_BREED,
    ...(item ? { item } : {}),
    text: typeof ghost.text === 'string' ? ghost.text.slice(0, CHALK_TEXT_MAX) : '',
    face: ghost.face === -1 ? -1 : 1,
    waitForGround: ghost.waitForGround === true,
    steps: ghost.platformUp === true ? migratePlatformUp(steps) : steps,
  }
}

export function normalizeGhostCatalog(raw: unknown): GhostCatalog | undefined {
  const catalog: GhostCatalog = {}
  for (const [id, value] of Object.entries(record(raw))) {
    if (!isGhostId(id)) continue
    if (value === null && isDemoId(id)) catalog[id] = null
    else {
      const ghost = normalizeGhost(value)
      if (ghost) catalog[id] = ghost
    }
  }
  return Object.keys(catalog).length ? catalog : undefined
}

export type GhostHeld = Partial<Record<GhostAction, true>>

// Every step reaches the engine even when several boundaries fit in a slow frame. A tap guarantees its own rising
// and falling edges, including after a held bind or before another press. Other held binds stay down across steps.
export function createGhostPlayback(ghost: GhostDefinition) {
  const total = ghost.steps.reduce((sum, step) => sum + step.seconds, 0)
  let elapsed: number, index: number, end: number, ready: boolean, done: boolean
  let afterStep: number
  let aim: number | undefined
  let held: GhostHeld, taps: GhostHeld, tapPhase: '' | 'press' | 'release'
  const reset = () => {
    elapsed = 0; index = -1; end = 0; afterStep = total; ready = !ghost.waitForGround; done = false
    held = {}; taps = {}; tapPhase = ''; aim = undefined
  }
  reset()

  return {
    reset,
    get elapsed() { return elapsed },
    get remaining() { return afterStep + Math.max(0, end - elapsed) },
    get aim() { return aim },
    get done() { return done },
    total,
    advance(dt: number, grounded: boolean): GhostHeld {
      if (done) { elapsed += dt; return {} }
      if (!ready && !grounded) return {}
      ready = true
      let actions = held
      if (tapPhase === 'press') {
        actions = { ...held, ...taps }
        tapPhase = 'release'
      } else if (tapPhase === 'release') {
        tapPhase = ''
      } else if (elapsed >= end) {
        const step = ghost.steps[++index]
        if (!step) { done = true; elapsed += dt; return {} }
        aim = step.aim
        end = Math.max(end, elapsed - dt) + step.seconds
        afterStep = Math.max(0, afterStep - step.seconds)
        taps = {}
        let mustRelease = false
        for (const { action, mode } of step.inputs) {
          if (mode === 'press') held[action] = true
          else {
            if (mode === 'tap') {
              taps[action] = true
              mustRelease ||= !!held[action]
            }
            delete held[action]
          }
        }
        if (Object.keys(taps).length) {
          tapPhase = mustRelease ? 'press' : 'release'
          if (!mustRelease) actions = { ...held, ...taps }
        }
      }
      elapsed += dt
      return { ...actions }
    },
  }
}
