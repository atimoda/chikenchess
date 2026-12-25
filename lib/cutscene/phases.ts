// The cutscene that opens a phase of the campaign: it plays each time the phase's playground opens, whichever way the
// player came (its city's card, a link, Playgrounds or a portal), and it can always be skipped. Without one here, the
// playground opens straight away.
// (only light data: the globe loads this file; the cutscene itself comes when it is about to play)
import type { Cutscene } from './timeline'

type Load = () => Promise<Cutscene<unknown>>
export const PHASE_CUTSCENES: Readonly<Record<string, Load>> = {
  // Dortmund 1966
  '5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013': () => import('./delivery').then(m => m.delivery as Cutscene<unknown>),
}
export const hasCutscene = (patioId: string | null | undefined): patioId is string => !!patioId && Object.hasOwn(PHASE_CUTSCENES, patioId)

// The phase whose cutscene has already played for the visit that is on: the page of the Pátio does not play it again.
let opened: string | null = null
// A phase opened from inside another Pátio: its cutscene plays before that Pátio is left.
let playing: { patioId: string; done: () => void } | null = null
const subs = new Set<() => void>()
const tell = () => subs.forEach(f => f())

export const phaseOpening = {
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  /** The cutscene the page of the Pátio has to play before opening this one, or null. */
  before: (patioId: string | null) => hasCutscene(patioId) && patioId !== opened ? patioId : null,
  playing: () => playing?.patioId ?? null,
  none: () => null,
  /** The cutscene of this phase was seen or skipped: its playground opens. */
  over(patioId: string) { opened = patioId; const p = playing; playing = null; tell(); p?.done() },
  /** Back on the globe: the next phase to open plays its cutscene. */
  leave() { opened = null },
  /** Plays the cutscene of this Pátio, if it has one, over the Pátio that is open now. */
  play: (patioId: string | null): Promise<void> => hasCutscene(patioId) && !playing
    ? new Promise(done => { playing = { patioId, done }; tell() }) : Promise.resolve(),
}
