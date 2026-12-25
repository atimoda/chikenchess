// The cutscene that opens a phase of the campaign: it plays when the player goes to the phase's playground from its
// city's card, once per browser (seen or skipped). Without one here, the playground opens straight away.
// (only light data: the globe loads this file; the cutscene itself comes when it is about to play)
import type { Cutscene } from './timeline'

type Load = () => Promise<Cutscene<unknown>>
export const PHASE_CUTSCENES: Readonly<Record<string, Load>> = {
  // Dortmund 1966
  '5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013': () => import('./delivery').then(m => m.delivery as Cutscene<unknown>),
}
const key = (patioId: string) => `chickenchess-cutscene:${patioId}`
/** The cutscene to play before this playground, or null when it has none or it was already seen here. */
export function pendingCutscene(patioId: string): Load | null {
  if (!Object.hasOwn(PHASE_CUTSCENES, patioId)) return null
  try { if (window.localStorage.getItem(key(patioId))) return null } catch { /* storage unavailable: it plays */ }
  return PHASE_CUTSCENES[patioId]
}
export function markCutsceneSeen(patioId: string) {
  try { window.localStorage.setItem(key(patioId), '1') } catch { /* storage unavailable */ }
}
