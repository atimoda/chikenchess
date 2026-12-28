// Galope (ItemDef.gallop, docs/mechanics/patio/electric-bass.md): with Atirar held an instrument plays an eighth and two
// sixteenths on each beat of the zone's music, each note as short as the way to the next. Pure rules; combat's stepArp
// plays it.
const HITS = [0, 0.5, 0.75]
const EPS = 1e-9
/** The first note of the gallop after a beat (in beats of the song). */
export function nextGallop(beat: number) {
  const bar = Math.floor(beat + EPS), at = beat - bar
  return bar + (HITS.find(h => h > at + EPS) ?? 1)
}
/** The note after a press at `beat`: at least half a sixteenth later (the press may be pulled to the next sixteenth). */
export const gallopAfter = (beat: number) => nextGallop(beat + 0.125)
/** How long (beats) the note that sounds at a beat may be: most of the way to the next, so the three stay apart. */
export const gallopLength = (beat: number) => (gallopAfter(beat) - beat) * 0.85
