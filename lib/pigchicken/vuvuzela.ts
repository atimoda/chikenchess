// Nota única and Desafinação de fábrica (the Vuvuzela; any instrument may turn them on in the Itens panel). Pure rules,
// no sound: the Pátio's combat (lib/pigchicken/combat.ts) plays them. docs/mechanics/patio/tubas.md
//   Nota única: every note is the zone's tonic, the first one from half an octave under the item's register centre
//     (60 + 12 × pitchOctave: B♭3 on a B♭ zone at octave 0, the real vuvuzela's note); the aim only says where the
//     note flies. A stance whose Registro is an octave higher plays it an octave up (the vuvuzela blown hard).
//   Desafinação de fábrica: each one of the item is born out of tune by a fraction of the item's number (cents), up or
//     down, and keeps it (Owned.tune: the fraction, -1..1, so changing the number in the panel changes it at once).

const pc = (n: number) => ((n % 12) + 12) % 12

/** The zone's tonic (`root`, any octave) in a register centred on `center` (a MIDI note): from center − 6 to center + 5. */
export const tonicNote = (root: number, center: number) => center - 6 + pc(root - (center - 6))

/** A new one's fraction of the Desafinação de fábrica: -1 … 1 (`r` a random number 0 … 1). */
export const factoryTune = (r: number = Math.random()) => Math.max(-1, Math.min(1, r * 2 - 1))

/** How far (semitones) one of the item is out of tune: its fraction × the item's Desafinação de fábrica (cents). */
export const tuneSemis = (fraction: number | undefined, outTune: number) => (outTune > 0 && fraction ? (fraction * outTune) / 100 : 0)
