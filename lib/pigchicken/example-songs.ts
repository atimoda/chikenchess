// The example songs of the jukebox (Exemplo): a band for each style. The background is a zone's style (its
// recorded beat and its bass line, zone-styles.ts) and every alien is an instrument of the band (its variation's
// Timbre do rebate, alien-catalog.ts): rebated with a weapon, the taco or the wing, its note plays that instrument; an
// instrument in hand plays its own.
//
// Each song is written as tracks, one per instrument: a track starts on a bar and has one pattern per bar ("|"
// between bars). A bar is its tokens spread evenly over its 4 beats (4 tokens: quarter notes; 8: eighths): a number
// is a lane of the song's fan (0 = the lowest), "x" the track's lane (for the drums), "." a rest and "_" alone an
// empty bar. The notes of a track that follow each other become one alien, up to 8 notes; a rest longer than the
// track's gap starts a new one; one with fewer than 5 notes flies past her. The band takes turns: no two notes are less than half a beat apart (tests check it).
import { msg } from '../i18n'
import { fanNotes, songFan } from './fan'
import { BUILTIN_BY_ID } from './alien-catalog'
import { cleanAmbience } from './zone-ambience'
import { ZONE_STYLES } from './zone-styles'
import type { Song, SongAlien, SongNote } from './note-stage'

export type Track = { v: string; bar: number; bars: string; lane?: number; gap?: number; max?: number }
export type ExampleDef = {
  id: string; name: string; style: string; root: number; scale: Song['music']['zone']['scale']; bpm: number; color: string; intro: string
  tracks: Track[]; pauses?: Song['pauses']
}

// aliens with fewer notes than this fly past her instead of coming in
export const PASS_BELOW = 5

// the notes of one track, in beats from the song's start
export function trackNotes(t: Track, lanes: number[]): SongNote[] {
  const out: SongNote[] = []
  t.bars.split('|').forEach((bar, i) => {
    const toks = bar.trim().split(/\s+/)
    if (toks.length === 1 && toks[0] === '_') return
    const step = 4 / toks.length
    toks.forEach((tok, j) => {
      if (tok === '.') return
      const lane = tok === 'x' ? t.lane ?? Math.floor(lanes.length / 2) : Number(tok)
      if (!Number.isInteger(lane) || lane < 0 || lane >= lanes.length) throw new Error(`example song: lane ${tok} in ${t.v} at bar ${t.bar + i}`)
      out.push({ beat: (t.bar + i) * 4 + j * step, midi: lanes[lane] })
    })
  })
  return out
}

// the aliens of a track: the notes that follow each other, up to `max` each
export function trackAliens(t: Track, lanes: number[]): SongAlien[] {
  const v = BUILTIN_BY_ID[t.v]
  if (!v) throw new Error(`example song: no variation ${t.v}`)
  const gap = t.gap ?? 2, max = t.max ?? 8, out: SongAlien[] = []
  let cur: SongNote[] = []
  // a short phrase flies past her (too few notes to turn it into a bird before it would touch her)
  const close = () => { if (cur.length) out.push({ species: v.species, variant: v.id, notes: cur, ...(cur.length < PASS_BELOW ? { move: 'pass' as const } : {}) }); cur = [] }
  for (const n of trackNotes(t, lanes)) {
    const last = cur[cur.length - 1]
    if (last && (n.beat - last.beat > gap || cur.length >= max)) close()
    cur.push(n)
  }
  close()
  return out
}

export function buildExample(d: ExampleDef): Song {
  const st = ZONE_STYLES.find(s => s.id === d.style)
  if (!st) throw new Error(`example song: no style ${d.style}`)
  const fan = songFan(d.root, d.scale), lanes = fanNotes(fan) as number[]
  const aliens = d.tracks.flatMap(t => trackAliens(t, lanes)).sort((a, b) => a.notes[0].beat - b.notes[0].beat)
  return {
    id: d.id, name: d.name, intro: d.intro, noteMode: 'fan', introBars: 2, fan, aliens,
    ...(d.pauses && { pauses: d.pauses }),
    music: {
      zone: { id: `templo-${d.id}`, name: d.name, root: d.root, scale: d.scale, chordScale: st.chordScale, bpm: d.bpm, feel: st.feel, progression: st.progression.slice(), color: d.color, ambience: cleanAmbience(st.ambience) },
      layers: ['gong'], melody: [0, 1, 2, 3], groove: 0,
    },
  }
}

