// Escalas dos instrumentos: what turns an instrument's aim into notes. Each scale is a class with the same face
// (noteFor / walk / degreeOf / pool), so the combat asks the held instrument's current scale and never cares which
// one it is. An instrument lists the scales it can use (ItemDef.scales); the quick switch (mouse wheel, Próximo /
// Anterior) goes through them before going to the next item (lib/pigchicken/inventory.ts, `scaleStep`).
//
//   Escala primária: the leque as always: only how high the aim points counts, inside the zone's chord or scale
//     (the conductor, lib/pigchicken/music.ts).
//   Ciclo de quintas and Tensão e resolução: a round chart around her shoulder, cut into 12 sectors (30° each, the
//     first one centred straight up, going clockwise) and two rings. The aim's direction picks the sector and its
//     reach (0 at her … 1 at the chart's edge: the mouse's distance, or how far the stick is pushed) picks the ring:
//     below RING_SPLIT the inner ring (half a stick), from it on the outer one (the stick all the way out). Each
//     region holds a fixed chord (not the zone's), and its notes are that chord's, or its own scale's.
//   Espiral: the zone's own scale (the conductor's key and scale) over the instrument's register, one piece of a
//     spiral per note: from the outer edge (the lowest note) inward, going clockwise from straight up, one turn per
//     octave, so the same degree lines up turn after turn. The aim (direction and reach) picks the nearest piece;
//     `spiralDescending` (an item's checkbox) turns it around (the highest note outside).
//   Campo harmônico: the zone's key as a wheel of 7 houses, one per degree (I ii iii IV V vi vii° in a major key),
//     each with its triad. The wheel turns with the key: the I sits where the key's tonic is on the circle of fifths
//     (C straight up, G 30° clockwise, D 60°…), so another zone asks for another angle. Only the direction counts.
//   Hangdrum: the top of a hang seen from above: the big low note in the middle (the ding, the zone's tonic) and one
//     or two rows of round notes around it (5 to 9 each), going up the zone's scale from the fifth in a zig-zag,
//     left and right, from the bottom to the top, like a real handpan. The aim's point (direction and reach) on a
//     note plays it clean; between the notes it is a slap (`isSlap`), a percussive hit that rings the nearest note.
//   Flauta tripla: a triple drone flute (three pipes blown together: a drone, the melody pipe with six holes and a
//     harmony pipe with three). How high the aim points picks the melody's hole, like the leque (the zone's tonic
//     with every hole closed at the bottom, the pentatonic up to an octave and a fifth at the top); its reach picks
//     how many pipes sound: near her only the melody, then the drone (the tonic) joins, then the harmony pipe (the
//     tonic, the third, the fourth or the fifth, the highest at least a minor third under the melody).
//   Marimbula: the wooden tongues of a thumb piano around her (5 to 17 of them, 9 by default), going up the zone's
//     scale from its tonic in a zig-zag like a kalimba's: the lowest and longest pointing straight down, then one on
//     each side, shorter and higher, up to the shortest and highest at the top. Only the aim's direction counts: it
//     picks the nearest tongue.
//   Registros (Chave de registro): the leque of one octave only (the zone's scale around the item's centre, so its
//     leaves are bigger), cut in bands by the aim's reach (2 or 3, the item's Faixas): near her the low register,
//     farther the registers the register key opens. Each band adds the item's jump to the one under it (Salto da 2ª
//     faixa, da 3ª), counted in degrees of the zone's scale so the note stays in key: a whole octave is as many
//     degrees as the scale has notes, the rest the nearest number of degrees (a fifth is 4 of 7, 3 of 5). The Fagote
//     and the Oboé jump an octave; the Clarinete, which overblows to its odd harmonics, an octave and a fifth, then a
//     sixth more. How high the aim points picks the note, like the leque.
//   Gaita: a ten-hole diatonic harmonica (Richter tuning, like a Hohner Special 20) tuned to the zone's tonic. How
//     high the aim points picks the hole (the lowest pointing down, like the leque); its reach picks the breath: far
//     from her (from the scale's Sopro a partir de) she blows, near she draws. Blowing plays the zone's tonic chord
//     (tonic, third and fifth, three holes an octave: 1 3 5 1 3 5 1 3 5 1); drawing the other notes of the zone's
//     scale, where the real harmonica has its draw notes (2 4 7 · 2 4 6 · 7 2 4 6: the nearest note of the scale that
//     is not in the chord). Several notes at once (Notas simultâneas) are neighbouring holes on the same breath; a
//     held draw note bends only down, a blow note not at all (slideWay); blowing pushes her back and spends breath,
//     drawing pulls her forward and gives it back (inhale).
//   Didgeridoo: one note, the drone (the zone's tonic in the tube's register), which Atirar held keeps without ever
//     starting it again; the aim only shapes it (lib/pigchicken/didgeridoo.ts). Far from her (the Boca ring) how high
//     it points picks the harmonic of the drone her mouth brings out (the drone's harmonics 4 to 12 that are notes of
//     the zone's scale, the lowest pointing down); near her (the Voz ring, under the scale's Voz até) the note she
//     sings into the tube (the zone's tonic chord in the octave over the drone). `droneOf` gives the drone, `mouthAt`
//     the mouth's shape for the aim, `tootAt` the notes blown harder (the tube's next resonances).
//   Vara: a trombone's slide (lib/pigchicken/trombone.ts). How high the aim points picks the partial (a band, the
//     pedal at the bottom and the 8th partial at the top), its reach the slide's position: near her the 1st (the
//     band's open note), at the edge the 7th, a tritone lower. The pitch follows the slide with no steps (glideNote,
//     what a held note sounds); the note is the one in tune nearest it (the zone's scale's, or every semitone with
//     Notas cromáticas). The cell is the band: moving the slide along it glides the held note, another band is the
//     lips going to another partial. With the keys (no reach) the direction goes through the notes the slide has, low
//     to high, and the slide goes to the nearest place that plays it.
//   Harpejji: a tapping instrument's board as the real U12 has it (lib/pigchicken/harpejji.ts): parallel strings a
//     whole tone apart with frets a semitone apart under them, so a chord has the same shape of cells wherever it
//     starts; the real notes, whatever the zone (twelve strings from C2, fifteen frets up to C5, moved by the
//     Registro). The strings go out of her shoulder like the Violão's, a fan per string on each side (on her right
//     the lowest pointing down, on her left up): the aim's direction picks the string and its reach the fret, one ring
//     each, higher away from her. Without Notas cromáticas a cell outside the zone's scale plays the scale's nearest
//     note. Several notes at once (Notas simultâneas) are the chord's shape from the cell aimed at (cluster); a held
//     note is tied to the next only along its string (ties: a hammer-on, a pull-off), bends up or down across the
//     string (across) and the Slide plays the string without frets (glideNote), like the Violão's.
//   Violão: a guitar's neck (lib/pigchicken/guitar.ts): its strings (Cordas, six by default), each one a small fan on
//     each side of her (how high the aim points picks the string: on her right the lowest points down, on her left
//     it points up), cut in frets by the aim's reach (the first the open string, twelve by default). With Notas
//     cromáticas a semitone a fret on the real notes of the Afinação (the query's `tuning`), whatever the zone;
//     without, the frets walk the zone's own scale, a degree each, and from a string to the next the notes go up the
//     interval the real strings have between them, counted in degrees of the zone's scale, the tuning's own tonic on
//     the zone's. Several notes at once (Notas simultâneas) are the chord a guitar voices from the fret aimed at, low
//     to high (cluster: root, fifth, octave, tenth); a held note is tied only along its string and bends up or down
//     when the aim moves across the string (across); the Slide plays the string without frets (glideNote).
//   Violão horizontal: the same neck bent round her (lib/pigchicken/guitar-ring.ts): each string is a ring (the lowest
//     the outermost) and the frets go round clockwise from straight down. The aim's reach picks the string and its
//     direction the fret; what sounds is the chord her stance asks for (the query's `chordType`) on that fret.
//   Cordas soltas: a harp's open strings going out of her shoulder in every direction, one note each (16 to 48 of
//     them, 22 by default). The aim's direction picks the string (each owns an equal slice of the circle, the lowest
//     pointing down, going up clockwise) and its reach says where along the string it is: under the string's start
//     the note is flat (a semitone down), past its end sharp (a semitone up), in its middle a harmonic (an octave
//     up). One string per letter (C D E F G A B), the lowest always a C; the zone's key tunes each letter like a
//     harp's pedals (in G major the F strings sound F♯). How it is played (a pluck, the strings the aim crosses,
//     the slide along a string): lib/pigchicken/strings-play.ts.
//   Estrela: the 12 notes on a grid of hexagons shaped as a six-pointed star (lib/pigchicken/star-grid.ts): each
//     direction out of its middle is an interval, the right half goes up from the axis' note (D) and the left half
//     is its mirror, going down. The aim's point (direction and reach) is the cell played; how it is played (a press,
//     a drag, the dynamics, Correr's accumulator): lib/pigchicken/star-play.ts.
//   Clavemusicum: a keyboard of 31 equal steps an octave round her (lib/pigchicken/clave.ts), two octaves from straight
//     down clockwise, the split black keys in tiers between the white ones. Its notes are fractional MIDI numbers; her
//     stance says the chord, as on the Violão horizontal.
//   Bateria: an acoustic kit's pieces as big round buttons around her, one per piece, where the kit's setup puts
//     them (lib/pigchicken/drum-kit.ts, which also says how they are played). No pitch follows the aim: a hit's
//     "note" is the piece's number on the General MIDI drum map.
// Angles are screen radians (0 = right, π/2 = down, -π/2 = up).
import { intervalChord, type Intervals } from './chord-intervals'
import { msg } from '../i18n'
import { SCALES, aimUp, chordOn, scaleNotes, type Conductor, type PitchSet, type Zone } from './music'
import { DRUM_PIECES, drumKit, drumPiece, padAt } from './drum-kit'
import { BASS_STRINGS, GUITAR_DEFAULT, GUITAR_NUT, bassStrings, fitNeck, guitarAcross, guitarChord, guitarFrets, guitarNote, guitarStringAngle, guitarStringPos, guitarStrings, guitarTonic, lowE, openStrings, stringDegrees, tuningAt, type GuitarTuning } from './guitar'
import { CLAVE_KEYS, CLAVE_STEP, claveBand, claveBrush, claveKeyOf, claveMidi, claveName, claveOwn, clavePos, claveShown, claveSteps, claveTouch } from './clave'
import { chordNotesOf, chordSuffix, chordTypeAt, ringAcross, ringBrush, ringFretEdges, ringFretPos, ringString, ringStringEdges } from './guitar-ring'
import { HARPEJJI_DEFAULT, BOARD_NUT, boardFrets, boardLow, boardNote, boardStrings, cellNear, chordShape, isNatural, fitBoard, fretAt, fretRing, openFret } from './harpejji'
import { STAR_ARM_DEFAULT, STAR_OFF_SCALE, STAR_OPACITY, starCellAt, starGrid, starNearest, starPoint } from './star-grid'
import { droneHarmonics, droneVoices, harmonicHz, tootNote, tootOf, type DroneHarmonic, type Mouth } from './didgeridoo'
import { tonicNote } from './vuvuzela'
import { SLIDE_SHAPE, nearestTarget, slideBandAt, slideLayout, slideUp, slidePitch, slideTargets, snapPitch, type SlideLayout, type SlideShape } from './trombone'

export type InstrumentScaleId = 'primary' | 'fifths' | 'tension' | 'spiral' | 'harmonic' | 'hang' | 'triple' | 'marimbula' | 'registers' | 'harmonica' | 'didge' | 'slide' | 'harpejji' | 'guitar' | 'guitarRing' | 'bass' | 'bassRing' | 'strings' | 'star' | 'clave' | 'drums'
export const INSTRUMENT_SCALE_IDS: InstrumentScaleId[] = ['primary', 'fifths', 'tension', 'spiral', 'harmonic', 'hang', 'triple', 'marimbula', 'registers', 'harmonica', 'didge', 'slide', 'harpejji', 'guitar', 'guitarRing', 'bass', 'bassRing', 'strings', 'star', 'clave', 'drums']

export const SECTORS = 12
// reach below it: the inner ring ("a mira pela metade"); from it on: the outer ring ("a mira esticada inteira")
export const RING_SPLIT = 0.6
// the chart's empty middle (drawing only: the inner ring's notes start at her)
export const CHART_HOLE = 0.2

const TAU = Math.PI * 2
const SECTOR_SPAN = TAU / SECTORS
const pc = (m: number) => ((m % 12) + 12) % 12

