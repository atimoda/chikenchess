// The sound of a cutscene: a single file, rendered before (scripts/cutscene-sound), so that the picture and it are in
// step on any machine. It goes on for a while after the story, for whoever stays with the last picture.
import { isMuted, getMix, subscribeMix } from '../pigchicken/mixer'
import { skipAudioBus } from '../audio-bus'
import { SOUND } from './timeline'

/** The file's second in which the story starts. */
export function storyStart(samples: ArrayLike<number>, rate: number) {
  let most = .05, at: number = SOUND.mark // (nothing as loud as that before the story: no click, and it is where it should)
  for (let i = 0; i < Math.min(samples.length, SOUND.lead * .95 * rate); i++) if (Math.abs(samples[i]) > most) { most = Math.abs(samples[i]); at = i / rate }
  return at + SOUND.lead - SOUND.mark
}

/** The file, ready to play; null when it does not come: the story is told without a sound. */
export async function loadSoundtrack(ctx: BaseAudioContext, file: string): Promise<AudioBuffer | null> {
  try {
    const answer = await fetch(file)
    return answer.ok ? await ctx.decodeAudioData(await answer.arrayBuffer()) : null
  } catch { return null }
}

/** Plays a soundtrack at the player's own volume, untouched by whatever the Pátio's weather does to its sounds. */
export function soundtrackPlayer(ctx: AudioContext) {
  const out = skipAudioBus(ctx.createGain()), volume = () => isMuted() ? 0 : getMix().master
  out.gain.value = volume(); out.connect(ctx.destination)
  let going = false, now: { source: AudioBufferSourceNode; tap: GainNode } | null = null
  const stop = subscribeMix(() => { if (!going) out.gain.setTargetAtTime(volume(), ctx.currentTime, .03) })
  return {
    /** from the instant `at` of the clock, which is the story's second `from`; what was playing goes, without a click */
    play(file: AudioBuffer, at: number, from: number) {
      if (now) { now.tap.gain.setTargetAtTime(0, ctx.currentTime, .012); now.source.stop(ctx.currentTime + .08) }
      const source = ctx.createBufferSource(), tap = ctx.createGain(), start = storyStart(file.getChannelData(0), file.sampleRate) + from
      source.buffer = file; source.connect(tap).connect(out); now = { source, tap }
      if (start < file.duration) source.start(at, start); else now = null
    },
    /** fades out in these seconds, and lets the context go */
    leave(seconds: number) {
      going = true; stop()
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4)
      setTimeout(() => void ctx.close().catch(() => {}), seconds * 1000 + 250)
    },
  }
}