// ---------- Disco da Galinha: Lá dórico, Am7 | Bm7 ----------
// lanes: 0 A3 · 1 B · 2 C · 3 D · 4 E · 5 F♯ · 6 G · 7 A4 · 8 B · 9 C · 10 D · 11 E · 12 F♯ · 13 G5
const CHORUS_DISCO = '9 . 9 . 11 . 9 . | 10 . 8 . 7 . . . | 9 . 9 . 11 . 13 . | 12 . 10 . 8 . . .'
const DISCO: ExampleDef = {
  id: 'exemplo-disco', name: msg('Disco da Galinha'), style: 'disco', root: 57, scale: 'dorian', bpm: 120, color: '#ff4fd8',
  intro: msg('Uma banda inteira de aliens: com arma, taco ou asa, cada nota rebatida toca o instrumento de quem atirou.'),
  tracks: [
    // intro: the bass and the claps
    { v: 'jelly-baixo', bar: 0, bars: '0 . 7 . 0 . 7 . | 1 . 8 . 1 . 8 . | 0 . 7 . 0 . 7 . | 1 . 8 . . . . .' },
    { v: 'drum-palmas', bar: 3, bars: '. . . . x . x .', lane: 7 },
    // the guitar's off-beats
    { v: 'drum-prato', bar: 4, bars: 'x . . .', lane: 11 },
    { v: 'jelly-violao', bar: 4, bars: '. 4 . 6 . 4 . 6 | . 5 . 7 . 5 . 7 | . 4 . 6 . 4 . 6 | . 5 . 7 . 8 . 10' },
    // chorus: the trumpets, then the keys' stabs
    { v: 'lantern-trompete', bar: 8, bars: CHORUS_DISCO },
    { v: 'drum-palmas', bar: 9, bars: '. . . . . . x . | _ | . . . . . . x .', lane: 7, gap: 8 },
    { v: 'jelly-teclado', bar: 12, bars: '2 . 4 . . 6 . . | 3 . 5 . . 7 . . | 2 . 4 . . 6 . . | 3 . 5 . 7 . 8 .' },
    { v: 'drum-palmas', bar: 12, bars: '. . . . . . x . | _ | . . . . . . x .', lane: 7, gap: 8 },
    // second verse: the bass with the hi-hat
    { v: 'jelly-baixo', bar: 16, bars: '0 . . 0 7 . 0 . | 1 . . 1 8 . 1 . | 0 . . 0 7 . 0 . | 1 . . 1 8 . 10 . | 0 . . 0 7 . 0 . | 1 . . 1 8 . 1 . | 0 . . 0 7 . 0 . | 1 . . 1 8 . 10 .' },
    { v: 'drum-chimbal', bar: 17, bars: '. . x . . . . . | _ | . . x . . . . . | _ | . . x . . . . . | _ | . . x . . . . .', lane: 12, gap: 8 },
    // second chorus: the trumpets, the guitar answers higher
    { v: 'lantern-trompete', bar: 24, bars: CHORUS_DISCO },
    { v: 'drum-palmas', bar: 25, bars: '. . . . . . x . | _ | . . . . . . x .', lane: 7, gap: 8 },
    { v: 'jelly-violao', bar: 28, bars: '. 7 . 9 . 7 . 9 | . 8 . 10 . 8 . 10 | . 9 . 11 . 9 . 11 | . 10 . 12 . 10 . 8' },
    // break: a cymbal and the keys climbing
    { v: 'drum-prato', bar: 32, bars: 'x . . .', lane: 11 },
    { v: 'jelly-teclado', bar: 32, bars: '. . 7 . | 8 . . . | 9 . . . | 10 . 11 . 12 . 13 .', gap: 4 },
    // last chorus, higher
    { v: 'lantern-trompete', bar: 36, bars: '11 . 11 . 13 . 11 . | 12 . 10 . 8 . . . | 11 . 13 . 11 . 9 . | 10 . 8 . 7 . . .' },
    { v: 'drum-palmas', bar: 37, bars: '. . . . . . x . | _ | . . . . . . x .', lane: 7, gap: 8 },
    // guitar and keys take turns
    { v: 'jelly-violao', bar: 40, bars: '. 4 . 6 . 4 . 6 | _ | . 4 . 6 . 7 . 9' },
    { v: 'jelly-teclado', bar: 41, bars: '3 . 5 . . 7 . . | _ | 3 . 5 . 7 . 8 .' },
    // ending
    { v: 'jelly-baixo', bar: 44, bars: '0 . 7 . 0 . 7 . | 1 . 8 . 1 . 8 . | 0 . 7 . 0 . 7 .' },
    { v: 'drum-prato', bar: 47, bars: 'x . . .', lane: 11 },
  ],
}