// the sector an angle falls in: 0 is centred straight up, then clockwise on screen
export function sectorAt(angle: number) {
  const a = angle + Math.PI / 2 + SECTOR_SPAN / 2
  return Math.floor((((a % TAU) + TAU) % TAU) / SECTOR_SPAN) % SECTORS
}
// the sector's edges (radians, a0 < a1, clockwise)
export const sectorEdges = (k: number) => ({ a0: -Math.PI / 2 + (k - 0.5) * SECTOR_SPAN, a1: -Math.PI / 2 + (k + 0.5) * SECTOR_SPAN })
export const ringAt = (reach: number, split = RING_SPLIT) => (reach >= split ? 1 : 0)

// one region of a chart: a sector of a ring with its fixed chord
export type ScaleRegion = {
  sector: number
  ring: 0 | 1 // 0 inner, 1 outer
  root: number // pitch class of the chord's root (0 = C)
  chord: number[] // semitones above the root (the chord's notes)
  steps: number[] // the region's own scale, semitones above the root (notes for "Da escala")
  label: string // the chord in letters (cifra): C, Am, B°7, G7♭9…
  minor: boolean // a minor or diminished third (the degree's numeral in lower case)
  suffix: string // what follows the root's letter: 'm', '°7', '7♭9', 'ø7', '+7' or ''
  color: string
  kind: 'major' | 'minor' | 'tension' | 'resolution'
}

// what the combat asks: the notes for the aim, with the item's pitch set, octave and span (descending: the spiral
// turned around, the item's `spiralDescending`)
// hang: the Hangdrum's rows around the ding (1 or 2) and the notes in each (the item's hangRows / hangNotes / hangNotes2)
// registers: the Registros' bands and jumps (the item's registerBands / registerJump / registerJump2)
// tuning: the Violão's Afinação (the item's `tuning`, a number of lib/pigchicken/guitar.ts GUITAR_TUNINGS)
// chordType: the Violão horizontal's chord (the item's Acorde, a number of lib/pigchicken/guitar-ring.ts CHORD_TYPES)
// free: the aim has no distance (the keys): the Harpejji and the Violão ask, their reach picking the fret
// snap: the instrument's Notas cromáticas are off: a note outside the zone's scale plays the nearest one in it (the
// combat does it for every scale; the Harpejji also builds its chord on that note)
// slide: the Vara's slide now (where it is, how fast it moves, the valves held, the item's Encaixe, Si♭ fixo, the pedal;
// lib/pigchicken/trombone.ts): the combat keeps the slide and asks with it
export type ToneQuery = { angle: number; reach: number; set: PitchSet; octave: number; span: number; descending?: boolean; hang?: HangShape; registers?: RegisterShape; tuning?: number; chordType?: number; free?: boolean; snap?: boolean; slide?: SlideShape }

// the notes in letters (cifra)
export const LETTERS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const NUMERALS = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII']
// a chord's degree in a key, in Roman numerals: lower case for minor and diminished, then the chord's own sign
// (C in C: I; Am: vi; B°7: vii°7; G7♭9: V7♭9)
export function romanOf(root: number, key: number, minor: boolean, suffix: string) {
  const n = NUMERALS[pc(root - key)]
  return (minor ? n.toLowerCase() : n) + (suffix === 'm' ? '' : suffix)
}

// Cordas soltas: how many strings, where a string starts and ends (fractions of the scale's radius, like the aim's
// reach) and how wide the harmonic's window in its middle is
export const STRINGS_MIN = 16, STRINGS_MAX = 48
export const STRINGS_DEFAULT = { strings: 22, stringStart: 0.25, stringEnd: 0.85, harmonicWidth: 0.08 }
// Flauta tripla: the aim's reach (fractions of the scale's radius) from which the drone joins the melody, and from
// which the harmony pipe joins them too
export const TRIPLE_DEFAULT = { droneFrom: 0.35, harmonyFrom: 0.7 }
// Marimbula: how many tongues and how long the shortest (the highest) is next to the longest (the lowest)
export const TINES_MIN = 5, TINES_MAX = 17
export const TINES_DEFAULT = { tines: 9, tineShort: 0.45 }
// where the tongues start (the bridge holding them) and where the longest ends, in fractions of the scale's radius
export const TINE_BASE = 0.18, TINE_TIP = 0.95
// Registros: the aim's reach (fractions of the scale's radius) from which the second band starts, and the third
export const REGISTER_FROM_DEFAULT = { registerFrom: 0.45, registerFrom2: 0.75 }
// Gaita: the aim's reach (fraction of the scale's radius) from which she blows; nearer, she draws
export const HARMONICA_DEFAULT = { blowFrom: 0.5 }
// Didgeridoo: the aim's reach (fraction of the scale's radius) up to which she sings into the tube (the Voz ring);
// farther, her mouth shapes the drone (the Boca ring)
export const DIDGE_DEFAULT = { voiceUntil: 0.45 }
// what the Escalas editor changes in a scale's shape (lib/pigchicken/scale-params.ts): where the round charts' inner ring
// ends (it decides the ring the aim plays), the empty middle of the charts and of the Campo harmônico (drawing only)
// and the Cordas soltas' strings; the Estrela's arms (long steps from its middle to a tip); where the Flauta tripla's
// drone and harmony pipe join the melody; the Marimbula's tongues; where the Registros' bands start; where the
// Gaita's blow ring starts; where the Didgeridoo's Voz ring ends; the Harpejji's strings and frets; the Violão's
// rungs a string
export type ScaleShape = { ringSplit: number; hole: number; strings: number; stringStart: number; stringEnd: number; harmonicWidth: number; starArm: number; starOpacity: number; starOffScale: number; droneFrom: number; harmonyFrom: number; tines: number; tineShort: number; registerFrom: number; registerFrom2: number; blowFrom: number; voiceUntil: number; boardStrings: number; boardFrets: number; guitarFrets: number; guitarStrings: number }

// how a held note may slide (lib/pigchicken/sustain-note.ts, slideTo)
export type SlideWay = 'both' | 'down' | 'off'
export abstract class InstrumentScale {
  abstract readonly id: InstrumentScaleId
  abstract readonly label: string
  shape: ScaleShape = { ringSplit: RING_SPLIT, hole: CHART_HOLE, ...STRINGS_DEFAULT, starArm: STAR_ARM_DEFAULT, starOpacity: STAR_OPACITY, starOffScale: STAR_OFF_SCALE, ...TRIPLE_DEFAULT, ...TINES_DEFAULT, ...REGISTER_FROM_DEFAULT, ...HARMONICA_DEFAULT, ...DIDGE_DEFAULT, ...HARPEJJI_DEFAULT, ...GUITAR_DEFAULT }
  // the chart's regions (empty for the primary scale, which keeps the leque)
  regions(): ScaleRegion[] { return [] }
  regionAt(_angle: number, _reach: number): ScaleRegion | null { return null }
  // a region's degree over its chord: Roman numeral in the zone's key
  degreeLabel(r: ScaleRegion, music: Conductor) { return romanOf(r.root, music.zone.root, r.minor, r.suffix) }
  // the notes the aim goes through for this query, low to high
  abstract pool(music: Conductor, q: ToneQuery): number[]
  // the note the aim plays
  abstract noteFor(music: Conductor, q: ToneQuery): number
  // `n` steps away from `from` inside the chord (or the scale) the aim is on
  abstract walk(music: Conductor, from: number, n: number, set: PitchSet, angle: number, reach: number, q?: ToneQuery): number
  // the note's colour index (its degree)
  abstract degreeOf(music: Conductor, m: number, angle: number, reach: number): number
  // the aim falls between the notes: a percussive hit instead of the clean note (only the Hangdrum has gaps)
  isSlap(_music: Conductor, _q: ToneQuery): boolean { return false }
  // the other notes sounding together with `melody` (the Flauta tripla's drone and harmony pipe); none on the others
  voices(_music: Conductor, _q: ToneQuery, _melody: number): number[] { return [] }
  // the stretch of the aim's reach the cell under it covers, for a held note's slide (the whole radius but on the
  // Registros, where the reach picks the band)
  reachSpan(_music: Conductor, _q: ToneQuery): [number, number] { return [0, 1] }
  // which way a held note on the cell under the aim may slide (Nota sustentada no clique): both ways on every scale
  // but the Gaita's (a draw note bends only down, a blow note not at all)
  slideWay(_music: Conductor, _q: ToneQuery): SlideWay { return 'both' }
  // whether the cell under the aim is played breathing in (the Gaita's draw notes): its note pulls her forward instead
  // of pushing her back, and a held one gives her breath back instead of spending it
  inhale(_music: Conductor, _q: ToneQuery): boolean { return false }
  // `n` notes sounding together on neighbouring cells, the highest first (the Gaita's neighbouring holes on the same
  // breath); null: the scale has none, and they are the chord's notes around the aim's
  cluster(_music: Conductor, _q: ToneQuery, _n: number): number[] | null { return null }
  // the lowest and highest notes the instrument has there (a chord's notes stay between them); null: no limit
  noteRange(_music: Conductor, _q: ToneQuery): [number, number] | null { return null }
  // `n` notes by the item's intervals (lib/pigchicken/chord-intervals.ts), the aim's note `root` first; `auto`: the
  // instrument's own chord, for the ones in Automático. null: no interval asked for
  voiced(music: Conductor, q: ToneQuery, n: number, ints: Intervals, root = this.noteFor(music, q), auto = this.cluster(music, q, n) ?? []): number[] | null {
    const zone = music.zone
    return intervalChord((SCALES[zone.chordScale] ?? SCALES.major).steps, zone.root, root, n, ints, auto, this.noteRange(music, q))
  }
  // the drone under everything the aim plays (the Didgeridoo's: the zone's tonic in the tube's register): a Nota
  // sustentada on a scale with one holds it and never starts it again, whatever cell the aim goes into; null: none
  droneOf(_music: Conductor, _q: ToneQuery): number | null { return null }
  // the mouth's shape over the drone for the aim (what its sound follows); null: the scale has no drone
  mouthAt(_music: Conductor, _q: ToneQuery): Mouth | null { return null }
  // the note blown harder over the drone (`n`: the 1st toot, the 2nd); null: none (no drone, or `n` asks for none)
  tootAt(_music: Conductor, _q: ToneQuery, _n: number): number | null { return null }
  // whether a held note in the cell `from` (a cellAt key) is tied to the one under the aim when the aim goes there
  // with Atirar held and the item's Ligadura on: everywhere but on the Harpejji, where only a note on the same string
  // is (a hammer-on or a pull-off; another string is tapped anew)
  ties(_music: Conductor, _q: ToneQuery, _from: string): boolean { return true }
  // where the aim is across the strings (in strings: lib/pigchicken/guitar.ts, guitarAcross), for a held note bent
  // across its string, up toward the higher one and down toward the lower (the Violão's tremolo); null: not this way
  across(_q: ToneQuery): number | null { return null }
  // the note the Slide plays (Arpejador Slide: a bottleneck along the string, a fractional MIDI note that follows the
  // aim's reach without frets); null: the cell's own note, as on any other scale
  glideNote(_music: Conductor, _q: ToneQuery): number | null { return null }
  // whether her stance says the chord a note plays (the item's Acorde: lib/pigchicken/guitar-ring.ts), a crotchet apart
  // or all at once: the Violão horizontal and the Clavemusicum
  readonly stanceChords: boolean = false
  // the cells of the drawing that play some notes (-1: none does); null: the scale does not light them
  cellsOf(_music: Conductor, _q: ToneQuery, _notes: readonly number[]): number[] | null { return null }
  // the chord under the aim in letters (cifra); empty: the scale does not name it
  chordName(_music: Conductor, _q: ToneQuery): string { return '' }
  // whether the aim dragged into another cell with Atirar held (Nota única) plays it, and which way that brushes a
  // chord whose notes sound together (1 low to high, -1 high to low, 0 neither)
  readonly dragPlays: boolean = false
  brush(_from: string, _to: string): -1 | 0 | 1 { return 0 }
  // the cell of the drawing the aim is on (the one the layer lights): two aims in the same cell give the same key.
  // The Aim Assist compares an enemy's place with the aim's. Empty: the scale has no cells the aim picks
  cellAt(music: Conductor, q: ToneQuery): string { return `n${this.noteFor(music, q)}${this.isSlap(music, q) ? 's' : ''}` }
}

