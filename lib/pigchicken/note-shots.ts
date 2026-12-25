// (Notas de defesa are the aliens' notes, sent back by a weapon or not; notas de ataque, what an instrument plays: the
// notes it fires, the ones it rebates and the ones let out of a ball.)
// Note shots (tiros-nota): little balls of light a note spawner (an alien) fires so they reach her at the moment the
// song wants that note. Any melee blow rebates them (its sector during the golpe and the continuação); the peck
// cancels them; one that reaches her (or is late) is a missed note. A rebated one that meets another sticks to it in a
// ball that grows (lib/pigchicken/note-fuse.ts); a physical shot releases a ball's notes or cancels a single note. The rebate is judged against the arrival time,
// with the temple's windows. Combat keeps them (they work in every mode); the song decides what they play.

import type { NoteOut, RebateRule, Transform } from './transforms'
import type { Drum, VoiceId } from './synth'
import type { ScaleId } from './music'

export type NoteGrade = 'perfect' | 'good' | 'fora'
// the temple's rhythm windows (s): the same PERFEITO / BOM
export const NOTE_PERFECT = 0.07, NOTE_GOOD = 0.14
// how late a note can be and still be rebated before it counts as missed (s)
export const NOTE_LATE = 0.3
// how long a rebated note flies before it fades (s), and its speed (px/s, at least)
export const REBATE_LIFE = 1.6, REBATE_SPEED = 620
// the pace of every note an alien or a bird fires at her: its Velocidade (catalogue, song, bird) times this (18/12:
// a third slower than before). It still arrives on its beat: it only leaves earlier and flies longer
export const SHOT_PACE = 0.67
/** The speed (px/s) a note fired at this Velocidade flies at. */
export const shotPace = (speed: number) => speed * SHOT_PACE
// the harmony a rebated note adds to an alien it hits, as a share of its life
export const REBATE_HARMONY = 0.5

export type NoteShot = {
  id: number
  x: number; y: number; vx: number; vy: number
  midi: number // the note sequenced
  color: string
  size: number // radius (px)
  glow: number // 0..1
  arriveAt: number // conductor time (s) when it should reach her
  solo?: boolean // sent back by the Refrão (lib/pigchicken/groove.ts): it flies through the other notes, to the enemy
  state: 'incoming' | 'rebated' | 'missed' | 'fused'
  t: number // s in its current state (a fused ball: since the last one it swallowed)
  source: string // who fired it (the stage, an alien kind…)
  rule?: RebateRule // whose transformations count when it is rebated (default: the taco's, then the ambience's)
  // from its alien's variation: how long its trail is (0..1), the scale its rebate fits (instead of the song's), a
  // drum a rebate plays instead of a note and the voice a rebate plays when no instrument is in hand (Timbre do rebate)
  trail?: number; scale?: ScaleId; drum?: Drum; timbre?: VoiceId
  grade?: NoteGrade
  // once rebated: the chain and voice of the item that hit it (a surface that delegates to the taco plays them) and
  // how many times it bounced off "Rebate notas" surfaces
  chain?: Transform[]; voice?: VoiceId; bounces?: number
  by?: string // the player who rebated it
  attack?: boolean // a nota de ataque: an instrument sent it back, playing it, or it came out of a ball
  soured?: number[] // still the alien's: the zombies (their ids) it already went through, taking their harmony
  // a fused ball (lib/pigchicken/note-fuse.ts): the notes it keeps, in the order they came; the ball it swallowed
  // last (where it was from the centre, its radius and colour) and the way that one came in, for the jelly
  parts?: FusedNote[]; gulp?: { dx: number; dy: number; r: number; color: string }; squash?: number
  freed?: boolean // let out of a ball or a shot that was popped: it flies like a rebated one and never fuses again
}
// a note kept inside a fused ball: what it takes to let it out again as it was
export type FusedNote = Pick<NoteShot, 'midi' | 'color' | 'size' | 'glow' | 'source' | 'rule' | 'trail' | 'scale' | 'drum' | 'timbre' | 'chain' | 'voice' | 'attack'>
export type NoteShotEvent =
  | { kind: 'rebate'; shot: NoteShot; grade: NoteGrade; off: number; player: string; midi: number; notes: NoteOut[] }
  | { kind: 'miss'; shot: NoteShot }
  | { kind: 'damage'; shot: NoteShot }
  | { kind: 'parry'; shot: NoteShot; player: string }
  | { kind: 'bounce'; shot: NoteShot; midi: number; notes: NoteOut[] }
  // one note shot stuck to another (shot is gone, into is the ball); a physical shot or blast popped one (its notes)
  | { kind: 'fuse'; shot: NoteShot; into: NoteShot }
  | { kind: 'pop'; shot: NoteShot; player: string; notes: NoteOut[] }

export function judgeNote(off: number): NoteGrade {
  const a = Math.abs(off)
  return a <= NOTE_PERFECT ? 'perfect' : a <= NOTE_GOOD ? 'good' : 'fora'
}

// is a point inside a blow's sector (centre, aim, arc and reach), with the note's radius
export function inSector(ox: number, oy: number, angle: number, arc: number, reach: number, x: number, y: number, r: number) {
  const dx = x - ox, dy = y - oy, dist = Math.hypot(dx, dy)
  if (dist > reach + r) return false
  if (dist < 20 + r || arc >= Math.PI * 2 - 1e-6) return true
  let diff = Math.atan2(dy, dx) - angle
  diff = Math.atan2(Math.sin(diff), Math.cos(diff))
  return Math.abs(diff) <= arc / 2
}

// the velocity that takes a note from (x, y) to (tx, ty) in `secs`, never slower than `min` px/s
export function aimShot(x: number, y: number, tx: number, ty: number, secs: number, min = 60) {
  const dx = tx - x, dy = ty - y, dist = Math.hypot(dx, dy) || 1
  const speed = Math.max(min, dist / Math.max(0.05, secs))
  return { vx: dx / dist * speed, vy: dy / dist * speed }
}
