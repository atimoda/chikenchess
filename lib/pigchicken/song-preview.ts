// Playback local to the selector. No stage, player, projectiles or record.
import { variantFor, type Catalog } from './alien-catalog'
import { preloadKit } from './kit-player'
import { preloadDrone } from './drone-play'
import { chordOn, droneOf, SCALES } from './music'
import { alienNotes, silentAt, songEnd, type Song } from './note-stage'
import { createDrone, createPreviewOutput, playDrum, playNote, type Drum, type VoiceId } from './synth'
import { melodyNote, playTempleSound, STAGE_MUSIC, templeAmbience, type StageMusic } from './temple-music'
import { ambienceDrone, ambienceKit, grooveOf } from './zone-ambience'
import { ZONE_MIX } from './zone-dynamics'
import { ambience } from './zone-playback'

type Hit = { beat: number; midi: number; voice: VoiceId; drum: Drum | null; time: number }
type Part = { music: StageMusic; hits: Hit[]; beats: number }

// An aimed rebate has no fixed pitch until the player strikes it. Use the written pitch
// and the alien's own timbre, including the same harmony and echoes it would fire.
export function previewParts(song: Song | null, catalog: Catalog): Part[] {
  // The campaign is interactive. Play a phrase from each stage, one kill per beat.
  if (!song) return STAGE_MUSIC.map(music => ({
    music, beats: music.melody.length,
    hits: music.melody.map((_, beat) => ({ beat, midi: melodyNote(music, beat), voice: 'guzheng', drum: null, time: beat * 60 / music.zone.bpm })),
  }))
  const z = song.music.zone, groove = grooveOf(z.ambience, z.feel)
  const hits: Hit[] = []
  let beats = Math.max(0, songEnd(song))
  for (const alien of song.aliens) {
    const v = variantFor(catalog, alien.variant, alien.species)
    for (const { beat, midi } of alienNotes(alien, v, { root: z.root, steps: SCALES[z.scale].steps })) {
      if (silentAt(song, beat)) continue
      const shift = Number.isInteger(beat * 4) ? groove[(beat * 4) % 16] / 4 : 0
      hits.push({ beat, midi, voice: v.voice ?? 'bells', drum: v.drum, time: (beat + shift) * 60 / z.bpm })
      beats = Math.max(beats, beat)
    }
  }
  return [{ music: song.music, hits: hits.sort((a, b) => a.time - b.time), beats }]
}

let active: (() => void) | null = null
export const previewActive = () => active !== null
export function stopPreview() { active?.() }

export function startPreview(song: Song | null, catalog: Catalog, onEnd: () => void) {
  stopPreview()
  const output = createPreviewOutput()
  if (!output) return
  const parts = previewParts(song, catalog)
  const backing = song?.music.zone.ambience
  if (backing) { preloadKit(ambienceKit(backing)); preloadDrone(backing) }
  const drone = createDrone()
  let start = output.clock.currentTime + 0.09
  let part = 0, step = 0, next = 0
  const stop = () => {
    if (active !== stop) return
    active = null
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', visibility)
    drone.set(null)
    output.stop()
    onEnd()
  }
  function visibility() { if (document.hidden) stop() }

  // Schedule only a short window on the audio clock. Skip stale events after a long frame.
  const tick = () => output.schedule(() => {
    const { music, hits, beats } = parts[part]
    const z = music.zone, spb = 60 / z.bpm, elapsed = output.clock.currentTime - start
    const horizon = elapsed + 0.12
    while (next < hits.length && hits[next].time <= horizon) {
      const h = hits[next++], wait = h.time - elapsed
      if (wait < -0.06) continue
      if (!song) playTempleSound({ kind: 'kill', midi: h.midi, combo: h.beat + 1, at: wait }, 1)
      else if (h.drum) playDrum(h.drum, wait, 0.85)
      else playNote(h.voice, h.midi, { at: wait, vel: 0.85, dur: h.beat === beats ? 1 : 0.4 })
    }
    while (step * spb / 4 <= horizon && (song ? step <= beats * 4 : step < beats * 4)) {
      const n = step++, wait = n * spb / 4 - elapsed
      if (wait < -0.06) continue
      if (song && silentAt(song, n / 4)) { drone.set(null); continue }
      const bar = Math.floor(n / 16), pos = n % 16
      const chord = chordOn(z, z.progression[bar % z.progression.length], !!z.ambience)
      if (pos === 0) {
        const d = droneOf(z, chord)
        const voice = z.ambience ? ambienceDrone(z.ambience) : { oct: 0, tone: 'saw' as const, vol: 1 }
        if (voice) drone.set(d.root + 12 * voice.oct, d.fifth, d.third, voice.tone, voice.vol * (z.ambience ? ZONE_MIX.drone : 1))
        else drone.set(null)
      }
      if (z.ambience) ambience(z, pos, bar, chord, spb, wait)
      else templeAmbience(music, pos, bar, chord, spb, Math.max(0, wait))
    }
    if (part + 1 < parts.length && horizon >= beats * spb) {
      start += beats * spb
      part++
      step = next = 0
    } else if (elapsed >= beats * spb + 1.6) stop()
  })
  const timer = window.setInterval(tick, 25)
  active = stop
  document.addEventListener('visibilitychange', visibility)
  tick()
}