// ---------- Samba no Pátio: Ré pentatônica maior, D | Bm | Em | A ----------
// lanes: 0 D4 · 1 E · 2 F♯ · 3 A · 4 B · 5 D5 · 6 E · 7 F♯ · 8 A · 9 B5
const CHORUS_SAMBA = '8 . 7 . 5 . 7 . | 9 . . 7 . 5 . . | 6 . 9 . 6 . 4 . | 8 . 6 . . . . . | 8 . 7 . 5 . 3 . | 4 . 5 . 7 . 9 . | 9 . 6 . 4 . 6 . | 8 . . . . . . .'
const FILL_SAMBA = '_ | _ | _ | . . . . x . x x | _ | _ | _ | . . x . x . x x'
const SAMBA: ExampleDef = {
  id: 'exemplo-samba', name: msg('Samba no Pátio'), style: 'samba', root: 62, scale: 'majorPenta', bpm: 100, color: '#2ec27e',
  intro: msg('Violão, flauta e trompete na roda, com surdo e platinela. Rebata no tempo do samba!'),
  tracks: [
    // intro: the surdo, then the jingles
    { v: 'drum-bumbo', bar: 0, bars: '. x . x | . x . x | . x . x | . x . x', lane: 0 },
    { v: 'mini-platinela', bar: 2, bars: 'x . x . | x . x .', lane: 9 },
    // theme: the guitar, the surdo in its gaps
    { v: 'jelly-violao', bar: 4, bars: '0 . 2 3 . 5 . . | 4 . 5 . 4 2 . . | 1 . 4 . 6 . 4 . | 3 . 1 3 . 6 . . | 5 . 3 5 . 7 . . | 7 . 5 . 4 . 2 . | 1 . 4 6 . 4 . . | 3 . 6 . 8 . . .' },
    { v: 'drum-bumbo', bar: 4, bars: '. . . x | _ | _ | . . . x | . . . x | _ | . . . x | . . . x', lane: 0, gap: 8 },
    // chorus: the flute sings, the jingles fill
    { v: 'lantern-flauta', bar: 12, bars: CHORUS_SAMBA },
    { v: 'mini-platinela', bar: 12, bars: FILL_SAMBA, lane: 9, gap: 8 },
    // second verse: trumpet and guitar take turns
    { v: 'lantern-trompete', bar: 20, bars: '5 . 5 7 . 8 . . | _ | 6 . 6 4 . 6 . . | _ | 7 . 8 7 . 5 . . | _ | 9 . 6 . 4 . 1 .', gap: 4 },
    { v: 'jelly-violao', bar: 21, bars: '4 . 2 . 0 . . . | _ | 3 . 1 . 3 . . . | _ | 4 . 5 . 7 . . . | _ | 3 . 6 . 8 . . .', gap: 4 },
    // batucada: the surdo and the jingles
    { v: 'drum-bumbo', bar: 28, bars: '. x . x | . x . x | . x . x', lane: 0 },
    { v: 'mini-platinela', bar: 28, bars: 'x . x . | x . x . | x . x . | x . x x x . x x', lane: 9 },
    // last chorus
    { v: 'lantern-flauta', bar: 32, bars: CHORUS_SAMBA },
    { v: 'mini-platinela', bar: 32, bars: FILL_SAMBA, lane: 9, gap: 8 },
    // ending: guitar and trumpet, the trumpet holds the last note
    { v: 'jelly-violao', bar: 40, bars: '0 . 2 3 . 5 . . | _ | 1 . 4 6 . 9 . .', gap: 4 },
    { v: 'lantern-trompete', bar: 41, bars: '7 . 5 . 4 . . . | _ | 8 . 6 . 8 . . . | 5 . . .', gap: 4 },
  ],
}

