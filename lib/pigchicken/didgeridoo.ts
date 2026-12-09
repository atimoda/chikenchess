// The Didgeridoo (the Yolŋu's yidaki): pure rules, no sound, no drawing, no combat state. The scale built on them is
// DidgeScale (lib/pigchicken/instrument-scales.ts); the Pátio's combat (lib/pigchicken/combat.ts) plays them.
// docs/mechanics/patio/didgeridoo.md
//   Drone: one note, the zone's tonic in the tube's register (a real didgeridoo's: A1 to G♯2). Atirar held keeps
//     it; nothing the aim does starts it again.
//   Boca (the mouth, the aim far): the shape of the mouth and tongue brings out one harmonic of the drone (the
//     vowels u, o, a, e, i). The cells: the drone's harmonics 4 to 12 that fall on a note of the zone's scale, within
//     HARMONIC_TOLERANCE cents (the 7th is 31 cents under the tempered minor seventh, the 11th half way between the
//     fourth and the tritone). They sound in the tube's own tuning (harmonicHz); the note in flight is the tempered
//     note nearest.
//   Voz (the voice, the aim near): she sings into the tube a note of the zone's tonic chord in the octave over the
//     drone (tonic, third, fifth, the tonic above); the voice beats against the drone (sum and difference tones).
//   Toots: blown harder the lips jump to the tube's next resonances: the 1st toot the zone's third an octave over
//     the drone (a tenth: a real tube's is about a tenth to an eleventh up), the 2nd the tonic two octaves up.
//     Correr held with the note sounding plays the item's toot (ItemDef.toot) instead of the drone; let go, the
//     drone comes back, tied. Neither the aim nor her stance changes which note it is.
//   Respiração circular: the breath in does not stop the drone (the cheeks keep pushing the air in the mouth while
//     she breathes in through the nose): for BREATH_TIME s it is softer and closed (BREATH_DIP), and breath comes
//     back: all of it on the beat, BREATH_OFF_BEAT of it off the beat, BREATH_AUTO when she ran out and breathed
//     by herself. The drone's note in flight is let go at each breath; the longer it sounded, the more it harmonizes
//     (droneDamage).

const pc = (n: number) => ((n % 12) + 12) % 12
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export const DIDGE_HARMONICS = [4, 5, 6, 7, 8, 9, 10, 11, 12] as const
/** How far (cents) a harmonic may be from a note of the zone's scale and still count as that note. */
export const HARMONIC_TOLERANCE = 55
/** The fewest cells the Boca ring has: with fewer harmonics in the scale, every harmonic counts. */
export const HARMONICS_MIN = 3

/** Semitones a harmonic is over its fundamental. */
export const harmonicSemis = (h: number) => 12 * Math.log2(h)
/** The frequency (Hz) of the drone's harmonic `h`, in the tube's own (natural) tuning. */
export const harmonicHz = (drone: number, h: number) => hz(drone) * h

// one cell of the Boca ring: the harmonic, the tempered note it counts as and how far off it the harmonic sounds
export type DroneHarmonic = { h: number; midi: number; cents: number }

/**
 * The Boca ring's cells for a drone, low to high: its harmonics 4 … 12 that fall on a note of the zone's scale
 * (`scale`: the scale's pitch classes). Fewer than HARMONICS_MIN: every harmonic, each as the tempered note nearest.
 */
export function droneHarmonics(drone: number, scale: readonly number[]): DroneHarmonic[] {
  const inScale = new Set(scale.map(pc))
  const all = DIDGE_HARMONICS.map(h => {
    const exact = drone + harmonicSemis(h), near = Math.round(exact)
    return { h, exact, near }
  })
  const fit: DroneHarmonic[] = []
  for (const { h, exact, near } of all) {
    let best: DroneHarmonic | null = null
    for (const m of [near - 1, near, near + 1]) {
      const cents = (exact - m) * 100
      if (!inScale.has(pc(m)) || Math.abs(cents) > HARMONIC_TOLERANCE) continue
      if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { h, midi: m, cents }
    }
    if (best) fit.push(best)
  }
  if (fit.length >= HARMONICS_MIN) return fit
  return all.map(({ h, exact, near }) => ({ h, midi: near, cents: (exact - near) * 100 }))
}

