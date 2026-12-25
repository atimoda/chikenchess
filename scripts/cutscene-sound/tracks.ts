// The soundtracks there are, for render.mjs.
import { delivery } from './delivery'
import { desk, type Desk } from './desk'
import { RECORDINGS } from './orchestra'
import { VOICE_RECORDINGS } from './voices'

export type Track = {
  /** the file it goes to */
  file: string
  /** the story's seconds, and those that go on after its end */
  seconds: number
  write: (d: Desk) => void
  /** how loud each part is, along the story */
  levels?: Parameters<Desk['done']>[0]
}
export const TRACKS: Record<string, Track> = { delivery }
export const FILES = [...RECORDINGS, ...VOICE_RECORDINGS]
export { RATE } from './desk'
export { SOUND } from '../../lib/cutscene/timeline'
export function render(name: string, from: number, to: number, samples: ReadonlyMap<string, Float32Array>) {
  const track = TRACKS[name], early = Math.min(from, 3), d = desk(from - early, Math.min(to, track.seconds), samples)
  track.write(d)
  // (a little before is written too, for what was already sounding)
  return [...d.done(track.levels)].map(([part, [l, r]]) => [part, l.subarray(Math.round(early * 48000)), r.subarray(Math.round(early * 48000))] as const)
}
