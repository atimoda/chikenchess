// The Jogos musicais of the Pátio (the element `lesson`): one element, many games. Each game is a LessonGame (one file
// of this folder), and what they share is in core.ts: listen, play, miss, break, mend, win. What a game asks is written
// in plain numbers, so the same state goes over the network, is drawn and is tested for all of them.
// Rules: docs/mechanics/patio/lessons.md.
import type { DrumRow, KitId } from '../beat-kits'
import type { Drum, VoiceId } from '../synth'
import type { WinEvent } from '../win-event'

export const LESSON_IDS = ['clave', 'chords', 'staff', 'blues', 'timbre', 'poly', 'contour', 'tuning', 'interval', 'dynamics', 'meter', 'scale', 'hocket'] as const
export type LessonId = (typeof LESSON_IDS)[number]

// ---------- what the Modo editor sets ----------
export type LessonValue = number | string | boolean
export type LessonValues = Record<string, LessonValue>
/** Where a field shows in the panel: with the game's numbers, under Música or under Ajuda. */
export type FieldGroup = 'game' | 'music' | 'help'
type FieldBase = { key: string; label: string; hint?: string; group?: FieldGroup; when?: (v: LessonValues) => boolean }
export type LessonField = FieldBase & (
  | { kind: 'range'; min: number; max: number; step?: number; value: number; unit?: 's' | 'bpm' | '%' | 'cents'; zero?: string }
  | { kind: 'check'; value: boolean }
  | { kind: 'select'; options: Record<string, string>; value: string }
  // a row of `steps` boxes, the ones marked kept as the bits of a number
  | { kind: 'steps'; steps: number; value: number })
export type LessonParams = { game: LessonId; v: LessonValues; clear: WinEvent; win: WinEvent }

// ---------- what sounds ----------
/** v: a voice of the game's synth; vox: a sung sample; kit: a row of a zone's kit; drum: the synth's own drums.
 *  after: s it waits, in what a press plays (a press may answer with a whole phrase). */
export type Sound = { after?: number } & (
  | { v: VoiceId; m: number; d?: number; g?: number }
  | { vox: 'aah' | 'ooh' | 'doo' | 'bom'; m: number; g?: number }
  | { kit: KitId; row: DrumRow; g?: number }
  | { drum: Drum; g?: number })
/** Something that sounds and lights up at a moment: `i` is what lights (a target, a lamp: the game's own number). */
export type Cue = { at: number; i?: number; s?: Sound | readonly Sound[] }
/** A note that goes on: its pitch may move (midi with decimals). */
export type Drone = { v: VoiceId; m: number; g: number }

// ---------- what is pressed ----------
/** A target: its box round its middle, in px of the element. from: where she has to stand for Usar (its middle, without
 *  it). hold: it is held: `charge` gains strength while it is, `slide` follows the pointer between l and r, `swell` is a game
 *  in time told when it is taken (pressed as i) and when it is let go (pressed as i + 1). */
export type Spot = { i: number; x: number; y: number; w: number; h: number; round?: boolean; from?: number; hold?: 'charge' | 'slide' | 'swell'; l?: number; r?: number }

// ---------- the state ----------
// idle: nobody has come · show: the round is played for them · play: they answer · clear: the round done · broken: too
// many mistakes · mend: all goes back · won: over
export const LESSON_PHASES = ['idle', 'show', 'play', 'clear', 'broken', 'mend', 'won'] as const
export type LessonPhase = (typeof LESSON_PHASES)[number]
export type LessonState = {
  phase: LessonPhase
  t: number // s in this phase
  seed: number; round: number; misses: number
  people: number // players near when the round began
  at: number[] // how far the round is, in the game's own numbers
  // looks and sound, each browser's own: s since the last mistake and what it was on, since the question was played
  // again, since each target sounded; and what is held now
  missT: number; missI: number; hintT: number
  rang: Map<number, { t: number; x: number }>
  hold: { i: number; x: number; t: number; good: number } | null
  // what was right and what was wrong a moment ago, by the place that shows it (LessonGame.mark): s since
  marks: Map<number, { t: number; good: boolean }>
  early: { i: number; x: number } | null // a press a hair before the answer begins: it is judged when it does
  quiet: number // s without a press in this round
  away: number // s with nobody near
}
/** What a game's functions get: the values set, the round's question and the state. lit: the round still has its help. */
export type Ctx = { v: LessonValues; q: readonly number[]; s: LessonState; lit: boolean }

/** ok: right, the round goes on · done: right, and it is over · soft: not right, but it costs nothing · miss ·
 *  last: a mistake, and the round is over with it · none: it does not count */
export type Verdict = 'ok' | 'done' | 'soft' | 'miss' | 'last' | 'none'

export type LessonGame = {
  id: LessonId
  label: string // its card in the palette
  size: { w: number; h: number }
  /** px it writes over itself, that the view leaves room for */
  above?: number
  /** where the prize comes out and the button shows */
  hub: { x: number; y: number }
  /** its own fields; the common ones (core.ts) take their first value from `base` */
  fields: readonly LessonField[]
  base: { rounds: number; maxRounds: number; misses: number; missesIn?: 'game' | 'round'; lights: number; again?: number }
  /** the rounds, when the game's own values say how many */
  rounds?(v: LessonValues): number
  /** the round's question, always the same from the same rand */
  question(v: LessonValues, round: number, rand: () => number): number[]
  start?(c: Ctx): number[]
  /** what listening plays, and how long it is (0: the round starts at once) */
  demo(c: Ctx): readonly Cue[]
  demoTime(c: Ctx): number
  /** it asks one thing after another: what listening plays is heard again after each answer */
  ask?: boolean
  /** a game in time: what plays under the answer, one lap after another */
  loop?(c: Ctx, lap: number): { time: number; cues: readonly Cue[] }
  spots(c: Ctx): readonly Spot[]
  /** a target is pressed. x: when (a game in time), how strong or where (a held one). Moves c.s.at */
  press(c: Ctx, i: number, x: number): Verdict
  /** a game in time, each frame: what went by without a press. grace: s to wait for a press that comes over the net */
  tick?(c: Ctx, grace: number): Verdict
  /** the place (the game's own number) that shows whether a press was right. i: -1, one that never came */
  mark?(c: Ctx, i: number, x: number, good: boolean): number
  /** the target the Baquetas play from anywhere by the game (lib/pigchicken/sticks.ts) */
  sticks?: number
  sound(c: Ctx, i: number, x: number): readonly Sound[]
  /** the notes that go on now */
  drones?(c: Ctx): readonly Drone[]
  /** a slide: how far it is from right (0: right on it), where up to 1 counts as right */
  off?(c: Ctx, x: number): number
  /** s of the slide held right (or, on a charge, to reach the full strength) */
  holdTime?(v: LessonValues): number
  reward(c: Ctx): readonly Cue[]
  rewardTime(c: Ctx): number
  finale(c: Ctx): readonly Cue[]
  /** the next right press, for the tests: x and the time to press at (games in time) */
  solve(c: Ctx): { i: number; x: number; at?: number } | null
  /** the notes a real instrument may answer with: the target of a note played near */
  hear?(c: Ctx, voice: VoiceId, midi: number): number
}
