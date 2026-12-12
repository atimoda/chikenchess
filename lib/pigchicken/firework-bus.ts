// Lightweight runtime queue so editor "Testar" buttons and sub-modules (soul-match, chess-table, mine-grid)
// can trigger fireworks or broadcast named game events to the active ParquinhoPlay loop without circular deps.
import type { FireworkConfig, FireworkTrigger } from './fireworks'

export type FireworkBurstRequest = {
  x: number
  y: number
  config: FireworkConfig
  accent?: string | readonly string[]
  delay?: number
  spreadX?: number
}

export type FireworkGameEvent = {
  trigger: Exclude<FireworkTrigger, 'hit'>
  accent?: string | readonly string[]
}

const bursts: FireworkBurstRequest[] = []
const events: FireworkGameEvent[] = []

export function queueFireworkBurst(req: FireworkBurstRequest) {
  if (bursts.length < 32) bursts.push(req)
}

export function emitFireworkEvent(trigger: Exclude<FireworkTrigger, 'hit'>, accent?: string | readonly string[]) {
  if (events.length < 32) events.push({ trigger, accent })
}

export function takeFireworkBursts(): FireworkBurstRequest[] {
  return bursts.length ? bursts.splice(0) : []
}

export function takeFireworkEvents(): FireworkGameEvent[] {
  return events.length ? events.splice(0) : []
}

export function clearFireworkBus() {
  bursts.length = 0
  events.length = 0
}