/** The Voz ring's notes, low to high: the zone's tonic chord in the octave over the drone, and the tonic above. */
export function droneVoices(drone: number, third: number, fifth: number): number[] {
  return [drone + 12, drone + 12 + third, drone + 12 + fifth, drone + 24]
}

export const TOOTS_MAX = 2
/** The toot's note: the 1st the zone's third an octave over the drone (a tenth), the 2nd the tonic two octaves up. */
export function tootNote(drone: number, third: number, toot: number): number {
  return toot >= 2 ? drone + 24 : drone + 12 + third
}
/** The toot is blown harder: it never plays (or spends breath) softer than this dynamic, whatever her stance's is
 * (Correr held standing still crouches her, which would play it Pianissimo). */
export const TOOT_DYNAMIC = 'f'
/** The toot a number asks for (an item's Toot): 0 none, 1 or 2. */
export const tootOf = (n: number | undefined) => (Number.isFinite(n) ? Math.max(0, Math.min(TOOTS_MAX, Math.round(n!))) : 0)

// ---------- Respiração circular ----------
export const BREATH_TIME = 0.2 // s a breath in lasts (the drone goes on, softer and closed)
export const BREATH_DIP = 0.55 // the drone's loudness during it, of what it was
export const BREATH_ON_BEAT = 1 // the share of her whole breath a breath in on the beat gives back
export const BREATH_OFF_BEAT = 0.6 // off the beat
export const BREATH_AUTO = 1 / 3 // out of air, breathing in by herself
export type BreathKind = 'beat' | 'off' | 'auto'
export const BREATH_BACK: Record<BreathKind, number> = { beat: BREATH_ON_BEAT, off: BREATH_OFF_BEAT, auto: BREATH_AUTO }

/** Which breath a breath in asked for (Recarregar) is: on the beat within `window` s of it, off it otherwise. */
export const breathKind = (offBeat: number, window: number): BreathKind => (offBeat <= window ? 'beat' : 'off')

/** The breath (the magazine) after a breath in: `kind`'s share of the whole magazine more, up to full. */
export function breathIn(ammo: number, mag: number, kind: BreathKind): number {
  if (!(mag > 0)) return ammo
  return Math.min(mag, Math.max(0, ammo) + mag * BREATH_BACK[kind])
}

export const DRONE_DAMAGE_MIN = 0.4
/** How much of the item's harmony a drone's note carries when it is let go: DRONE_DAMAGE_MIN at once, all of it
 * after a whole breath (`breath` s) of sounding. */
export function droneDamage(sounded: number, breath: number): number {
  if (!(breath > 0)) return 1
  return DRONE_DAMAGE_MIN + (1 - DRONE_DAMAGE_MIN) * Math.max(0, Math.min(1, sounded / breath))
}

// ---------- the notes in flight ----------
// each note's size, speed and harmony, of the item's own (and how many enemies it goes through, when not the item's):
// the drone's is the item's note, big and slow; a cell's (the mouth changing shape) small and quick; the toot's thin,
// fast and straight (no wave), with a little more harmony than the drone's
export type NotePart = { size: number; speed: number; damage: number; pierce?: number; wave?: number }
export const DRONE_NOTE: NotePart = { size: 1, speed: 1, damage: 1 }
export const CELL_NOTE: NotePart = { size: 0.36, speed: 1.83, damage: 0.45 }
export const TOOT_NOTE: NotePart = { size: 0.27, speed: 2.67, damage: 1.1, pierce: 1, wave: 0 }

// ---------- the mouth (what the sound follows) ----------
// formant: the frequency (Hz) the mouth brings out of the drone (0: closed, nothing brought out); sing: the note
// (MIDI) she sings into the tube (null: she does not); closed: the breath in (the cheeks: softer and darker)
export type Mouth = { formant: number; sing: number | null; closed?: boolean }
export const MOUTH_SHUT: Mouth = { formant: 0, sing: null }
