// 1966 Dortmund - Viennese waltz (original material).
// The night the opera house opens: a full orchestra plays a waltz in the late Viennese manner of Richard
// Strauss. The style only (violins that sweep and sigh, chords that slip sideways to a distant key, a cello
// song in the middle, a brass finale): every melody here is newly written and no opera is quoted.
// G major with real chromatic harmony (scale "Chromatic", Kit Harmony by bar). The trio slips to E flat, the
// Ländler goes to C, the winds play in D and the break sinks into G minor with the first theme in the basses.
// Lilt: the second beat of the "um-pa-pa" comes a little early, as the Viennese orchestras play it.
// Form: intro · waltz · winds · waltz (tutti) · cello trio · Ländler (violin) · winds · break · waltz (tutti) · coda.
// Run: node scripts/classical/dortmund-1966.cjs
const { build, SAMPLE, DRUM, voice } = require('../brazilian/lib.cjs')

// ---------- notes and chords ----------
const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const pc = name => (LETTER[name[0].toLowerCase()] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0) + 12) % 12
const midi = name => 12 * (Number(name.at(-1)) + 1) + LETTER[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' && name.length > 2 ? -1 : 0)
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9] }
const ROOT = pc('g')
function chord(symbol) {
  const [, root, quality = '', bass] = /^([A-G][#b]?)(maj7|m7|m6|dim7|m|7)?(?:\/([A-G][#b]?))?$/.exec(symbol) ?? []
  if (!root) throw new Error(`chord ${symbol}`)
  return { symbol, root: pc(root), bass: pc(bass ?? root), tones: QUALITY[quality].map(n => (n + pc(root)) % 12) }
}
/** The chord tone nearest to `target` (at most an octave away). */
const nearest = (tones, target) => Array.from({ length: 25 }, (_, i) => target + (i % 2 ? 1 : -1) * Math.ceil(i / 2)).find(n => tones.includes(((n % 12) + 12) % 12))
/** `count` chord tones in close position, the lowest at or above `low`. */
const stack = (tones, low, count) => { const out = []; for (let n = low; out.length < count; n++) if (tones.includes(n % 12)) out.push(n); return out }

// ---------- form ----------
const CHORDS = {
  0: 'G G Eb Eb G/D A7 D7 D7',
  1: 'G G G#dim7 Am Am7 D7 G E7 Am Cm6 G/D E7 A7 D7 G D7',
  3: 'D D Em7 A7 Em7 A7 D F#7 Bm F#m G G#dim7 D/A A7 D D7',
  4: 'Eb Eb B B Eb/Bb Cm Fm7 Bb7 Eb G7 Ab Abm Eb/Bb Cm Dm7 G7',
  5: 'Gm Gm Abm Abm Bbm Bbm B B Cm C#dim7 D7 Eb C#dim7 C#dim7 D7 D7',
  6: 'C C G7 G7 G7 G7 C C C C7 F F#dim7 C/G A7 Em7 A7',
  7: 'G G#dim7 Am D7 G G#dim7 Am D7 G Eb Cm6 D7 G D7 G G',
}
CHORDS[2] = CHORDS[1]
const HARMONY = Object.fromEntries(Object.entries(CHORDS).map(([bank, text]) => [bank, text.split(' ').map(chord)]))
const roots = bank => HARMONY[bank].map(c => c.root - ROOT)
const FORM = [['Intro', 0], ['Verse', 1], ['Hook', 3], ['Chorus', 2], ['Interlude', 4], ['Solo', 6], ['Hook', 3], ['Break', 5], ['Chorus', 2], ['Outro', 7]]
  .map(([label, bank]) => ({ label, bars: HARMONY[bank].length, bank, harmony: roots(bank) }))
const on = (...banks) => FORM.map(section => banks.includes(section.bank) || null)
const BANKS = [0, 1, 2, 3, 4, 5, 6, 7]

// ---------- writing ----------
const EIGHTH = 1 / 6, TICK = 1 / 192
// Phrase dynamics: four-bar breaths inside eight-bar sentences.
const ARC = [0, .02, .05, .03, .04, .08, .06, -.04]
/**
 * A line in note names and eighths ("d5:4 b4:2"); "|" only marks the bars, so a note may be tied over one.
 * "." rests · "!" accent · "'" soft · "s" short · "~" vibrato. `up` transposes in semitones.
 */
function line(text, { level = .6, up = 0, gate = .96, arc = ARC, start = 0, vibrato = 0 } = {}) {
  let at = 0
  const notes = []
  text.split('|').forEach((bar, index) => {
    if (Math.abs(at - Math.round(at / 6) * 6) > 1e-9 && at < index * 6) throw new Error(`bar ${index}: ${bar}`)
    for (const token of bar.trim().split(/\s+/).filter(Boolean)) {
      const [, names, length, marks] = /^([^:]+):([\d.]+)(.*)$/.exec(token)
      if (names !== '.') for (const name of names.split(',')) {
        const inBar = at % 6, beat = inBar === 0 ? .05 : inBar % 2 === 0 ? 0 : -.04
        notes.push({ start: start + at * EIGHTH, duration: Number(length) * EIGHTH * (marks.includes('s') ? .5 : gate), pitch: midi(name) + up,
          velocity: level + beat + arc[Math.floor(at / 6) % arc.length] + (marks.includes('!') ? .14 : 0) - (marks.includes("'") ? .12 : 0),
          ...(marks.includes('~') || (vibrato && Number(length) >= vibrato) ? { vibrato: true } : {}) })
      }
      at += Number(length)
    }
    if (at < (index + 1) * 6 - 1e-9) throw new Error(`bar ${index + 1} has ${at - index * 6}/6 eighths: ${bar}`)
  })
  return notes
}
/** Calls `write(chord, bar, next)` for each bar of a bank; it returns [eighth, length, pitches, velocity][]. */
function bars(bank, write, { arc = ARC, bars: chosen } = {}) {
  const chords = HARMONY[bank], notes = []
  chords.forEach((c, bar) => {
    if (chosen && !chosen(bar)) return
    for (const [at, length, pitches, velocity = .6, extra = {}] of write(c, bar, chords[(bar + 1) % chords.length]) ?? [])
      for (const pitch of [pitches].flat()) notes.push({ start: bar + at * EIGHTH, duration: length * EIGHTH, pitch, velocity: velocity + arc[bar % arc.length], ...extra })
  })
  return notes
}
const FLAT = [0]
const span = (from, to) => bar => bar >= from && bar < to
// Beat 2 of the accompaniment, 6/192 of a bar (about 36 ms) early.
const EARLY = 2 - 6 * TICK / EIGHTH
/** Percussion grid: six eighths a bar. */
const hits = (text, level = 1) => text.split('|').flatMap((bar, index) => [...bar.replace(/\s/g, '')].flatMap((c, i) => c === '.' ? []
  : [{ start: index + i * EIGHTH, duration: EIGHTH, pitch: null, velocity: { X: .95, x: .78, o: .6, h: .44, g: .3 }[c] * level }]))
/** A roll of the sticks or of the bow: `per` strokes an eighth, growing from one level to the other. */
const tremolo = (from, to, a, b, per = 2, pitch = null) => { const count = Math.round((to - from) * 6 * per); return Array.from({ length: count }, (_, i) => ({ start: from + i * EIGHTH / per, duration: EIGHTH / per, pitch, velocity: a + (b - a) * i / Math.max(1, count - 1) })) }
/** Pitches become degrees over each bar's root, as Kit Harmony expects. */
const place = (bank, octave, notes) => notes.map(({ pitch, ...n }) => {
  const bar = Math.floor(n.start + 1e-9)
  return { ...n, degree: pitch === null ? 0 : pitch - (12 * (octave + 1) + ROOT) - roots(bank)[bar] }
})

// ---------- the melodies ----------
// Waltz: a rising sixth that falls back by half steps under itself, then the long sigh over the minor subdominant.
const WALTZ = `b4:4 d5:2 | g5:4 f#5:2 | f5:4 d5:2 | e5:6 | a4:4 c5:2 | f#5:4 e5:2 | d5:3 c#5:1 d5:1 g5:1 | b5:3 g#5:1 f5:2
  | e5:4 a5:2 | g5:4 eb5:2 | d5:4 b4:2 | b5:4 g#5:2 | a5:2 g5:1 e5:1 c#5:2 | e5:4 f#5:2 | g5:6 | f#5:1 e5:1 d5:1 c5:1 a4:1 c5:1`
// The tutti sings it with turns and runs into the high notes.
const TUTTI = `b4:3 c5:1 c#5:1 d5:1 | g5:4! f#5:2 | f5:3 e5:1 d5:2 | e5:4 d#5:1 e5:1 | a4:3 b4:1 b4:1 c5:1 | f#5:4! e5:2 | d5:1 e5:1 d5:1 c#5:1 d5:1 g5:1 | b5:3! g#5:1 f5:2
  | e5:3 f#5:1 g#5:1 a5:1 | g5:4 eb5:2 | d5:1 g5:1 b5:2 g5:2 | b5:4! g#5:2 | a5:1 b5:1 a5:1 g5:1 e5:1 c#5:1 | e5:4 f#5:2 | g5:2 d5:2 b5:2 | a5:1 f#5:1 e5:1 d5:1 c5:1 a4:1`
// The answer under the waltz: cellos and horns climb when the violins fall.
const COUNTER = `d4:6 | b3:4 c#4:2 | d4:4 b3:2 | c4:3 d4:1 e4:2 | g4:4 e4:2 | c4:4 a3:2 | b3:4 d4:2 | g#3:4 b3:2
  | c4:4 e4:2 | eb4:4 c4:2 | b3:4 d4:2 | d4:4 e4:2 | c#4:4 e4:2 | f#4:4 c4:2 | b3:2 d4:2 g4:2 | f#4:6`
// Trio: the cello song in E flat, with the side slip to B major and back.
const TRIO = `g3:4 bb3:2 | eb4:5 d4:1 | d#4:4 f#4:2 | b3:6 | bb3:2 eb4:2 g4:2 | g4:4 eb4:2 | f4:4 eb4:2 | d4:6
  | g3:4 bb3:2 | f4:4 d4:2 | eb4:4 c4:2 | b3:4 ab3:2 | bb3:4 g4:2 | eb4:4 c4:2 | f4:4 d4:2 | b3:6`
// Ländler for the solo violin, over the horns' thirds.
const LANDLER = `e5:1 g5:1 e5:1 c5:1 g4:1 c5:1 | e5:4 g5:2 | f5:1 g5:1 f5:1 d5:1 b4:1 d5:1 | f5:4 a5:2 | g5:1 f5:1 d5:1 b4:1 g4:1 b4:1 | d5:1 f5:1 a5:1 g5:1 f5:1 d5:1 | e5:3 d#5:1 e5:2 | g5:6
  | c6:2 b5:1 a5:1 g5:1 e5:1 | bb5:3 a5:1 g5:1 e5:1 | a5:3 g#5:1 a5:1 c6:1 | a5:2 f#5:2 eb5:2 | e5:4 g5:2 | c#5:1 e5:1 g5:1 bb5:1 a5:1 g5:1 | g5:4 e5:2 | c#5:1 e5:1 a5:4`
// The winds' waltz, passed around in two-bar answers.
const WINDS = [
  'f#5:1s a5:1s f#5:1s d5:1s a4:2 | f#5:1s a5:1s f#5:1s d5:1s b4:2', 'e5:1s g5:1s b5:2 a5:2 | g5:3 f#5:1 e5:2',
  'e5:1s g5:1s e5:1s b4:1s g4:2 | a4:1s c#5:1s e5:1s g5:1s f#5:1s e5:1s', 'f#5:4 d5:2 | e5:2s c#5:2s a#4:2s',
  'd5:1s f#5:1s b5:2 a5:2 | a5:2s f#5:2s c#5:2s', 'b4:1s d5:1s g5:2 f#5:2 | f5:2s d5:2s b4:2s',
  'a4:1s d5:1s f#5:1s a5:1s f#5:2 | g5:2s e5:2s c#5:2s', 'd5:4 .:2 | c5:1s d5:1s f#5:1s a5:1s c6:2',
]
/** Some two-bar answers of the winds, each in its place. */
const answers = (indices, options) => indices.flatMap(i => line(WINDS[i], { ...options, start: i * 2, arc: [ARC[i * 2 % 8], ARC[(i * 2 + 1) % 8]] }))
// Break: the waltz in the minor, climbing by half steps from the low strings to the whole orchestra.
const SHADOW = `bb2:4 d3:2 | g3:4 f#3:2 | b2:4 eb3:2 | ab3:4 g3:2 | db3:4 f3:2 | bb3:4 a3:2 | d#3:4 f#3:2 | b3:6`
const CLIMB = `c5:2 eb5:2 g5:2 | bb5:2 g5:2 e5:2 | a5:2 f#5:2 c5:2 | bb5:6 | g4:1 bb4:1 c#5:1 e5:1 g5:1 bb5:1 | bb5:4 g5:2 | a5:1 f#5:1 a5:1 f#5:1 a5:1 f#5:1 | a5:1 f#5:1 e5:1 d5:1 c5:1 a4:1`
// Coda: the head of the waltz in close entries, the last side slip, three chords and silence.
const CODA = `b4:2 d5:2 g5:2 | f5:4 d5:2 | c5:2 e5:2 a5:2 | f#5:4 c5:2 | d5:2 g5:2 b5:2 | b5:4 g#5:2 | a5:2 c6:2 a5:2 | f#5:1 g5:1 a5:1 b5:1 c6:2
  | b5:4! g5:2 | bb5:4! g5:2 | a5:4 eb5:2 | d5:1 e5:1 f#5:1 g5:1 a5:1 c6:1 | b5:2! .:4 | a5:2! .:4 | g5:5! .:1 | .:6`
const FINAL = bar => bar >= 12

// ---------- strings ----------
const violins = {
  0: [...line('.:6 | .:6 | .:6 | .:6 | d5:6 | c#5:6 | c5:6 | a4:1 b4:1 c5:1 c#5:1 d5:1 c5:1', { level: .4 })],
  1: line(WALTZ, { level: .56, vibrato: 4 }),
  2: line(TUTTI, { level: .76, vibrato: 4 }),
  3: bars(3, (c, bar) => bar % 2 ? [[2, .8, nearest(c.tones, 74), .46], [4, .8, nearest(c.tones, 71), .42]] : [], { arc: FLAT }),
  // Above the second half of the cello song, one octave higher.
  4: line(TRIO, { level: .42, up: 12, vibrato: 4 }).filter(n => n.start >= 8 - 1e-9),
  5: line(CLIMB, { level: .7, start: 8, arc: [0, .02, .05, .08, .02, .08, .12, .14], vibrato: 4 }),
  7: line(CODA, { level: .74, vibrato: 4 }),
}
const solo = {
  6: line(LANDLER, { level: .66, vibrato: 3 }),
  // The soloist crowns the trio and the end of the waltz.
  4: line(`.:6 | .:3 bb4:1 eb5:1 g5:1 | f#5:6 | .:2 f#5:2 d#5:2 | g5:6 | .:6 | .:2 ab5:2 c5:2 | f5:3 d5:1 bb4:2`, { level: .44, vibrato: 3 }),
  0: line('.:6 | .:6 | .:6 | g5:4 eb5:2 | d5:4 b4:2 | g5:4 e5:2 | f#5:6 | .:6', { level: .42, vibrato: 3 }),
}
/** Um-pa-pa: chord tones on beats 2 and 3, the second a little early. */
const papa = (bank, low, count, level, options) => bars(bank, (c, bar) => {
  const pitches = stack(c.tones, low, count)
  return [[EARLY, 1.1, pitches, level], [4, .9, pitches, level - .08]]
}, { arc: ARC.map(n => n / 2), ...options })
const seconds = {
  1: papa(1, 57, 3, .52), 2: papa(2, 57, 4, .66), 3: papa(3, 57, 3, .5), 6: papa(6, 57, 3, .52),
  5: bars(5, (c, bar) => { const [a, b] = stack(c.tones, bar < 8 ? 60 : 64, 2); return [0, 1, 2, 3, 4, 5].map(i => [i, .7, i % 2 ? b : a, (i % 2 ? .46 : .54) + bar * .02]) }, { arc: FLAT }),
  7: [...papa(7, 57, 4, .66, { bars: bar => bar < 12 }), ...bars(7, c => [[0, 1.4, stack(c.tones, 62, 3), .8]], { bars: bar => FINAL(bar) && bar < 15 })],
}
/** The violas hold the middle of the chord while the second violins dance. */
const held = (bank, level, options) => bars(bank, c => [[0, 5.8, stack(c.tones, 53, 2), level]], options)
const violas = {
  0: bars(0, c => [[0, 5.8, stack(c.tones, 55, 2), .62]], { arc: FLAT }),
  1: held(1, .74), 2: held(2, .9), 3: held(3, .68), 6: held(6, .7),
  4: bars(4, c => [[0, 5.9, stack(c.tones, 55, 2), .66]]),
  5: bars(5, (c, bar) => [[0, 5.6, stack(c.tones, 53, 2), .5 + bar * .02]], { arc: FLAT }),
  7: [...held(7, .9, { bars: bar => bar < 12 }), ...bars(7, (c, bar) => [[0, bar === 14 ? 5 : 1.8, stack(c.tones, 55, 2), .78]], { bars: bar => FINAL(bar) && bar < 15 })],
}
const cellos = {
  0: line('g2:12 | | eb3:12 | | d3:6 | c#3:6 | d3:12 |', { level: .44, arc: FLAT }),
  1: line(COUNTER, { level: .48, vibrato: 4 }).filter(n => n.start >= 8 - 1e-9),
  2: line(COUNTER, { level: .66, vibrato: 4 }),
  3: bars(3, c => [[0, 2, nearest([c.bass], 48), .48]]),
  4: line(TRIO, { level: .68, vibrato: 3 }),
  5: [...line(SHADOW, { level: .7, arc: [0, .02, .04, .06, .08, .1, .12, .12], vibrato: 4 }), ...tremolo(8, 16, 0, 0, 1).map((n, i) => { const bar = Math.floor(n.start + 1e-9); return { ...n, pitch: nearest([HARMONY[5][bar].bass], 48) + (i % 2 ? 12 : 0), velocity: .56 + (bar - 8) * .03 } })],
  6: bars(6, c => [[0, 2.4, nearest([c.bass], 48), .52]]),
  7: [...line(COUNTER.split('|').slice(0, 8).join('|'), { level: .66 }).filter(n => n.start < 1 - 1e-9), ...bars(7, c => [[0, 3.6, nearest([c.bass], 48), .68], [4, 1.8, nearest(c.tones, 55), .6]], { bars: span(1, 12) }), ...bars(7, (c, bar) => [[0, bar === 14 ? 5 : 1.8, [nearest([c.bass], 43), nearest([c.bass], 55)], .8]], { bars: span(12, 15) })],
}
/** The dance bass: root and fifth by turns on the first beat. */
const dance = (bank, level, options) => bars(bank, (c, bar) => {
  const low = nearest([c.bass], 36), fifth = nearest([c.tones[2]], 38), alternate = bar % 2 && HARMONY[bank][bar - 1].bass === c.bass
  return [[0, 1.8, alternate ? fifth : low, level]]
}, options)
const basses = {
  0: bars(0, (c, bar) => bar % 2 ? [] : [[0, 3, nearest([c.bass], 38), .56]], { arc: FLAT }),
  1: dance(1, .64), 2: dance(2, .82), 3: dance(3, .6), 4: dance(4, .54), 6: dance(6, .64),
  5: bars(5, (c, bar) => bar < 8 ? [[0, 2, nearest([c.bass], 38), .7]] : [[0, 1.8, nearest([c.bass], 38), .82], [3, 1.8, nearest([c.bass], 38), .7]], { arc: FLAT }),
  7: [...dance(7, .82, { bars: bar => bar < 12 }), ...bars(7, (c, bar) => [[0, bar === 14 ? 4 : 1.8, nearest([c.bass], 38), .92]], { bars: span(12, 15) })],
}

// ---------- winds ----------
const run = (text, start, level) => line(text, { start, level, arc: FLAT })
const flute = {
  0: [...run('.:2 d5:2 b5:2', 1, .44), ...run('.:2 g5:2 bb5:2', 3, .44), ...run('a5:4 f#5:2 | a5:1 b5:1 c6:1 c#6:1 d6:2', 6, .46)],
  1: [...run('.:3 e5:1 g#5:1 b5:1 | c6:6', 7, .44), ...run('.:2 d6:1 b5:1 g5:1 d5:1', 14, .46)],
  2: line(TUTTI, { level: .6, up: 12, arc: FLAT }).map(n => n.pitch > 88 ? { ...n, pitch: n.pitch - 12 } : n),
  3: answers([0, 3, 4, 7], { level: .64 }),
  4: [...run('.:2 f#5:2 b5:2', 3, .4), ...run('.:2 bb5:1 ab5:1 f5:1 d5:1', 7, .42), ...run('bb5:6 | g5:6 | a5:4 f5:2 | d5:6', 12, .42)],
  5: line(CLIMB, { level: .58, start: 8, up: 12, arc: FLAT }).map(n => n.pitch > 88 ? { ...n, pitch: n.pitch - 12 } : n),
  6: [...run('.:3 g5:1 c6:1 e6:1', 1, .48), ...run('.:3 b5:1 d6:1 b5:1', 3, .48), ...run('.:2 g5:1 b5:1 c6:1 d6:1 | e6:4 .:2', 7, .5), ...run('c6:4 a5:2 | c6:4 a5:2', 10, .48)],
  7: line(CODA, { level: .6, up: 12, arc: FLAT }).map(n => n.pitch > 88 ? { ...n, pitch: n.pitch - 12 } : n),
}
const oboe = {
  0: [...run('b4:4 d5:2', 2, .44).map(n => ({ ...n, pitch: n.pitch - 1 })), ...run('g4:4 b4:2', 4, .44)],
  1: line(COUNTER, { level: .42, up: 12 }).filter(n => n.start < 8 - 1e-9),
  2: line(COUNTER, { level: .58, up: 12, arc: FLAT }),
  3: answers([1, 4, 5], { level: .6 }),
  4: [...run('.:2 eb5:2 g5:2 | c5:6', 5, .42), ...run('g5:4 eb5:2 | f5:4 d5:2', 8, .42)],
  5: bars(5, (c, bar) => bar % 2 ? [[3, 2.6, nearest(c.tones, 72 + bar / 2 | 0), .56 + bar * .02]] : [], { arc: FLAT }),
  6: bars(6, (c, bar) => bar % 4 === 1 || bar % 4 === 3 ? [[2, 1, nearest(c.tones, 72), .48], [4, 1, nearest(c.tones, 76), .5]] : []),
  7: line(CODA, { level: .6, arc: FLAT }),
}
const clarinet = {
  0: [...run('.:2 g4:2 b4:2 | d5:6', 0, .5), ...run('.:2 g4:2 bb4:2', 2, .46), ...run('.:2 e4:1 g4:1 c#5:1 e5:1', 5, .5), ...run('d4:1 e4:1 f#4:1 a4:1 c5:2', 6, .5)],
  1: [...run('.:3 d4:1 g4:1 b4:1', 0, .4), ...run('.:3 c5:1 b4:1 a4:1', 3, .42), ...run('.:2 a4:1 c5:1 e5:1 a5:1', 8, .44), ...run('.:2 g4:1 a4:1 c5:1 eb5:1', 9, .44), ...run('.:2 g4:2 e4:2 | f#4:6 | g4:6 | f#4:6', 12, .42)],
  2: bars(2, (c, bar) => stack(c.tones, 62, 3).flatMap((n, i) => [[i, .9, n, .5], [5 - i, .9, n, .48]]), { arc: FLAT }),
  3: answers([0, 2, 6], { level: .64, up: -12 }).concat(answers([1], { level: .5, up: -12 })),
  4: bars(4, c => { const s = stack(c.tones, 58, 3); return [[0, .95, s[0], .4], [1, .95, s[1], .36], [2, .95, s[2], .38], [3, .95, s[1], .36], [4, .95, s[2], .38], [5, .95, s[1], .34]] }),
  5: bars(5, (c, bar) => [[0, 5.6, nearest(c.tones, 62 + bar * .5 | 0), .5 + bar * .02]], { arc: FLAT }),
  // Under the violin's Ländler, the clarinet yodels in sixths and thirds with the horns.
  6: bars(6, (c, bar) => { const s = stack(c.tones, 60, 4); return bar % 2 ? [[0, 3, s[2], .52], [4, 1.8, s[1], .46]] : [[0, 2, s[1], .54], [2, 1.8, s[3], .5], [4, 1.8, s[2], .46]] }),
  7: line(CODA, { level: .62, up: -12, arc: FLAT }),
}

// ---------- brass ----------
const horns = {
  // The call that opens the night: the first notes of the waltz, from far away.
  0: line('b3:4 d4:2 | g4:6 | bb3:4 eb4:2 | g4:6 | .:6 | .:6 | a3:4 c4:2 | f#4:4 .:2', { level: .56, arc: FLAT }),
  1: bars(1, (c, bar) => bar % 4 === 3 || bar % 8 === 6 ? [[0, 5.6, stack(c.tones, 52, 2), .42]] : []),
  2: bars(2, c => [[0, 5.4, stack(c.tones, 54, 3), .62]], { arc: ARC }),
  3: bars(3, (c, bar) => bar % 8 >= 6 ? [[0, 3.6, stack(c.tones, 54, 2), .48]] : []),
  4: bars(4, c => [[0, 5.9, stack(c.tones, 51, 2), .4]]),
  5: bars(5, (c, bar) => bar < 8 ? (bar % 2 ? [[0, 1, nearest(c.tones, 55), .62], [2, 1, nearest(c.tones, 55), .6], [4, 1.8, nearest(c.tones, 58), .68]] : []) : [[0, 5.4, stack(c.tones, 54, 3), .6 + (bar - 8) * .03]], { arc: FLAT }),
  6: line(`e4,c4:2 g3,e4:2 c4,e4:2 | g4,e4:4 e4,c4:2 | d4,b3:2 g3,d4:2 b3,d4:2 | f4,d4:4 d4,b3:2 | d4,b3:4 b3,g3:2 | f4,d4:4 d4,b3:2 | e4,c4:4 g3,e4:2 | e4,c4:4 .:2
    | e4,c4:2 g3,e4:2 c4,e4:2 | e4,bb3:4 g4,e4:2 | f4,a3:4 a4,f4:2 | eb4,a3:4 c4,f#4:2 | e4,c4:4 g4,e4:2 | g4,e4:4 e4,c#4:2 | e4,b3:4 g4,e4:2 | g4,c#4:6`, { level: .58 }),
  7: [...bars(7, c => [[0, 5.4, stack(c.tones, 54, 3), .66]], { bars: bar => bar < 12, arc: ARC }), ...bars(7, (c, bar) => [[0, bar === 14 ? 5 : 1.6, stack(c.tones, 55, 3), .84]], { bars: span(12, 15) })],
}
const trumpet = {
  2: [...line(COUNTER, { level: .54, up: 12, arc: FLAT }).filter(n => { const bar = Math.floor(n.start + 1e-9) % 8; return bar === 3 || bar === 6 || bar === 7 }), ...run('g4:1s g4:1s b4:2 d5:2', 14, .7), ...run('d5:1s d5:1s d5:2 .:2', 15, .66)],
  5: [...bars(5, (c, bar) => [[3, .6, nearest(c.tones, 67), .56], [4, 1.6, nearest(c.tones, 67), .7]], { bars: bar => bar < 8 && bar % 2, arc: FLAT }), ...bars(5, (c, bar) => [[0, 5.2, nearest(c.tones, 70), .56 + (bar - 8) * .04]], { bars: bar => bar >= 8, arc: FLAT })],
  6: [...run('.:2 g4:1s g4:1s c5:2', 7, .52), ...run('c#5:1s c#5:1s e5:2 .:2', 15, .52)],
  7: [...line(CODA, { level: .7, arc: FLAT }).filter(n => n.start < 2 || (n.start >= 4 && n.start < 6) || n.start >= 8).map(n => n.pitch > 81 ? { ...n, pitch: n.pitch - 12 } : n)],
}
const trombone = {
  2: bars(2, (c, bar) => bar % 2 ? [[0, 5, nearest(c.tones, 50), .54]] : [[0, 5, nearest([c.bass], 48), .58]], { arc: ARC }),
  5: [...line(SHADOW, { level: .7, arc: [0, .02, .05, .08, .1, .13, .16, .16] }), ...bars(5, (c, bar) => [[0, 2.6, nearest([c.bass], 50), .72 + (bar - 8) * .02], [3, 2.6, nearest(c.tones, 53), .68 + (bar - 8) * .02]], { bars: bar => bar >= 8, arc: FLAT })],
  7: [...bars(7, c => [[0, 5, nearest([c.bass], 48), .7]], { bars: bar => bar < 12 }), ...bars(7, (c, bar) => [[0, bar === 14 ? 5 : 1.6, [nearest([c.bass], 48), nearest([c.tones[2]], 55)], .88]], { bars: span(12, 15) })],
}

// ---------- celesta and percussion ----------
/** A shower of the bar's chord from the top, for the ends of phrases. */
const shower = (c, top, level) => { const s = stack(c.tones, top - 12, 5); return [4, 3, 2, 1, 0, 1].map((i, k) => [k, 1.4, s[i], level - k * .02]) }
const celesta = {
  0: bars(0, (c, bar) => { const s = stack(c.tones, 67, 5); return (bar % 2 ? [4, 3, 2, 3, 2, 1] : [0, 1, 2, 3, 4, 3]).map((i, k) => [k, 1.4, s[i], .5]) }, { arc: FLAT }),
  1: bars(1, c => shower(c, 84, .46), { bars: bar => bar % 8 === 3 || bar % 8 === 7 }),
  2: bars(2, c => shower(c, 88, .62), { bars: bar => bar % 4 === 3 }),
  3: bars(3, (c, bar) => [[0, 1, nearest(c.tones, 86), .52], [2, 1, nearest(c.tones, 81), .46], [4, 1, nearest(c.tones, 78), .44]], { bars: bar => bar % 4 >= 2 }),
  4: bars(4, (c, bar) => { const s = stack(c.tones, 72, 4); return (bar % 2 ? [3, 2, 1, 2, 1, 0] : [0, 1, 2, 3, 2, 1]).map((i, k) => [k, 1.4, s[i], .46 - (k % 2) * .06]) }),
  7: bars(7, c => shower(c, 88, .62), { bars: bar => bar < 12 && bar % 2 }),
}
const bassDrum = {
  0: hits('...... | ...... | ...... | ...... | g..... | ...... | g..... | ......'),
  1: hits('o..... | ...... | h..... | ......', .8), 2: hits('X..... | o..... | x..... | o.....'), 3: hits('h..... | ...... | ...... | ......', .8), 6: hits('o..... | ...... | h..... | ......', .8),
  5: [...hits('o..... | ...... | o..... | ...... | o..... | ...... | x..... | ...... | x..... | x..... | x..x.. | X..... | x..x.. | x..x..'), ...tremolo(14, 16, .3, .95)],
  7: [...hits('X..... | o..... | x..... | o..... | X..... | o..... | x..... | o..... | X..... | X..... | x..... | ......'), ...tremolo(11, 12, .4, .85), ...hits('...... | ...... | ...... | ...... | ...... | ...... | ...... | ...... | ...... | ...... | ...... | ...... | X..... | X..... | X.....')],
}
const LOOP = { 1: 4, 2: 4, 3: 4, 6: 4 }
const snare = {
  2: hits('..h.h. | ..h.h. | ..h.h. | ..hgoo'), 3: hits('...... | ....g. | ...... | ..g.h.'), 6: hits('..g.g. | ..g.g. | ..g.g. | ..ggh.'),
  5: [...hits('...... | ..ggh. | ...... | ..ggh. | ...... | ..hho. | ...... | ..hho. | o.hho. | o.hho. | o.hho. | x..... | o.hho. | x.oox.'), ...tremolo(14, 16, .3, .9, 4)],
  7: [...hits('..h.h. | ..h.h. | ..h.h. | ..hgoo | ..h.h. | ..h.h. | ..h.h. | ..hgoo | x.h.h. | x.h.h. | x.h.h.'), ...tremolo(11, 12, .4, .85, 4), ...tremolo(12, 13, 0, 0, 1).slice(0, 1).map(n => ({ ...n, velocity: .9 })), ...tremolo(13, 14, 0, 0, 1).slice(0, 1).map(n => ({ ...n, velocity: .9 })), ...tremolo(14, 14.5, .8, .5, 4)],
}
const cymbal = {
  2: hits(`X..... | ${'...... | '.repeat(6)}...... | x..... | ...... | ...... | o..... | ...... | ...... | x..... | ......`),
  5: hits(`${'...... | '.repeat(8)}o..... | ...... | ...... | X..... | ...... | ...... | x..... | ......`),
  7: hits(`X..... | ...... | ...... | ...... | x..... | ...... | ...... | ...... | X..... | X..... | ...... | ...... | X..... | X..... | X..... | ......`),
}
for (const part of [cymbal, bassDrum, snare]) for (const bank of Object.keys(part)) part[bank] = part[bank].map(n => ({ ...n, duration: part === snare ? n.duration : part === cymbal ? 1.6 : .8 }))

// ---------- parts ----------
const tone = (bank, asset, octave, gain, envelope, lpf, hpf, extra = {}) => voice(SAMPLE(bank, asset, extra.variant || 0), {
  octave, gain, attack: envelope[0], decay: envelope[1], sustain: envelope[2], release: envelope[3], clip: 1, lpf, hpf,
  effects: { reverb: extra.reverb ?? .24, pan: extra.pan ?? 0 }, design: extra.design || {},
})()
const hit = (asset, gain, decay, lpf, hpf, extra = {}) => voice(DRUM('classical', asset, extra.variant || 0), {
  octave: 2, gain, attack: .001, decay, sustain: 0, release: decay * .6, clip: 1, lpf, hpf,
  effects: { reverb: extra.reverb ?? .2, pan: extra.pan ?? 0 }, design: { role: 'drums' },
})()
const BOW = [.03, .3, .9, .16], WIND = [.02, .3, .88, .12], SHORT = [.004, .3, .3, .14], PLUCK = [.002, .5, .2, .22]
const singing = { role: 'lead', vibrato: 5.4, vibratoDepth: .07 }
const V = {
  basses: tone('classical', 'concert-bass-pizz', 2, 1, PLUCK, 3200, 30, { reverb: .14, pan: .28, design: { role: 'bass' } }),
  bassDrum: hit('concert-bass-drum', .36, .7, 2000, 28, { variant: 1, reverb: .16, pan: .05 }),
  cellos: tone('classical', 'orchestra-cello', 3, .95, BOW, 5200, 60, { reverb: .2, pan: .2, design: singing }),
  snare: hit('concert-snare', .9, .16, 7000, 180, { variant: 1, reverb: .18, pan: .12 }),
  violas: tone('classical', 'orchestra-viola', 3, 1, [.02, .3, .95, .2], 5000, 120, { pan: .08 }),
  seconds: tone('classical', 'violin-spiccato', 4, .46, SHORT, 6500, 180, { pan: -.3 }),
  violins: tone('classical', 'orchestra-violin', 4, .5, BOW, 8000, 190, { variant: 1, pan: -.2, design: singing }),
  solo: tone('classical', 'violin-sustain', 4, .3, BOW, 7500, 220, { variant: 1, pan: -.06, design: { role: 'lead', vibrato: 5.6, vibratoDepth: .09 } }),
  flute: tone('classical', 'orchestra-flute', 5, .52, WIND, 9000, 300, { pan: -.1, design: { role: 'lead', vibrato: 5, vibratoDepth: .05 } }),
  oboe: tone('classical', 'orchestra-oboe', 4, .54, WIND, 7500, 250, { pan: .04 }),
  clarinet: tone('classical', 'orchestra-clarinet', 4, .58, WIND, 7000, 140, { pan: -.04 }),
  horns: tone('classical', 'orchestra-horn', 3, .5, [.03, .3, .9, .18], 4200, 90, { reverb: .28, pan: -.16 }),
  trumpet: tone('classical', 'orchestra-trumpet', 4, .4, [.012, .3, .85, .12], 7500, 180, { pan: .16 }),
  trombone: tone('sambaReggae', 'trombone', 3, .4, [.02, .3, .88, .14], 4500, 60, { pan: .22 }),
  celesta: tone('keys', 'celesta', 5, .2, [.002, .7, .1, .4], 8500, 350, { reverb: .3, pan: -.24 }),
  cymbal: hit('concert-cymbal', .34, 1.6, 11000, 300, { reverb: .22, pan: .14 }),
}
const P = (slot, name, role, behavior, sound, material, extra = {}) => {
  const octave = sound.opts.octave, banks = Object.keys(material).map(Number)
  const rolls = Object.fromEntries(banks.map(bank => {
    const notes = place(bank, octave, material[bank]).filter(n => n.velocity > .05), length = HARMONY[bank].length
    // A percussion figure of four bars loops inside its section.
    return [bank, role === 'rhythm' && LOOP[bank] && notes.every(n => n.start < LOOP[bank]) ? { bars: LOOP[bank], notes } : notes]
  }))
  return { slot, name, role, behavior, source: sound.source, rolls, sections: on(...banks), ...sound.opts, ...extra }
}
// The strings sit on files a, c and e, the winds on files e to g, the brass on h and the percussion on the low pawns' files.
const PARTS = [
  P('a1', 'Contrabaixos · pizzicato', 'bass', 'phrase', V.basses, basses),
  P('a2', 'Bumbo sinfônico', 'rhythm', 'pulse', V.bassDrum, bassDrum),
  P('b1', 'Violoncelos', 'melody', 'phrase', V.cellos, cellos),
  P('b2', 'Caixa orquestral', 'rhythm', 'pulse', V.snare, snare),
  P('c1', 'Violas', 'harmony', 'phrase', V.violas, violas),
  P('c2', 'Violinos II · um-pá-pá', 'harmony', 'phrase', V.seconds, seconds),
  P('d1', 'Violinos I', 'melody', 'phrase', V.violins, violins),
  P('d2', 'Flauta', 'melody', 'phrase', V.flute, flute),
  P('e1', 'Violino solo', 'melody', 'phrase', V.solo, solo),
  P('e2', 'Oboé', 'melody', 'phrase', V.oboe, oboe),
  P('f1', 'Trompas', 'response', 'phrase', V.horns, horns),
  P('f2', 'Clarinete', 'melody', 'phrase', V.clarinet, clarinet),
  P('g1', 'Trompete', 'response', 'phrase', V.trumpet, trumpet),
  P('g2', 'Celesta', 'texture', 'phrase', V.celesta, celesta),
  P('h1', 'Trombone', 'bass', 'phrase', V.trombone, trombone),
  P('h2', 'Pratos de choque', 'rhythm', 'pulse', V.cymbal, cymbal),
]
if (BANKS.some(bank => !HARMONY[bank])) throw new Error('a bank without harmony')

// Dynamics, tempo and space only: a bank called over another section's chords would break the written harmony.
const rule = (trigger, target, duration, actions, extra = {}) => ({ id: `waltz-${trigger}`, trigger, enabled: true, quantize: true, target, duration, actions, ...extra })
const action = (type, value, extra = {}) => ({ type, value, ...extra })
const RULES = [
  rule('opening', 'both', 1, [action('gain', -2)]),
  rule('middle', 'both', 1, [action('bpm', 2, { rampBars: 8 }), action('gain', 1)]),
  rule('endgame', 'both', 1, [action('bpm', 5, { rampBars: 8 }), action('gain', 3)]),
  rule('check', 'actor', 1, [action('activate'), action('gain', 3)]),
  rule('capture', 'actor', 1, [action('gain', 4)], { quantize: false, instruments: 'drums' }),
  rule('queenCapture', 'both', 4, [action('gain', -3), action('reverb', .45), action('lpf', 2600, { rampBars: 2 })]),
  rule('firstCastle', 'both', 4, [action('gain', 2)]),
  rule('quiet', 'both', 2, [action('gain', -3, { rampBars: 2 })]),
  rule('tension', 'both', 1, [action('lpf', 2600, { rampBars: 8 }), action('gain', -2, { rampBars: 4 })], { instruments: 'lead' }),
  rule('captureDrought', 'both', 1, [action('reverb', .42), action('gain', -2, { rampBars: 4 })], { instruments: 'lead' }),
  rule('promotion', 'actor', 2, [action('gain', 4)]),
  rule('evalSwing', 'actor', 2, [action('gain', 3)]),
  rule('minimumBoth', 'both', 0, [action('bpm', 5, { rampBars: 8 }), action('gain', 4)]),
  rule('mate', 'both', 0, [action('reverb', .5), action('gain', 3)]),
].map(r => ({ ...r, actions: r.actions.map(a => a.type === 'activate' ? { value: 0, ...a } : a) }))

build({
  id: 'dortmund-1966', kitName: 'Viennese waltz', profileName: 'Dortmund 1966 · Valsa da estreia', meter: '3/4', bpm: 156, root: 'G', scale: 'Chromatic',
  form: FORM, parts: PARTS, reactions: { overrides: RULES.map(r => r.trigger), rules: RULES },
  reference: 'A noite de inauguração da Ópera de Dortmund (3/3/1966, com O Cavaleiro da Rosa) e a valsa vienense tardia de Richard Strauss: referência de estilo; material original, sem citar a ópera',
  url: 'https://en.wikipedia.org/wiki/Opernhaus_Dortmund',
}).catch(error => { console.error(error); process.exit(1) })