// ---------- Rock das Ilhas: Mi pentatônica menor, Em | D | A | Em ----------
// lanes: 0 E4 · 1 G · 2 A · 3 B · 4 D5 · 5 E · 6 G · 7 A · 8 B · 9 D6
const RIFF_ROCK = '0 . 0 . 3 . 5 . | 4 . 4 . 2 . . . | 2 . 2 . 5 . 7 . | 5 . 3 . 1 . 0 .'
const SOLO_ROCK = '5 . . . 6 . 8 . | 9 . . . 7 . 4 . | 7 . 5 . 7 . 9 . | 8 . . . . . . . | 5 . 6 . 8 . 6 . | 7 . 9 . 7 . 4 . | 5 . 7 . 5 . 2 . | 3 . . . 5 . . .'
const ROCK: ExampleDef = {
  id: 'exemplo-rock', name: msg('Rock das Ilhas'), style: 'rock', root: 64, scale: 'minorPenta', bpm: 140, color: '#ff6b5b',
  intro: msg('Violão no riff, baixo pesado e um violino solando. Bateria nos aliens de tambor.'),
  tracks: [
    // intro: the drums count in
    { v: 'drum-prato', bar: 0, bars: 'x . . .', lane: 8 },
    { v: 'drum-caixa', bar: 0, bars: '. . x . | . . x . | . . x . | . . . . x . x x', lane: 5, gap: 4 },
    { v: 'drum-bumbo', bar: 1, bars: 'x . . . | x . . . | x . . .', lane: 0, gap: 4 },
    // the riff, twice, with the snare in its gap
    { v: 'jelly-violao', bar: 4, bars: `${RIFF_ROCK} | ${RIFF_ROCK}` },
    { v: 'drum-caixa', bar: 5, bars: '. . . x | _ | _ | _ | . . . x', lane: 5, gap: 16 },
    // verse: the bass, the snare on the second beat
    { v: 'jelly-baixo', bar: 12, bars: '0 . . 0 . . 3 . | 4 . . 4 . . 2 . | 2 . . 2 . . 5 . | 0 . . 3 . . 5 . | 0 . . 0 . . 3 . | 4 . . 4 . . 2 . | 2 . . 2 . . 5 . | 0 . . 3 . . 5 .' },
    { v: 'drum-caixa', bar: 12, bars: '. x . . | . x . . | . x . . | . x . . | . x . . | . x . . | . x . . | . x . .', lane: 5, gap: 4 },
    // chorus: the violin's solo
    { v: 'lantern-violino', bar: 20, bars: SOLO_ROCK },
    { v: 'drum-prato', bar: 23, bars: '. . x .', lane: 8 },
    // the riff and the bass answer each other
    { v: 'jelly-violao', bar: 28, bars: '0 . 0 . 3 . 5 . | 4 . 4 . 2 . . . | _ | _ | 5 . 5 . 6 . 8 . | 7 . 7 . 4 . . .', gap: 4 },
    { v: 'jelly-baixo', bar: 30, bars: '2 . . 2 . . 5 . | 0 . . 3 . . 5 . | _ | _ | 2 . . 2 . . 5 . | 0 . . . . . . .', gap: 4 },
    // the solo again
    { v: 'lantern-violino', bar: 36, bars: SOLO_ROCK },
    { v: 'drum-prato', bar: 39, bars: '. . x .', lane: 8 },
    // ending: violin and guitar bar by bar, a last cymbal
    { v: 'lantern-violino', bar: 44, bars: '8 . 6 . 5 . 3 . | _ | 7 . 5 . 2 . 0 . | _ | 5 . 6 . 8 . 9 . | _ | 7 . . . 5 . . .', gap: 4 },
    { v: 'jelly-violao', bar: 45, bars: '4 . 4 . 2 . 4 . | _ | 0 . 1 . 3 . 5 . | _ | 9 . 7 . 4 . 2 .', gap: 4 },
    { v: 'drum-prato', bar: 51, bars: 'x . . .', lane: 8 },
  ],
}