// Escala primária: the leque as it always was (the zone's chord or scale, by how high the aim points)
export class PrimaryScale extends InstrumentScale {
  readonly id = 'primary' as const
  readonly label = msg('Escala primária')
  pool(music: Conductor, q: ToneQuery) { return music.aimPool(q.set, q.octave, q.span) }
  noteFor(music: Conductor, q: ToneQuery) { return music.noteFor(q.angle, q.set, q.octave, q.span) }
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// notes with these pitch classes from `lo` to `hi`
function pcNotes(root: number, steps: number[], lo: number, hi: number) {
  const pcs = new Set(steps.map(s => pc(root + s)))
  const out: number[] = []
  for (let m = Math.ceil(lo); m <= hi; m++) if (pcs.has(pc(m))) out.push(m)
  return out
}

// a round chart: 12 sectors × 2 rings of fixed chords
export abstract class ChartScale extends InstrumentScale {
  private cache: ScaleRegion[] | null = null
  protected abstract build(): ScaleRegion[]
  regions() { return (this.cache ??= this.build()) }
  regionAt(angle: number, reach: number) {
    const k = sectorAt(angle), ring = ringAt(reach, this.shape.ringSplit)
    return this.regions().find(r => r.sector === k && r.ring === ring) ?? this.regions()[0]
  }
  cellAt(_music: Conductor, q: ToneQuery) { return `r${sectorAt(q.angle)}:${ringAt(q.reach, this.shape.ringSplit)}` }
  private notesOf(r: ScaleRegion, set: PitchSet, lo: number, hi: number) {
    return set === 'chord' ? pcNotes(r.root, r.chord, lo, hi) : pcNotes(r.root, r.steps, lo, hi)
  }
  pool(_music: Conductor, q: ToneQuery) {
    const center = 60 + 12 * q.octave, span = Math.max(0.5, q.span)
    return this.notesOf(this.regionAt(q.angle, q.reach), q.set, center - 6 * span + 1, center + 6 * span)
  }
  // the region's chord root, in the instrument's register (the first one from half an octave under its centre)
  noteFor(_music: Conductor, q: ToneQuery) {
    const r = this.regionAt(q.angle, q.reach)
    const center = 60 + 12 * q.octave
    let m = center - 6 + pc(r.root - (center - 6))
    if (m > center + 6) m -= 12
    return m
  }
  walk(_music: Conductor, from: number, n: number, set: PitchSet, angle: number, reach: number) {
    const pool = this.notesOf(this.regionAt(angle, reach), set, from - 24, from + 36)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  // the colour follows the note's place in the region's chord (root, third, fifth, seventh…), else in its scale
  degreeOf(_music: Conductor, m: number, angle: number, reach: number) {
    const r = this.regionAt(angle, reach), iv = pc(m - r.root)
    const c = r.chord.map(pc).indexOf(iv)
    if (c >= 0) return c * 2
    const s = r.steps.indexOf(iv)
    return s >= 0 ? s : 0
  }
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const NAT_MINOR = [0, 2, 3, 5, 7, 8, 10]
const HARM_MINOR = [0, 2, 3, 5, 7, 8, 11]
const name = (root: number) => LETTERS[pc(root)]

// Ciclo de quintas: Dó on top and a fifth more each sector clockwise (Sol, Ré, Lá…); the outer ring the major chord,
// the inner ring its relative minor (Lám under Dó, Mim under Sol…), like the reference chart
export class FifthsScale extends ChartScale {
  readonly id = 'fifths' as const
  readonly label = msg('Ciclo de quintas')
  protected build() {
    const out: ScaleRegion[] = []
    for (let k = 0; k < SECTORS; k++) {
      const major = pc(k * 7), minor = pc(major + 9)
      out.push({ sector: k, ring: 1, root: major, chord: [0, 4, 7], steps: MAJOR, label: name(major), minor: false, suffix: '', color: '#5e9e3c', kind: 'major' })
      out.push({ sector: k, ring: 0, root: minor, chord: [0, 3, 7], steps: NAT_MINOR, label: `${name(minor)}m`, minor: true, suffix: 'm', color: '#9cc77f', kind: 'minor' })
    }
    return out
  }
}

// Tensão e resolução: the middle of the chart (inner ring) holds diminished and dissonant chords; the circle of
// balls around it (outer ring) the chord each one resolves to, in the same sector. The resolutions go round the
// fifths (Dó on top), majors and minors in turn; the tensions take turns: the leading tone's diminished seventh,
// the dominant seventh with a flat ninth, the half-diminished seventh on the leading tone and the augmented dominant
const TENSIONS: { up: number; chord: number[]; steps: number[]; suffix: string; minor: boolean }[] = [
  { up: 11, chord: [0, 3, 6, 9], steps: [0, 2, 3, 5, 6, 8, 9, 11], suffix: '°7', minor: true }, // vii°7 (whole-half diminished)
  { up: 7, chord: [0, 4, 7, 10, 13], steps: [0, 1, 3, 4, 6, 7, 9, 10], suffix: '7♭9', minor: false }, // V7♭9 (half-whole diminished)
  { up: 11, chord: [0, 3, 6, 10], steps: [0, 1, 3, 5, 6, 8, 10], suffix: 'ø7', minor: true }, // viiø7 (locrian)
  { up: 7, chord: [0, 4, 8, 10], steps: [0, 2, 4, 6, 8, 10], suffix: '+7', minor: false }, // V+7 (whole tone)
]
const BALL_COLORS = ['#e05a47', '#3f7fc2', '#e3a33a', '#4f9a6a', '#8a5bb5', '#d77a2f', '#2f9bb0', '#c4485f', '#6c8f2f', '#b5833e', '#4b63b0', '#a8506d']
export class TensionScale extends ChartScale {
  readonly id = 'tension' as const
  readonly label = msg('Tensão e resolução')
  protected build() {
    const out: ScaleRegion[] = []
    for (let k = 0; k < SECTORS; k++) {
      const target = pc(k * 7), minor = k % 2 === 1
      const t = TENSIONS[k % TENSIONS.length], root = pc(target + t.up)
      out.push({ sector: k, ring: 1, root: target, chord: minor ? [0, 3, 7] : [0, 4, 7], steps: minor ? HARM_MINOR : MAJOR, label: `${name(target)}${minor ? 'm' : ''}`, minor, suffix: minor ? 'm' : '', color: BALL_COLORS[k], kind: 'resolution' })
      out.push({ sector: k, ring: 0, root, chord: t.chord, steps: t.steps, label: `${name(root)}${t.suffix}`, minor: t.minor, suffix: t.suffix, color: '#b8a77a', kind: 'tension' })
    }
    return out
  }
}

// Espiral: the zone's scale laid along a spiral, one piece per note (see the top of the file)
// the spiral's empty middle and where its outer edge starts, in chart radii (the aim's reach)
export const SPIRAL_HOLE = 0.16
export type SpiralPiece = { midi: number; u0: number; u1: number; letter: string; degree: number }
export type SpiralLayout = { turns: number; pieces: SpiralPiece[] }
// the distance between two turns (chart radii): the outer turn's band ends at the chart's edge
export const spiralGap = (turns: number) => (1 - SPIRAL_HOLE) / (turns + 0.5)
// the spiral's radius (0..1 of the chart) at u (0 outer edge … 1 the middle)
export const spiralRadius = (u: number, turns: number) => { const g = spiralGap(turns); return 1 - g / 2 - g * turns * u }
// the screen angle at u: straight up at u = 0, clockwise, `turns` times round up to u = 1
export const spiralAngle = (u: number, turns: number) => -Math.PI / 2 + u * TAU * turns
// the point of the spiral nearest to the aim (direction, reach): its u. Where the spiral passes the aim's direction
// once per turn, the turn whose radius is closest to the reach wins
export function spiralAt(angle: number, reach: number, turns: number) {
  const phi = ((((angle + Math.PI / 2) % TAU) + TAU) % TAU) / TAU
  let best = 0, bestD = Infinity
  for (let k = 0; k <= Math.ceil(turns); k++) {
    const u = Math.min(1, (phi + k) / turns)
    const d = Math.abs(spiralRadius(u, turns) - Math.max(0, Math.min(1, reach)))
    if (d < bestD) { bestD = d; best = u }
    if ((phi + k) / turns >= 1) break
  }
  return best
}
export class SpiralScale extends InstrumentScale {
  readonly id = 'spiral' as const
  readonly label = msg('Espiral')
  // the zone's scale over the register, low to high
  pool(music: Conductor, q: ToneQuery) {
    const z = music.zone, center = 60 + 12 * q.octave, span = Math.max(0.5, q.span)
    return scaleNotes(z.root, z.scale, center - 6 * span + 1, center + 6 * span)
  }
  // the pieces from the outer edge inward: low to high (or high to low, descending), one turn per octave
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'span' | 'descending'>): SpiralLayout {
    const notes = this.pool(music, { angle: 0, reach: 1, set: 'scale', ...q })
    if (q.descending) notes.reverse()
    const n = Math.max(1, notes.length), perTurn = SCALES[music.zone.scale].steps.length
    const turns = Math.max(1, n / Math.max(1, perTurn))
    return {
      turns,
      pieces: notes.map((m, i) => ({ midi: m, u0: i / n, u1: (i + 1) / n, letter: LETTERS[pc(m)], degree: music.degreeOf(m) + 1 })),
    }
  }
  // the piece the aim is on
  pieceAt(lay: SpiralLayout, angle: number, reach: number) {
    if (!lay.pieces.length) return -1
    return Math.max(0, Math.min(lay.pieces.length - 1, Math.floor(spiralAt(angle, reach, lay.turns) * lay.pieces.length)))
  }
  noteFor(music: Conductor, q: ToneQuery) {
    const lay = this.layout(music, q), i = this.pieceAt(lay, q.angle, q.reach)
    return i >= 0 ? lay.pieces[i].midi : music.noteFor(q.angle, q.set, q.octave, q.span)
  }
  cellAt(music: Conductor, q: ToneQuery) { return `p${this.pieceAt(this.layout(music, q), q.angle, q.reach)}` }
  // arpeggios and phrases walk inside the zone's chord or scale, as on the leque
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Campo harmônico: the wheel of the zone's key (see the top of the file)
export const HOUSES = 7
const HOUSE_SPAN = TAU / HOUSES
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
export type FieldHouse = {
  degree: number // 0 = I
  root: number // pitch class of the chord's root
  chord: number[] // its notes with the seventh (MIDI, as the conductor's chords)
  label: string // the triad in letters (cifra): C, Dm, B°, C+
  numeral: string // its degree: I, ii, vii°
  quality: 'major' | 'minor' | 'other' // other: diminished or augmented
  a0: number; a1: number // its edges (screen radians, clockwise)
}
// how far the wheel is turned for a key: its tonic's place on the circle of fifths (C up, then 30° a fifth)
export const fieldTurn = (root: number) => pc(pc(root) * 7) * SECTOR_SPAN
export function fieldHouses(zone: Zone): FieldHouse[] {
  const turn = fieldTurn(zone.root)
  return ROMAN.map((n, d) => {
    const chord = chordOn(zone, d, true), third = pc(chord[1] - chord[0]), fifth = pc(chord[2] - chord[0])
    const sign = fifth === 6 ? '°' : fifth === 8 ? '+' : ''
    const root = pc(chord[0]), mid = -Math.PI / 2 + turn + d * HOUSE_SPAN
    return {
      degree: d, root, chord, a0: mid - HOUSE_SPAN / 2, a1: mid + HOUSE_SPAN / 2,
      label: `${LETTERS[root]}${sign || (third === 3 ? 'm' : '')}`,
      numeral: `${third === 3 ? n.toLowerCase() : n}${sign}`,
      quality: sign ? 'other' : third === 3 ? 'minor' : 'major',
    }
  })
}
// the house an angle falls in, for a turn of the wheel
export function houseAt(angle: number, turn: number) {
  const a = angle + Math.PI / 2 - turn + HOUSE_SPAN / 2
  return Math.floor((((a % TAU) + TAU) % TAU) / HOUSE_SPAN) % HOUSES
}
export class HarmonicFieldScale extends InstrumentScale {
  readonly id = 'harmonic' as const
  readonly label = msg('Campo harmônico')
  house(music: Conductor, angle: number) {
    return fieldHouses(music.zone)[houseAt(angle, fieldTurn(music.zone.root))]
  }
  cellAt(music: Conductor, q: ToneQuery) { return `h${houseAt(q.angle, fieldTurn(music.zone.root))}` }
  // "Da escala da zona": the key's own scale (its chord scale), the same 7 notes in every house
  private notesOf(music: Conductor, h: FieldHouse, set: PitchSet, lo: number, hi: number) {
    const z = music.zone
    return set === 'chord' ? pcNotes(h.root, h.chord.map(m => m - h.chord[0]), lo, hi) : pcNotes(z.root, SCALES[z.chordScale].steps, lo, hi)
  }
  pool(music: Conductor, q: ToneQuery) {
    const center = 60 + 12 * q.octave, span = Math.max(0.5, q.span)
    return this.notesOf(music, this.house(music, q.angle), q.set, center - 6 * span + 1, center + 6 * span)
  }
  // the house's chord root in the instrument's register, as on the round charts
  noteFor(music: Conductor, q: ToneQuery) {
    const h = this.house(music, q.angle), center = 60 + 12 * q.octave
    let m = center - 6 + pc(h.root - (center - 6))
    if (m > center + 6) m -= 12
    return m
  }
  walk(music: Conductor, from: number, n: number, set: PitchSet, angle: number) {
    const pool = this.notesOf(music, this.house(music, angle), set, from - 24, from + 36)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  // the colour: the note's place in the house's chord, else its degree in the key
  degreeOf(music: Conductor, m: number, angle: number) {
    const h = this.house(music, angle), c = h.chord.map(n => pc(n)).indexOf(pc(m))
    if (c >= 0) return c * 2
    const s = SCALES[music.zone.chordScale].steps.indexOf(pc(m - music.zone.root))
    return s >= 0 ? s : 0
  }
}

// Hangdrum: the hang seen from above (see the top of the file). Units: the chart's radius is 1, like the aim's reach
export type HangShape = { rows: number; notes: number; notes2: number }
export const HANG_DEFAULT: HangShape = { rows: 1, notes: 8, notes2: 7 }
export const HANG_ROWS_MAX = 2, HANG_NOTES_MIN = 5, HANG_NOTES_MAX = 9
export type HangField = { midi: number; x: number; y: number; r: number; row: number; letter: string; degree: number }
export type HangLayout = { fields: HangField[]; ring: number; edge: number } // fields[0] is the ding; ring: the outer row's radius; edge: its outer edge
const clampInt = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d)
export function cleanHang(h: Partial<HangShape> | undefined): HangShape {
  return {
    rows: clampInt(h?.rows ?? HANG_DEFAULT.rows, 1, HANG_ROWS_MAX, HANG_DEFAULT.rows),
    notes: clampInt(h?.notes ?? HANG_DEFAULT.notes, HANG_NOTES_MIN, HANG_NOTES_MAX, HANG_DEFAULT.notes),
    notes2: clampInt(h?.notes2 ?? HANG_DEFAULT.notes2, HANG_NOTES_MIN, HANG_NOTES_MAX, HANG_DEFAULT.notes2),
  }
}
// where each slot of a row sits for its place in the zig-zag: 0 at the bottom, then right, left, right… up to the top
export function hangZigzag(n: number) {
  const order: number[] = [0]
  for (let k = 1; order.length < n; k++) { order.push(k); if (order.length < n && n - k !== k) order.push(n - k) }
  return order
}
// the rows' radii and their notes' size: one row in the middle of the space, two rows one inside the other
const HANG_ROWS = [
  { ding: 0.25, rows: [{ R: 0.64, cap: 0.2 }] },
  { ding: 0.2, rows: [{ R: 0.47, cap: 0.135 }, { R: 0.8, cap: 0.15 }] },
]
export class HangScale extends InstrumentScale {
  readonly id = 'hang' as const
  readonly label = msg('Hangdrum')
  // the ding: the zone's tonic low in the item's register (from 14 semitones under its centre: D3 for octave 0);
  // the rows: the zone's scale from the fifth above it, one note after another through the zig-zag, row after row
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'hang'>): HangLayout {
    const sh = cleanHang(q.hang), z = music.zone, geo = HANG_ROWS[sh.rows - 1]
    const center = 60 + 12 * q.octave
    const ding = center - 14 + pc(z.root - (center - 14))
    const counts = [sh.notes, sh.notes2].slice(0, sh.rows)
    const notes = scaleNotes(z.root, z.scale, ding + 7, ding + 72)
    const field = (midi: number, x: number, y: number, r: number, row: number): HangField => ({ midi, x, y, r, row, letter: LETTERS[pc(midi)], degree: music.degreeOf(midi) + 1 })
    const fields = [field(ding, 0, 0, geo.ding, 0)]
    let next = 0
    counts.forEach((n, row) => {
      const { R, cap } = geo.rows[row], r = Math.min(cap, R * Math.sin(Math.PI / n) * 0.78)
      // the outer row turns half a slot, its notes between the inner ones
      const start = Math.PI / 2 + (row ? Math.PI / n : 0)
      hangZigzag(n).forEach(slot => {
        const a = start + (slot * TAU) / n
        fields.push(field(notes[Math.min(notes.length - 1, next++)] ?? ding + 12, Math.cos(a) * R, Math.sin(a) * R, r, row + 1))
      })
    })
    const last = geo.rows[sh.rows - 1], lastR = fields[fields.length - 1].r
    return { fields, ring: last.R, edge: last.R + lastR }
  }
  // the aim's point on the hang: past the outer row only the direction counts (a stick or the keys, stretched all
  // the way, still choose between a note and a gap); the field under it (index) or, between them, the nearest one
  touch(lay: HangLayout, angle: number, reach: number): { index: number; slap: boolean } {
    const rr = Math.max(0, reach > lay.edge ? lay.ring : reach)
    const x = Math.cos(angle) * rr, y = Math.sin(angle) * rr
    let best = 0, bestD = Infinity
    for (let i = 0; i < lay.fields.length; i++) {
      const f = lay.fields[i], d = Math.hypot(x - f.x, y - f.y) - f.r
      if (d <= 0) return { index: i, slap: false }
      if (d < bestD) { bestD = d; best = i }
    }
    return { index: best, slap: true }
  }
  pool(music: Conductor, q: ToneQuery) { return this.layout(music, q).fields.map(f => f.midi).sort((a, b) => a - b) }
  noteFor(music: Conductor, q: ToneQuery) {
    const lay = this.layout(music, q)
    return lay.fields[this.touch(lay, q.angle, q.reach).index].midi
  }
  isSlap(music: Conductor, q: ToneQuery) { return this.touch(this.layout(music, q), q.angle, q.reach).slap }
  // a note, or the gap nearest it
  cellAt(music: Conductor, q: ToneQuery) { const t = this.touch(this.layout(music, q), q.angle, q.reach); return `${t.slap ? 'g' : 'f'}${t.index}` }
  // arpeggios and phrases walk over the hang's own notes, low to high (a real hang has only these)
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Flauta tripla: a triple drone flute (see the top of the file). Its pipes are tuned to the zone's tonic: in a minor
// zone (a minor third in its scale) the melody pipe plays the minor pentatonic, as the flute is made; in a major one
// the major pentatonic, the same fingering a player starts from the second hole. The harmony pipe's three holes give
// the third (minor or major, as the melody's), the fourth and the fifth over the tonic it plays with all of them
// closed; in a major zone its fourth stays closed (it is not in the major pentatonic)
export const TRIPLE_HOLES = 9 // the melody's notes: every hole closed, the six holes and three overblown
export const TRIPLE_PIPES = 3
export type TripleLayout = {
  tonic: number // the drone's note, which is also the melody's lowest (every hole closed)
  minor: boolean
  melody: number[] // low to high, one per hole
  harmony: number[] // the harmony pipe's notes it plays: tonic, third, fourth (minor only), fifth
}
// the harmony pipe's note under a melody note: the highest of its notes at least a minor third under the melody (the
// tonic, in unison with the drone, while the melody is low)
export function tripleHarmony(lay: Pick<TripleLayout, 'harmony'>, melody: number) {
  let out = lay.harmony[0]
  for (const h of lay.harmony) if (h <= melody - 3 && h > out) out = h
  return out
}
export class TripleFluteScale extends InstrumentScale {
  readonly id = 'triple' as const
  readonly label = msg('Flauta tripla')
  // the pipes: the zone's tonic from an octave under the item's centre (C4 to B4 for octave 1, the Flauta tripla's)
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): TripleLayout {
    const z = music.zone, low = 60 + 12 * q.octave - 12
    const tonic = low + pc(z.root - low)
    const minor = (SCALES[z.scale]?.steps ?? SCALES.major.steps).includes(3)
    const penta = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]
    const melody = Array.from({ length: TRIPLE_HOLES }, (_, i) => tonic + 12 * Math.floor(i / 5) + penta[i % 5])
    return { tonic, minor, melody, harmony: minor ? [tonic, tonic + 3, tonic + 5, tonic + 7] : [tonic, tonic + 4, tonic + 7] }
  }
  // the melody's hole: how high the aim points, like the leque (pointing down: every hole closed)
  holeAt(angle: number) {
    const up = Math.max(-1, Math.min(1, -Math.sin(angle)))
    return Math.max(0, Math.min(TRIPLE_HOLES - 1, Math.round(((up + 1) / 2) * (TRIPLE_HOLES - 1))))
  }
  // how many pipes sound for the aim's reach: 1 (the melody), 2 (and the drone) or 3 (and the harmony pipe)
  pipesAt(reach: number) {
    const { droneFrom, harmonyFrom } = this.shape
    return reach >= Math.max(droneFrom, harmonyFrom) ? 3 : reach >= droneFrom ? 2 : 1
  }
  pool(music: Conductor, q: ToneQuery) { return this.layout(music, q).melody }
  noteFor(music: Conductor, q: ToneQuery) { return this.layout(music, q).melody[this.holeAt(q.angle)] }
  voices(music: Conductor, q: ToneQuery, melody: number) {
    const lay = this.layout(music, q), pipes = this.pipesAt(q.reach)
    return pipes >= 3 ? [lay.tonic, tripleHarmony(lay, melody)] : pipes === 2 ? [lay.tonic] : []
  }
  cellAt(_music: Conductor, q: ToneQuery) { return `p${this.holeAt(q.angle)}:${this.pipesAt(q.reach)}` }
  // arpeggios and phrases walk the melody pipe's holes, low to high
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Marimbula: a thumb piano's wooden tongues around her (see the top of the file). A tongue: its note, the direction
// it points (the middle of its slice), where its tip is (fraction of the scale's radius), its name and its degree
export type MarimbulaTine = { index: number; midi: number; angle: number; tip: number; name: string; degree: number }
export class MarimbulaScale extends InstrumentScale {
  readonly id = 'marimbula' as const
  readonly label = msg('Marimbula')
  get count() { return clampInt(this.shape.tines, TINES_MIN, TINES_MAX, TINES_DEFAULT.tines) }
  // the tongues, low to high: the zone's scale from its tonic an octave under the item's centre (C3 to B3 for octave
  // 0, the Marimbula's). The k-th one sits in the slot the zig-zag gives it (slot 0 straight down, then clockwise)
  // and its length falls evenly from the longest (the lowest) to the shortest
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): MarimbulaTine[] {
    const n = this.count, z = music.zone, low = 60 + 12 * q.octave - 12
    const tonic = low + pc(z.root - low)
    const notes = scaleNotes(tonic, SCALES[z.scale] ? z.scale : 'major', tonic, tonic + 48)
    const zig = hangZigzag(n), short = Math.max(0.2, Math.min(1, Number.isFinite(this.shape.tineShort) ? this.shape.tineShort : TINES_DEFAULT.tineShort))
    return Array.from({ length: n }, (_, i) => {
      const midi = notes[i] ?? tonic + 48, len = n > 1 ? 1 - ((1 - short) * i) / (n - 1) : 1
      return { index: i, midi, angle: Math.PI / 2 + (zig[i] * TAU) / n, tip: TINE_BASE + (TINE_TIP - TINE_BASE) * len, name: LETTERS[pc(midi)], degree: music.degreeOf(midi) + 1 }
    })
  }
  // the tongue the aim points at: the one whose slice holds its direction
  tineAt(angle: number) {
    const n = this.count, slot = Math.round(((((angle - Math.PI / 2) % TAU) + TAU) % TAU) / (TAU / n)) % n
    return Math.max(0, hangZigzag(n).indexOf(slot))
  }
  pool(music: Conductor, q: ToneQuery) { return this.layout(music, q).map(t => t.midi) }
  noteFor(music: Conductor, q: ToneQuery) { return this.layout(music, q)[this.tineAt(q.angle)].midi }
  cellAt(_music: Conductor, q: ToneQuery) { return `k${this.tineAt(q.angle)}` }
  // arpeggios and phrases walk over the tongues themselves, low to high
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Registros (Chave de registro): the leque of one octave in bands by the aim's reach (see the top of the file).
// bands: how many (1 to 3); jump, jump2: semitones the second band goes over the first and the third over the second
export type RegisterShape = { bands: number; jump: number; jump2: number }
export const REGISTER_DEFAULT: RegisterShape = { bands: 2, jump: 12, jump2: 12 }
export const REGISTER_BANDS_MAX = 3, REGISTER_JUMP_MAX = 24
export function cleanRegisters(r: Partial<RegisterShape> | undefined): RegisterShape {
  return {
    bands: clampInt(r?.bands ?? REGISTER_DEFAULT.bands, 1, REGISTER_BANDS_MAX, REGISTER_DEFAULT.bands),
    jump: clampInt(r?.jump ?? REGISTER_DEFAULT.jump, 1, REGISTER_JUMP_MAX, REGISTER_DEFAULT.jump),
    jump2: clampInt(r?.jump2 ?? REGISTER_DEFAULT.jump2, 1, REGISTER_JUMP_MAX, REGISTER_DEFAULT.jump2),
  }
}
/** A jump of `semis` semitones in degrees of a scale with `n` notes an octave: n per whole octave, and the rest the
 * nearest number of degrees (a fifth: 4 in a 7-note scale, 3 in a pentatonic; a sixth: 5 and 4). */
export const registerSteps = (semis: number, n: number) => Math.floor(semis / 12) * n + Math.round(((semis % 12) * n) / 12)
// the notes of one band (low to high, one per leaf) and the degrees it went up from the first
export type RegisterBand = { notes: number[]; steps: number }
export type RegisterLayout = { lanes: number; bands: RegisterBand[] }
export class RegistersScale extends InstrumentScale {
  readonly id = 'registers' as const
  readonly label = msg('Registros')
  // the first band: the zone's scale over one octave around the item's centre (the leque's lanes with a span of one
  // octave: G3 to F4 in C major for octave 0); each band over it the same leaves, its jump higher in the scale
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'registers'>): RegisterLayout {
    const z = music.zone, id = SCALES[z.scale] ? z.scale : 'major', n = SCALES[id].steps.length
    const center = 60 + 12 * q.octave, sh = cleanRegisters(q.registers)
    const base = scaleNotes(z.root, id, center - 5, center + 6)
    const all = scaleNotes(z.root, id, base[0], base[0] + 12 * 5)
    const jumps = [0, sh.jump, sh.jump2].slice(0, sh.bands)
    let steps = 0
    const bands = jumps.map(j => {
      steps += registerSteps(j, n)
      return { steps, notes: base.map((_, i) => all[i + steps] ?? all[all.length - 1]) }
    })
    return { lanes: base.length, bands }
  }
  // the band for the aim's reach: under registerFrom the first, then the second, from registerFrom2 the third
  bandAt(reach: number, bands: number) {
    const { registerFrom: a, registerFrom2: b } = this.shape
    if (bands >= 3 && reach >= Math.max(a, b)) return 2
    return bands >= 2 && reach >= a ? 1 : 0
  }
  // the stretch of reach a band has ([from, to]: the slide of a held note goes from end to end of it)
  bandEdges(band: number, bands: number): [number, number] {
    const { registerFrom: a, registerFrom2: b } = this.shape, top = Math.max(a, b)
    if (bands < 2) return [0, 1]
    if (band <= 0) return [0, a]
    return bands >= 3 ? (band === 1 ? [a, top] : [top, 1]) : [a, 1]
  }
  // the leaf: how high the aim points, like the leque (pointing down: the lowest)
  laneAt(angle: number, lanes: number) {
    const up = Math.max(-1, Math.min(1, -Math.sin(angle)))
    return Math.max(0, Math.min(lanes - 1, Math.round(((up + 1) / 2) * (lanes - 1))))
  }
  touch(music: Conductor, q: ToneQuery) {
    const lay = this.layout(music, q)
    return { lay, lane: this.laneAt(q.angle, lay.lanes), band: this.bandAt(q.reach, lay.bands.length) }
  }
  reachSpan(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return this.bandEdges(t.band, t.lay.bands.length) }
  pool(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return t.lay.bands[t.band].notes }
  noteFor(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return t.lay.bands[t.band].notes[t.lane] }
  // a leaf of a band: going into another band (with the Ligadura, Atirar held) jumps register, tied
  cellAt(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return `g${t.lane}:${t.band}` }
  // arpeggios and phrases walk the zone's scale or chord, as on the leque
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Gaita: a ten-hole diatonic harmonica (see the top of the file). A hole: its blow note and its draw note
export const HARMONICA_HOLES = 10
// the Richter tuning of a harmonica in C, in semitones over its first hole's blow note: blow C E G · C E G · C E G · C;
// draw D F B · D F A · B D F A (the real one draws G on hole 2: a note of the chord, so here the fourth, the F, as the
// other draw notes are the scale's notes out of the chord)
export const RICHTER_BLOW = [0, 4, 7, 12, 16, 19, 24, 28, 31, 36]
export const RICHTER_DRAW = [2, 5, 11, 14, 17, 21, 23, 26, 29, 33]
export type HarmonicaHole = { blow: number; draw: number }
export type HarmonicaLayout = { tonic: number; holes: HarmonicaHole[] }
/**
 * The ten holes in the zone's key: the tonic nearest the item's centre (C4 for octave 0, like a harmonica in C; G3
 * in G), the blow notes on its tonic chord (the zone's chord scale's I, its own third), each draw note the zone's
 * scale's note out of that chord nearest to where the C harmonica has it (a lower one on a tie).
 */
export function harmonicaLayout(zone: Pick<Zone, 'root' | 'scale' | 'chordScale'>, octave: number): HarmonicaLayout {
  const center = 60 + 12 * octave, tonic = center - 6 + pc(zone.root - (center - 6))
  const steps = (SCALES[zone.chordScale] ?? SCALES.major).steps
  const third = steps[2] ?? 4, fifth = steps[4] ?? 7
  const chord = [0, third, fifth]
  const inChord = new Set(chord.map(c => pc(tonic + c)))
  const scale = scaleNotes(zone.root, SCALES[zone.scale] ? zone.scale : 'major', tonic - 2, tonic + 48)
  const out = scale.filter(m => !inChord.has(pc(m)))
  const pool = out.length ? out : scale
  const near = (target: number) => pool.reduce((best, m) => (Math.abs(m - target) < Math.abs(best - target) ? m : best), pool[0])
  const holes = RICHTER_BLOW.map((_, i) => ({
    blow: tonic + 12 * Math.floor(i / 3) + chord[i % 3],
    draw: near(tonic + RICHTER_DRAW[i]),
  }))
  return { tonic, holes }
}
export class HarmonicaScale extends InstrumentScale {
  readonly id = 'harmonica' as const
  readonly label = msg('Gaita')
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): HarmonicaLayout { return harmonicaLayout(music.zone, q.octave) }
  // the hole: where the aim points, like the leque (on her right pointing down the first, the lowest; on her left
  // the mirror, the lowest pointing up)
  holeAt(angle: number) {
    const up = aimUp(angle)
    return Math.max(0, Math.min(HARMONICA_HOLES - 1, Math.round(((up + 1) / 2) * (HARMONICA_HOLES - 1))))
  }
  // the breath for the aim's reach: near her she draws, from Sopro a partir de on she blows
  drawAt(reach: number) { return reach < this.blowFrom }
  get blowFrom() { const b = this.shape.blowFrom; return Number.isFinite(b) ? Math.max(0, Math.min(1, b)) : HARMONICA_DEFAULT.blowFrom }
  private notesOf(lay: HarmonicaLayout, draw: boolean) { return lay.holes.map(h => (draw ? h.draw : h.blow)) }
  pool(music: Conductor, q: ToneQuery) { return this.notesOf(this.layout(music, q), this.drawAt(q.reach)) }
  noteFor(music: Conductor, q: ToneQuery) { return this.pool(music, q)[this.holeAt(q.angle)] }
  cellAt(_music: Conductor, q: ToneQuery) { return `h${this.holeAt(q.angle)}${this.drawAt(q.reach) ? 'd' : 'b'}` }
  reachSpan(_music: Conductor, q: ToneQuery): [number, number] { return this.drawAt(q.reach) ? [0, this.blowFrom] : [this.blowFrom, 1] }
  slideWay(_music: Conductor, q: ToneQuery): SlideWay { return this.drawAt(q.reach) ? 'down' : 'off' }
  inhale(_music: Conductor, q: ToneQuery) { return this.drawAt(q.reach) }
  // the aimed hole and its neighbours on the same breath (two: it and the one over it; three: one on each side),
  // pushed back inside the ten at the ends
  cluster(music: Conductor, q: ToneQuery, n: number) {
    const notes = this.pool(music, q), k = Math.max(1, Math.min(HARMONICA_HOLES, Math.round(n)))
    const from = Math.max(0, Math.min(HARMONICA_HOLES - k, this.holeAt(q.angle) - Math.floor((k - 1) / 2)))
    return notes.slice(from, from + k).reverse()
  }
  // arpeggios and phrases walk the holes of the breath the aim is on, low to high
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Didgeridoo: the drone and the two rings that shape it (see the top of the file and lib/pigchicken/didgeridoo.ts)
// drone: the zone's tonic in the tube's register; third, fifth: the zone's tonic chord over it (semitones);
// harmonics: the Boca ring's cells, low to high; voices: the Voz ring's sung notes, low to high
export type DidgeLayout = { drone: number; third: number; fifth: number; harmonics: DroneHarmonic[]; voices: number[] }
export type DidgeRing = 'voice' | 'mouth'
/**
 * The Didgeridoo in the zone's key: the drone on the zone's tonic nearest the item's centre (from half an octave
 * under it: A1 … G♯2 with the Didgeridoo's octave −2 and Transposição +3), its harmonics that are notes of the zone's
 * scale and the sung notes on the zone's tonic chord (the chord scale's I, its own third).
 */
export function didgeLayout(zone: Pick<Zone, 'root' | 'scale' | 'chordScale'>, octave: number): DidgeLayout {
  const drone = tonicNote(zone.root, Math.round(60 + 12 * octave))
  const chord = (SCALES[zone.chordScale] ?? SCALES.major).steps
  const third = chord[2] ?? 4, fifth = chord[4] ?? 7
  const scale = (SCALES[zone.scale] ?? SCALES.major).steps.map(st => zone.root + st)
  return { drone, third, fifth, harmonics: droneHarmonics(drone, scale), voices: droneVoices(drone, third, fifth) }
}
export class DidgeScale extends InstrumentScale {
  readonly id = 'didge' as const
  readonly label = msg('Didgeridoo')
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): DidgeLayout { return didgeLayout(music.zone, q.octave) }
  get voiceUntil() { const v = this.shape.voiceUntil; return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DIDGE_DEFAULT.voiceUntil }
  // the ring for the aim's reach: near her the Voz, from Voz até on the Boca
  ringAt(reach: number): DidgeRing { return reach < this.voiceUntil ? 'voice' : 'mouth' }
  // the cell of a ring of `n`: how high the aim points, like the leque (pointing down: the first, the lowest)
  indexAt(angle: number, n: number) {
    const up = Math.max(-1, Math.min(1, -Math.sin(angle)))
    return Math.max(0, Math.min(n - 1, Math.round(((up + 1) / 2) * (n - 1))))
  }
  private notesOf(lay: DidgeLayout, ring: DidgeRing) { return ring === 'voice' ? lay.voices : lay.harmonics.map(c => c.midi) }
  pool(music: Conductor, q: ToneQuery) { return this.notesOf(this.layout(music, q), this.ringAt(q.reach)) }
  noteFor(music: Conductor, q: ToneQuery) { const pool = this.pool(music, q); return pool[this.indexAt(q.angle, pool.length)] }
  cellAt(music: Conductor, q: ToneQuery) { const ring = this.ringAt(q.reach); return `d${ring === 'voice' ? 'v' : 'm'}${this.indexAt(q.angle, this.pool(music, q).length)}` }
  reachSpan(_music: Conductor, q: ToneQuery): [number, number] { return this.ringAt(q.reach) === 'voice' ? [0, this.voiceUntil] : [this.voiceUntil, 1] }
  // a tube has one note: nothing slides
  slideWay(): SlideWay { return 'off' }
  droneOf(music: Conductor, q: ToneQuery) { return this.layout(music, q).drone }
  mouthAt(music: Conductor, q: ToneQuery): Mouth {
    const lay = this.layout(music, q)
    if (this.ringAt(q.reach) === 'voice') return { formant: 0, sing: lay.voices[this.indexAt(q.angle, lay.voices.length)] }
    return { formant: harmonicHz(lay.drone, lay.harmonics[this.indexAt(q.angle, lay.harmonics.length)].h), sing: null }
  }
  tootAt(music: Conductor, q: ToneQuery, n: number) {
    const lay = this.layout(music, q), toot = tootOf(n)
    return toot ? tootNote(lay.drone, lay.third, toot) : null
  }
  // arpeggios and phrases walk the cells of the ring the aim is on, low to high
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Harpejji: a tapping board's strings and frets around her, as the U12 has them (see the top of the file and
// lib/pigchicken/harpejji.ts), on the Violão's fans (lib/pigchicken/guitar.ts).
// A cell: its string and fret, its note, its name and degree in the zone's scale (0 when not in it), and whether it is
// a natural note (the board's white cells) or an accidental (its black ones)
export type HarpejjiCell = { index: number; string: number; fret: number; midi: number; name: string; degree: number; inScale: boolean; natural: boolean }
// the board: its lowest note and its cells, string by string (index = string × frets + fret)
export type HarpejjiLayout = { low: number; strings: number; frets: number; cells: HarpejjiCell[] }
export class HarpejjiScale extends InstrumentScale {
  readonly id = 'harpejji' as const
  readonly label = msg('Harpejji')
  get strings() { return boardStrings(this.shape.boardStrings) }
  get frets() { return boardFrets(this.shape.boardFrets) }
  lowOf(_music: Conductor, octave: number) { return boardLow(60 + 12 * octave) }
  // the pitch classes of the zone's own scale (the cells lit, and the fret an aim with no distance takes)
  private own(zone: Pick<Zone, 'root' | 'scale'>) { return new Set((SCALES[zone.scale]?.steps ?? SCALES.major.steps).map(s => pc(zone.root + s))) }
  // a cell's note: its own, or without Notas cromáticas (`snap`) the zone's scale's nearest
  private play(music: Conductor, m: number, snap?: boolean) { return snap ? music.snap(m) : m }
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'snap'>): HarpejjiLayout {
    const strings = this.strings, frets = this.frets, low = this.lowOf(music, q.octave), own = this.own(music.zone)
    const cells: HarpejjiCell[] = []
    for (let s = 0; s < strings; s++) for (let f = 0; f < frets; f++) {
      const midi = boardNote(low, s, f), inScale = own.has(pc(midi))
      cells.push({ index: s * frets + f, string: s, fret: f, midi, name: LETTERS[pc(midi)], degree: inScale ? music.degreeOf(midi) + 1 : 0, inScale, natural: isNatural(midi) })
    }
    return { low, strings, frets, cells }
  }
  // the direction a string points on a side and the ring of reach a fret covers (the drawing)
  angleOf(string: number, right = true) { return guitarStringAngle(string, right, this.strings) }
  ringOf(fret: number) { return fretRing(fret, this.frets) }
  /** The cell under the aim: its direction's string (on her left upside down), its normalized position across the
   * fan (0..1), and its reach's fret; with no distance (`free`, the keys), the string's lowest fret in the zone's scale. */
  touch(music: Conductor, q: Pick<ToneQuery, 'angle' | 'reach' | 'octave' | 'free'>) {
    const strings = this.strings, frets = this.frets, p = guitarStringPos(q.angle, strings)
    const own = q.free ? this.own(music.zone) : null
    const fret = own ? openFret(this.lowOf(music, q.octave), p.string, frets, pc0 => own.has(pc0)) : fretAt(q.reach, frets)
    return { string: p.string, fret, u: p.u, index: p.string * frets + fret }
  }
  pool(music: Conductor, q: ToneQuery) {
    return [...new Set(this.layout(music, q).cells.map(c => this.play(music, c.midi, q.snap)))].sort((a, b) => a - b)
  }
  noteFor(music: Conductor, q: ToneQuery) {
    const t = this.touch(music, q)
    return this.play(music, boardNote(this.lowOf(music, q.octave), t.string, t.fret), q.snap)
  }
  cellAt(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return `j${t.string}:${t.fret}` }
  reachSpan(music: Conductor, q: ToneQuery): [number, number] { return this.ringOf(this.touch(music, q).fret) }
  // like the Violão's: the aim along the string does not slide the note (it is the next fret's); across the string it
  // bends it, up toward the higher string and down toward the lower; only a note on the same string is tied
  slideWay(): SlideWay { return 'off' }
  across(q: ToneQuery) { return guitarAcross(q.angle, this.strings) }
  // the Slide: the note follows the aim's reach along the string without frets (a semitone a fret; without Notas
  // cromáticas from a note of the zone's scale to the next)
  glideNote(music: Conductor, q: ToneQuery) {
    const t = this.touch(music, q), frets = this.frets, low = this.lowOf(music, q.octave)
    if (q.free) return this.noteFor(music, q)
    const r = Number.isFinite(q.reach) ? q.reach : 1
    const f = Math.max(0, Math.min(frets - 1, ((r - BOARD_NUT) / (1 - BOARD_NUT)) * frets - 0.5)), lo = Math.floor(f)
    const a = this.play(music, boardNote(low, t.string, lo), q.snap), b = lo + 1 < frets ? this.play(music, boardNote(low, t.string, lo + 1), q.snap) : a
    return a + (b - a) * (f - lo)
  }
  ties(music: Conductor, q: ToneQuery, from: string) { return from.startsWith(`j${this.touch(music, q).string}:`) }
  // the chord on the note aimed at, as the zone's key has it (lib/pigchicken/harpejji.ts, chordShape), kept on the
  // board; the highest first
  chord(music: Conductor, q: ToneQuery, n: number) {
    const zone = music.zone, root = this.noteFor(music, q)
    const shape = chordShape((SCALES[zone.chordScale] ?? SCALES.major).steps, zone.root, root, n)
    return fitBoard(shape.map(o => root + o), this.lowOf(music, q.octave), this.strings, this.frets)
  }
  cluster(music: Conductor, q: ToneQuery, n: number) { return this.chord(music, q, n).sort((a, b) => b - a) }
  noteRange(music: Conductor, q: ToneQuery): [number, number] { const low = this.lowOf(music, q.octave); return [low, boardNote(low, this.strings - 1, this.frets - 1)] }
  /** The cells of the chord's shape under the hand (their indexes in the layout), the aimed one first. */
  shapeCells(music: Conductor, q: ToneQuery, n: number, notes = this.chord(music, q, n)): number[] {
    const t = this.touch(music, q), frets = this.frets, low = this.lowOf(music, q.octave)
    const out = [t.index]
    for (const m of notes) {
      const c = cellNear(m, low, t.string, t.fret, this.strings, frets)
      if (c && !out.includes(c.string * frets + c.fret)) out.push(c.string * frets + c.fret)
    }
    return out
  }
  // arpeggios and phrases walk the zone's chord or scale, like the leque
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Violão: a guitar's neck around her (see the top of the file and lib/pigchicken/guitar.ts).
// Each rung is split by its string line into two halves: half 0 plays `midi` (in the zone's scale) and half 1 plays
// `midi2` (+1 semitone, or the next degree of the zone's scale when Notas cromáticas is off), with continuous slide
// between them.
export type GuitarCell = { index: number; string: number; fret: number; midi: number; name: string; degree: number; inScale: boolean }
// the neck: the note its strings are counted from (the zone's tonic for the scale's frets; the real low E on the
// chromatic one), its tuning, each open string (in degrees over that tonic, or in semitones over the low E) and its
// frets, string by string (index = string × frets + fret). chromatic: a semitone a fret (Notas cromáticas)
export type GuitarLayout = { tonic: number; strings: number; frets: number; tuning: GuitarTuning; degrees: number[]; chromatic: boolean; cells: GuitarCell[] }
type GuitarNeck = { steps: readonly number[]; tuning: GuitarTuning; degrees: number[]; tonic: number; chromatic: boolean }
export class GuitarScale extends InstrumentScale {
  readonly id: InstrumentScaleId = 'guitar'
  readonly label: string = msg('Violão vertical')
  readonly dragPlays: boolean = true
  get frets() { return guitarFrets(this.shape.guitarFrets) }
  get strings() { return guitarStrings(this.shape.guitarStrings) }
  // its open strings in a tuning, in semitones over the low E
  protected open(tuning: GuitarTuning) { return openStrings(tuning, this.strings) }
  // the neck: with Notas cromáticas (no `snap`) the tuning's real strings over the low E of the item's register;
  // without, the zone's own scale (what the frets walk), the tuning's strings in its degrees and the tonic they start from
  protected neck(music: Conductor, q: Pick<ToneQuery, 'octave' | 'tuning' | 'snap'>): GuitarNeck {
    const steps = SCALES[music.zone.scale]?.steps ?? SCALES.major.steps, tuning = tuningAt(q.tuning), centre = 60 + 12 * q.octave
    if (!q.snap) return { steps, tuning, degrees: this.open(tuning), tonic: lowE(centre), chromatic: true }
    const degrees = stringDegrees(tuning, steps, this.strings, this.open(tuning))
    return { steps, tuning, degrees, tonic: guitarTonic(music.zone.root, centre, degrees, steps), chromatic: false }
  }
  protected noteAt(n: GuitarNeck, string: number, fret: number) { return n.chromatic ? n.tonic + n.degrees[string] + fret : guitarNote(n.tonic, n.steps, n.degrees, string, fret) }
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'tuning' | 'snap'>): GuitarLayout {
    const neck = this.neck(music, q), { tuning, degrees, tonic } = neck, frets = this.frets, strings = this.strings
    const own = new Set(neck.steps.map(s => pc(music.zone.root + s)))
    const cells: GuitarCell[] = []
    for (let s = 0; s < strings; s++) for (let f = 0; f < frets; f++) {
      const midi = this.noteAt(neck, s, f), inScale = own.has(pc(midi))
      cells.push({ index: s * frets + f, string: s, fret: f, midi, name: LETTERS[pc(midi)], degree: inScale ? music.degreeOf(midi) + 1 : 0, inScale })
    }
    return { tonic, strings, frets, tuning, degrees, chromatic: neck.chromatic, cells }
  }
  // the ring of reach a fret covers (the drawing)
  ringOf(fret: number) { return fretRing(fret, this.frets, GUITAR_NUT) }
  /** The fret under the aim: the string of how high it points (on her left upside down), its normalized position
   * across the fan (0..1), and the fret of its reach; with no distance (`free`, the keys), the open string. */
  touch(q: Pick<ToneQuery, 'angle' | 'reach' | 'free'>) {
    const p = guitarStringPos(q.angle, this.strings), fret = q.free ? 0 : fretAt(q.reach, this.frets, GUITAR_NUT)
    return { string: p.string, fret, u: p.u, index: p.string * this.frets + fret }
  }
  pool(music: Conductor, q: ToneQuery) {
    return [...new Set(this.layout(music, q).cells.map(c => c.midi))].sort((a, b) => a - b)
  }
  noteFor(music: Conductor, q: ToneQuery) { const t = this.touch(q); return this.noteAt(this.neck(music, q), t.string, t.fret) }
  cellAt(_music: Conductor, q: ToneQuery) { const t = this.touch(q); return `g${t.string}:${t.fret}` }
  reachSpan(_music: Conductor, q: ToneQuery): [number, number] { return this.ringOf(this.touch(q).fret) }
  // frets: the aim along the string does not slide a held note (it is the next fret's); moving it across the string
  // bends it (up toward the higher string, down toward the lower: across), and only a note on the same string is tied
  slideWay(): SlideWay { return 'off' }
  across(q: ToneQuery) { return guitarAcross(q.angle, this.strings) }
  // the Slide (a bottleneck): the note follows the aim's reach along the string without frets, a semitone a fret on
  // the chromatic neck, from a degree to the next on the scale's; the fret's middle is its own note
  glideNote(music: Conductor, q: ToneQuery) {
    const n = this.neck(music, q), t = this.touch(q), frets = this.frets
    if (q.free) return this.noteAt(n, t.string, 0)
    const r = Number.isFinite(q.reach) ? q.reach : 1
    const f = Math.max(0, Math.min(frets - 1, ((r - GUITAR_NUT) / (1 - GUITAR_NUT)) * frets - 0.5)), lo = Math.floor(f)
    const a = this.noteAt(n, t.string, lo), b = lo + 1 < frets ? this.noteAt(n, t.string, lo + 1) : a
    return a + (b - a) * (f - lo)
  }
  ties(_music: Conductor, q: ToneQuery, from: string) { return from.startsWith(`g${this.touch(q).string}:`) }
  // the chord on the note aimed at, as the zone's key has it and a guitar voices it (lib/pigchicken/guitar.ts,
  // guitarChord), kept under the neck's highest note; low to high, the order the fingers pick it
  chord(music: Conductor, q: ToneQuery, n: number) {
    const zone = music.zone, neck = this.neck(music, q), root = this.noteFor(music, q)
    const top = Math.max(...neck.degrees.map((_, s) => this.noteAt(neck, s, this.frets - 1)))
    return fitNeck(guitarChord((SCALES[zone.chordScale] ?? SCALES.major).steps, zone.root, root, n).map(o => root + o), top)
  }
  cluster(music: Conductor, q: ToneQuery, n: number) { return this.chord(music, q, n) }
  noteRange(music: Conductor, q: ToneQuery): [number, number] { const pool = this.pool(music, q); return [pool[0], pool[pool.length - 1]] }
  /** The rungs of the chord under the hand (their indexes in the layout), the aimed one first: each other note on
   * the string its turn in the chord asks for (the next one up, then the next), the fewest frets away. */
  shapeCells(music: Conductor, q: ToneQuery, n: number, notes = this.chord(music, q, n)): number[] {
    const t = this.touch(q), lay = this.layout(music, q), out = [t.index]
    notes.slice(1).forEach((m, k) => {
      let best = -1, score = Infinity
      for (const c of lay.cells) {
        if (c.midi !== m || out.includes(c.index)) continue
        const d = Math.abs(c.fret - t.fret) * 10 + Math.abs(c.string - (t.string + k + 1))
        if (d < score) { score = d; best = c.index }
      }
      if (best >= 0) out.push(best)
    })
    return out
  }
  // arpeggios and phrases walk the zone's chord or scale, like the leque; no step is the fret's own note (on the
  // chromatic neck it may be outside the zone's scale)
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return n === 0 ? from : music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Violão horizontal: the same neck bent round her, a ring per string (see the top of the file and
// lib/pigchicken/guitar-ring.ts)
export class GuitarRingScale extends GuitarScale {
  readonly id: InstrumentScaleId = 'guitarRing'
  readonly label: string = msg('Violão horizontal')
  readonly stanceChords: boolean = true
  brush(from: string, to: string) { return ringBrush(from, to, this.frets) }
  /** The cell under the aim: its reach's string (with no distance, the keys, the lowest) and its direction's fret. */
  touch(q: Pick<ToneQuery, 'angle' | 'reach' | 'free'>) {
    const across = ringAcross(q.free ? 1 : q.reach, this.strings), string = ringString(q.free ? 1 : q.reach, this.strings)
    const fret = Math.floor(ringFretPos(q.angle, this.frets))
    return { string, fret, u: Math.max(0, Math.min(1, across - string)), index: string * this.frets + fret }
  }
  // the directions a fret covers and the stretch of reach a string's ring does (the drawing)
  edgesOf(fret: number) { return ringFretEdges(fret, this.frets) }
  bandOf(string: number) { return ringStringEdges(string, this.strings) }
  cellAt(_music: Conductor, q: ToneQuery) { const t = this.touch(q); return `o${t.string}:${t.fret}` }
  reachSpan(_music: Conductor, q: ToneQuery): [number, number] { return this.bandOf(this.touch(q).string) }
  across(q: ToneQuery) { return ringAcross(q.free ? 1 : q.reach, this.strings) }
  ties(_music: Conductor, q: ToneQuery, from: string) { return from.startsWith(`o${this.touch(q).string}:`) }
  // the Slide follows the aim round the string without frets (the fret's middle is its own note)
  glideNote(music: Conductor, q: ToneQuery) {
    const n = this.neck(music, q), t = this.touch(q), frets = this.frets
    const f = Math.max(0, Math.min(frets - 1, ringFretPos(q.angle, frets) - 0.5)), lo = Math.floor(f)
    const a = this.noteAt(n, t.string, lo), b = lo + 1 < frets ? this.noteAt(n, t.string, lo + 1) : a
    return a + (b - a) * (f - lo)
  }
  // the chord over a root by its kind, in semitones
  private kind(music: Conductor, q: ToneQuery, root: number) {
    const zone = music.zone
    return chordNotesOf(q.chordType, (SCALES[zone.chordScale] ?? SCALES.major).steps, zone.root, root)
  }
  // the notes of the stance's chord on the fret aimed at, the root first and up (`n` does not count: the chord says how
  // many); without Notas cromáticas each one is the zone's scale's nearest
  chord(music: Conductor, q: ToneQuery) {
    const root = this.noteFor(music, q)
    return [...new Set(this.kind(music, q, root).map(o => (q.snap ? music.snap(root + o) : root + o)))]
  }
  /** The chord under the aim in letters (C6/9); a note alone, only its letter. */
  chordName(music: Conductor, q: ToneQuery) { const root = this.noteFor(music, q); return LETTERS[pc(root)] + chordSuffix(q.chordType, this.kind(music, q, root)) }
  // the item's intervals do not count here
  voiced() { return null }
  /** The cells of some notes on the string aimed at, each as many frets on as it is semitones up. Twelve frets are the
   * whole ring and an octave: past the nut they go on round it, on the same letter an octave down. A letter the string
   * does not have (fewer frets) shows on the nearest cell that plays it (none: -1). */
  cellsOf(music: Conductor, q: ToneQuery, notes: readonly number[]): number[] {
    const t = this.touch(q), cells = this.layout(music, q).cells
    return notes.map(m => {
      let best = -1, score = Infinity
      for (const c of cells) {
        if (pc(c.midi) !== pc(m)) continue
        const d = (c.string === t.string ? 0 : 1e4) + Math.abs(c.midi - m) * 100 + Math.abs(c.fret - t.fret) + Math.abs(c.string - t.string)
        if (d < score) { score = d; best = c.index }
      }
      return best
    })
  }
  shapeCells(music: Conductor, q: ToneQuery): number[] { return this.cellsOf(music, q, this.chord(music, q)).filter(i => i >= 0) }
}

// Baixo: the Violão's two necks with a bass's strings (E A D G, a low B and a high C with five and six); the octave
// down is the item's Registro
export class BassScale extends GuitarScale {
  readonly id: InstrumentScaleId = 'bass'
  readonly label: string = msg('Baixo vertical')
  constructor() { super(); this.shape = { ...this.shape, guitarStrings: BASS_STRINGS } }
  protected open(tuning: GuitarTuning) { return bassStrings(tuning, this.strings) }
}
export class BassRingScale extends GuitarRingScale {
  readonly id: InstrumentScaleId = 'bassRing'
  readonly label: string = msg('Baixo horizontal')
  constructor() { super(); this.shape = { ...this.shape, guitarStrings: BASS_STRINGS } }
  protected open(tuning: GuitarTuning) { return bassStrings(tuning, this.strings) }
}

// Cordas soltas: a harp's open strings around her shoulder (see the top of the file)
const NATURALS = [0, 2, 4, 5, 7, 9, 11] // C D E F G A B
const LETTER_OF_PC = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6] // the letter LETTERS spells each pitch class with
export const STRING_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
// the harp's pedals: how the zone's key (its 7-note scale, "Acordes de") tunes each letter, in semitones over the
// natural note. One letter per degree, from the tonic's own letter up
export function stringTuning(zone: Pick<Zone, 'root' | 'chordScale'>): number[] {
  const own = SCALES[zone.chordScale]?.steps, steps = own?.length === 7 ? own : SCALES.major.steps
  const root = pc(zone.root), first = LETTER_OF_PC[root], acc = [0, 0, 0, 0, 0, 0, 0]
  steps.forEach((s, k) => { const L = (first + k) % 7; let d = pc(root + s - NATURALS[L]); if (d > 6) d -= 12; acc[L] = d })
  return acc
}
// a string: its letter (0 = C … 6 = B), its note, where it points (the middle of its slice) and its name (F♯)
export type HarpString = { index: number; letter: number; midi: number; angle: number; name: string; degree: number; inScale: boolean }
// where the aim is on the strings: which one, how far along the radius (the aim's reach) and what that place plays
export type StringZone = 'flat' | 'string' | 'harmonic' | 'sharp'
export type StringTouch = { index: number; r: number; zone: StringZone }
// semitones a string's place adds to its note: flat under its start, sharp past its end, an octave in its middle
export const stringShift = (zone: StringZone) => (zone === 'flat' ? -1 : zone === 'sharp' ? 1 : zone === 'harmonic' ? 12 : 0)
export class StringsScale extends InstrumentScale {
  readonly id = 'strings' as const
  readonly label = msg('Cordas soltas')
  get count() { return clampInt(this.shape.strings, STRINGS_MIN, STRINGS_MAX, STRINGS_DEFAULT.strings) }
  // a string's slice: the lowest starts straight down and they go up clockwise, so the seam is at the ground
  angleOf(i: number) { return Math.PI / 2 + ((i + 0.5) * TAU) / this.count }
  stringAt(angle: number) {
    const n = this.count, a = angle - Math.PI / 2
    return Math.min(n - 1, Math.floor(((((a % TAU) + TAU) % TAU) / TAU) * n))
  }
  // the strings, low to high: one per letter from a C, three octaves and a C by default, around the item's octave
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): HarpString[] {
    const n = this.count, acc = stringTuning(music.zone), low = 60 + 12 * q.octave - 12 * Math.floor((n - 1) / 14)
    const own = SCALES[music.zone.scale]?.steps ?? SCALES.major.steps
    return Array.from({ length: n }, (_, i) => {
      const L = i % 7, midi = low + 12 * Math.floor(i / 7) + NATURALS[L] + acc[L]
      return { index: i, letter: L, midi, angle: this.angleOf(i), name: STRING_LETTERS[L] + (acc[L] > 0 ? '♯'.repeat(acc[L]) : '♭'.repeat(-acc[L])), degree: music.degreeOf(midi) + 1, inScale: own.includes(pc(midi - music.zone.root)) }
    })
  }
  touch(angle: number, reach: number): StringTouch {
    const { stringStart: a, stringEnd: b, harmonicWidth: w } = this.shape, r = Math.max(0, reach)
    const zone: StringZone = r < a ? 'flat' : r > b ? 'sharp' : Math.abs(r - (a + b) / 2) <= w / 2 ? 'harmonic' : 'string'
    return { index: this.stringAt(angle), r, zone }
  }
  pool(music: Conductor, q: ToneQuery) { return this.layout(music, q).map(s => s.midi) }
  noteFor(music: Conductor, q: ToneQuery) {
    const t = this.touch(q.angle, q.reach)
    return this.layout(music, q)[t.index].midi + stringShift(t.zone)
  }
  // a string's whole slice (its flat, harmonic and sharp places too)
  cellAt(_music: Conductor, q: ToneQuery) { return `s${this.stringAt(q.angle)}` }
  // arpeggios and phrases walk over the strings themselves, low to high
  walk(music: Conductor, from: number, n: number, set: PitchSet, _angle: number, _reach: number, q?: ToneQuery) {
    if (!q) return music.walk(from, n, set)
    const pool = this.pool(music, q)
    let i = pool.findIndex(m => m >= from)
    if (i < 0) i = pool.length - 1
    return pool[Math.max(0, Math.min(pool.length - 1, i + n))] ?? from
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Bateria: the kit's pieces around her (see the top of the file). The "note" under the aim is the piece's General
// MIDI number (the Caixa's between the pieces)
export class DrumsScale extends InstrumentScale {
  readonly id = 'drums' as const
  readonly label = msg('Bateria')
  pool() { return DRUM_PIECES.map(p => p.gm).sort((a, b) => a - b) }
  noteFor(_music: Conductor, q: ToneQuery) {
    const r = Math.max(0, Math.min(1, q.reach))
    return drumPiece(padAt(drumKit(), Math.cos(q.angle) * r, Math.sin(q.angle) * r, true)?.piece ?? 'snare').gm
  }
  walk(_music: Conductor, from: number) { return from }
  degreeOf() { return 0 }
  // the pieces do not follow the aim
  cellAt() { return '' }
}

// Estrela: the 12 notes on a star of hexagons (see the top of the file). The axis' note is D in the item's octave
// (D4 at octave 0): the right half goes up from it, the left half down
export const STAR_AXIS = 62
// a cell as drawn and played: its note, its name (E♭), whether it is a black key and whether its note is in the
// zone's scale (the drawing lights those a little; every cell plays)
export type StarKey = { index: number; midi: number; name: string; black: boolean; inScale: boolean; x: number; y: number }
export class StarScale extends InstrumentScale {
  readonly id = 'star' as const
  readonly label = msg('Estrela')
  get grid() { return starGrid(this.shape.starArm) }
  axisOf(octave: number) { return STAR_AXIS + 12 * Math.round(octave || 0) }
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): StarKey[] {
    const axis = this.axisOf(q.octave), zone = music.zone
    const own = new Set((SCALES[zone.scale]?.steps ?? SCALES.major.steps).map(s => pc(zone.root + s)))
    return this.grid.cells.map(c => { const midi = axis + c.semis; return { index: c.index, midi, name: LETTERS[pc(midi)], black: c.black, inScale: own.has(pc(midi)), x: c.x, y: c.y } })
  }
  /** The cell under the aim (-1: off the star or on its axis); clamp: the nearest cell when off it (a stick). */
  touch(angle: number, reach: number, clamp = false) {
    const p = starPoint(angle, Math.max(0, reach))
    return clamp ? starNearest(this.grid, p.x, p.y) : starCellAt(this.grid, p.x, p.y)
  }
  pool(_music: Conductor, q: ToneQuery) {
    const axis = this.axisOf(q.octave)
    return [...new Set(this.grid.cells.map(c => axis + c.semis))].sort((a, b) => a - b)
  }
  noteFor(_music: Conductor, q: ToneQuery) { return this.axisOf(q.octave) + this.grid.cells[this.touch(q.angle, q.reach, true)].semis }
  cellAt(_music: Conductor, q: ToneQuery) { return `t${this.touch(q.angle, q.reach, true)}` }
  // arpeggios and phrases walk the zone's chord or scale, like the leque
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Clavemusicum: 31 keys an octave round her (see the top of the file and lib/pigchicken/clave.ts)
// a key as drawn and played: its note (fractional), its name (Ġ♭) and whether it is in the zone's scale
export type ClaveKey = { index: number; midi: number; name: string; inScale: boolean }
export class ClaveScale extends InstrumentScale {
  readonly id = 'clave' as const
  readonly label = 'Clavemusicum'
  readonly stanceChords = true
  readonly dragPlays = true
  // the lowest key's C
  private lowOf(q: Pick<ToneQuery, 'octave'>) { return 48 + 12 * Math.round(q.octave || 0) }
  private midi(music: Conductor, q: Pick<ToneQuery, 'octave'>, k: number) { return claveMidi(k, this.lowOf(q), music.zone.root) }
  private own(music: Conductor) { return claveOwn((SCALES[music.zone.scale] ?? SCALES.major).steps, music.zone.root) }
  // without Notas cromáticas a key outside the zone's scale plays the nearest one in it
  private fit(music: Conductor, k: number, snap?: boolean) {
    if (!snap) return k
    const own = this.own(music)
    for (let d = 0; d < 31; d++) for (const at of [k - d, k + d]) if (own.has(((at % 31) + 31) % 31)) return at
    return k
  }
  layout(music: Conductor, q: Pick<ToneQuery, 'octave'>): ClaveKey[] {
    const own = this.own(music)
    return Array.from({ length: CLAVE_KEYS }, (_, k) => ({ index: k, midi: this.midi(music, q, k), name: claveName(k), inScale: own.has(k % 31) }))
  }
  /** The key under the aim. */
  touch(q: Pick<ToneQuery, 'angle' | 'reach' | 'free'>) { return claveTouch(q.angle, q.reach, q.free) }
  private keyOf(music: Conductor, q: ToneQuery) { return this.fit(music, this.touch(q), q.snap) }
  pool(music: Conductor, q: ToneQuery) { return this.layout(music, q).map(k => k.midi) }
  noteFor(music: Conductor, q: ToneQuery) { return this.midi(music, q, this.keyOf(music, q)) }
  cellAt(_music: Conductor, q: ToneQuery) { return `k${this.touch(q)}` }
  reachSpan(_music: Conductor, q: ToneQuery): [number, number] { return claveBand(this.touch(q), q.angle) }
  // keys: a held note does not slide
  slideWay(): SlideWay { return 'off' }
  // the Slide goes round the keyboard through every pitch between the keys
  glideNote(music: Conductor, q: ToneQuery) { return this.midi(music, q, Math.max(0, Math.min(CLAVE_KEYS - 1, clavePos(q.angle)))) }
  // the stance's chord over the key `k`, in steps
  private steps(music: Conductor, q: ToneQuery, k: number): readonly number[] {
    const own = chordTypeAt(q.chordType).steps
    if (own) return own
    const zone = music.zone, root = Math.round(claveMidi(k, 0, zone.root))
    return claveSteps(chordNotesOf(q.chordType, (SCALES[zone.chordScale] ?? SCALES.major).steps, zone.root, root))
  }
  /** The notes of the stance's chord on the key aimed at, the root first and up. */
  chord(music: Conductor, q: ToneQuery) {
    const k = this.keyOf(music, q)
    return [...new Set(this.steps(music, q, k).map(s => this.fit(music, k + s, q.snap)))].map(at => this.midi(music, q, at))
  }
  cluster(music: Conductor, q: ToneQuery) { return this.chord(music, q) }
  chordName(music: Conductor, q: ToneQuery) {
    const k = this.keyOf(music, q), type = chordTypeAt(q.chordType)
    return claveName(k) + (type.notes ? type.suffix : chordSuffix(q.chordType, chordNotesOf(q.chordType, (SCALES[music.zone.chordScale] ?? SCALES.major).steps, music.zone.root, Math.round(claveMidi(k, 0, music.zone.root)))))
  }
  // the item's intervals do not count here
  voiced() { return null }
  // a note past the last key shows an octave down, on the same letter
  cellsOf(music: Conductor, q: ToneQuery, notes: readonly number[]) { return notes.map(m => claveShown(claveKeyOf(m, this.lowOf(q), music.zone.root))) }
  shapeCells(music: Conductor, q: ToneQuery) { return this.cellsOf(music, q, this.chord(music, q)) }
  brush(from: string, to: string) { return claveBrush(from, to) }
  // arpeggios and phrases go up the zone's scale, or its thirds, from the key
  walk(music: Conductor, from: number, n: number, set: PitchSet) {
    if (!n) return from
    const steps = claveSteps((SCALES[music.zone.scale] ?? SCALES.major).steps), start = claveKeyOf(from, 0, music.zone.root), tonic = claveKeyOf(music.zone.root % 12, 0, music.zone.root)
    const over = start - tonic, octave = Math.floor(over / 31), near = steps.reduce((b, s, i) => (Math.abs(s - (over - octave * 31)) < Math.abs(steps[b] - (over - octave * 31)) ? i : b), 0)
    const at = near + n * (set === 'chord' ? 2 : 1), o = Math.floor(at / steps.length)
    return from + ((octave + o) * 31 + steps[at - o * steps.length] - over) * CLAVE_STEP
  }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// Vara: a trombone's slide (see the top of the file and lib/pigchicken/trombone.ts)
export class SlideScale extends InstrumentScale {
  readonly id = 'slide' as const
  readonly label = msg('Vara')
  layout(music: Conductor, q: Pick<ToneQuery, 'octave' | 'slide'>): SlideLayout { return slideLayout(music.zone.root, 60 + 12 * q.octave, q.slide ?? SLIDE_SHAPE) }
  // the notes in tune on a band (the zone's scale with Notas cromáticas off)
  targets(music: Conductor, lay: SlideLayout, k: number, q: Pick<ToneQuery, 'snap'>) { return slideTargets(lay.bands[k], music.zone, !!q.snap) }
  /**
   * With the keys (no reach): the notes the slide has, low to high, by where the aim points (as the bands: on her
   * left the mirror, low up), each where the slide
   * plays it nearest to where it is now (the band and the slide's place `at`).
   */
  freeTarget(music: Conductor, q: ToneQuery) {
    const lay = this.layout(music, q), x = (q.slide ?? SLIDE_SHAPE).x
    const all = new Map<number, { band: number; at: number }>()
    lay.bands.forEach((b, k) => {
      const keep = new Set(this.targets(music, lay, k, q))
      for (const m of b.marks) {
        if (!keep.has(m.midi)) continue
        const was = all.get(m.midi)
        if (!was || Math.abs(m.at - x) < Math.abs(was.at - x)) all.set(m.midi, { band: k, at: m.at })
      }
    })
    const notes = [...all.keys()].sort((a, b) => a - b)
    const up = slideUp(q.angle)
    const midi = notes[Math.max(0, Math.min(notes.length - 1, Math.round(((up + 1) / 2) * (notes.length - 1))))]
    return { midi, ...all.get(midi)! }
  }
  // the band under the aim (with the keys, the one the slide plays the note on) and where the slide is
  touch(music: Conductor, q: ToneQuery) {
    const lay = this.layout(music, q), sh = q.slide ?? SLIDE_SHAPE
    const k = q.free ? this.freeTarget(music, q).band : slideBandAt(q.angle, lay.bands.length)
    return { lay, sh, k, band: lay.bands[k], targets: this.targets(music, lay, k, q) }
  }
  // the slide's pitch, pulled in tune by the Encaixe
  glideNote(music: Conductor, q: ToneQuery) {
    const t = this.touch(music, q)
    return snapPitch(slidePitch(t.band, t.sh.x, t.lay.valve), t.targets, t.sh.snap, t.sh.v)
  }
  pool(music: Conductor, q: ToneQuery) { return this.touch(music, q).targets.slice().sort((a, b) => a - b) }
  noteFor(music: Conductor, q: ToneQuery) {
    const t = this.touch(music, q)
    return nearestTarget(this.glideNote(music, q), t.targets) ?? Math.round(slidePitch(t.band, t.sh.x, t.lay.valve))
  }
  // the band (and the valves): the slide along it glides, another band is another partial (the valves, another tube)
  cellAt(music: Conductor, q: ToneQuery) { const t = this.touch(music, q); return `v${t.band.partial}:${t.lay.valve}` }
  // whether the band under the aim is the pedal (a big, slow note that asks for twice the breath)
  pedalAt(music: Conductor, q: ToneQuery) { return this.touch(music, q).band.partial === 1 }
  walk(music: Conductor, from: number, n: number, set: PitchSet) { return music.walk(from, n, set) }
  degreeOf(music: Conductor, m: number) { return music.degreeOf(m) }
}

// the Cordas soltas themselves (the strings' own layout and touch, beyond what every scale answers)
export const STRINGS_SCALE = new StringsScale()
// the Estrela itself (its grid, layout and touch)
export const STAR_SCALE = new StarScale()
// the Clavemusicum itself (its keys)
export const CLAVE_SCALE = new ClaveScale()
export const INSTRUMENT_SCALES: Record<InstrumentScaleId, InstrumentScale> = {
  primary: new PrimaryScale(), fifths: new FifthsScale(), tension: new TensionScale(), spiral: new SpiralScale(), harmonic: new HarmonicFieldScale(), hang: new HangScale(), triple: new TripleFluteScale(), marimbula: new MarimbulaScale(), registers: new RegistersScale(), harmonica: new HarmonicaScale(), didge: new DidgeScale(), slide: new SlideScale(), harpejji: new HarpejjiScale(), guitar: new GuitarScale(), guitarRing: new GuitarRingScale(), bass: new BassScale(), bassRing: new BassRingScale(), strings: STRINGS_SCALE, star: STAR_SCALE, clave: CLAVE_SCALE, drums: new DrumsScale(),
}
export const isInstrumentScaleId = (v: unknown): v is InstrumentScaleId => typeof v === 'string' && (INSTRUMENT_SCALE_IDS as string[]).includes(v)

// an item's scale list, checked: known ids, no repeats, in the panel's order, at least the primary one
export function cleanScales(v: unknown): InstrumentScaleId[] | null {
  if (!Array.isArray(v)) return null
  const set = new Set(v.filter(isInstrumentScaleId))
  const out = INSTRUMENT_SCALE_IDS.filter(id => set.has(id))
  return out.length ? out : null
}

// the scale at an index of an item's list (clamped; the primary one when the list is empty)
export function scaleAt(list: readonly InstrumentScaleId[] | undefined, i: number | undefined): InstrumentScale {
  if (!list?.length) return INSTRUMENT_SCALES.primary
  return INSTRUMENT_SCALES[list[Math.max(0, Math.min(list.length - 1, Math.round(i ?? 0)))]]
}

// the notes a chart region's chord holds, from `lo` to `hi` (tests, the drawing)
export const regionNotes = (r: ScaleRegion, lo: number, hi: number) => pcNotes(r.root, r.chord, lo, hi)
