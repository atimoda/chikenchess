// Balalaika: Bordão and Tremolo de rasgueado, pure rules (no sound, no drawing). The Pátio's combat
// (lib/pigchicken/combat.ts) plays them; regras em docs/mechanics/patio/balalaika.md.
//   Bordão (ItemDef.drone): a strummed chord is the aim's note (the melody, on the top string) and the other strings
//   open on the zone's fifth, all on the same note (the balalaika's two strings tuned alike), in the octave under the
//   instrument's centre. How many strings sound is the item's Notas simultâneas (pellets): 1 only the melody.
//   Tremolo de rasgueado (ItemDef.strumRoll): Atirar held strums again at the arpeggiator's speed (Velocidade do arpejo),
//   down and up by turns: down plays the open strings first and the melody last, up the other way round.

const pc = (n: number) => ((Math.round(n) % 12) + 12) % 12

/** The open strings' note: the zone's fifth (root + 7) in the octave under the item's centre (C4 to B4 for octave 1). */
export function droneNote(root: number, octave: number): number {
  const low = 60 + 12 * Math.round(octave) - 12
  return low + pc(root + 7 - low)
}

/** A strum's notes in the order they sound: `n` strings, the melody and n − 1 open strings on the drone; up reverses it. */
export function droneStrum(melody: number, drone: number, n: number, up = false): number[] {
  const k = Math.max(1, Math.round(n))
  const down = [...Array.from({ length: k - 1 }, () => drone), melody]
  return up ? down.reverse() : down
}