// ---------- Café Jazz: Fá maior, Gm7 | C7 | Fmaj7 | Fmaj7, swing ----------
// lanes: 0 F4 · 1 G · 2 A · 3 B♭ · 4 C5 · 5 D · 6 E · 7 F5 · 8 G · 9 A · 10 B♭ · 11 C6 · 12 D · 13 E6
const THEME_JAZZ = '5 . 7 . 8 . 10 . | 11 . . 10 . . 8 . | 9 . . . 7 . . . | 6 . 7 . . . . . | 3 . 5 . 7 . 5 . | 4 . 6 . 8 . 10 . | 9 . 7 . . 6 . . | 7 . . . . . . .'
const PIZZ_JAZZ = '_ | _ | _ | . . . . 4 . 2 . | _ | _ | _ | . . . . 9 . 11 .'
const JAZZ: ExampleDef = {
  id: 'exemplo-jazz', name: msg('Café Jazz'), style: 'jazz', root: 65, scale: 'major', bpm: 88, color: '#4cc9f0',
  intro: msg('Piano, sax e cordas em pizzicato sobre o baixo caminhando. Sem pressa: é swing.'),
  tracks: [
    // intro: the piano comps, the hi-hat on the downbeats
    { v: 'twin-piano', bar: 0, bars: '. 3 . 5 | . 4 . 6 | . 2 . 4 | . 6 . .', gap: 4 },
    { v: 'drum-chimbal', bar: 0, bars: 'x . . . | x . . . | x . . . | x . x .', lane: 11, gap: 4 },
    // the sax's theme, the pizzicato answers
    { v: 'lantern-sax', bar: 4, bars: THEME_JAZZ },
    { v: 'mini-pizzicato', bar: 4, bars: PIZZ_JAZZ, gap: 8 },
    // the piano's chorus
    { v: 'twin-piano', bar: 12, bars: '8 . 10 . 12 . 10 . | 11 . . 8 . . 6 . | 7 . 9 . 11 . 13 . | 11 . . . . . . . | 10 . 8 . 7 . 5 . | 6 . 8 . 10 . 11 . | 9 . . 7 . . 4 . | 2 . . . . . . .' },
    { v: 'drum-chimbal', bar: 15, bars: '. . . . x . x .', lane: 11 },
    { v: 'mini-pizzicato', bar: 19, bars: '. . . . 4 . 6 .' },
    // sax and pizzicato, two bars each
    { v: 'lantern-sax', bar: 20, bars: '12 . 10 . 8 . . . | 6 . 8 . 10 . . . | _ | _ | 5 . 7 . 10 . 8 . | 11 . 10 . 8 . 6 .', gap: 4 },
    { v: 'mini-pizzicato', bar: 22, bars: '2 . 4 . 6 . 7 . | 9 . . . . . . . | _ | _ | 7 . 6 . 4 . 2 . | 0 . . . . . . .', gap: 4 },
    { v: 'drum-chimbal', bar: 23, bars: '. . x . | _ | _ | _ | . . x x', lane: 11, gap: 16 },
    // the theme again
    { v: 'lantern-sax', bar: 28, bars: THEME_JAZZ },
    { v: 'mini-pizzicato', bar: 28, bars: PIZZ_JAZZ, gap: 8 },
    // the piano closes on F
    { v: 'twin-piano', bar: 36, bars: '. 3 . 5 | . 4 . 6 | 7 . 9 . | 7 . . .', gap: 4 },
  ],
}

