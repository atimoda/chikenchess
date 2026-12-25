// Renders the soundtrack of a cutscene (./<story>.ts) to the one file that the game plays. It needs ffmpeg.
//   node scripts/cutscene-sound/render.mjs delivery                                   the whole, into public/
//   node scripts/cutscene-sound/render.mjs delivery --from 20 --to 32 --out /tmp/x    a piece, to listen to or to measure
// --stems: also a file for each part (music, ambience, effects, voices).
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as esbuild from 'esbuild'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), WORK = path.join(ROOT, '.artifacts/cutscene-sound')
const [story = 'delivery', ...rest] = process.argv.slice(2), option = name => { const i = rest.indexOf(`--${name}`); return i < 0 ? undefined : rest[i + 1] }
const LOUDNESS = -17, PEAK = -1.5
fs.mkdirSync(path.join(WORK, 'recordings'), { recursive: true })
const compiled = path.join(WORK, 'tracks.mjs')
await esbuild.build({ entryPoints: [path.join(HERE, 'tracks.ts')], bundle: true, platform: 'node', format: 'esm', outfile: compiled, tsconfig: path.join(ROOT, 'tsconfig.json'), logLevel: 'warning' })
const { TRACKS, FILES, RATE, SOUND, render } = await import(`${pathToFileURL(compiled)}?${Date.now()}`)

// ---------- the recordings, each decoded once ----------
const decoded = file => path.join(WORK, 'recordings', `${file.replaceAll('/', '-')}.f32`)
const queue = FILES.filter(f => !fs.existsSync(decoded(f)))
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const file = queue.shift(), from = path.join(ROOT, 'public', file + (file.startsWith('audio/') ? '.mp3' : '.ogg'))
    await new Promise((go, no) => spawn('ffmpeg', ['-v', 'error', '-y', '-i', from, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), decoded(file)], { stdio: 'inherit' }).on('exit', code => code ? no(new Error(from)) : go()))
  }
}))
const samples = new Map(FILES.map(f => { const b = fs.readFileSync(decoded(f)); return [f, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))] }))

// ---------- the mix ----------
const began = Date.now(), whole = option('from') === undefined && option('to') === undefined
const parts = render(story, Number(option('from') ?? 0), Number(option('to') ?? TRACKS[story].seconds), samples), n = parts[0][1].length
const left = new Float32Array(n), right = new Float32Array(n)
for (const [, l, r] of parts) for (let i = 0; i < n; i++) { left[i] += l[i]; right[i] += r[i] }
// a little more air over all of it: what is above 5 kHz goes up 3 dB
for (const side of [left, right]) { const k = 1 - Math.exp(-2 * Math.PI * 5000 / RATE); let low = 0; for (let i = 0; i < n; i++) { low += (side[i] - low) * k; side[i] += (side[i] - low) * .41 } }
console.log(`${(n / RATE).toFixed(1)} s of sound in ${((Date.now() - began) / 1000).toFixed(1)} s`)

function wav(file, l, r, lead = 0) {
  const gap = Math.round(lead * RATE), body = new Float32Array((l.length + gap) * 2), head = Buffer.alloc(44)
  for (let i = 0; i < l.length; i++) { body[(i + gap) * 2] = l[i]; body[(i + gap) * 2 + 1] = r[i] }
  if (lead) for (const c of [0, 1]) body[Math.round(SOUND.mark * RATE) * 2 + c] = .5
  head.write('RIFF', 0); head.writeUInt32LE(36 + body.byteLength, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(3, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 8, 28); head.writeUInt16LE(8, 32); head.writeUInt16LE(32, 34); head.write('data', 36); head.writeUInt32LE(body.byteLength, 40)
  fs.writeFileSync(file, Buffer.concat([head, Buffer.from(body.buffer)]))
}
function loudness(file) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }), end = stderr.slice(stderr.lastIndexOf('Summary')), read = re => Number(re.exec(end)?.[1])
  return { i: read(/I:\s+(-?[\d.]+)/), range: read(/LRA:\s+(-?[\d.]+)/), peak: read(/Peak:\s+(-?[\d.]+)/) }
}
/** Peaks are pressed down before they arrive (5 ms) and let go slowly: nothing passes `PEAK`. */
function limited(l, r, gain) {
  const top = 10 ** (PEAK / 20), ahead = Math.round(.005 * RATE), slow = Math.exp(-1 / (.09 * RATE)), need = new Float32Array(n + ahead).fill(1), out = [new Float32Array(n), new Float32Array(n)], line = []
  for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(l[i]), Math.abs(r[i])) * gain; if (a > top) need[i] = top / a }
  let g = 1, least = 1
  for (let i = 0; i < n; i++) {
    const at = i + ahead; while (line.length && need[line[line.length - 1]] >= need[at]) line.pop(); line.push(at); while (line[0] < i) line.shift()
    const want = need[line[0]]; g = want < g ? Math.max(want, g - (g - want) * .02 - 1e-4) : want + (g - want) * slow; g = Math.min(g, need[i])
    least = Math.min(least, g); out[0][i] = l[i] * gain * g; out[1][i] = r[i] * gain * g
  }
  return { out, most: 20 * Math.log10(least) }
}
const dir = option('out') ?? WORK; fs.mkdirSync(dir, { recursive: true })
const raw = path.join(dir, 'raw.wav'); wav(raw, left, right)
const before = loudness(raw), gain = option('gain') ? Number(option('gain')) : whole ? 10 ** ((LOUDNESS - before.i) / 20) : 1, { out, most } = limited(left, right, gain)
wav(path.join(dir, 'mix.wav'), ...out); fs.rmSync(raw)
if (rest.includes('--stems')) for (const [part, l, r] of parts) wav(path.join(dir, `${part}.wav`), l.map(v => v * gain), r.map(v => v * gain))
console.log(`written at ${before.i} LUFS, peak ${before.peak}; gain x${gain.toFixed(3)}; the limiter pressed ${most.toFixed(1)} dB at most`)
if (whole && !option('out')) {
  const file = path.join(ROOT, TRACKS[story].file), full = path.join(dir, 'full.wav'); fs.mkdirSync(path.dirname(file), { recursive: true }); wav(full, ...out, SOUND.lead)
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', full, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '160k', '-ar', String(RATE), file], { stdio: 'inherit' })
  const after = loudness(file); console.log(`${path.relative(ROOT, file)}: ${(fs.statSync(file).size / 1e6).toFixed(2)} MB, ${after.i} LUFS, range ${after.range}, peak ${after.peak}`)
}
