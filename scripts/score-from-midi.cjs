// Writes a score of the game (data/scores/<id>.json, lib/score/score.ts) from a MIDI file and a recipe with what the
// MIDI does not say: which track goes to which instrument, the rolled chords, the trills, the tempo.
//   node scripts/score-from-midi.cjs data/scores/source/bach-bwv853.recipe.json      (add --check to only compare)
// The recipe (places are [bar, beat], bars from 1 and beats from 0, in quarter notes):
//   midi: the file, next to the recipe; id, workId (works.json), meter, bars (when the last note stops before the end);
//   tempo: [[bar, beat, bpm]…]; hold: beats added to the notes that end the piece (a fermata);
//   parts: [{ id, instrument, tracks: [names of the MIDI's tracks], add: [[bar, beat, beats, midi]…] (notes the MIDI
//     lost), rolls: { "bar": [beats…] }, trills: [[bar, beat, midi, upper, "prall" | "trill"]…], dynamics: [[bar, beat, 0..1]…] }]
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('../tests/helpers/music.cjs')
const { parseMidi } = loadTs('lib/pigchicken/midi-song.ts')
const { scoreProblems } = loadTs('lib/score/score.ts')
const { SCORE_INSTRUMENT_IDS } = loadTs('lib/score/instruments.ts')

function buildScore(recipeFile) {
  const r = JSON.parse(fs.readFileSync(recipeFile, 'utf8'))
  const work = require('../data/scores/works.json')[r.workId]
  if (!work) throw new Error(`unknown work ${r.workId}`)
  const midi = parseMidi(new Uint8Array(fs.readFileSync(path.join(path.dirname(recipeFile), r.midi))))
  const at = (bar, beat) => (bar - 1) * r.meter + beat, round = v => Math.round(v * 1000) / 1000
  const parts = r.parts.map(p => {
    const tracks = p.tracks.map(name => { const t = midi.tracks.find(x => x.name === name); if (!t) throw new Error(`no track ${name}: ${midi.tracks.map(x => x.name).join(', ')}`); return t })
    const notes = [...tracks.flatMap(t => t.notes.map(n => [round(n.beat), round(n.dur), n.midi])), ...(p.add ?? []).map(([bar, beat, dur, m]) => [at(bar, beat), dur, m])]
    notes.sort((a, b) => a[0] - b[0] || a[2] - b[2])
    return {
      id: p.id, instrument: p.instrument, notes,
      ...(p.rolls ? { rolls: Object.entries(p.rolls).flatMap(([bar, beats]) => beats.map(b => at(Number(bar), b))).sort((a, b) => a - b) } : {}),
      ...(p.trills ? { trills: p.trills.map(([bar, beat, m, up, kind]) => [at(bar, beat), m, up, kind]) } : {}),
      ...(p.dynamics ? { dynamics: p.dynamics.map(([bar, beat, v]) => [at(bar, beat), v]) } : {}),
    }
  })
  const end = r.bars ? r.bars * r.meter : Math.max(...parts.flatMap(p => p.notes.map(n => n[0] + n[1])))
  if (r.hold) for (const p of parts) for (const n of p.notes) if (Math.abs(n[0] + n[1] - end) < 0.01) n[1] = round(n[1] + r.hold)
  const score = { id: r.id, workId: r.workId, title: work.title, composer: work.composer, source: work.edition.url, meter: r.meter, beats: round(end + (r.hold ?? 0)), tempo: r.tempo.map(([bar, beat, v]) => [at(bar, beat), v]), parts }
  const bad = scoreProblems(score, SCORE_INSTRUMENT_IDS)
  if (bad.length) throw new Error(bad.join('\n'))
  return score
}
// one note to a line would be thousands of lines: a bar of notes each
function scoreText(score) {
  const line = list => list.map(v => JSON.stringify(v)).join(', ')
  const bars = (notes, meter) => { const out = []; for (const n of notes) (out[Math.floor(n[0] / meter)] ??= []).push(n); return out.filter(Boolean).map(b => `        ${line(b)}`).join(',\n') }
  const { parts, ...head } = score
  return `{\n${Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}  "parts": [\n${parts.map(({ notes, ...p }) => `    {\n${Object.entries(p).map(([k, v]) => `      ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}      "notes": [\n${bars(notes, score.meter)}\n      ]\n    }`).join(',\n')}\n  ]\n}\n`
}
module.exports = { buildScore, scoreText }

if (require.main === module) {
  const file = process.argv.find(a => a.endsWith('.recipe.json'))
  if (!file) { console.error('node scripts/score-from-midi.cjs <recipe.json> [--check]'); process.exit(1) }
  const score = buildScore(file), out = path.join(__dirname, '..', 'data/scores', `${score.id}.json`), text = scoreText(score)
  if (process.argv.includes('--check')) { if (fs.readFileSync(out, 'utf8') !== text) { console.error(`${out} is not what its recipe writes`); process.exit(1) } }
  else fs.writeFileSync(out, text)
  console.log(`${path.relative(process.cwd(), out)}: ${score.parts.map(p => `${p.id} ${p.notes.length} notes`).join(', ')}, ${score.beats} beats`)
}