// Baião Relâmpago · A mixolydian · A | G | D | A
// 0 A3 · 1 B · 2 C♯ · 3 D · 4 E · 5 F♯ · 6 G · 7 A4 · 8 B · 9 C♯ · 10 D · 11 E · 12 F♯ · 13 G
// The two short E–F♯ pickups answer the long A. G natural rubs against the A before the return.
const CALL = '7 . . 4 5 . 7 . | 6 . 4 3 . 1 . . | 3 . . 4 5 . 7 . | 9 . 7 . . . . .'
const REPLY = '7 . . 4 5 . 7 . | 8 . 6 4 . 3 . . | 5 . 7 . 10 . 9 8 | 7 . . . . . . .'
const BAIAO: ExampleDef = {
  id: 'exemplo-baiao', name: msg('Baião Relâmpago'), style: 'baiao', root: 57, scale: 'mixolydian', bpm: 118, color: '#ffb13b',
  intro: msg('O violão chama, a flauta responde. Depois da pausa, é a vez do violino!'),
  pauses: [{ beat: 31 * 4, bars: 1, silent: true }],
  tracks: [
    // Four bars to learn the pickup. The flute then enters on the high A.
    { v: 'jelly-violao', bar: 0, bars: '0 . . 4 5 . 7 . | 6 . 3 . 1 . . . | 3 . . 4 5 . 7 . | 4 . 2 . . . . .' },
    { v: 'drum-palmas', bar: 3, bars: '. . . . . x x .', lane: 6 },
    { v: 'lantern-flauta', bar: 4, bars: CALL },
    { v: 'jelly-violao', bar: 7, bars: '. . . . 4 . 6 .', gap: 1 },
    { v: 'lantern-flauta', bar: 8, bars: REPLY },
    { v: 'mini-platinela', bar: 11, bars: '. . . . x . x x', lane: 9 },
    // Guitar and fiddle trade two-bar phrases, then trade every bar.
    { v: 'jelly-violao', bar: 12, bars: '0 . 2 . . 4 2 . | 1 . . 3 4 . 6 .' },
    { v: 'lantern-violino', bar: 14, bars: '7 . 5 4 . 3 . 5 | 4 . 2 . 0 . . .' },
    { v: 'jelly-violao', bar: 16, bars: '2 . . 4 6 . 7 . | _ | 5 . . 7 9 . 10 .' },
    { v: 'lantern-violino', bar: 17, bars: '8 . 7 6 . 4 3 . | _ | 11 . 9 7 . 6 7 .' },
    // The refrain returns, the second answer climbing instead of settling.
    { v: 'lantern-flauta', bar: 20, bars: CALL },
    { v: 'drum-palmas', bar: 23, bars: '. . . . x . x .', lane: 7 },
    { v: 'lantern-violino', bar: 24, bars: '7 . . 4 5 . 7 . | 8 . 6 4 . 3 . . | 5 . 7 . 10 . 12 . | 11 . 9 . 7 . . .' },
    // Percussion break, a full bar of silence, then a solo with a six-note run.
    { v: 'drum-bumbo', bar: 28, bars: 'x . . x . . x . | x . . x . . x . | x . . . . . . .', lane: 4 },
    { v: 'drum-palmas', bar: 28, bars: '. . x . . x . . | . . x . . x . x | . . x . x x . .', lane: 7 },
    { v: 'lantern-violino', bar: 32, bars: '11 . . 9 7 . 9 . | 10 . 8 7 6 . 8 . | 10 9 7 5 4 3 . . | 2 . 4 . 6 . 7 .' },
    // Reprise: pass the melody to the flute, with a clipped guitar answer in the gaps.
    { v: 'lantern-violino', bar: 36, bars: CALL },
    { v: 'jelly-violao', bar: 39, bars: '. . . . 4 . 6 .' },
    { v: 'lantern-flauta', bar: 40, bars: REPLY },
    { v: 'drum-palmas', bar: 43, bars: '. . . . . x x .', lane: 7 },
    // The opening figure climbs into the upper octave and lands on the tonic.
    { v: 'jelly-violao', bar: 44, bars: '0 . . 4 5 . 7 . | 6 . 4 3 . 1 . .' },
    { v: 'lantern-flauta', bar: 46, bars: '3 . . 7 9 . 10 . | 11 . 9 . 7 . 6 . | 7 . . .' },
  ],
}

export const EXAMPLE_DEFS: ExampleDef[] = [DISCO, SAMBA, ROCK, JAZZ, BAIAO]
export const EXAMPLE_SONGS: Song[] = EXAMPLE_DEFS.map(buildExample)
