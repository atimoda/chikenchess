// Reads the Groove MIDI Dataset (Magenta, CC BY 4.0: https://magenta.tensorflow.org/datasets/groove) and prints, for
// one style, what lib/pigchicken/beats.ts needs to write a beat from real drummers: the microtiming of the style (how
// far each sixteenth of the beat sits from the grid, in hundredths of a sixteenth, measured from the downbeat), how
// far each row sits behind or ahead of that (lag), the base pattern (the hits found in at least half of the bars) and
// the bars played most often (variation candidates). Fills: pass `fill` as the type.
//
// Run: curl -O https://storage.googleapis.com/magentadata/datasets/groove/groove-v1.0.0-midionly.zip && unzip it, then
//      node scripts/groove-midi-beats.cjs <groove folder> <style, e.g. latin/brazilian-ijexa> [beat|fill] [top]
// The kit's rows (lib/pigchicken/beat-kits.ts `drumset`): the Roland TD-11 notes of the dataset as below; crashes
// are left out. Velocity in the grid: "o" under 55, "x" under 95, "X" from 95 (of 127). Each bar is read on the
// file's own tempo grid (the dataset is tempo-aligned), each note on its nearest sixteenth.
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('../tests/helpers/music.cjs')
const { parseMidi } = loadTs('lib/pigchicken/midi-song.ts')

const ROW = { 36: 'kick', 38: 'snare', 40: 'snare', 37: 'perc', 42: 'hat', 22: 'hat', 46: 'openHat', 26: 'openHat', 44: 'clap', 51: 'shaker', 59: 'shaker', 53: 'shaker', 48: 'tom', 50: 'tom', 45: 'tom', 47: 'tom', 43: 'tom', 58: 'tom' }
const ROWS = ['kick', 'snare', 'clap', 'hat', 'openHat', 'shaker', 'tom', 'perc']
const [folder, style, type = 'beat', top = '5'] = process.argv.slice(2)
if (!folder || !style) throw new Error('usage: node scripts/groove-midi-beats.cjs <groove folder> <style> [beat|fill] [top]')

const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const mark = v => (v < 55 / 127 ? 'o' : v < 95 / 127 ? 'x' : 'X')
const info = fs.readFileSync(path.join(folder, 'info.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(','))
const files = info.filter(r => r[3] === style && r[5] === type && r[6] === '4-4').map(r => r[7])
if (!files.length) throw new Error(`no ${type} of ${style} in 4/4`)

// every bar: for each row and sixteenth, the loudest hit and how far it is from the sixteenth (hundredths)
const bars = []
for (const file of files) {
  const midi = parseMidi(new Uint8Array(fs.readFileSync(path.join(folder, file))))
  const notes = midi.tracks.flatMap(t => t.notes)
  for (let b = 0; b < Math.max(1, Math.floor(midi.beats / 4)); b++) {
    const cell = {}
    for (const n of notes) {
      const pos = (n.beat - b * 4) * 4, step = Math.round(pos), row = ROW[n.midi]
      if (!row || step < 0 || step > 15) continue
      const k = `${row}:${step}`
      if (!cell[k] || cell[k].vel < n.vel) cell[k] = { vel: n.vel, off: Math.round((pos - step) * 100) }
    }
    bars.push(cell)
  }
}

// the microtiming: the median offset of every hit on each sixteenth of the beat, from the downbeat's
const byPos = [[], [], [], []], byRow = {}
for (const cell of bars) for (const [k, v] of Object.entries(cell)) {
  const [row, step] = k.split(':'); byPos[step % 4].push(v.off); (byRow[row] ??= []).push([step % 4, v.off])
}
const raw = byPos.map(median), micro = raw.map(m => m - raw[0])
const lag = Object.fromEntries(Object.entries(byRow).map(([row, list]) => [row, median(list.map(([p, o]) => o - raw[p]))]))
console.log(`${style} (${type}): ${files.length} files, ${bars.length} bars`)
console.log(`micro: [${micro.join(', ')}]  (hits per sixteenth of the beat: ${byPos.map(a => a.length).join(', ')})`)
console.log(`lag: ${JSON.stringify(lag)}`)

const grid = list => Object.fromEntries(ROWS.map(row => [row, Array.from({ length: 16 }, (_, s) => {
  const v = list.map(c => c[`${row}:${s}`]?.vel ?? 0), on = v.filter(x => x > 0)
  return on.length * 2 >= list.length ? mark(median(on)) : '.'
}).join('')]).filter(([, s]) => /[oxX]/.test(s)))
console.log(`base: ${JSON.stringify(grid(bars))}`)
// the bars played most often, by the hits louder than "o" that they have
const key = c => ROWS.map(row => Array.from({ length: 16 }, (_, s) => ((c[`${row}:${s}`]?.vel ?? 0) >= 40 / 127 ? 'x' : '.')).join('')).join(' ')
const groups = new Map()
for (const c of bars) groups.set(key(c), [...(groups.get(key(c)) ?? []), c])
for (const list of [...groups.values()].sort((a, b) => b.length - a.length).slice(0, +top)) console.log(`${list.length} bars: ${JSON.stringify(grid(list))}`)
