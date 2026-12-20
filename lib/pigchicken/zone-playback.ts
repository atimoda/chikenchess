import { playKitHit, preloadKit } from './kit-player'
import { preloadDrone } from './drone-play'
import { droneOf, type Zone } from './music'
import { playBass } from './synth'
import { ambienceKit, ambienceSilent, bassNotes, grooveOf, legacyAmbience } from './zone-ambience'
import { type createAmbienceEntry, zoneBassLevel, zoneHits } from './zone-dynamics'

// ---------- the zone's ambience on a sixteenth: its percussion and its bass line (the sustained voices follow the
// bars). It is scheduled one sixteenth ahead (music.ts ahead), `wait` seconds before the sixteenth, so every note
// lands exactly where its microtiming puts it, early or late: each drum by its own time, the bass by the groove.
// How each hit is weighed (the mix, the phrase, the layers coming in) is zone-dynamics.ts; a zone with its music
// off plays nothing. fade: the level while the bar ends before a quiet zone takes over ----------
export function ambience(zone: Zone, step: number, bar: number, chord: number[], spb: number, wait: number, entry?: ReturnType<typeof createAmbienceEntry>, fade = 1) {
  const a = zone.ambience ?? legacyAmbience(zone.feel), s16 = spb / 4, kit = ambienceKit(a)
  const warm = entry?.at(!zone.quiet && !ambienceSilent(a), step) ?? 99
  if (zone.quiet) return
  if (step % 4 === 0) { preloadKit(kit); preloadDrone(a) }
  for (const hit of zoneHits(a, step, bar, { feel: zone.feel, warm, arranged: !!zone.arranged, kit })) playKitHit(kit, hit.drum, Math.max(0, wait + hit.shift * s16), hit.vel * fade, hit.tone)
  const notes = bassNotes(a, chord, droneOf(zone, chord).root - 24, step, bar), level = notes.length ? zoneBassLevel(step, bar, warm) * fade : 0
  if (level <= 0) return
  const late = Math.max(0, wait + grooveOf(a, zone.feel)[step] * s16)
  for (const n of notes) playBass(n.tone, n.midi, late, n.len * s16, n.vel * level)
}
