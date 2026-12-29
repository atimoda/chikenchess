// O rio que treme (Nova Orleans 1953): a boat holds a note. She holds hers and moves the slide: while the two are not
// the same they beat against each other, and the river shows it as waves. Still water: in tune. Letting go of the slide
// with the river shaking takes a plank off the pier.
import { msg } from '../../i18n'
import type { VoiceId } from '../synth'
import { note, pick } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

export const SLIDE = { l: 360, r: 980, y: 505 }
/** px along the slide for a place on it from 0 to 1. */
export const slideX = (x: number) => SLIDE.l + x * (SLIDE.r - SLIDE.l)
const NOTES = [53, 55, 57, 58, 60, 62]
// q: [the boat's note, where on the slide it is, 0 to 1000]
/** Cents from the boat's note. */
export const centsOff = (c: Ctx, x: number) => (c.q[1] / 1000 - x) * (c.v.span as number) * 100
/** How many times a second the two notes beat. */
export const beatsOf = (c: Ctx, x: number) => { const hz = 440 * 2 ** ((c.q[0] - 69) / 12); return Math.abs(hz * 2 ** (centsOff(c, x) / 1200) - hz) }
export const tuning: LessonGame = {
  id: 'tuning', label: msg('O rio que treme'), size: { w: 1300, h: 580 }, hub: { x: 650, y: 200 },
  base: { rounds: 5, maxRounds: 10, misses: 5, lights: 3 },
  fields: [
    { kind: 'range', key: 'near', label: msg('Quão perto precisa chegar'), hint: msg('Um semitom tem 100. Quanto menor, mais exato.'), min: 4, max: 50, value: 14, unit: 'cents' },
    { kind: 'range', key: 'keep', label: msg('Tempo segurando afinado'), min: 0.3, max: 4, step: 0.1, value: 1.2, unit: 's' },
    { kind: 'range', key: 'span', label: msg('Tamanho da vara'), hint: msg('Quantos semitons cabem nela: quanto mais, mais sensível.'), group: 'music', min: 2, max: 12, value: 4 },
    { kind: 'select', key: 'voice', label: msg('Som das notas'), group: 'music', value: 'trombone', options: { trombone: msg('Trombone'), flute: msg('Flauta'), hum: msg('Coro (zumbi)'), chip: msg('Chip (alien)') } },
  ],
  question: (_, __, rand) => [NOTES[pick(rand, NOTES.length)], 180 + pick(rand, 640)],
  start: () => [0],
  demo: () => [],
  demoTime: () => 1.6,
  spots: () => [{ i: 0, x: (SLIDE.l + SLIDE.r) / 2, y: SLIDE.y, w: SLIDE.r - SLIDE.l + 90, h: 130, hold: 'slide', l: SLIDE.l, r: SLIDE.r }],
  press: (c, _, x) => Math.abs(centsOff(c, x)) <= (c.v.near as number) * 1.05 ? 'done' : 'miss',
  off: (c, x) => Math.abs(centsOff(c, x)) / (c.v.near as number),
  holdTime: v => v.keep as number,
  sound: () => [],
  drones: c => {
    if (c.s.phase !== 'show' && c.s.phase !== 'play') return []
    const v = c.v.voice as VoiceId, out = [{ v, m: c.q[0], g: 0.42 }]
    if (c.s.hold) out.push({ v, m: c.q[0] + centsOff(c, c.s.hold.x) / 100, g: 0.42 })
    return out
  },
  reward: c => [0, 4, 7, 12].map((d, k) => ({ at: 0.1 * k, s: note(c.v.voice as VoiceId, c.q[0] + d, 1 - k * 0.1, 0.5) })),
  rewardTime: () => 1.4,
  finale: () => PARADE,
  solve: c => ({ i: 0, x: c.q[1] / 1000 }),
}
// a second line coming down the street
const PARADE: Cue[] = (() => {
  const b = 0.27, tune = [[65, 2], [67, 1], [69, 3], [65, 2], [69, 1], [72, 3], [74, 2], [72, 1], [69, 2], [65, 1], [67, 6]], out: Cue[] = []
  let t = 0
  for (const [m, d] of tune) { out.push({ at: t * b, s: [note('trombone', m - 12, d * b * 0.9, 0.5), note('trumpet', m, d * b * 0.8, 0.4)] }); t += d }
  for (let k = 0; k < t; k++) out.push({ at: k * b, s: { kit: 'acoustic', row: k % 3 === 0 ? 'kick' : 'snare', g: k % 3 === 0 ? 0.7 : 0.35 } })
  return out
})()
