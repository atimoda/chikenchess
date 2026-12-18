import type { ChickenEngine } from '../chicken/engine'
import { GHOST_ACTIONS, GHOST_STEPS_MAX, GHOST_STEP_TIME, type GhostDefinition, type GhostHeld, type GhostStep } from './ghosts'

export function createGhostRecorder() {
  const steps: GhostStep[] = []
  let held: GhostHeld = {}
  let aim: number | undefined
  let seconds = 0
  let finished = false
  let inputs: GhostStep['inputs'] = []
  const push = () => {
    if (seconds <= 0 || steps.length >= GHOST_STEPS_MAX) return
    steps.push({ seconds: Math.max(GHOST_STEP_TIME.min, Math.min(GHOST_STEP_TIME.max, Math.round(seconds * 1000) / 1000)), inputs, ...(aim === undefined ? {} : { aim }) })
  }
  return {
    sample(dt: number, next: GhostHeld, angle?: number) {
      if (finished) return true
      const edges = GHOST_ACTIONS.flatMap((action): GhostStep['inputs'] =>
        !!held[action] === !!next[action] ? [] : [{ action, mode: next[action] ? 'press' : 'release' }])
      const turn = angle !== undefined && aim !== undefined ? Math.abs(((angle - aim + 540) % 360) - 180) : 0
      if (edges.length || (angle === undefined) !== (aim === undefined) || (seconds >= 0.12 && turn >= 12) || seconds + dt > GHOST_STEP_TIME.max) {
        push()
        seconds = 0
        inputs = edges
        held = next
        aim = angle
      }
      seconds += dt
      return steps.length >= GHOST_STEPS_MAX
    },
    finish(): GhostStep[] {
      if (!finished) push()
      finished = true
      return steps
    },
  }
}

export type GhostSessionMode = "record" | "test"
export type GhostSession = {
  mode: GhostSessionMode
  engine?: ChickenEngine
  sourceId: string
  definition: GhostDefinition
  recorder?: ReturnType<typeof createGhostRecorder>
  pointer?: { x: number; y: number }
  pointerButtons: GhostHeld
  pointerTaps: GhostHeld
  finish: (keep: boolean) => void
}
export type StartGhostSession = (sourceId: string, ghost: GhostDefinition, mode: GhostSessionMode, done: (steps: GhostStep[]) => void) => boolean
